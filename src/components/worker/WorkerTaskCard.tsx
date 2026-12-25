import { ChevronRight, MapPin } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { WorkerTaskRecord } from '../../services/workerPortalService';
import {
  formatShortDate,
  getComplaintStatusTone,
  getPriorityTone,
} from '../dashboard/dashboardFormatters';
import { StatusBadge } from '../ui/StatusBadge';
import {
  getAssignmentStatusText,
  getAssignmentStatusTone,
} from './workerHelpers';

export interface WorkerTaskCardProps {
  record: WorkerTaskRecord;
  onOpenTask: (complaintId: string) => void;
  t: TranslationDictionary;
}

export function WorkerTaskCard({
  record,
  onOpenTask,
  t,
}: WorkerTaskCardProps) {
  const { assignment, complaint, village } = record;
  const copy = t.workerPortal.tasks;

  if (!complaint) {
    return null;
  }

  return (
    <article className="flex flex-col justify-between rounded-lg border border-border-soft bg-surface p-4 sm:p-5 transition-colors hover:border-sage">
      <div className="space-y-3">
        {/* Clean unboxed metadata header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-forest-dark tabular-nums">
            {complaint.complaint_number}
          </span>
          <StatusBadge
            label={getAssignmentStatusText(assignment.assignment_status)}
            tone={getAssignmentStatusTone(assignment.assignment_status)}
          />
        </div>

        {/* Category title + description snippet */}
        <div>
          <h3 className="font-display text-base font-semibold text-forest-dark leading-snug">
            {complaint.complaint_category}
          </h3>
          <p className="mt-1 line-clamp-2 text-sm text-ink-secondary leading-relaxed">
            {complaint.description}
          </p>
        </div>

        {/* Location & submission metadata separated cleanly */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1 text-ink-secondary">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
            <span>{village?.village_name ?? '—'}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {copy.submittedLabel}: {formatShortDate(complaint.submitted_at)}
          </span>
        </div>

        {/* Complaint status + priority */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <StatusBadge
            label={complaint.status}
            tone={getComplaintStatusTone(complaint.status)}
          />
          <StatusBadge
            label={complaint.priority}
            tone={getPriorityTone(complaint.priority)}
            showIcon={false}
          />
        </div>
      </div>

      {/* Large touch-friendly CTA */}
      <button
        type="button"
        onClick={() => onOpenTask(complaint.id)}
        className="mt-4 flex min-h-[44px] w-full items-center justify-between rounded-md border border-border-soft bg-canvas px-4 py-2.5 text-sm font-medium text-forest-dark transition-colors hover:bg-sage-pale hover:border-sage active:bg-sage/30 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      >
        <span>{copy.viewDetails}</span>
        <ChevronRight className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
      </button>
    </article>
  );
}
