import { useState } from 'react';
import { ChevronRight, Clock } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { WorkerTaskRecord } from '../../services/workerPortalService';
import type { ComplaintStatusHistoryRow } from '../../types/database';
import { formatDateTime } from '../dashboard/dashboardFormatters';
import { StatusBadge } from '../ui/StatusBadge';
import {
  getAssignmentStatusText,
  getAssignmentStatusTone,
} from './workerHelpers';

export interface WorkerHistoryViewProps {
  historyTasks: WorkerTaskRecord[];
  historyRemarksByComplaint: Record<string, ComplaintStatusHistoryRow[]>;
  onOpenTask: (complaintId: string) => void;
  t: TranslationDictionary;
}

type HistoryFilter = 'all' | 'completed' | 'declined' | 'reassigned';

export function WorkerHistoryView({
  historyTasks,
  historyRemarksByComplaint,
  onOpenTask,
  t,
}: WorkerHistoryViewProps) {
  const copy = t.workerPortal.history;
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const filterDefs: Array<{ key: HistoryFilter; label: string }> = [
    { key: 'all', label: copy.filters.all },
    { key: 'completed', label: copy.filters.completed },
    { key: 'declined', label: copy.filters.declined },
    { key: 'reassigned', label: copy.filters.reassigned },
  ];

  const matches = (item: WorkerTaskRecord, f: HistoryFilter): boolean => {
    const s = item.assignment.assignment_status;
    if (f === 'all') return true;
    if (f === 'completed') return s === 'COMPLETED_SUBMITTED';
    if (f === 'declined') return s === 'DECLINED';
    if (f === 'reassigned') return s === 'CANCELLED';
    return true;
  };

  const filtered = historyTasks.filter((item) => matches(item, filter));

  return (
    <div className="mx-auto max-w-[1000px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
          {copy.title}
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">{copy.subtitle}</p>
      </div>

      {/* Filter tabs */}
      <div
        role="tablist"
        aria-label="History filters"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {filterDefs.map(({ key, label }) => {
          const count = historyTasks.filter((item) => matches(item, key)).length;
          const isActive = filter === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setFilter(key)}
              className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'border-forest bg-forest text-ink-white'
                  : 'border-border-soft bg-surface text-ink-secondary hover:bg-sage-pale hover:text-ink'
              }`}
            >
              <span>{label}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isActive ? 'text-sage-pale' : 'text-ink-muted'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border-soft bg-surface px-6 py-14 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-sage-pale text-forest">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-base font-semibold text-forest-dark">
            {copy.emptyTitle}
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-ink-secondary leading-relaxed">
            {copy.emptyBody}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(({ assignment, complaint, village }) => {
            const remarks = complaint
              ? (historyRemarksByComplaint[complaint.id] ?? []).slice(0, 3)
              : [];

            return (
              <article
                key={assignment.id}
                className="rounded-lg border border-border-soft bg-surface p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-forest-dark tabular-nums">
                    {complaint?.complaint_number ?? `Assignment`}
                  </span>
                  <StatusBadge
                    label={getAssignmentStatusText(assignment.assignment_status)}
                    tone={getAssignmentStatusTone(assignment.assignment_status)}
                  />
                </div>

                {complaint ? (
                  <div>
                    <h3 className="font-display text-base font-semibold text-forest-dark">
                      {complaint.complaint_category}
                    </h3>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {village?.village_name ?? '—'} · {complaint.status}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-ink-muted italic">
                    {copy.complaintArchivedNote}
                  </p>
                )}

                <dl className="grid grid-cols-2 gap-3 border-t border-border-soft pt-3 text-xs sm:grid-cols-4">
                  <div>
                    <dt className="text-ink-muted">{copy.assignedLabel}</dt>
                    <dd className="mt-0.5 text-ink tabular-nums">
                      {formatDateTime(assignment.assigned_at)}
                    </dd>
                  </div>
                  {assignment.accepted_at ? (
                    <div>
                      <dt className="text-ink-muted">{copy.acceptedLabel}</dt>
                      <dd className="mt-0.5 text-ink tabular-nums">
                        {formatDateTime(assignment.accepted_at)}
                      </dd>
                    </div>
                  ) : null}
                  {assignment.declined_at ? (
                    <div>
                      <dt className="text-ink-muted">{copy.declinedLabel}</dt>
                      <dd className="mt-0.5 text-ink tabular-nums">
                        {formatDateTime(assignment.declined_at)}
                      </dd>
                    </div>
                  ) : null}
                  {assignment.completed_submitted_at ? (
                    <div>
                      <dt className="text-ink-muted">{copy.completedLabel}</dt>
                      <dd className="mt-0.5 text-ink tabular-nums">
                        {formatDateTime(assignment.completed_submitted_at)}
                      </dd>
                    </div>
                  ) : null}
                </dl>

                {assignment.decline_reason ? (
                  <div className="rounded-md bg-canvas px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-ink-secondary">
                      {copy.declineReasonLabel}:{' '}
                    </span>
                    <span className="text-ink">{assignment.decline_reason}</span>
                  </div>
                ) : null}

                {remarks.length > 0 ? (
                  <div className="space-y-1.5 border-t border-border-soft pt-3">
                    <p className="text-[11px] font-medium text-ink-muted">
                      {copy.remarksTitle}
                    </p>
                    {remarks.map((r) => (
                      <p
                        key={r.id}
                        className="text-xs text-ink-secondary leading-relaxed"
                      >
                        <span className="font-medium text-forest-dark">
                          {r.new_status}:
                        </span>{' '}
                        {r.remarks}
                      </p>
                    ))}
                  </div>
                ) : null}

                {complaint ? (
                  <button
                    type="button"
                    onClick={() => onOpenTask(complaint.id)}
                    className="inline-flex min-h-[42px] w-full items-center justify-between rounded-md border border-border-soft bg-canvas px-4 py-2 text-xs font-medium text-forest-dark hover:bg-sage-pale cursor-pointer"
                  >
                    <span>{t.workerPortal.tasks.viewDetails}</span>
                    <ChevronRight className="h-4 w-4 text-forest" aria-hidden="true" />
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
