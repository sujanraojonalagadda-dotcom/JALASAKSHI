import { useState } from 'react';
import { ArrowLeft, HardHat, History, Mail, Phone, MapPin } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  isActiveAssignmentStatus,
  workerAssignmentService,
  type WorkerWorkload,
} from '../../services/workerAssignmentService';
import type {
  ComplaintRow,
  ProfileRow,
  VillageRow,
  WorkerAssignmentRow,
} from '../../types/database';
import {
  formatDateTime,
  formatShortDate,
  getComplaintStatusTone,
} from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';

export interface WorkerProfileViewProps {
  worker: ProfileRow;
  village: VillageRow | null;
  workload: WorkerWorkload;
  assignments: WorkerAssignmentRow[];
  complaintsById: Record<string, ComplaintRow>;
  profilesById: Record<string, ProfileRow>;
  isAdmin: boolean;
  onBack: () => void;
  onOpenComplaint: (complaintId: string) => void;
  onStatusChanged: (message: string) => Promise<void>;
  onError: (message: string) => void;
  t: TranslationDictionary;
}

function getAssignmentTone(status: WorkerAssignmentRow['assignment_status']) {
  switch (status) {
    case 'ASSIGNED':
      return 'pending' as const;
    case 'ACCEPTED':
      return 'assigned' as const;
    case 'COMPLETED_SUBMITTED':
      return 'resolved' as const;
    case 'DECLINED':
      return 'error' as const;
    case 'CANCELLED':
    default:
      return 'neutral' as const;
  }
}

export function WorkerProfileView({
  worker,
  village,
  workload,
  assignments,
  complaintsById,
  profilesById,
  isAdmin,
  onBack,
  onOpenComplaint,
  onStatusChanged,
  onError,
  t,
}: WorkerProfileViewProps) {
  const copy = t.workersModule.profile;
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const workerAssignments = assignments.filter((a) => a.worker_id === worker.id);
  const currentAssignments = workerAssignments.filter((a) =>
    isActiveAssignmentStatus(a.assignment_status)
  );
  const completedAssignments = workerAssignments.filter(
    (a) => a.assignment_status === 'COMPLETED_SUBMITTED'
  );

  const handleToggleAccountStatus = async () => {
    if (!isAdmin) return;
    const nextStatus = worker.account_status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setIsUpdatingStatus(true);
    const result = await workerAssignmentService.updateWorkerAccountStatus(
      worker.id,
      nextStatus
    );
    setIsUpdatingStatus(false);

    if (result.error) {
      onError(result.error);
      return;
    }

    await onStatusChanged(t.workersModule.toasts.statusUpdated);
  };

  const workloadCells = [
    { label: copy.workloadMetrics.active, value: workload.activeAssignments },
    {
      label: copy.workloadMetrics.pendingAcceptance,
      value: workload.pendingAcceptance,
    },
    { label: copy.workloadMetrics.accepted, value: workload.acceptedTasks },
    {
      label: copy.workloadMetrics.inspection,
      value: workload.inspectionInProgress,
    },
    { label: copy.workloadMetrics.repair, value: workload.repairInProgress },
    {
      label: copy.workloadMetrics.completionSubmitted,
      value: workload.completionSubmitted,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        >
          {copy.backToDirectory}
        </Button>

        {isAdmin ? (
          <Button
            variant={worker.account_status === 'ACTIVE' ? 'outline' : 'primary'}
            size="sm"
            disabled={isUpdatingStatus}
            onClick={() => void handleToggleAccountStatus()}
          >
            {worker.account_status === 'ACTIVE'
              ? copy.toggleInactive
              : copy.toggleActive}
          </Button>
        ) : null}
      </div>

      {/* Header card */}
      <section className="rounded-lg border border-border-soft bg-surface p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4 min-w-0">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-sage-pale text-forest">
              <HardHat className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark leading-tight">
                {worker.full_name}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary">
                {worker.mobile_number ? (
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Phone className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                    {worker.mobile_number}
                  </span>
                ) : null}
                {worker.email ? (
                  <span className="inline-flex items-center gap-1 break-all">
                    <Mail className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                    {worker.email}
                  </span>
                ) : null}
                {village ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                    {village.village_name}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <StatusBadge
            label={worker.account_status}
            tone={worker.account_status === 'ACTIVE' ? 'resolved' : 'neutral'}
          />
        </div>
      </section>

      {/* Live Workload Breakdown */}
      <section
        className="rounded-lg border border-border-soft bg-surface"
        aria-labelledby="worker-workload-heading"
      >
        <div className="border-b border-border-soft px-6 py-4">
          <h3
            id="worker-workload-heading"
            className="font-display text-base font-semibold text-forest-dark"
          >
            {copy.workloadTitle}
          </h3>
        </div>
        <div className="grid grid-cols-2 divide-y divide-border-soft sm:grid-cols-3 lg:grid-cols-6 sm:divide-y-0 sm:divide-x">
          {workloadCells.map((cell) => (
            <div key={cell.label} className="p-5">
              <p className="text-xs text-ink-secondary leading-snug">
                {cell.label}
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold text-forest-dark tabular-nums">
                {cell.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Personal details */}
        <section className="rounded-lg border border-border-soft bg-surface lg:col-span-4">
          <div className="border-b border-border-soft px-6 py-4">
            <h3 className="font-display text-base font-semibold text-forest-dark">
              {copy.personalInfoTitle}
            </h3>
          </div>
          <dl className="grid grid-cols-1 gap-4 p-6 text-sm">
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {copy.fields.fullName}
              </dt>
              <dd className="mt-1 font-medium text-ink">{worker.full_name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {copy.fields.role}
              </dt>
              <dd className="mt-1 font-mono text-xs text-forest-dark">
                {worker.role}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {copy.fields.mobile}
              </dt>
              <dd className="mt-1 font-mono text-xs text-ink tabular-nums">
                {worker.mobile_number || copy.notProvided}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {copy.fields.email}
              </dt>
              <dd className="mt-1 text-xs text-ink-secondary break-all">
                {worker.email || copy.notProvided}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {copy.fields.village}
              </dt>
              <dd className="mt-1 text-ink">
                {village
                  ? `${village.village_name}, ${village.mandal}`
                  : copy.notProvided}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {copy.fields.createdAt}
              </dt>
              <dd className="mt-1 font-mono text-xs text-ink-secondary tabular-nums">
                {formatDateTime(worker.created_at)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Current & completed assignments */}
        <div className="space-y-6 lg:col-span-8">
          <section className="rounded-lg border border-border-soft bg-surface">
            <div className="flex items-center justify-between border-b border-border-soft px-6 py-4">
              <h3 className="font-display text-base font-semibold text-forest-dark">
                {copy.currentAssignmentsTitle}
              </h3>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                {currentAssignments.length}
              </span>
            </div>
            {currentAssignments.length === 0 ? (
              <div className="px-6 py-8 text-center text-xs text-ink-secondary">
                {copy.noCurrentAssignments}
              </div>
            ) : (
              <ul className="divide-y divide-border-soft">
                {currentAssignments.map((a) => {
                  const complaint = complaintsById[a.complaint_id];
                  return (
                    <li
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenComplaint(a.complaint_id)}
                          className="font-mono text-xs font-medium text-info hover:underline cursor-pointer"
                        >
                          {complaint?.complaint_number ?? a.complaint_id}
                        </button>
                        <p className="mt-0.5 text-sm text-ink truncate">
                          {complaint?.complaint_category ?? '—'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          label={a.assignment_status}
                          tone={getAssignmentTone(a.assignment_status)}
                          showIcon={false}
                        />
                        {complaint ? (
                          <StatusBadge
                            label={complaint.status}
                            tone={getComplaintStatusTone(complaint.status)}
                          />
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-lg border border-border-soft bg-surface">
            <div className="flex items-center justify-between border-b border-border-soft px-6 py-4">
              <h3 className="font-display text-base font-semibold text-forest-dark">
                {copy.completedAssignmentsTitle}
              </h3>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                {completedAssignments.length}
              </span>
            </div>
            {completedAssignments.length === 0 ? (
              <div className="px-6 py-8 text-center text-xs text-ink-secondary">
                {copy.noCompletedAssignments}
              </div>
            ) : (
              <ul className="divide-y divide-border-soft">
                {completedAssignments.map((a) => {
                  const complaint = complaintsById[a.complaint_id];
                  return (
                    <li
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpenComplaint(a.complaint_id)}
                          className="font-mono text-xs font-medium text-info hover:underline cursor-pointer"
                        >
                          {complaint?.complaint_number ?? a.complaint_id}
                        </button>
                        <p className="mt-0.5 text-sm text-ink">
                          {complaint?.complaint_category ?? '—'}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-ink-muted tabular-nums">
                        {formatShortDate(a.completed_submitted_at ?? a.updated_at)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Assignment History */}
      <section className="rounded-lg border border-border-soft bg-surface">
        <div className="flex items-center justify-between border-b border-border-soft px-6 py-4">
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-forest-dark">
            <History className="h-4 w-4 text-forest" aria-hidden="true" />
            <span>{copy.historyTitle}</span>
          </h3>
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {workerAssignments.length}
          </span>
        </div>
        {workerAssignments.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-ink-secondary">
            {copy.noHistory}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-soft bg-canvas/60 text-xs font-medium text-ink-secondary">
                  <th scope="col" className="px-6 py-3 whitespace-nowrap">
                    Complaint No.
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    Assigned By
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    Assigned On
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 whitespace-nowrap">
                    Notes / Reason
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft">
                {workerAssignments.map((a) => {
                  const complaint = complaintsById[a.complaint_id];
                  const assigner = profilesById[a.assigned_by];
                  return (
                    <tr key={a.id}>
                      <td className="px-6 py-3.5 font-mono text-xs font-medium text-forest-dark whitespace-nowrap">
                        {complaint?.complaint_number ?? a.complaint_id}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary whitespace-nowrap">
                        {assigner?.full_name ?? 'Administrator'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-secondary whitespace-nowrap tabular-nums">
                        {formatDateTime(a.assigned_at)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge
                          label={a.assignment_status}
                          tone={getAssignmentTone(a.assignment_status)}
                          showIcon={false}
                        />
                      </td>
                      <td className="px-6 py-3.5 text-xs text-ink-secondary">
                        {a.decline_reason || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
