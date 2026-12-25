import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getIvrConfig, getPublicIvrStatus } from './server/ivrConfig.ts';
import { processIvrTurn, type IvrTurnResult } from './server/ivrEngine.ts';
import {
  ivrRateLimit,
  requireAdminBearer,
  sanitizeCallId,
  sanitizeDtmf,
  verifySharedWebhookSecret,
  verifyTwilioRequest,
} from './server/ivrSecurity.ts';
import { fetchIvrComplaintsForAdmin } from './server/ivrSupabase.ts';
import {
  buildTwimlDial,
  buildTwimlGather,
  buildTwimlHangup,
  buildTwimlRecord,
} from './server/ivrXml.ts';
import {
  handleAdminGetLastLogin,
  handleAdminProvisionUser,
  handleAdminSendPasswordReset,
  handleProvisioningStatus,
} from './server/adminUsers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number.parseInt(process.env.PORT || '3000', 10) || 3000;
const app = express();

app.set('trust proxy', true);
app.use(express.urlencoded({ extended: false, limit: '64kb' }));
app.use(express.json({ limit: '128kb' }));

function resolveOrigin(req: Request): string {
  const cfg = getIvrConfig();
  if (cfg.appUrl) return cfg.appUrl.replace(/\/$/, '');
  const proto = req.header('x-forwarded-proto') || req.protocol || 'http';
  const host = req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function sendTwimlResult(
  res: Response,
  origin: string,
  result: IvrTurnResult
): void {
  const handleUrl = `${origin}/api/ivr/twilio/handle`;
  const recordUrl = `${origin}/api/ivr/twilio/recording`;

  res.type('text/xml; charset=utf-8');
  if (result.action === 'record') {
    res.send(
      buildTwimlRecord({
        actionUrl: recordUrl,
        prompts: result.prompts,
        maxLengthSec: 60,
      })
    );
    return;
  }
  if (result.action === 'dial' && result.dialNumber) {
    res.send(
      buildTwimlDial({
        phoneNumber: result.dialNumber,
        prompts: result.prompts,
        afterUrl: handleUrl,
      })
    );
    return;
  }
  if (result.action === 'hangup') {
    res.send(buildTwimlHangup(result.prompts));
    return;
  }
  res.send(
    buildTwimlGather({
      actionUrl: handleUrl,
      numDigits: result.numDigits,
      finishOnKey: result.finishOnKey,
      prompts: result.prompts,
      fallbackRedirectUrl: handleUrl,
    })
  );
}

// ---------------------------------------------------------------------------
// Public health endpoint (no secrets exposed)
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Twilio Voice Webhooks (fail-closed until IVR_PROVIDER=twilio & TWILIO_AUTH_TOKEN)
// ---------------------------------------------------------------------------
app.post(
  '/api/ivr/twilio/voice',
  ivrRateLimit(60, 60_000),
  async (req: Request, res: Response) => {
    const cfg = getIvrConfig();
    if (cfg.provider !== 'twilio' || !cfg.twilioAuthToken) {
      res.status(503).json({
        error: 'Twilio telephony provider is not configured yet.',
      });
      return;
    }
    if (!verifyTwilioRequest(req)) {
      res.status(403).json({ error: 'Invalid webhook signature.' });
      return;
    }

    const callId = sanitizeCallId(req.body?.CallSid) || `tw_${Date.now()}`;
    const callerPhone =
      typeof req.body?.From === 'string' ? req.body.From : null;
    const result = await processIvrTurn({
      callId,
      callerPhone,
      digits: '',
      isInitialCall: true,
    });
    sendTwimlResult(res, resolveOrigin(req), result);
  }
);

app.post(
  '/api/ivr/twilio/handle',
  ivrRateLimit(120, 60_000),
  async (req: Request, res: Response) => {
    const cfg = getIvrConfig();
    if (cfg.provider !== 'twilio' || !cfg.twilioAuthToken) {
      res.status(503).json({
        error: 'Twilio telephony provider is not configured yet.',
      });
      return;
    }
    if (!verifyTwilioRequest(req)) {
      res.status(403).json({ error: 'Invalid webhook signature.' });
      return;
    }

    const callId = sanitizeCallId(req.body?.CallSid);
    if (!callId) {
      res.status(400).json({ error: 'Missing CallSid.' });
      return;
    }
    const callerPhone =
      typeof req.body?.From === 'string' ? req.body.From : null;
    const digits = sanitizeDtmf(req.body?.Digits);
    const result = await processIvrTurn({
      callId,
      callerPhone,
      digits,
    });
    sendTwimlResult(res, resolveOrigin(req), result);
  }
);

app.post(
  '/api/ivr/twilio/recording',
  ivrRateLimit(60, 60_000),
  async (req: Request, res: Response) => {
    const cfg = getIvrConfig();
    if (cfg.provider !== 'twilio' || !cfg.twilioAuthToken) {
      res.status(503).json({
        error: 'Twilio telephony provider is not configured yet.',
      });
      return;
    }
    if (!verifyTwilioRequest(req)) {
      res.status(403).json({ error: 'Invalid webhook signature.' });
      return;
    }

    const callId = sanitizeCallId(req.body?.CallSid);
    if (!callId) {
      res.status(400).json({ error: 'Missing CallSid.' });
      return;
    }
    const callerPhone =
      typeof req.body?.From === 'string' ? req.body.From : null;
    const recordingUrl =
      typeof req.body?.RecordingUrl === 'string' ? req.body.RecordingUrl : null;
    const result = await processIvrTurn({
      callId,
      callerPhone,
      digits: sanitizeDtmf(req.body?.Digits),
      recordingUrl,
    });
    sendTwimlResult(res, resolveOrigin(req), result);
  }
);

// ---------------------------------------------------------------------------
// Exotel & Generic JSON Webhooks (fail-closed until IVR_WEBHOOK_SECRET set)
// ---------------------------------------------------------------------------
app.all(
  '/api/ivr/exotel/voice',
  ivrRateLimit(120, 60_000),
  async (req: Request, res: Response) => {
    const cfg = getIvrConfig();
    if (cfg.provider !== 'exotel' || !cfg.webhookSecret) {
      res.status(503).json({
        error: 'Exotel telephony provider is not configured yet.',
      });
      return;
    }
    if (!verifySharedWebhookSecret(req)) {
      res.status(403).json({ error: 'Invalid webhook secret.' });
      return;
    }

    const src = req.method === 'GET' ? req.query : req.body;
    const callId =
      sanitizeCallId(src?.CallSid || src?.call_id) || `ex_${Date.now()}`;
    const callerPhone =
      typeof (src?.From || src?.CallFrom) === 'string'
        ? String(src?.From || src?.CallFrom)
        : null;
    const digits = sanitizeDtmf(src?.digits || src?.Digits);
    const recordingUrl =
      typeof (src?.RecordingUrl || src?.recording_url) === 'string'
        ? String(src?.RecordingUrl || src?.recording_url)
        : null;

    const result = await processIvrTurn({
      callId,
      callerPhone,
      digits,
      recordingUrl,
      isInitialCall: !digits && !recordingUrl,
    });
    res.json(result);
  }
);

app.post(
  '/api/ivr/webhook',
  ivrRateLimit(120, 60_000),
  async (req: Request, res: Response) => {
    const cfg = getIvrConfig();
    if (cfg.provider !== 'generic' || !cfg.webhookSecret) {
      res.status(503).json({
        error: 'Generic telephony provider is not configured yet.',
      });
      return;
    }
    if (!verifySharedWebhookSecret(req)) {
      res.status(403).json({ error: 'Invalid webhook secret.' });
      return;
    }

    const callId = sanitizeCallId(req.body?.callId);
    if (!callId) {
      res.status(400).json({ error: 'Missing callId.' });
      return;
    }

    const result = await processIvrTurn({
      callId,
      callerPhone:
        typeof req.body?.callerPhone === 'string' ? req.body.callerPhone : null,
      digits: sanitizeDtmf(req.body?.digits),
      recordingUrl:
        typeof req.body?.recordingUrl === 'string'
          ? req.body.recordingUrl
          : null,
      voiceNoteText:
        typeof req.body?.voiceNoteText === 'string'
          ? req.body.voiceNoteText
          : null,
      isInitialCall: Boolean(req.body?.isInitialCall),
    });
    res.json(result);
  }
);

// ---------------------------------------------------------------------------
// Authenticated Admin APIs (Bearer Supabase JWT + ACTIVE ADMINISTRATOR check)
// ---------------------------------------------------------------------------
app.get('/api/ivr/status', requireAdminBearer, (req: Request, res: Response) => {
  res.json(getPublicIvrStatus(resolveOrigin(req)));
});

app.get(
  '/api/ivr/complaints',
  requireAdminBearer,
  async (_req: Request, res: Response) => {
    const data = await fetchIvrComplaintsForAdmin();
    res.json(data);
  }
);

app.post(
  '/api/ivr/simulate',
  requireAdminBearer,
  ivrRateLimit(180, 60_000),
  async (req: Request, res: Response) => {
    const callId =
      sanitizeCallId(req.body?.callId) || `sim_${Date.now().toString(36)}`;
    const saveTestComplaint = Boolean(req.body?.saveTestComplaint);

    const rawVillages = Array.isArray(req.body?.villages)
      ? req.body.villages
          .slice(0, 40)
          .filter(
            (v: unknown): v is { id: string; village_name: string; mandal?: string; district?: string } =>
              Boolean(
                v &&
                  typeof v === 'object' &&
                  'id' in v &&
                  'village_name' in v &&
                  typeof v.id === 'string' &&
                  typeof v.village_name === 'string'
              )
          )
          .map((v: { id: string; village_name: string; mandal?: string; district?: string }) => ({
            id: v.id,
            village_name: v.village_name.slice(0, 100),
            mandal: (v.mandal || '').slice(0, 100),
            district: (v.district || '').slice(0, 100),
          }))
      : [];

    const fallbackSchedulesByVillage =
      req.body?.schedulesByVillage &&
      typeof req.body.schedulesByVillage === 'object' &&
      !Array.isArray(req.body.schedulesByVillage)
        ? (req.body.schedulesByVillage as Record<
            string,
            Array<{
              id: string;
              supply_day: string;
              supply_area: string;
              start_time: string;
              end_time: string;
            }>
          >)
        : undefined;

    const result = await processIvrTurn({
      callId,
      callerPhone:
        typeof req.body?.callerPhone === 'string'
          ? req.body.callerPhone.slice(0, 20)
          : null,
      digits: sanitizeDtmf(req.body?.digits),
      voiceNoteText:
        typeof req.body?.voiceNoteText === 'string'
          ? req.body.voiceNoteText.slice(0, 400)
          : null,
      isInitialCall: Boolean(req.body?.isInitialCall),
      simulationDryRun: !saveTestComplaint,
      fallbackVillages: rawVillages,
      fallbackSchedulesByVillage,
    });

    res.json({
      callId,
      simulationMode: !saveTestComplaint,
      ...result,
    });
  }
);

// ---------------------------------------------------------------------------
// Authenticated Admin User & Role Management APIs (Step 6.15)
// ---------------------------------------------------------------------------
app.get(
  '/api/admin/users/provisioning-status',
  requireAdminBearer,
  handleProvisioningStatus
);
app.post(
  '/api/admin/users/provision',
  requireAdminBearer,
  ivrRateLimit(30, 60_000),
  handleAdminProvisionUser
);
app.get(
  '/api/admin/users/:id/last-login',
  requireAdminBearer,
  handleAdminGetLastLogin
);
app.post(
  '/api/admin/users/:id/reset-password',
  requireAdminBearer,
  ivrRateLimit(15, 60_000),
  handleAdminSendPasswordReset
);

// Reject unknown API routes as JSON instead of SPA HTML
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// ---------------------------------------------------------------------------
// Mount Vite middleware in development or static dist/ in production
// ---------------------------------------------------------------------------
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.info(`JALASAKHI server listening on port ${PORT}`);
  });
}

void startServer();
