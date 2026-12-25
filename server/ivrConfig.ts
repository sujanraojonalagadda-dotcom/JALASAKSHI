export type IvrProvider = 'none' | 'twilio' | 'exotel' | 'generic';

export interface IvrWardOption {
  digit: string;
  labelEn: string;
  labelTe: string;
}

export interface IvrRuntimeConfig {
  provider: IvrProvider;
  providerConfigured: boolean;
  officialPhoneNumber: string | null;
  assistancePhoneNumber: string | null;
  supabaseUrl: string | null;
  hasServiceRoleKey: boolean;
  systemProfileId: string | null;
  defaultVillageId: string | null;
  appUrl: string | null;
  twilioAuthToken: string | null;
  webhookSecret: string | null;
  wardsByVillage: Record<string, IvrWardOption[]>;
  liveCallsReady: boolean;
}

function cleanEnv(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('MY_') || trimmed.includes('YOUR_')) {
    return null;
  }
  return trimmed;
}

function parseProvider(raw: string | null): IvrProvider {
  if (!raw) return 'none';
  const lower = raw.toLowerCase();
  if (lower === 'twilio' || lower === 'exotel' || lower === 'generic') {
    return lower;
  }
  return 'none';
}

function parseWardsConfig(raw: string | null): Record<string, IvrWardOption[]> {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, IvrWardOption[]> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!Array.isArray(value)) continue;
      const valid: IvrWardOption[] = [];
      for (const item of value) {
        if (
          item &&
          typeof item === 'object' &&
          'digit' in item &&
          'labelEn' in item &&
          typeof item.digit === 'string' &&
          /^[1-9]$/.test(item.digit) &&
          typeof item.labelEn === 'string' &&
          item.labelEn.trim()
        ) {
          valid.push({
            digit: item.digit,
            labelEn: item.labelEn.trim().slice(0, 80),
            labelTe:
              'labelTe' in item &&
              typeof item.labelTe === 'string' &&
              item.labelTe.trim()
                ? item.labelTe.trim().slice(0, 80)
                : item.labelEn.trim().slice(0, 80),
          });
        }
      }
      if (valid.length > 0) {
        result[key] = valid.slice(0, 9);
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function getIvrConfig(): IvrRuntimeConfig {
  const provider = parseProvider(cleanEnv(process.env.IVR_PROVIDER));
  const officialPhoneNumber = cleanEnv(process.env.IVR_OFFICIAL_PHONE_NUMBER);
  const assistancePhoneNumber = cleanEnv(process.env.IVR_ASSISTANCE_PHONE_NUMBER);
  const supabaseUrl =
    cleanEnv(process.env.SUPABASE_URL) ||
    cleanEnv(process.env.VITE_SUPABASE_URL);
  const hasServiceRoleKey = Boolean(cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY));
  const systemProfileId = cleanEnv(process.env.IVR_SYSTEM_PROFILE_ID);
  const defaultVillageId = cleanEnv(process.env.IVR_DEFAULT_VILLAGE_ID);
  const appUrl = cleanEnv(process.env.APP_URL);
  const twilioAuthToken = cleanEnv(process.env.TWILIO_AUTH_TOKEN);
  const webhookSecret = cleanEnv(process.env.IVR_WEBHOOK_SECRET);
  const wardsByVillage = parseWardsConfig(cleanEnv(process.env.IVR_WARDS_CONFIG));

  const authReady =
    provider === 'twilio'
      ? Boolean(twilioAuthToken)
      : provider === 'exotel' || provider === 'generic'
        ? Boolean(webhookSecret)
        : false;

  const providerConfigured = provider !== 'none' && authReady;
  const liveCallsReady =
    providerConfigured &&
    Boolean(officialPhoneNumber) &&
    Boolean(supabaseUrl) &&
    hasServiceRoleKey;

  return {
    provider,
    providerConfigured,
    officialPhoneNumber,
    assistancePhoneNumber,
    supabaseUrl,
    hasServiceRoleKey,
    systemProfileId,
    defaultVillageId,
    appUrl,
    twilioAuthToken,
    webhookSecret,
    wardsByVillage,
    liveCallsReady,
  };
}

export function getPublicIvrStatus(baseOrigin: string) {
  const cfg = getIvrConfig();
  const origin = cfg.appUrl || baseOrigin;

  return {
    provider: cfg.provider,
    providerConfigured: cfg.providerConfigured,
    liveCallsReady: cfg.liveCallsReady,
    officialPhoneNumberConfigured: Boolean(cfg.officialPhoneNumber),
    officialPhoneNumberMasked: cfg.officialPhoneNumber
      ? maskPhoneNumber(cfg.officialPhoneNumber)
      : null,
    assistanceConfigured: Boolean(cfg.assistancePhoneNumber),
    databaseReady: Boolean(cfg.supabaseUrl && cfg.hasServiceRoleKey),
    systemMediaProfileConfigured: Boolean(cfg.systemProfileId),
    wardsConfiguredCount: Object.keys(cfg.wardsByVillage).length,
    webhooks: {
      twilioVoice: `${origin}/api/ivr/twilio/voice`,
      twilioHandle: `${origin}/api/ivr/twilio/handle`,
      twilioRecording: `${origin}/api/ivr/twilio/recording`,
      exotelVoice: `${origin}/api/ivr/exotel/voice`,
      genericJson: `${origin}/api/ivr/webhook`,
    },
    missingRequirements: [
      ...(cfg.provider === 'none' ? ['IVR_PROVIDER (twilio, exotel, or generic)'] : []),
      ...(cfg.provider === 'twilio' && !cfg.twilioAuthToken ? ['TWILIO_AUTH_TOKEN'] : []),
      ...((cfg.provider === 'exotel' || cfg.provider === 'generic') && !cfg.webhookSecret
        ? ['IVR_WEBHOOK_SECRET']
        : []),
      ...(!cfg.officialPhoneNumber ? ['IVR_OFFICIAL_PHONE_NUMBER'] : []),
      ...(!cfg.supabaseUrl ? ['SUPABASE_URL or VITE_SUPABASE_URL'] : []),
      ...(!cfg.hasServiceRoleKey ? ['SUPABASE_SERVICE_ROLE_KEY'] : []),
    ],
  };
}

export function maskPhoneNumber(raw: string | null | undefined): string {
  if (!raw) return 'Hidden';
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 4) return '****';
  const tail = digits.slice(-4);
  if (raw.trim().startsWith('+')) {
    return `+•• ••••••${tail}`;
  }
  return `••••••${tail}`;
}

export function normalizeIndianPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  return null;
}
