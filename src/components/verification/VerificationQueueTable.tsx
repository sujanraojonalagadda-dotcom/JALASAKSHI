import { ArrowRight, CheckCircle2, FilterX } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type {
  ComplaintRow,
  ProfileRow,
  VillageRow,
} from '../../types/database';
import {
  formatShortDate,
  getComplaintStatusTone,
  getPriorityTone,
} from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';

export interface VerificationQueueTableProps {
  complaints: ComplaintRow[];
  totalAwaitingCount: number;
  isAwaitingPresetActive: boolean;
  profilesById: Record<string, ProfileRow>;
  villagesById: Record<string, VillageRow>;
  isLoading: boolean;
  onReview: (complaint: ComplaintRow) => void;
  onClearFilters: () => void;
  t: TranslationDictionary;
}

export function VerificationQueueTable({
  complaints,
  totalAwaitingCount,
  isAwaitingPresetActive,
  profilesById,
  villagesById,
  isLoading,
  onReview,
  onClearFilters,
  t,
}: VerificationQueueTableProps) {
  const copy = t.verificationModule.queue;
  const cols = copy.columns;

  return (
    <section
      className="flex flex-col rounded-lg border border-border-soft bg-surface"
      aria-labelledby="verification-queue-table-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft px-6 py-4">
        <div className="flex items-center gap-2.5">
          <h3
            id="verification-queue-table-heading"
            className="font-display text-base font-semibold text-forest-dark"
          >
            {copy.title}
          </h3>
          {!isLoading ? (
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              {complaints.length}
            </span>
          ) : null}
        </div>
      </div>

      {isLoading ? (
        <div className="divide-y divide-border-soft px-6 py-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="h-4 w-28 animate-pulse rounded bg-sage-pale" />
              <div className="h-4 w-32 animate-pulse rounded bg-sage-pale" />
              <div className="hidden h-4 w-28 animate-pulse rounded bg-sage-pale md:block" />
              <div className="h-5 w-24 animate-pulse rounded bg-sage-pale" />
              <div className="h-7 w-20 animate-pulse rounded bg-sage-pale" />
            </div>
          ))}
        </div>
      ) : complaints.length === 0 &&
        (isAwaitingPresetActive || totalAwaitingCount === 0) ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-sage-pale text-success">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 max-w-md font-display text-base font-semibold text-forest-dark">
            {copy.emptyAwaitingMessage}
          </p>
        </div>
      ) : complaints.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-sage-pale text-ink-secondary">
            <FilterX className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-base font-semibold text-forest-dark">
            {copy.filteredEmptyTitle}
          </p>
          <p className="mt-1.5 max-w-md text-xs text-ink-secondary leading-relaxed">
            {copy.filteredEmptyBody}
          </p>
          <div className="mt-5">
            <Button variant="secondary" size="sm" onClick={onClearFilters}>
              {t.verificationModule.clearFilters}
            </Button>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-soft bg-canvas/60 text-xs font-medium text-ink-secondary">
                <th scope="col" className="px-6 py-3 whitespace-nowrap">
                  {cols.number}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.category}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.citizen}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.village}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.submittedDate}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.method}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.priority}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.status}
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-right whitespace-nowrap"
                >
                  {cols.action}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft">
              {complaints.map((complaint) => {
                const citizenName = complaint.citizen_id
                  ? (profilesById[complaint.citizen_id]?.full_name ??
                    copy.notLinkedCitizen)
                  : copy.notLinkedCitizen;
                const villageName =
                  villagesById[complaint.village_id]?.village_name ?? '—';
                const methodLabel =
                  t.adminDashboard.reportingMethodLabels[
                    complaint.reporting_method
                  ] ?? complaint.reporting_method;
                const priorityLabel =
                  t.adminDashboard.priorityLabels[complaint.priority] ??
                  complaint.priority;

                return (
                  <tr
                    key={complaint.id}
                    className="transition-colors duration-150 hover:bg-sage-pale/40"
                  >
                    <td className="px-6 py-3.5 font-mono text-xs font-medium text-forest-dark whitespace-nowrap tabular-nums">
                      {complaint.complaint_number}
                    </td>
                    <td className="px-4 py-3.5 text-ink">
                      <span className="block max-w-[160px] truncate">
                        {complaint.complaint_category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary">
                      <span className="block max-w-[140px] truncate">
                        {citizenName}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap">
                      {villageName}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-secondary whitespace-nowrap tabular-nums">
                      {formatShortDate(complaint.submitted_at)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-secondary whitespace-nowrap">
                      {methodLabel}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge
                        label={priorityLabel}
                        tone={getPriorityTone(complaint.priority)}
                        showIcon={false}
                      />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge
                        label={complaint.status}
                        tone={getComplaintStatusTone(complaint.status)}
                      />
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onReview(complaint)}
                        rightIcon={
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        }
                      >
                        {copy.reviewButton}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
