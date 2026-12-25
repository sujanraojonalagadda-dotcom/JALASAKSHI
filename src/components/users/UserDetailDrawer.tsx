import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  History,
  KeyRound,
  Loader2,
  Shield,
  X,
} from 'lucide-react';
import type { Language } from '../../types/app';
import type {
  AccountStatus,
  DbUserRole,
  GramPanchayatRow,
  ProfileRow,
  VillageRow,
  WardRow,
} from '../../types/database';
import {
  fetchUserProfileHistory,
  sendUserPasswordReset,
  updateUserAccountStatus,
  updateUserAssignment,
  type UserProfileHistory,
} from '../../services/userManagementService';

interface UserDetailDrawerProps {
  user: ProfileRow | null;
  language: Language;
  isGlobalAdmin: boolean;
  callerUserId: string;
  callerVillageId: string | null;
  migrationPending: boolean;
  villages: VillageRow[];
  gramPanchayats: GramPanchayatRow[];
  wards: WardRow[];
  onClose: () => void;
  onUpdated: () => Promise<void>;
}

const STATUS_BADGE: Record<AccountStatus, string> = {
  ACTIVE: 'bg-success/15 text-success',
  PENDING: 'bg-warning/15 text-warning',
  SUSPENDED: 'bg-error/15 text-error',
  INACTIVE: 'bg-pending/20 text-ink-secondary',
};

export function UserDetailDrawer({
  user,
  language,
  isGlobalAdmin,
  callerUserId,
  callerVillageId,
  migrationPending,
  villages,
  gramPanchayats,
  wards,
  onClose,
  onUpdated,
}: UserDetailDrawerProps) {
  const te = language === 'te';

  const [history, setHistory] = useState<UserProfileHistory | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [editRole, setEditRole] = useState<DbUserRole>('CITIZEN');
  const [editVillageId, setEditVillageId] = useState('');
  const [editWardId, setEditWardId] = useState('');
  const [editRemarks, setEditRemarks] = useState('');
  const [savingAssignment, setSavingAssignment] = useState(false);

  const [pendingStatusAction, setPendingStatusAction] = useState<AccountStatus | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  const [resetSending, setResetSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    setFeedback(null);
    setPendingStatusAction(null);
    setStatusReason('');
    setEditRole(user.role);
    setEditVillageId(user.village_id ?? '');
    setEditWardId(user.ward_id ?? '');
    setEditRemarks(user.admin_remarks ?? '');

    setLoadingHistory(true);
    void fetchUserProfileHistory(user.id).then((res) => {
      setHistory(res.data ?? null);
      setLoadingHistory(false);
    });
  }, [user]);

  if (!user) return null;

  const isTargetAdmin = user.role === 'ADMINISTRATOR';
  const canManageTarget =
    isGlobalAdmin || (!isTargetAdmin && user.village_id === callerVillageId);
  const isSelf = user.id === callerUserId;

  const village = user.village_id ? villages.find((v) => v.id === user.village_id) : null;
  const gp = village?.gram_panchayat_id
    ? gramPanchayats.find((g) => g.id === village.gram_panchayat_id)
    : null;
  const ward = user.ward_id ? wards.find((w) => w.id === user.ward_id) : null;

  const assignableVillages = isGlobalAdmin
    ? villages
    : villages.filter((v) => v.id === callerVillageId);
  const assignableWards = wards.filter((w) => w.village_id === editVillageId);

  const formatDate = (iso?: string | null) => {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat(te ? 'te-IN' : 'en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const handleSaveAssignment = async () => {
    setFeedback(null);
    setSavingAssignment(true);
    const res = await updateUserAssignment({
      userId: user.id,
      role: editRole,
      villageId: editRole === 'ADMINISTRATOR' && !editVillageId ? null : editVillageId || null,
      wardId: editWardId || null,
      adminRemarks: editRemarks || null,
      migrationPending,
    });
    setSavingAssignment(false);
    if (res.error) {
      setFeedback({ type: 'err', msg: res.error });
      return;
    }
    setFeedback({
      type: 'ok',
      msg: te ? 'పాత్ర మరియు భౌగోళిక కేటాయింపు అప్‌డేట్ అయింది.' : 'Role and geographical assignment updated.',
    });
    await onUpdated();
  };

  const handleConfirmStatusChange = async (targetStatus: AccountStatus) => {
    if (
      (targetStatus === 'SUSPENDED' || targetStatus === 'INACTIVE') &&
      statusReason.trim().length < 3
    ) {
      setFeedback({
        type: 'err',
        msg: te
          ? 'సస్పెండ్ లేదా డియాక్టివేట్ చేయడానికి కనీసం 3 అక్షరాల కారణం తప్పనిసరి.'
          : 'A reason (at least 3 characters) is required to suspend or deactivate an account.',
      });
      return;
    }

    setFeedback(null);
    setSavingStatus(true);
    const res = await updateUserAccountStatus({
      userId: user.id,
      status: targetStatus,
      reason: statusReason.trim() || undefined,
      migrationPending,
    });
    setSavingStatus(false);

    if (res.error) {
      setFeedback({ type: 'err', msg: res.error });
      return;
    }
    setPendingStatusAction(null);
    setStatusReason('');
    setFeedback({
      type: 'ok',
      msg: te
        ? `ఖాతా స్థితి ${targetStatus}కి మార్చబడింది.`
        : `Account status changed to ${targetStatus}.`,
    });
    await onUpdated();
  };

  const handlePasswordReset = async () => {
    setFeedback(null);
    setResetSending(true);
    const res = await sendUserPasswordReset(user.id);
    setResetSending(false);
    if (res.error) {
      setFeedback({ type: 'err', msg: res.error });
    } else {
      setFeedback({
        type: 'ok',
        msg: te
          ? 'సురక్షిత పాస్‌వర్డ్ రికవరీ ఇమెయిల్ పంపబడింది.'
          : res.data || 'Password recovery email sent.',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-[1200] flex justify-end bg-forest-dark/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-xl flex-col border-l border-border-soft bg-surface shadow-xl">
        <div className="flex items-start justify-between border-b border-border-soft px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-bold text-forest-dark">
              {user.full_name}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md bg-sage-pale px-2 py-0.5 font-semibold text-forest-dark">
                {user.role.replaceAll('_', ' ')}
              </span>
              <span className={`rounded-md px-2 py-0.5 font-semibold ${STATUS_BADGE[user.account_status]}`}>
                {user.account_status}
              </span>
              {user.role === 'ADMINISTRATOR' && user.village_id === null && (
                <span className="rounded-md bg-forest/10 px-2 py-0.5 font-semibold text-forest">
                  {te ? 'గ్లోబల్ పరిధి' : 'Global Scope'}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-sage-pale"
            aria-label={te ? 'మూసివేయి' : 'Close'}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {feedback && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs ${
                feedback.type === 'ok'
                  ? 'border-success/30 bg-success/10 text-success'
                  : 'border-error/30 bg-error/10 text-error'
              }`}
            >
              {feedback.msg}
            </div>
          )}

          {/* Profile Info */}
          <section className="rounded-xl border border-border-soft bg-canvas p-4">
            <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-forest-dark">
              {te ? 'వ్యక్తిగత & భౌగోళిక వివరాలు' : 'Personal & Geographical Info'}
            </h4>
            <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-ink-secondary">{te ? 'ఇమెయిల్' : 'Email'}</dt>
                <dd className="font-medium text-ink">{user.email ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-ink-secondary">{te ? 'మొబైల్' : 'Mobile'}</dt>
                <dd className="font-medium text-ink">{user.mobile_number ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-ink-secondary">{te ? 'గ్రామం' : 'Village'}</dt>
                <dd className="font-medium text-ink">
                  {village?.village_name ??
                    (user.role === 'ADMINISTRATOR' && user.village_id === null
                      ? te
                        ? 'అన్ని గ్రామాలు (గ్లోబల్)'
                        : 'All Villages (Global)'
                      : '—')}
                </dd>
              </div>
              <div>
                <dt className="text-ink-secondary">{te ? 'గ్రామ పంచాయతీ' : 'Gram Panchayat'}</dt>
                <dd className="font-medium text-ink">
                  {gp?.panchayat_name ?? (te ? 'కేటాయించబడలేదు' : 'Pending Assignment')}
                </dd>
              </div>
              <div>
                <dt className="text-ink-secondary">{te ? 'వార్డు' : 'Ward'}</dt>
                <dd className="font-medium text-ink">
                  {ward ? `${ward.ward_number}${ward.ward_name ? ` — ${ward.ward_name}` : ''}` : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-ink-secondary">{te ? 'నమోదు తేదీ' : 'Registered'}</dt>
                <dd className="font-medium text-ink tabular-nums">{formatDate(user.created_at)}</dd>
              </div>
              <div>
                <dt className="text-ink-secondary">{te ? 'చివరి లాగిన్' : 'Last Sign-In'}</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {loadingHistory
                    ? '...'
                    : history?.lastSignInAvailable
                      ? formatDate(history.lastSignInAt)
                      : te
                        ? 'అందుబాటులో లేదు'
                        : 'Unavailable (requires server key)'}
                </dd>
              </div>
              {user.last_status_reason && (
                <div className="sm:col-span-2">
                  <dt className="text-ink-secondary">{te ? 'చివరి స్థితి కారణం' : 'Last Status Reason'}</dt>
                  <dd className="font-medium text-ink">{user.last_status_reason}</dd>
                </div>
              )}
            </dl>
          </section>

          {/* Status Management */}
          {canManageTarget && !isSelf && (
            <section className="rounded-xl border border-border-soft bg-surface p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-forest-dark">
                  {te ? 'ఖాతా స్థితి నిర్వహణ' : 'Account Lifecycle Actions'}
                </h4>
                {user.email && (
                  <button
                    type="button"
                    disabled={resetSending}
                    onClick={() => void handlePasswordReset()}
                    className="inline-flex items-center gap-1 rounded-md border border-border-soft bg-canvas px-2.5 py-1 text-[11px] font-semibold text-forest hover:bg-sage-pale disabled:opacity-50"
                  >
                    {resetSending ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <KeyRound className="h-3 w-3" />
                    )}
                    {te ? 'పాస్‌వర్డ్ రీసెట్ లింక్' : 'Send Password Reset'}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {user.account_status === 'PENDING' && (
                  <button
                    type="button"
                    disabled={savingStatus}
                    onClick={() => void handleConfirmStatusChange('ACTIVE')}
                    className="inline-flex items-center gap-1 rounded-lg bg-success px-3 py-1.5 text-xs font-semibold text-ink-white hover:bg-success/90"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {te ? 'ఆమోదించు & యాక్టివేట్' : 'Approve & Activate'}
                  </button>
                )}
                {(user.account_status === 'SUSPENDED' || user.account_status === 'INACTIVE') && (
                  <button
                    type="button"
                    disabled={savingStatus}
                    onClick={() => void handleConfirmStatusChange('ACTIVE')}
                    className="inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-ink-white hover:bg-forest-dark"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {te ? 'పునఃప్రారంభించు' : 'Reactivate'}
                  </button>
                )}
                {user.account_status !== 'SUSPENDED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingStatusAction('SUSPENDED');
                      setStatusReason('');
                    }}
                    className="rounded-lg border border-error/30 bg-error/10 px-3 py-1.5 text-xs font-semibold text-error hover:bg-error/20"
                  >
                    {te ? 'సస్పెండ్ చేయి' : 'Suspend Account'}
                  </button>
                )}
                {user.account_status !== 'INACTIVE' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingStatusAction('INACTIVE');
                      setStatusReason('');
                    }}
                    className="rounded-lg border border-border-soft bg-canvas px-3 py-1.5 text-xs font-semibold text-ink-secondary hover:bg-soft-grey"
                  >
                    {te ? 'డియాక్టివేట్ చేయి' : 'Deactivate'}
                  </button>
                )}
              </div>

              {pendingStatusAction && (
                <div className="mt-3 space-y-2 rounded-lg border border-warning/40 bg-warning/10 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <AlertTriangle className="h-4 w-4 text-warning" />
                    {pendingStatusAction === 'SUSPENDED'
                      ? te
                        ? 'ఖాతా సస్పెండ్ చేయడానికి కారణం తప్పనిసరి'
                        : 'Confirm suspension — reason required'
                      : te
                        ? 'ఖాతా డియాక్టివేట్ చేయడానికి కారణం తప్పనిసరి'
                        : 'Confirm deactivation — reason required'}
                  </div>
                  <textarea
                    rows={2}
                    value={statusReason}
                    onChange={(e) => setStatusReason(e.target.value)}
                    placeholder={te ? 'కారణాన్ని నమోదు చేయండి...' : 'Enter administrative reason...'}
                    className="w-full rounded-md border border-border-soft bg-surface px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingStatusAction(null);
                        setStatusReason('');
                      }}
                      className="rounded-md border border-border-soft bg-surface px-2.5 py-1 text-xs text-ink-secondary"
                    >
                      {te ? 'రద్దు' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      disabled={savingStatus}
                      onClick={() => void handleConfirmStatusChange(pendingStatusAction)}
                      className="inline-flex items-center gap-1 rounded-md bg-error px-3 py-1 text-xs font-semibold text-ink-white disabled:opacity-60"
                    >
                      {savingStatus && <Loader2 className="h-3 w-3 animate-spin" />}
                      {te ? 'నిర్ధారించు' : 'Confirm'}
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Role & Geography Assignment */}
          {canManageTarget && (
            <section className="rounded-xl border border-border-soft bg-surface p-4">
              <h4 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-forest-dark">
                <Shield className="h-3.5 w-3.5 text-forest" />
                {te ? 'పాత్ర & భౌగోళిక కేటాయింపు' : 'Role & Geographic Assignment'}
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                    {te ? 'పాత్ర' : 'Role'}
                  </label>
                  <select
                    value={editRole}
                    disabled={!isGlobalAdmin || isSelf}
                    onChange={(e) => setEditRole(e.target.value as DbUserRole)}
                    className="w-full rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest disabled:opacity-65"
                  >
                    <option value="CITIZEN">Citizen</option>
                    <option value="VILLAGE_VOLUNTEER">Village Volunteer</option>
                    <option value="FIELD_WORKER">Field Worker</option>
                    {isGlobalAdmin && <option value="ADMINISTRATOR">Administrator</option>}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                    {te ? 'గ్రామం' : 'Village'}
                  </label>
                  <select
                    value={editVillageId}
                    disabled={!isGlobalAdmin}
                    onChange={(e) => {
                      setEditVillageId(e.target.value);
                      setEditWardId('');
                    }}
                    className="w-full rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest disabled:opacity-65"
                  >
                    {isGlobalAdmin && editRole === 'ADMINISTRATOR' && (
                      <option value="">{te ? 'గ్లోబల్ (అన్ని గ్రామాలు)' : 'Global (All Villages)'}</option>
                    )}
                    {!isGlobalAdmin && !editVillageId && (
                      <option value="">—</option>
                    )}
                    {assignableVillages.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.village_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                    {te ? 'వార్డు' : 'Ward'}
                  </label>
                  <select
                    value={editWardId}
                    disabled={migrationPending}
                    onChange={(e) => setEditWardId(e.target.value)}
                    className="w-full rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest disabled:opacity-65"
                  >
                    <option value="">{te ? 'వార్డు లేదు' : 'Not assigned'}</option>
                    {assignableWards.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.ward_name ? `${w.ward_number} — ${w.ward_name}` : w.ward_number}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                    {te ? 'అడ్మినిస్ట్రేటివ్ గమనికలు' : 'Administrative Remarks'}
                  </label>
                  <textarea
                    rows={2}
                    disabled={migrationPending}
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                    className="w-full rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest disabled:opacity-65"
                  />
                </div>
              </div>
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  disabled={savingAssignment}
                  onClick={() => void handleSaveAssignment()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-3.5 py-1.5 text-xs font-semibold text-ink-white hover:bg-forest-dark disabled:opacity-60"
                >
                  {savingAssignment && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {te ? 'కేటాయింపు సేవ్ చేయండి' : 'Save Assignment'}
                </button>
              </div>
            </section>
          )}

          {/* History */}
          <section className="space-y-3 rounded-xl border border-border-soft bg-surface p-4">
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-forest-dark">
              <History className="h-3.5 w-3.5 text-forest" />
              {te ? 'చరిత్ర & ఆడిట్ కార్యాచరణ' : 'Account History & Audit Logs'}
            </h4>
            {loadingHistory ? (
              <div className="flex items-center gap-2 py-4 text-xs text-ink-secondary">
                <Loader2 className="h-4 w-4 animate-spin text-forest" />
                {te ? 'చరిత్ర లోడ్ అవుతోంది...' : 'Loading account history...'}
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div>
                  <span className="font-semibold text-ink">
                    {te ? 'ఫిర్యాదులు' : 'Complaints'} ({history?.complaints.length ?? 0})
                  </span>
                  {history && history.complaints.length > 0 ? (
                    <ul className="mt-1 space-y-1">
                      {history.complaints.slice(0, 5).map((c) => (
                        <li key={c.id} className="flex justify-between rounded bg-canvas px-2.5 py-1.5">
                          <span className="font-mono text-forest">{c.complaint_number}</span>
                          <span className="text-ink-secondary">{c.status}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-0.5 text-[11px] text-ink-muted">—</p>
                  )}
                </div>

                {user.role === 'FIELD_WORKER' && (
                  <div>
                    <span className="font-semibold text-ink">
                      {te ? 'పని కేటాయింపులు' : 'Worker Assignments'} ({history?.assignments.length ?? 0})
                    </span>
                    {history && history.assignments.length > 0 ? (
                      <ul className="mt-1 space-y-1">
                        {history.assignments.slice(0, 5).map((a) => (
                          <li key={a.id} className="flex justify-between rounded bg-canvas px-2.5 py-1.5">
                            <span>{a.assignment_status}</span>
                            <span className="text-ink-muted tabular-nums">{formatDate(a.assigned_at)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-0.5 text-[11px] text-ink-muted">—</p>
                    )}
                  </div>
                )}

                {user.role === 'VILLAGE_VOLUNTEER' && (
                  <div>
                    <span className="font-semibold text-ink">
                      {te ? 'సహాయ ఫిర్యాదులు' : 'Volunteer Assistance'} ({history?.volunteerReports.length ?? 0})
                    </span>
                    {history && history.volunteerReports.length > 0 ? (
                      <ul className="mt-1 space-y-1">
                        {history.volunteerReports.slice(0, 5).map((v) => (
                          <li key={v.id} className="flex justify-between rounded bg-canvas px-2.5 py-1.5">
                            <span>{v.assistance_type}</span>
                            <span className="text-ink-muted tabular-nums">{formatDate(v.created_at)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-0.5 text-[11px] text-ink-muted">—</p>
                    )}
                  </div>
                )}

                <div>
                  <span className="font-semibold text-ink">
                    {te ? 'ఇటీవలి ఆడిట్ ఈవెంట్లు' : 'Recent Audit Activity'} ({history?.auditLogs.length ?? 0})
                  </span>
                  {history && history.auditLogs.length > 0 ? (
                    <ul className="mt-1 max-h-48 space-y-1 overflow-y-auto">
                      {history.auditLogs.map((log) => (
                        <li key={log.id} className="rounded bg-canvas px-2.5 py-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] font-semibold text-forest">
                              {log.action}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[10px] text-ink-muted tabular-nums">
                              <Clock className="h-2.5 w-2.5" />
                              {formatDate(log.created_at)}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {te ? 'ఆడిట్ రికార్డులు ఇంకా లేవు.' : 'No recorded audit events yet.'}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
