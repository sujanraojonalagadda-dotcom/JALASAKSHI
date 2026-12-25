import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  FilterX,
  HardHat,
  Inbox,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  canAssignWorkerToComplaint,
  isVerifiableStatus,
} from '../../services/complaintManagementService';
import type {
  ComplaintRow,
  ProfileRow,
  VillageRow,
  WorkerAssignmentRow,
} from '../../types/database';
import {
  formatShortDate,
  getComplaintStatusTone,
  getPriorityTone,
} from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';

export interface ComplaintRegisterTableProps {
  complaints: ComplaintRow[];
  totalUnfilteredCount: number;
  profilesById: Record<string, ProfileRow>;
  villagesById: Record<string, VillageRow>;
  activeAssignmentsByComplaint: Record<string, WorkerAssignmentRow>;
  isLoading: boolean;
  isAdmin: boolean;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onClearFilters: () => void;
  onViewDetails: (complaint: ComplaintRow) => void;
  onVerifyClick: (complaint: ComplaintRow) => void;
  onAssignWorkerClick: (complaint: ComplaintRow) => void;
  t: TranslationDictionary;
}

export function ComplaintRegisterTable({
  complaints,
  totalUnfilteredCount,
  profilesById,
  villagesById,
  activeAssignmentsByComplaint,
  isLoading,
  isAdmin,
  currentPage,
  totalPages,
  onPageChange,
  onClearFilters,
  onViewDetails,
  onVerifyClick,
  onAssignWorkerClick,
  t,
}: ComplaintRegisterTableProps) {
  const copy = t.complaintsModule.table;
  const cols = copy.columns;

  return (
    <section
      className="flex flex-col rounded-lg border border-border-soft bg-surface"
      aria-labelledby="complaint-register-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft px-6 py-4">
        <div className="flex items-center gap-2.5">
          <h3
            id="complaint-register-heading"
            className="font-display text-base font-semibold text-forest-dark"
          >
            {copy.title}
          </h3>
          {!isLoading ? (
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              {totalUnfilteredCount}
            </span>
          ) : null}
        </div>
      </div>

      {isLoading ? (
        <div className="divide-y divide-border-soft px-6 py-2">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="h-4 w-28 animate-pulse rounded bg-sage-pale" />
              <div className="h-4 w-32 animate-pulse rounded bg-sage-pale" />
              <div className="hidden h-4 w-28 animate-pulse rounded bg-sage-pale md:block" />
              <div className="h-5 w-20 animate-pulse rounded bg-sage-pale" />
              <div className="h-7 w-24 animate-pulse rounded bg-sage-pale" />
            </div>
          ))}
        </div>
      ) : totalUnfilteredCount === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-sage-pale text-forest">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-base font-semibold text-forest-dark">
            {copy.emptyMessage}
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
              {t.complaintsModule.clearFilters}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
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
                    {cols.method}
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    {cols.submittedDate}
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
                      copy.anonymousCitizen)
                    : copy.anonymousCitizen;
                  const villageName =
                    villagesById[complaint.village_id]?.village_name ?? '—';
                  const methodLabel =
                    t.adminDashboard.reportingMethodLabels[
                      complaint.reporting_method
                    ] ?? complaint.reporting_method;
                  const priorityLabel =
                    t.adminDashboard.priorityLabels[complaint.priority] ??
                    complaint.priority;
                  const activeAssignment =
                    activeAssignmentsByComplaint[complaint.id] ?? null;

                  const showVerify =
                    isAdmin && isVerifiableStatus(complaint.status);
                  const showAssign =
                    isAdmin &&
                    canAssignWorkerToComplaint(complaint, activeAssignment);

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
                      <td className="px-4 py-3.5 text-xs text-ink-secondary whitespace-nowrap">
                        {methodLabel}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary whitespace-nowrap tabular-nums">
                        {formatShortDate(complaint.submitted_at)}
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
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onViewDetails(complaint)}
                            leftIcon={
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            }
                          >
                            {copy.actions.viewDetails}
                          </Button>

                          {showVerify ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => onVerifyClick(complaint)}
                              leftIcon={
                                <ClipboardCheck
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              }
                            >
                              {copy.actions.verify}
                            </Button>
                          ) : null}

                          {showAssign ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => onAssignWorkerClick(complaint)}
                              leftIcon={
                                <HardHat
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              }
                            >
                              {copy.actions.assignWorker}
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination bar */}
          {totalPages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft px-6 py-3.5">
              <p className="text-xs text-ink-secondary tabular-nums">
                {copy.pageInfo
                  .replace('{page}', String(currentPage))
                  .replace('{totalPages}', String(totalPages))}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                  leftIcon={
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  }
                >
                  {copy.previous}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  rightIcon={
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  }
                >
                  {copy.next}
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
