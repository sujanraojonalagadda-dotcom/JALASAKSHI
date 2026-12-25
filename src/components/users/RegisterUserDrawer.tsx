import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Loader2, MailCheck, ShieldAlert, X } from 'lucide-react';
import type { Language } from '../../types/app';
import type {
  DbUserRole,
  VillageRow,
  WardRow,
} from '../../types/database';
import { provisionUserSecurely } from '../../services/userManagementService';

interface RegisterUserDrawerProps {
  open: boolean;
  language: Language;
  isGlobalAdmin: boolean;
  callerVillageId: string | null;
  serverProvisioningConfigured: boolean;
  villages: VillageRow[];
  wards: WardRow[];
  lockedRole?: DbUserRole;
  titleOverride?: string;
  subtitleOverride?: string;
  onClose: () => void;
  onRegistered: () => Promise<void>;
}

export function RegisterUserDrawer({
  open,
  language,
  isGlobalAdmin,
  callerVillageId,
  serverProvisioningConfigured,
  villages,
  wards,
  lockedRole,
  titleOverride,
  subtitleOverride,
  onClose,
  onRegistered,
}: RegisterUserDrawerProps) {
  const te = language === 'te';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [role, setRole] = useState<DbUserRole>(lockedRole ?? 'FIELD_WORKER');
  const [globalScope, setGlobalScope] = useState(false);
  const [villageId, setVillageId] = useState('');
  const [wardId, setWardId] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSuccessMsg(null);
    setFullName('');
    setEmail('');
    setMobileNumber('');
    setRole(lockedRole ?? 'FIELD_WORKER');
    setGlobalScope(false);
    setVillageId(isGlobalAdmin ? villages[0]?.id ?? '' : callerVillageId ?? '');
    setWardId('');
    setAdminRemarks('');
  }, [open, isGlobalAdmin, callerVillageId, villages, lockedRole]);

  if (!open) return null;

  const availableRoles: Array<{ value: DbUserRole; label: string }> = [
    { value: 'FIELD_WORKER', label: te ? 'ఫీల్డ్ వర్కర్' : 'Field Worker' },
    { value: 'VILLAGE_VOLUNTEER', label: te ? 'గ్రామ వాలంటీర్' : 'Village Volunteer' },
    { value: 'CITIZEN', label: te ? 'పౌరుడు / నివాసి' : 'Citizen' },
    ...(isGlobalAdmin
      ? [{ value: 'ADMINISTRATOR' as DbUserRole, label: te ? 'అడ్మినిస్ట్రేటర్' : 'Administrator' }]
      : []),
  ];

  const scopedVillages = isGlobalAdmin
    ? villages
    : villages.filter((v) => v.id === callerVillageId);
  const availableWards = wards.filter((w) => w.village_id === villageId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    const res = await provisionUserSecurely({
      fullName,
      email,
      mobileNumber: mobileNumber.trim() || null,
      role,
      villageId: role === 'ADMINISTRATOR' && globalScope ? null : villageId || null,
      wardId: role === 'ADMINISTRATOR' && globalScope ? null : wardId || null,
      globalScope: role === 'ADMINISTRATOR' && globalScope,
      adminRemarks: adminRemarks.trim() || null,
    });
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    setSuccessMsg(
      te
        ? 'సురక్షిత ఆహ్వాన ఇమెయిల్ పంపబడింది. వినియోగదారు ఖాతా PENDING స్థితిలో సృష్టించబడింది.'
        : 'Secure invitation email sent via Supabase Auth. Account created with status PENDING.'
    );
    await onRegistered();
  };

  return (
    <div className="fixed inset-0 z-[1200] flex justify-end bg-forest-dark/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col border-l border-border-soft bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border-soft px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-bold text-forest-dark">
              {titleOverride ?? (te ? 'కొత్త వినియోగదారు నమోదు' : 'Register New User')}
            </h3>
            <p className="text-xs text-ink-secondary">
              {subtitleOverride ??
                (te
                  ? 'సురక్షిత సర్వర్ ఆహ్వానం ద్వారా ఖాతా సృష్టించబడుతుంది.'
                  : 'Provisions account via trusted server invitation (no plaintext passwords).')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-sage-pale hover:text-forest-dark"
            aria-label={te ? 'మూసివేయి' : 'Close'}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {!serverProvisioningConfigured && (
            <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs text-ink">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <span>
                {te
                  ? 'సర్వర్‌లో SUPABASE_SERVICE_ROLE_KEY కాన్ఫిగర్ చేయలేదు లేదా Edge Function డిప్లాయ్ చేయలేదు. భద్రతా కారణాల వల్ల బ్రౌజర్ signUp() ఉపయోగించబడదు.'
                  : 'Server-side provisioning is not configured yet (set SUPABASE_SERVICE_ROLE_KEY on the backend or deploy supabase/functions/admin-provision-user). Browser signUp() is intentionally disabled for security.'}
              </span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-xs text-error">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {te ? 'పూర్తి పేరు' : 'Full Name'} *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {te ? 'ఇమెయిల్ చిరునామా' : 'Email Address'} *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
            />
            <p className="mt-1 text-[11px] text-ink-muted">
              {te
                ? 'ఖాతా యాక్టివేషన్ మరియు పాస్‌వర్డ్ సెటప్ కోసం సురక్షిత ఇమెయిల్ లింక్ పంపబడుతుంది.'
                : 'Supabase Auth sends a secure invitation link to set their own password.'}
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {te ? 'మొబైల్ నంబర్ (ఐచ్ఛికం)' : 'Mobile Number (Optional)'}
            </label>
            <input
              type="tel"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              placeholder="10-digit mobile number"
              className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {te ? 'పాత్ర (Role)' : 'Role'} *
            </label>
            <select
              value={role}
              disabled={Boolean(lockedRole)}
              onChange={(e) => {
                const next = e.target.value as DbUserRole;
                setRole(next);
                if (next !== 'ADMINISTRATOR') setGlobalScope(false);
              }}
              className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:cursor-not-allowed disabled:opacity-70"
            >
              {availableRoles.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {role === 'ADMINISTRATOR' && isGlobalAdmin && (
            <label className="flex items-start gap-2 rounded-lg border border-border-soft bg-sage-pale/50 p-3 text-xs text-forest-dark">
              <input
                type="checkbox"
                checked={globalScope}
                onChange={(e) => setGlobalScope(e.target.checked)}
                className="mt-0.5 rounded border-border-soft text-forest focus:ring-forest"
              />
              <span>
                <span className="font-semibold">
                  {te ? 'గ్లోబల్ అడ్మినిస్ట్రేటర్ పరిధి' : 'Grant global administrative scope'}
                </span>
                <span className="block text-[11px] text-ink-secondary">
                  {te
                    ? 'అన్ని గ్రామాలు, పంచాయతీలు మరియు అడ్మిన్ ఖాతాలను నిర్వహించే అధికారం.'
                    : 'Allows managing all villages, Gram Panchayats, and administrator accounts.'}
                </span>
              </span>
            </label>
          )}

          {!(role === 'ADMINISTRATOR' && globalScope) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  {te ? 'గ్రామం' : 'Village'} *
                </label>
                <select
                  required
                  value={villageId}
                  disabled={!isGlobalAdmin}
                  onChange={(e) => {
                    setVillageId(e.target.value);
                    setWardId('');
                  }}
                  className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-70"
                >
                  <option value="">{te ? 'గ్రామం ఎంచుకోండి' : 'Select village'}</option>
                  {scopedVillages.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.village_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  {te ? 'వార్డు (ఐచ్ఛికం)' : 'Ward (Optional)'}
                </label>
                <select
                  value={wardId}
                  onChange={(e) => setWardId(e.target.value)}
                  className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
                >
                  <option value="">{te ? 'వార్డు లేదు' : 'Not assigned'}</option>
                  {availableWards.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.ward_name ? `${w.ward_number} — ${w.ward_name}` : w.ward_number}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {te ? 'అడ్మినిస్ట్రేటివ్ గమనికలు (ఐచ్ఛికం)' : 'Administrative Remarks (Optional)'}
            </label>
            <textarea
              rows={2}
              value={adminRemarks}
              onChange={(e) => setAdminRemarks(e.target.value)}
              className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border-soft pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border-soft px-4 py-2 text-sm font-medium text-ink-secondary hover:bg-canvas"
            >
              {te ? 'మూసివేయి' : 'Close'}
            </button>
            <button
              type="submit"
              disabled={submitting || !serverProvisioningConfigured}
              className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-ink-white transition hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {te ? 'సురక్షిత ఆహ్వానం పంపు' : 'Send Secure Invite'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
