import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  PhoneCall,
  RefreshCw,
} from 'lucide-react';
import {
  ivrAdminService,
  type IvrComplaintSummary,
  type IvrStatusPayload,
} from '../../services/ivrAdminService';
import type { Language } from '../../types/app';
import type { VillageRow, WaterSupplyScheduleRow } from '../../types/database';
import { formatDateTime } from '../dashboard/dashboardFormatters';
import { IvrKeypadSimulator } from '../ivr/IvrKeypadSimulator';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';

export interface IvrSystemPageProps {
  language: Language;
  onOpenComplaint: (complaintId: string) => void;
}

const MENU_REFERENCE = [
  { key: '1', en: 'Report a water problem (categories 1–8)', te: 'నీటి సమస్య ఫిర్యాదు (1–8 రకాలు)' },
  { key: '2', en: 'Check existing complaint status (last 6 digits + #)', te: 'ఫిర్యాదు స్థితి తెలుసుకోండి (చివరి 6 అంకెలు + #)' },
  { key: '3', en: 'Listen to water supply schedule', te: 'నీటి సరఫరా సమయాలు వినండి' },
  { key: '4', en: 'Speak to Panchayat assistance (when configured)', te: 'పంచాయతీ సహాయం (అందుబాటులో ఉన్నప్పుడు)' },
  { key: '5', en: 'Repeat menu', te: 'మెను మళ్లీ వినండి' },
  { key: '6', en: 'End call', te: 'కాల్ ముగించండి' },
];

const CATEGORY_REFERENCE = [
  { key: '1', en: 'No water supply', te: 'నీటి సరఫరా లేదు' },
  { key: '2', en: 'Irregular water supply', te: 'క్రమం తప్పిన నీటి సరఫరా' },
  { key: '3', en: 'Pipeline leakage', te: 'పైప్‌లైన్ లీకేజీ' },
  { key: '4', en: 'Dirty or discoloured water', te: 'మురికి లేదా రంగు మారిన నీరు' },
  { key: '5', en: 'Damaged public tap', te: 'దెబ్బతిన్న పబ్లిక్ కుళాయి' },
  { key: '6', en: 'Borewell problem', te: 'బోర్‌వెల్ సమస్య' },
  { key: '7', en: 'Low water pressure', te: 'తక్కువ నీటి ఒత్తిడి' },
  { key: '8', en: 'Other problem', te: 'ఇతర నీటి సమస్య' },
];

export function IvrSystemPage({
  language,
  onOpenComplaint,
}: IvrSystemPageProps) {
  const isTe = language === 'te';

  const [status, setStatus] = useState<IvrStatusPayload | null>(null);
  const [villages, setVillages] = useState<VillageRow[]>([]);
  const [schedulesByVillage, setSchedulesByVillage] = useState<
    Record<string, WaterSupplyScheduleRow[]>
  >({});
  const [ivrComplaints, setIvrComplaints] = useState<IvrComplaintSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    const [statusRes, ctx] = await Promise.all([
      ivrAdminService.fetchStatus(),
      ivrAdminService.fetchRealContextForSimulation(),
    ]);
    setIsLoading(false);

    if (statusRes.error) {
      setErrorMsg(statusRes.error);
    } else {
      setStatus(statusRes.data);
    }
    setVillages(ctx.villages);
    setSchedulesByVillage(ctx.schedulesByVillage);
    setIvrComplaints(ctx.ivrComplaints);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedUrl(value);
      window.setTimeout(() => setCopiedUrl(null), 2000);
    } catch {
      // Clipboard may be restricted inside iframes
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-forest-dark">
            <PhoneCall className="h-6 w-6 text-forest" aria-hidden="true" />
            <span>
              {isTe
                ? 'IVR కీప్యాడ్ ఫోన్ ఫిర్యాదు వ్యవస్థ'
                : 'IVR & Keypad Phone Complaint System'}
            </span>
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {isTe
              ? 'ఇంటర్నెట్ లేదా యాప్ లేకుండా సాధారణ కీప్యాడ్ ఫోన్ల ద్వారా నీటి సమస్యల నమోదు.'
              : 'Software telephony integration for ordinary keypad phones without apps, internet, or SMS.'}
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          disabled={isLoading}
          onClick={() => void loadAll()}
          leftIcon={
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          }
        >
          {isTe ? 'రిఫ్రెష్' : 'Refresh'}
        </Button>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-error/40 bg-error/10 p-4 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {/* Honest Provider Status Card */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-forest-dark">
              {isTe ? 'టెలిఫోనీ ప్రొవైడర్ స్థితి' : 'Telephony Provider Status'}
            </h3>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {status?.liveCallsReady
                ? isTe
                  ? 'బయటి టెలిఫోనీ ప్రొవైడర్ కాన్ఫిగర్ అయింది. అసలు కాల్స్ స్వీకరించడానికి సిద్ధంగా ఉంది.'
                  : 'External telephony provider and server database credentials are configured.'
                : isTe
                  ? 'ప్రస్తుతం అసలు ఫోన్ కాల్స్ యాక్టివ్‌లో లేవు. కింద ఉన్న సెటప్ వివరాలు పూర్తి చేయండి.'
                  : 'Live phone calls are NOT active yet until an external telephony provider and server secrets are configured.'}
            </p>
          </div>

          <StatusBadge
            label={
              status?.liveCallsReady
                ? isTe
                  ? 'కాల్స్ సిద్ధం'
                  : 'Provider Configured'
                : isTe
                  ? 'కనెక్ట్ కాలేదు'
                  : 'Not Connected'
            }
            tone={status?.liveCallsReady ? 'resolved' : 'pending'}
          />
        </div>

        <dl className="grid grid-cols-2 gap-4 border-t border-border-soft pt-4 text-xs sm:grid-cols-4">
          <div>
            <dt className="text-ink-muted">{isTe ? 'ప్రొవైడర్' : 'Provider'}</dt>
            <dd className="mt-1 font-semibold uppercase text-forest-dark">
              {status?.provider ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">{isTe ? 'అధికారిక ఫోన్ నంబర్' : 'Official Number'}</dt>
            <dd className="mt-1 font-mono text-forest-dark">
              {status?.officialPhoneNumberMasked || (isTe ? 'సెట్ కాలేదు' : 'Not configured')}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">{isTe ? 'పంచాయతీ సహాయ లైన్' : 'Assistance Hotline'}</dt>
            <dd className="mt-1 font-semibold text-forest-dark">
              {status?.assistanceConfigured
                ? isTe
                  ? 'అందుబాటులో ఉంది'
                  : 'Configured'
                : isTe
                  ? 'సెట్ కాలేదు'
                  : 'Not configured'}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">{isTe ? 'సర్వర్ డేటాబేస్' : 'Server DB Write'}</dt>
            <dd className="mt-1 font-semibold text-forest-dark">
              {status?.databaseReady
                ? isTe
                  ? 'సిద్ధం'
                  : 'Ready'
                : isTe
                  ? 'కీ సెట్ కాలేదు'
                  : 'Service key missing'}
            </dd>
          </div>
        </dl>

        {status && status.missingRequirements.length > 0 ? (
          <div className="rounded-md border border-warning/40 bg-warning/10 p-3.5 text-xs space-y-1.5">
            <p className="font-semibold text-forest-dark">
              {isTe
                ? 'లైవ్ కాల్స్ కోసం సర్వర్ సీక్రెట్లలో ఇవి జోడించాలి:'
                : 'Required server environment secrets for live calls (do not enter in browser UI):'}
            </p>
            <ul className="list-disc pl-5 text-ink-secondary font-mono space-y-0.5">
              {status.missingRequirements.map((req) => (
                <li key={req}>{req}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {status ? (
          <div className="space-y-2 border-t border-border-soft pt-4">
            <p className="text-xs font-semibold text-forest-dark">
              {isTe ? 'వెబ్‌హుక్ URL లు (టెలిఫోనీ ప్రొవైడర్ కోసం)' : 'Webhook Callback URLs (configure in Twilio / Exotel dashboard)'}
            </p>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {[
                { label: 'Twilio Voice (POST)', url: status.webhooks.twilioVoice },
                { label: 'Twilio Gather (POST)', url: status.webhooks.twilioHandle },
                { label: 'Twilio Recording (POST)', url: status.webhooks.twilioRecording },
                { label: 'Exotel Callback (GET/POST)', url: status.webhooks.exotelVoice },
                { label: 'Generic JSON Webhook (POST)', url: status.webhooks.genericJson },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2 rounded-md border border-border-soft bg-canvas px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] text-ink-muted">{item.label}</p>
                    <p className="truncate font-mono text-forest-dark">{item.url}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(item.url)}
                    aria-label={`Copy ${item.label}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-border-soft bg-surface text-forest hover:bg-sage-pale cursor-pointer"
                  >
                    {copiedUrl === item.url ? (
                      <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Interactive Keypad Phone Simulator */}
      <IvrKeypadSimulator
        language={language}
        databaseReady={Boolean(status?.databaseReady)}
        villages={villages}
        schedulesByVillage={schedulesByVillage}
        onComplaintCreated={() => void loadAll()}
      />

      {/* Call Script Reference */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {isTe ? 'ప్రధాన వాయిస్ మెను (1–6)' : 'Main Voice Menu (DTMF 1–6)'}
          </h3>
          <ul className="divide-y divide-border-soft text-sm">
            {MENU_REFERENCE.map((item) => (
              <li key={item.key} className="flex items-start gap-3 py-2.5">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded bg-sage-pale font-mono text-xs font-bold text-forest-dark">
                  {item.key}
                </span>
                <span className="text-ink">{isTe ? item.te : item.en}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {isTe ? 'సమస్యల ఎంపికలు (1–8)' : 'Complaint Categories (DTMF 1–8)'}
          </h3>
          <ul className="divide-y divide-border-soft text-sm">
            {CATEGORY_REFERENCE.map((item) => (
              <li key={item.key} className="flex items-start gap-3 py-2.5">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded bg-sage-pale font-mono text-xs font-bold text-forest-dark">
                  {item.key}
                </span>
                <span className="text-ink">{isTe ? item.te : item.en}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Real IVR Complaints from Supabase */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {isTe ? 'ఇటీవలి IVR ఫిర్యాదులు' : 'Recent IVR Complaints'}
          </h3>
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {ivrComplaints.length}
          </span>
        </div>

        {ivrComplaints.length === 0 ? (
          <p className="text-sm text-ink-secondary">
            {isTe
              ? 'ఇప్పటివరకు IVR ద్వారా ఏ ఫిర్యాదులూ నమోదు కాలేదు.'
              : 'No complaints with reporting method IVR have been recorded yet.'}
          </p>
        ) : (
          <div className="divide-y divide-border-soft">
            {ivrComplaints.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onOpenComplaint(c.id)}
                className="flex w-full flex-wrap items-center justify-between gap-3 py-3 text-left hover:opacity-80 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-forest-dark">
                    <span className="font-mono">{c.complaint_number}</span> ·{' '}
                    {c.complaint_category}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                    {c.village_name || '—'} · {formatDateTime(c.submitted_at)}
                  </p>
                </div>
                <StatusBadge label={c.status} tone="pending" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
