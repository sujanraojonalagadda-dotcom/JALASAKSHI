import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { ComplaintRow } from '../../types/database';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { formatShortDate, getComplaintStatusTone } from './dashboardFormatters';

export interface VerificationQueueCardProps {
  queue: ComplaintRow[];
  totalPendingCount: number;
  isLoading: boolean;
  onOpenVerification: () => void;
  t: TranslationDictionary;
}

/**
 * Displays complaints awaiting verification with read-only navigation to the
 * Verification module. Direct verify/approve/reject actions are intentionally
 * omitted here so verification happens exclusively in its dedicated workflow.
 */
export function VerificationQueueCard({
  queue,
  totalPendingCount,
  isLoading,
  onOpenVerification,
  t,
}: VerificationQueueCardProps) {
  const copy = t.adminDashboard.verificationQueue;
  const cols = copy.columns;

  return (
    <section
      className="flex h-full flex-col rounded-lg border border-border-soft bg-surface"
      aria-labelledby="verification-queue-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft px-6 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h3
              id="verification-queue-heading"
              className="font-display text-base font-semibold text-forest-dark"
            >
              {copy.title}
            </h3>
            <span className="font-mono text-xs font-medium text-ink-secondary tabular-nums">
              {totalPendingCount}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">{copy.subtitle}</p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenVerification}
          rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {copy.openModule}
        </Button>
      </div>

      {isLoading ? (
        <div className="divide-y divide-border-soft px-6 py-2">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="h-4 w-28 animate-pulse rounded bg-sage-pale" />
              <div className="h-4 w-28 animate-pulse rounded bg-sage-pale" />
              <div className="h-5 w-24 animate-pulse rounded bg-sage-pale" />
            </div>
          ))}
        </div>
      ) : queue.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-sage-pale text-success">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-sm font-semibold text-forest-dark">
            {copy.emptyTitle}
          </p>
          <p className="mt-1 max-w-sm text-xs text-ink-secondary leading-relaxed">
            {copy.emptyBody}
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-soft bg-canvas/60 text-xs font-medium text-ink-secondary">
                <th scope="col" className="px-6 py-3 whitespace-nowrap">
                  {cols.id}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.category}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.submittedAt}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.reportingMethod}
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
              {queue.map((item) => {
                const methodLabel =
                  t.adminDashboard.reportingMethodLabels[
                    item.reporting_method
                  ] ?? item.reporting_method;

                return (
                  <tr
                    key={item.id}
                    className="transition-colors duration-150 hover:bg-sage-pale/40"
                  >
                    <td className="px-6 py-3.5 font-mono text-xs font-medium text-forest-dark whitespace-nowrap tabular-nums">
                      {item.complaint_number}
                    </td>
                    <td className="px-4 py-3.5 text-ink">
                      <span className="block max-w-[160px] truncate">
                        {item.complaint_category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-secondary whitespace-nowrap tabular-nums">
                      {formatShortDate(item.submitted_at)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-secondary whitespace-nowrap">
                      {methodLabel}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge
                        label={item.status}
                        tone={getComplaintStatusTone(item.status)}
                      />
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={onOpenVerification}
                        rightIcon={
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        }
                      >
                        {copy.openComplaint}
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
