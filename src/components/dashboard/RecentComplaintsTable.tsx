import { ArrowRight, Eye, Inbox } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { ComplaintRow, VillageRow } from '../../types/database';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import {
  formatShortDate,
  getComplaintStatusTone,
  getPriorityTone,
} from './dashboardFormatters';

export interface RecentComplaintsTableProps {
  complaints: ComplaintRow[];
  villagesById: Record<string, VillageRow>;
  isLoading: boolean;
  onViewDetails: (complaint: ComplaintRow) => void;
  onViewAll: () => void;
  t: TranslationDictionary;
}

export function RecentComplaintsTable({
  complaints,
  villagesById,
  isLoading,
  onViewDetails,
  onViewAll,
  t,
}: RecentComplaintsTableProps) {
  const copy = t.adminDashboard.recentComplaints;
  const cols = copy.columns;

  return (
    <section
      className="flex flex-col rounded-lg border border-border-soft bg-surface"
      aria-labelledby="recent-complaints-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft px-6 py-4">
        <div className="min-w-0">
          <h3
            id="recent-complaints-heading"
            className="font-display text-base font-semibold text-forest-dark"
          >
            {copy.title}
          </h3>
          <p className="mt-0.5 text-xs text-ink-muted">{copy.subtitle}</p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={onViewAll}
          rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {copy.viewAll}
        </Button>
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
              <div className="hidden h-4 w-24 animate-pulse rounded bg-sage-pale md:block" />
              <div className="h-5 w-20 animate-pulse rounded bg-sage-pale" />
            </div>
          ))}
        </div>
      ) : complaints.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-sage-pale text-forest">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-sm font-semibold text-forest-dark">
            {copy.emptyMessage}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-soft bg-canvas/60 text-xs font-medium text-ink-secondary">
                <th scope="col" className="px-6 py-3 whitespace-nowrap">
                  {cols.number}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.category}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.village}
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
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.priority}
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
                      <span className="block max-w-[180px] truncate">
                        {complaint.complaint_category}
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
                        label={complaint.status}
                        tone={getComplaintStatusTone(complaint.status)}
                      />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge
                        label={priorityLabel}
                        tone={getPriorityTone(complaint.priority)}
                        showIcon={false}
                      />
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onViewDetails(complaint)}
                        leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        {copy.viewDetails}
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
