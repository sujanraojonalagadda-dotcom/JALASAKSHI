import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  HardHat,
  Inbox,
  MessageSquareWarning,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  complaintManagementService,
  computeComplaintModuleSummary,
  type ComplaintModuleData,
} from '../../services/complaintManagementService';
import type { UserSession } from '../../types/auth';
import type { ComplaintRow } from '../../types/database';
import {
  ComplaintFiltersBar,
  type ComplaintFilterValues,
} from '../complaints/ComplaintFiltersBar';
import { ComplaintDetailView } from '../complaints/ComplaintDetailView';
import { ComplaintRegisterTable } from '../complaints/ComplaintRegisterTable';
import { WorkerAssignModal } from '../complaints/WorkerAssignModal';
import { Button } from '../ui/Button';
import { PageContainer } from '../ui/PageContainer';
import { StatCard } from '../ui/StatCard';
import { Toast, type ToastMessage } from '../ui/Toast';

export interface ComplaintsManagementPageProps {
  session: UserSession;
  initialComplaintId?: string | null;
  onComplaintRouteChange?: (complaintId: string | null) => void;
  t: TranslationDictionary;
}

const PAGE_SIZE = 10;

const EMPTY_FILTERS: ComplaintFilterValues = {
  search: '',
  category: '',
  status: '',
  priority: '',
  reportingMethod: '',
  submissionDate: '',
  villageId: '',
};

const EMPTY_SUMMARY = {
  total: 0,
  newComplaints: 0,
  awaitingVerification: 0,
  verified: 0,
  inProgress: 0,
  resolved: 0,
};

export function ComplaintsManagementPage({
  session,
  initialComplaintId = null,
  onComplaintRouteChange,
  t,
}: ComplaintsManagementPageProps) {
  const copy = t.complaintsModule;
  const isAdmin = session.role === 'ADMINISTRATOR';

  const [data, setData] = useState<ComplaintModuleData | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [filters, setFilters] = useState<ComplaintFilterValues>(EMPTY_FILTERS);
  const defaultScopeAppliedRef = useRef(false);
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(
    initialComplaintId
  );

  const [assignModalComplaint, setAssignModalComplaint] =
    useState<ComplaintRow | null>(null);
  const [isAssigningFromTable, setIsAssigningFromTable] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((tone: ToastMessage['tone'], message: string) => {
    setToast({ id: Date.now(), tone, message });
  }, []);

  useEffect(() => {
    setSelectedComplaintId(initialComplaintId);
  }, [initialComplaintId]);

  const selectComplaint = useCallback(
    (complaintId: string | null) => {
      setSelectedComplaintId(complaintId);
      onComplaintRouteChange?.(complaintId);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [onComplaintRouteChange]
  );

  const loadModule = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'initial') {
        setIsInitialLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setErrorMessage(null);

      const result = await complaintManagementService.fetchModuleData(
        session.id
      );

      if (result.error || !result.data) {
        setErrorMessage(result.error || copy.errorTitle);
      } else {
        setData(result.data);
        // Apply admin's assigned village_id as the default initial scope once
        if (!defaultScopeAppliedRef.current) {
          defaultScopeAppliedRef.current = true;
          if (result.data.defaultVillageId) {
            setFilters((prev) => ({
              ...prev,
              villageId: result.data?.defaultVillageId ?? '',
            }));
          }
        }
      }

      setIsInitialLoading(false);
      setIsRefreshing(false);
    },
    [session.id, copy.errorTitle]
  );

  useEffect(() => {
    void loadModule('initial');
  }, [loadModule]);

  // Village-scoped summary cards reflect the selected village filter (or all villages)
  const scopedComplaints = useMemo(() => {
    const list = data?.complaints ?? [];
    if (!filters.villageId) return list;
    return list.filter((c) => c.village_id === filters.villageId);
  }, [data?.complaints, filters.villageId]);

  const summary = useMemo(() => {
    if (!data) return EMPTY_SUMMARY;
    return computeComplaintModuleSummary(scopedComplaints);
  }, [data, scopedComplaints]);

  const filteredComplaints = useMemo(() => {
    const list = data?.complaints ?? [];
    const profilesById = data?.profilesById ?? {};
    const searchLower = filters.search.trim().toLowerCase();

    return list.filter((complaint) => {
      if (filters.villageId && complaint.village_id !== filters.villageId) {
        return false;
      }
      if (filters.category && complaint.complaint_category !== filters.category) {
        return false;
      }
      if (filters.status && complaint.status !== filters.status) {
        return false;
      }
      if (filters.priority && complaint.priority !== filters.priority) {
        return false;
      }
      if (
        filters.reportingMethod &&
        complaint.reporting_method !== filters.reportingMethod
      ) {
        return false;
      }
      if (
        filters.submissionDate &&
        complaint.submitted_at.slice(0, 10) !== filters.submissionDate
      ) {
        return false;
      }
      if (searchLower) {
        const numberMatch = complaint.complaint_number
          .toLowerCase()
          .includes(searchLower);
        const citizenName = complaint.citizen_id
          ? (profilesById[complaint.citizen_id]?.full_name ?? '')
          : '';
        const citizenMatch = citizenName.toLowerCase().includes(searchLower);
        if (!numberMatch && !citizenMatch) {
          return false;
        }
      }
      return true;
    });
  }, [data?.complaints, data?.profilesById, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredComplaints.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const pagedComplaints = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredComplaints.slice(start, start + PAGE_SIZE);
  }, [filteredComplaints, safePage]);

  const handleFilterChange = (patch: Partial<ComplaintFilterValues>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setCurrentPage(1);
  };

  const handleQuickAssignConfirm = async (
    workerId: string,
    workerName: string,
    notes: string
  ) => {
    if (!assignModalComplaint || !isAdmin) return;
    setIsAssigningFromTable(true);

    const result = await complaintManagementService.assignWorkerToComplaint({
      complaintId: assignModalComplaint.id,
      currentStatus: assignModalComplaint.status,
      workerId,
      workerName,
      adminUserId: session.id,
      remarks: notes,
    });

    setIsAssigningFromTable(false);

    if (result.error) {
      showToast('error', result.error);
      return;
    }

    setAssignModalComplaint(null);
    await loadModule('refresh');
    showToast('success', copy.toasts.workerAssigned);
  };

  const statCards = [
    {
      key: 'total',
      label: copy.stats.total,
      value: summary.total,
      icon: MessageSquareWarning,
      tone: 'neutral' as const,
    },
    {
      key: 'new',
      label: copy.stats.newComplaints,
      value: summary.newComplaints,
      icon: Inbox,
      tone: 'info' as const,
    },
    {
      key: 'awaiting',
      label: copy.stats.awaitingVerification,
      value: summary.awaitingVerification,
      icon: ClipboardCheck,
      tone: 'pending' as const,
    },
    {
      key: 'verified',
      label: copy.stats.verified,
      value: summary.verified,
      icon: ShieldCheck,
      tone: 'assigned' as const,
    },
    {
      key: 'inProgress',
      label: copy.stats.inProgress,
      value: summary.inProgress,
      icon: HardHat,
      tone: 'in-progress' as const,
    },
    {
      key: 'resolved',
      label: copy.stats.resolved,
      value: summary.resolved,
      icon: CheckCircle2,
      tone: 'resolved' as const,
    },
  ];

  return (
    <PageContainer>
      {selectedComplaintId ? (
        <ComplaintDetailView
          complaintId={selectedComplaintId}
          adminUserId={session.id}
          isAdmin={isAdmin}
          allComplaints={data?.complaints ?? []}
          eligibleWorkers={data?.eligibleWorkers ?? []}
          onBack={() => selectComplaint(null)}
          onOpenComplaintById={(id) => selectComplaint(id)}
          onDataChanged={async (msg) => {
            await loadModule('refresh');
            showToast('success', msg);
          }}
          onErrorToast={(msg) => showToast('error', msg)}
          t={t}
        />
      ) : (
        <>
          {/* Page Header */}
          <section className="rounded-lg border border-border-soft bg-surface p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark leading-tight">
                  {copy.pageTitle}
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  {copy.pageSubtitle}
                </p>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => void loadModule('refresh')}
                disabled={isInitialLoading || isRefreshing}
                leftIcon={
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      isRefreshing ? 'animate-spin' : ''
                    }`}
                    aria-hidden="true"
                  />
                }
              >
                {isRefreshing ? copy.refreshing : copy.refresh}
              </Button>
            </div>
          </section>

          {/* Error banner */}
          {errorMessage ? (
            <div
              role="alert"
              className="mt-6 flex flex-col gap-3 rounded-lg border border-error/35 bg-error/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-error"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-error">
                    {copy.errorTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-ink break-words">
                    {errorMessage}
                  </p>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => void loadModule(data ? 'refresh' : 'initial')}
                leftIcon={
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                }
              >
                {copy.retry}
              </Button>
            </div>
          ) : null}

          {/* 1. Six Summary Cards */}
          <section
            className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
            aria-label={copy.pageTitle}
          >
            {statCards.map((card) => (
              <StatCard
                key={card.key}
                label={card.label}
                value={isInitialLoading ? '—' : card.value}
                icon={card.icon}
                tone={card.tone}
              />
            ))}
          </section>

          {/* 3. Filters and Search */}
          <div className="mt-6">
            <ComplaintFiltersBar
              filters={filters}
              categories={data?.categories ?? []}
              villages={data?.villages ?? []}
              defaultVillageId={data?.defaultVillageId ?? null}
              filteredCount={filteredComplaints.length}
              totalCount={data?.complaints.length ?? 0}
              onChange={handleFilterChange}
              onClear={handleClearFilters}
              t={t}
            />
          </div>

          {/* 2. Complaint Register Table */}
          <div className="mt-6">
            <ComplaintRegisterTable
              complaints={pagedComplaints}
              totalUnfilteredCount={data?.complaints.length ?? 0}
              profilesById={data?.profilesById ?? {}}
              villagesById={data?.villagesById ?? {}}
              activeAssignmentsByComplaint={
                data?.activeAssignmentsByComplaint ?? {}
              }
              isLoading={isInitialLoading}
              isAdmin={isAdmin}
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              onClearFilters={handleClearFilters}
              onViewDetails={(c) => selectComplaint(c.id)}
              onVerifyClick={(c) => selectComplaint(c.id)}
              onAssignWorkerClick={(c) => setAssignModalComplaint(c)}
              t={t}
            />
          </div>

          {/* Quick worker assignment modal from Register table */}
          <WorkerAssignModal
            isOpen={Boolean(assignModalComplaint)}
            complaint={assignModalComplaint}
            eligibleWorkers={data?.eligibleWorkers ?? []}
            isSubmitting={isAssigningFromTable}
            onConfirm={(workerId, workerName, notes) =>
              void handleQuickAssignConfirm(workerId, workerName, notes)
            }
            onClose={() => setAssignModalComplaint(null)}
            t={t}
          />
        </>
      )}

      <Toast
        toast={toast}
        onDismiss={() => setToast(null)}
        dismissLabel={t.user.dismiss}
      />
    </PageContainer>
  );
}
