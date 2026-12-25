import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { Language } from '../../types/app';
import type {
  AccountStatus,
  DistrictRow,
  GramPanchayatRow,
  MandalRow,
  ProfileRow,
  StateRow,
  VillageRow,
  VolunteerAssistanceRow,
  VolunteerAvailabilityStatus,
  VolunteerWardAssignmentRow,
  WardRow,
} from '../../types/database';
import { updateUserAccountStatus } from '../../services/userManagementService';
import {
  assignVolunteerToWard,
  fetchVolunteerDetailExtras,
  removeVolunteerWardAssignment,
  updateVolunteerAvailability,
  type AssistedComplaintLite,
  type VolunteerDetailExtras,
} from '../../services/volunteerAdminService';

interface VolunteerDetailDrawerProps {
  volunteer: ProfileRow | null;
  language: Language;
  migrationPending: boolean;
  states: StateRow[];
  districts: DistrictRow[];
  mandals: MandalRow[];
  gramPanchayats: GramPanchayatRow[];
  villages: VillageRow[];
  wards: WardRow[];
  wardAssignments: VolunteerWardAssignmentRow[];
  assistanceRows: VolunteerAssistanceRow[];
  complaintsById: Record<string, AssistedComplaintLite>;
  onClose: () => void;
  onUpdated: () => Promise<void>;
}

const AVAILABILITY_OPTIONS: VolunteerAvailabilityStatus[] = [
  'AVAILABLE',
  'BUSY',
  'UNAVAILABLE',
  'ON_LEAVE',
];

const ACCOUNT_BADGE: Record<AccountStatus, string> = {
  ACTIVE: 'bg-success/15 text-success',
  PENDING: 'bg-warning/15 text-warning',
  SUSPENDED: 'bg-error/15 text-error',
  INACTIVE: 'bg-pending/20 text-ink-secondary',
};

const AVAIL_BADGE: Record<VolunteerAvailabilityStatus, string> = {
  AVAILABLE: 'bg-success/15 text-success',
  BUSY: 'bg-warning/15 text-warning',
  UNAVAILABLE: 'bg-error/15 text-error',
  ON_LEAVE: 'bg-info/15 text-info',
};

export function VolunteerDetailDrawer({
  volunteer,
  language,
  migrationPending,
  states,
  districts,
  mandals,
  gramPanchayats,
  villages,
  wards,
  wardAssignments,
  assistanceRows,
  complaintsById,
  onClose,
  onUpdated,
}: VolunteerDetailDrawerProps) {
  const te = language === 'te';

  const [extras, setExtras] = useState<VolunteerDetailExtras | null>(null);
  const [loadingExtras, setLoadingExtras] = useState(false);

  const [availStatus, setAvailStatus] = useState<VolunteerAvailabilityStatus>('AVAILABLE');
  const [availReason, setAvailReason] = useState('');
  const [savingAvail, setSavingAvail] = useState(false);

  const [selectedWardToAdd, setSelectedWardToAdd] = useState('');
  const [assigningWard, setAssigningWard] = useState(false);

  const [pendingAccountAction, setPendingAccountAction] = useState<AccountStatus | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    if (!volunteer) return;
    setFeedback(null);
    setPendingAccountAction(null);
    setStatusReason('');
    setSelectedWardToAdd('');
    setAvailStatus(volunteer.availability_status ?? 'AVAILABLE');
    setAvailReason(volunteer.availability_reason ?? '');

    setLoadingExtras(true);
    void fetchVolunteerDetailExtras(volunteer.id).then((res) => {
      setExtras(res.data ?? null);
      setLoadingExtras(false);
    });
  }, [volunteer]);

  if (!volunteer) return null;

  const village = volunteer.village_id
    ? villages.find((v) => v.id === volunteer.village_id)
    : undefined;
  const gp = village?.gram_panchayat_id
    ? gramPanchayats.find((g) => g.id === village.gram_panchayat_id)
    : undefined;
  const mandal = village?.mandal_id
    ? mandals.find((m) => m.id === village.mandal_id)
    : undefined;
  const district = mandal
    ? districts.find((d) => d.id === mandal.district_id)
    : undefined;
  const state = district
    ? states.find((s) => s.id === district.state_id)
    : undefined;

  const myWardAssignments = wardAssignments.filter(
    (a) => a.volunteer_id === volunteer.id
  );
  const assignedWardIds = new Set(myWardAssignments.map((a) => a.ward_id));
  const villageWards = volunteer.village_id
    ? wards.filter((w) => w.village_id === volunteer.village_id)
    : [];
  const unassignedWards = villageWards.filter((w) => !assignedWardIds.has(w.id));

  const myAssistance = assistanceRows.filter(
    (a) => a.volunteer_id === volunteer.id
  );
  const linkedComplaints = myAssistance
    .map((a) => complaintsById[a.complaint_id])
    .filter((c): c is AssistedComplaintLite => Boolean(c));

  const pendingCount = linkedComplaints.filter((c) =>
    ['Submitted', 'Pending Verification', 'Clarification Required'].includes(c.status)
  ).length;
  const verifiedCount = linkedComplaints.filter((c) =>
    [
      'Verified',
      'Assigned',
      'Accepted',
      'Inspection Started',
      'Repair In Progress',
      'Waiting for Materials',
      'Completion Submitted',
    ].includes(c.status)
  ).length;
  const resolvedCount = linkedComplaints.filter((c) => c.status === 'Resolved').length;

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

  const handleSaveAvailability = async () => {
    setFeedback(null);
    setSavingAvail(true);
    const res = await updateVolunteerAvailability({
      volunteerId: volunteer.id,
      status: availStatus,
      reason: availReason,
    });
    setSavingAvail(false);
    if (res.error) {
      setFeedback({ type: 'err', msg: res.error });
      return;
    }
    setFeedback({
      type: 'ok',
      msg: te ? 'లభ్యత స్థితి అప్‌డేట్ అయింది.' : 'Availability status updated.',
    });
    await onUpdated();
  };

  const handleAssignWard = async () => {
    if (!selectedWardToAdd || !volunteer.village_id) return;
    setFeedback(null);
    setAssigningWard(true);
    const res = await assignVolunteerToWard({
      volunteerId: volunteer.id,
      villageId: volunteer.village_id,
      wardId: selectedWardToAdd,
    });
    setAssigningWard(false);
    if (res.error) {
      setFeedback({ type: 'err', msg: res.error });
      return;
    }
    setSelectedWardToAdd('');
    setFeedback({
      type: 'ok',
      msg: te ? 'వార్డు కేటాయింపు జోడించబడింది.' : 'Ward assigned to volunteer.',
    });
    await onUpdated();
  };

  const handleRemoveWard = async (assignmentId: string) => {
    setFeedback(null);
    const res = await removeVolunteerWardAssignment(assignmentId);
    if (res.error) {
      setFeedback({ type: 'err', msg: res.error });
      return;
    }
    await onUpdated();
  };

  const handleAccountStatus = async (status: AccountStatus) => {
    if ((status === 'SUSPENDED' || status === 'INACTIVE') && statusReason.trim().length < 3) {
      setFeedback({
        type: 'err',
        msg: te
          ? 'సస్పెండ్ లేదా డియాక్టివేట్ చేయడానికి కనీసం 3 అక్షరాల కారణం అవసరం.'
          : 'A reason (at least 3 characters) is required.',
      });
      return;
    }
    setFeedback(null);
    setSavingStatus(true);
    const res = await updateUserAccountStatus({
      userId: volunteer.id,
      status,
      reason: statusReason.trim() || undefined,
      migrationPending,
    });
    setSavingStatus(false);
    if (res.error) {
      setFeedback({ type: 'err', msg: res.error });
      return;
    }
    setPendingAccountAction(null);
    setStatusReason('');
    setFeedback({
      type: 'ok',
      msg: te ? `ఖాతా స్థితి ${status}కి మార్చబడింది.` : `Account status updated to ${status}.`,
    });
    await onUpdated();
  };

  return (
    <div className="fixed inset-0 z-[1200] flex justify-end bg-forest-dark/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-border-soft bg-surface shadow-xl">
        <div className="flex items-start justify-between border-b border-border-soft px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-bold text-forest-dark">
              {volunteer.full_name}
            </h3>
            <div className="mt-1 flex flex-wrap gap-2 text-[11px]">
              <span className={`rounded-md px-2 py-0.5 font-semibold ${ACCOUNT_BADGE[volunteer.account_status]}`}>
                {volunteer.account_status}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 font-semibold ${
                  AVAIL_BADGE[volunteer.availability_status ?? 'AVAILABLE']
                }`}
              >
                {volunteer.availability_status ?? 'AVAILABLE'}
              </span>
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

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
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

          {/* Personal & Assignment Info */}
          <section className="grid grid-cols-1 gap-4 rounded-xl border border-border-soft bg-canvas p-4 sm:grid-cols-2">
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-forest-dark">
                {te ? 'వ్యక్తిగత వివరాలు' : 'Personal Information'}
              </h4>
              <dl className="space-y-1 text-xs">
                <div><dt className="inline text-ink-secondary">{te ? 'మొబైల్: ' : 'Mobile: '}</dt><dd className="inline font-medium text-ink">{volunteer.mobile_number ?? '—'}</dd></div>
                <div><dt className="inline text-ink-secondary">{te ? 'ఇమెయిల్: ' : 'Email: '}</dt><dd className="inline font-medium text-ink">{volunteer.email ?? '—'}</dd></div>
                <div><dt className="inline text-ink-secondary">{te ? 'చిరునామా: ' : 'Address: '}</dt><dd className="inline font-medium text-ink">{volunteer.address ?? '—'}</dd></div>
                <div><dt className="inline text-ink-secondary">{te ? 'నమోదు: ' : 'Registered: '}</dt><dd className="inline font-medium text-ink tabular-nums">{formatDate(volunteer.created_at)}</dd></div>
              </dl>
            </div>
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-forest-dark">
                {te ? 'భౌగోళిక కేటాయింపు' : 'Assignment Hierarchy'}
              </h4>
              <dl className="space-y-1 text-xs">
                <div><dt className="inline text-ink-secondary">{te ? 'రాష్ట్రం: ' : 'State: '}</dt><dd className="inline font-medium text-ink">{state?.state_name ?? village?.state ?? '—'}</dd></div>
                <div><dt className="inline text-ink-secondary">{te ? 'జిల్లా: ' : 'District: '}</dt><dd className="inline font-medium text-ink">{district?.district_name ?? village?.district ?? '—'}</dd></div>
                <div><dt className="inline text-ink-secondary">{te ? 'మండలం: ' : 'Mandal: '}</dt><dd className="inline font-medium text-ink">{mandal?.mandal_name ?? village?.mandal ?? '—'}</dd></div>
                <div><dt className="inline text-ink-secondary">{te ? 'పంచాయతీ: ' : 'Gram Panchayat: '}</dt><dd className="inline font-medium text-ink">{gp?.panchayat_name ?? (te ? 'కేటాయించబడలేదు' : 'Pending')}</dd></div>
                <div><dt className="inline text-ink-secondary">{te ? 'గ్రామం: ' : 'Village: '}</dt><dd className="inline font-medium text-ink">{village?.village_name ?? '—'}</dd></div>
              </dl>
            </div>
          </section>

          {/* Activity Metrics */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: te ? 'సహాయ ఫిర్యాదులు' : 'Total Assisted', value: myAssistance.length },
              { label: te ? 'పెండింగ్' : 'Pending', value: pendingCount },
              { label: te ? 'ధృవీకరించబడినవి' : 'Verified / Active', value: verifiedCount },
              { label: te ? 'పరిష్కారమైనవి' : 'Resolved', value: resolvedCount },
            ].map((m) => (
              <div key={m.label} className="rounded-lg border border-border-soft bg-surface px-3 py-2.5">
                <p className="text-[10px] font-medium text-ink-secondary">{m.label}</p>
                <p className="mt-0.5 font-display text-lg font-bold text-forest-dark tabular-nums">{m.value}</p>
              </div>
            ))}
          </div>

          {/* Multi-ward Assignment */}
          <section className="rounded-xl border border-border-soft bg-surface p-4">
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-forest-dark">
              <MapPin className="h-3.5 w-3.5 text-forest" />
              {te ? 'వార్డు కేటాయింపులు' : 'Ward Assignments'}
            </h4>
            {myWardAssignments.length > 0 ? (
              <div className="mb-3 flex flex-wrap gap-2">
                {myWardAssignments.map((a) => {
                  const w = wards.find((x) => x.id === a.ward_id);
                  return (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border-soft bg-sage-pale px-2.5 py-1 text-xs font-medium text-forest-dark"
                    >
                      {w ? (w.ward_name ? `${w.ward_number} — ${w.ward_name}` : w.ward_number) : a.ward_id}
                      <button
                        type="button"
                        onClick={() => void handleRemoveWard(a.id)}
                        className="text-error hover:opacity-75"
                        aria-label="Remove ward"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="mb-3 text-xs text-ink-muted">
                {te ? 'ఈ వాలంటీర్‌కు ఇంకా వార్డు కేటాయించబడలేదు.' : 'No wards assigned yet.'}
              </p>
            )}

            {!migrationPending && unassignedWards.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <select
                  value={selectedWardToAdd}
                  onChange={(e) => setSelectedWardToAdd(e.target.value)}
                  className="flex-1 rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
                >
                  <option value="">{te ? 'వార్డు ఎంచుకోండి...' : 'Select ward to assign...'}</option>
                  {unassignedWards.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.ward_name ? `${w.ward_number} — ${w.ward_name}` : w.ward_number}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedWardToAdd || assigningWard}
                  onClick={() => void handleAssignWard()}
                  className="inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-ink-white disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {te ? 'జోడించు' : 'Assign Ward'}
                </button>
              </div>
            )}
          </section>

          {/* Availability Management */}
          <section className="rounded-xl border border-border-soft bg-surface p-4">
            <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-forest-dark">
              {te ? 'లభ్యత నిర్వహణ' : 'Availability Management'}
            </h4>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={availStatus}
                disabled={migrationPending}
                onChange={(e) => setAvailStatus(e.target.value as VolunteerAvailabilityStatus)}
                className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest disabled:opacity-60"
              >
                {AVAILABILITY_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input
                type="text"
                disabled={migrationPending}
                value={availReason}
                onChange={(e) => setAvailReason(e.target.value)}
                placeholder={te ? 'కారణం (ఐచ్ఛికం)' : 'Reason (optional)'}
                className="rounded-lg border border-border-soft bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest disabled:opacity-60 sm:col-span-2"
              />
            </div>
            <div className="mt-2.5 flex justify-end">
              <button
                type="button"
                disabled={migrationPending || savingAvail}
                onClick={() => void handleSaveAvailability()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-ink-white disabled:opacity-50"
              >
                {savingAvail && <Loader2 className="h-3 w-3 animate-spin" />}
                {te ? 'లభ్యత సేవ్ చేయి' : 'Update Availability'}
              </button>
            </div>
            {extras && extras.availabilityHistory.length > 0 && (
              <ul className="mt-3 space-y-1 border-t border-border-soft pt-2 text-[11px]">
                {extras.availabilityHistory.slice(0, 5).map((h) => (
                  <li key={h.id} className="flex justify-between text-ink-secondary">
                    <span>
                      {h.previous_status ?? '—'} → <strong className="text-ink">{h.new_status}</strong>
                      {h.reason ? ` (${h.reason})` : ''}
                    </span>
                    <span className="tabular-nums">{formatDate(h.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Account Status Controls */}
          <section className="rounded-xl border border-border-soft bg-surface p-4">
            <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-forest-dark">
              {te ? 'ఖాతా స్థితి చర్యలు' : 'Account Actions'}
            </h4>
            <div className="flex flex-wrap gap-2">
              {volunteer.account_status === 'PENDING' && (
                <button
                  type="button"
                  disabled={savingStatus}
                  onClick={() => void handleAccountStatus('ACTIVE')}
                  className="inline-flex items-center gap-1 rounded-lg bg-success px-3 py-1.5 text-xs font-semibold text-ink-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {te ? 'ఆమోదించు & యాక్టివేట్' : 'Approve & Activate'}
                </button>
              )}
              {(volunteer.account_status === 'SUSPENDED' || volunteer.account_status === 'INACTIVE') && (
                <button
                  type="button"
                  disabled={savingStatus}
                  onClick={() => void handleAccountStatus('ACTIVE')}
                  className="rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-ink-white"
                >
                  {te ? 'పునఃప్రారంభించు' : 'Reactivate'}
                </button>
              )}
              {volunteer.account_status !== 'SUSPENDED' && (
                <button
                  type="button"
                  onClick={() => {
                    setPendingAccountAction('SUSPENDED');
                    setStatusReason('');
                  }}
                  className="rounded-lg border border-error/30 bg-error/10 px-3 py-1.5 text-xs font-semibold text-error"
                >
                  {te ? 'సస్పెండ్' : 'Suspend'}
                </button>
              )}
              {volunteer.account_status !== 'INACTIVE' && (
                <button
                  type="button"
                  onClick={() => {
                    setPendingAccountAction('INACTIVE');
                    setStatusReason('');
                  }}
                  className="rounded-lg border border-border-soft bg-canvas px-3 py-1.5 text-xs font-semibold text-ink-secondary"
                >
                  {te ? 'డియాక్టివేట్' : 'Deactivate'}
                </button>
              )}
            </div>

            {pendingAccountAction && (
              <div className="mt-3 space-y-2 rounded-lg border border-warning/40 bg-warning/10 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <AlertTriangle className="h-4 w-4 text-warning" />
                  {te ? 'కారణం నమోదు చేసి నిర్ధారించండి' : `Reason required for ${pendingAccountAction}`}
                </p>
                <textarea
                  rows={2}
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  className="w-full rounded-md border border-border-soft bg-surface px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingAccountAction(null)}
                    className="rounded-md border border-border-soft bg-surface px-2.5 py-1 text-xs"
                  >
                    {te ? 'రద్దు' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={savingStatus}
                    onClick={() => void handleAccountStatus(pendingAccountAction)}
                    className="rounded-md bg-error px-3 py-1 text-xs font-semibold text-ink-white"
                  >
                    {te ? 'నిర్ధారించు' : 'Confirm'}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Audit Timeline */}
          <section className="rounded-xl border border-border-soft bg-surface p-4">
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-forest-dark">
              {te ? 'ఇటీవలి ఆడిట్ కార్యాచరణ' : 'Recent Account Activity'}
            </h4>
            {loadingExtras ? (
              <p className="text-xs text-ink-muted">...</p>
            ) : extras && extras.auditLogs.length > 0 ? (
              <ul className="space-y-1.5 text-xs">
                {extras.auditLogs.slice(0, 8).map((log) => (
                  <li key={log.id} className="flex items-center justify-between rounded bg-canvas px-2.5 py-1.5">
                    <span className="font-mono text-[10px] font-semibold text-forest">{log.action}</span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-ink-muted tabular-nums">
                      <Clock className="h-2.5 w-2.5" />
                      {formatDate(log.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-ink-muted">{te ? 'ఆడిట్ రికార్డులు లేవు.' : 'No recorded audit events yet.'}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
