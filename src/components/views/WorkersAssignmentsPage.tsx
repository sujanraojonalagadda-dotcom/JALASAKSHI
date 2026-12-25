import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  HardHat,
  RefreshCw,
  RotateCcw,
  Search,
  UserCheck,
  UserPlus,
  UserX,
  XCircle,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  isComplaintReassignable,
  workerAssignmentService,
  type RegisterWorkerResult,
  type WorkerAssignmentModuleData,
} from '../../services/workerAssignmentService';
import type { UserSession } from '../../types/auth';
import type {
  AccountStatus,
  ComplaintRow,
  WorkerAssignmentRow,
} from '../../types/database';
import {
  formatDateTime,
  formatShortDate,
  getComplaintStatusTone,
  getPriorityTone,
} from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { PageContainer } from '../ui/PageContainer';
import { StatCard } from '../ui/StatCard';
import { StatusBadge } from '../ui/StatusBadge';
import { Toast, type ToastMessage } from '../ui/Toast';
import { AssignComplaintModal } from '../workers/AssignComplaintModal';
import { RegisterWorkerModal } from '../workers/RegisterWorkerModal';
import { WorkerProfileView } from '../workers/WorkerProfileView';

export type WorkersTab = 'workers' | 'assignments';

export interface WorkersAssignmentsPageProps {
  session: UserSession;
  activeTab: WorkersTab;
  initialWorkerId?: string | null;
  onTabChange: (tab: WorkersTab) => void;
  onWorkerRouteChange?: (workerId: string | null) => void;
  onOpenComplaint: (complaintId: string) => void;
  t: TranslationDictionary;
}

const FIELD_CLASS =
  'h-9 w-full rounded-md border border-border-soft bg-surface px-3 text-xs text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest';

function getAssignmentBadgeTone(
  status: WorkerAssignmentRow['assignment_status']
) {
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

export function WorkersAssignmentsPage({
  session,
  activeTab,
  initialWorkerId = null,
  onTabChange,
  onWorkerRouteChange,
  onOpenComplaint,
  t,
}: WorkersAssignmentsPageProps) {
  const copy = t.workersModule;
  const isAdmin = session.role === 'ADMINISTRATOR';

  const [data, setData] = useState<WorkerAssignmentModuleData | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Worker filters
  const [workerSearch, setWorkerSearch] = useState('');
  const [workerVillageFilter, setWorkerVillageFilter] = useState('');
  const [workerAccountFilter, setWorkerAccountFilter] = useState<
    AccountStatus | ''
  >('');
  const [workerAssignmentFilter, setWorkerAssignmentFilter] = useState<
    '' | 'HAS_ACTIVE' | 'NO_ACTIVE' | 'WITH_COMPLETED'
  >('');

  // Assignment filters
  const [assignmentSearch, setAssignmentSearch] = useState('');
  const [assignmentStatusFilter, setAssignmentStatusFilter] = useState<
    '' | WorkerAssignmentRow['assignment_status']
  >('');
  const [assignmentVillageFilter, setAssignmentVillageFilter] = useState('');
  const [assignmentDateFilter, setAssignmentDateFilter] = useState('');

  // Profile & Modals
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(
    initialWorkerId
  );
  const [registerModalOpen, setRegisterModalOpen] = useState(false);

  const [assignModalState, setAssignModalState] = useState<{
    open: boolean;
    mode: 'assign' | 'reassign';
    complaint: ComplaintRow | null;
    previousAssignment: WorkerAssignmentRow | null;
  }>({
    open: false,
    mode: 'assign',
    complaint: null,
    previousAssignment: null,
  });
  const [isSubmittingAssignment, setIsSubmittingAssignment] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    setSelectedWorkerId(initialWorkerId);
  }, [initialWorkerId]);

  const showToast = useCallback((tone: ToastMessage['tone'], message: string) => {
    setToast({ id: Date.now(), tone, message });
  }, []);

  const loadModule = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'initial') {
        setIsInitialLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setErrorMessage(null);

      const result = await workerAssignmentService.fetchModuleData(session.id);

      if (result.error || !result.data) {
        setErrorMessage(result.error || copy.errorTitle);
      } else {
        setData(result.data);
      }

      setIsInitialLoading(false);
      setIsRefreshing(false);
    },
    [session.id, copy.errorTitle]
  );

  useEffect(() => {
    void loadModule('initial');
  }, [loadModule]);

  const openWorkerProfile = (workerId: string | null) => {
    setSelectedWorkerId(workerId);
    onWorkerRouteChange?.(workerId);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const filteredWorkers = useMemo(() => {
    const list = data?.workers ?? [];
    const workloads = data?.workloadByWorkerId ?? {};
    const q = workerSearch.trim().toLowerCase();

    return list.filter((w) => {
      if (workerVillageFilter && w.village_id !== workerVillageFilter) {
        return false;
      }
      if (workerAccountFilter && w.account_status !== workerAccountFilter) {
        return false;
      }
      const wl = workloads[w.id];
      if (workerAssignmentFilter === 'HAS_ACTIVE' && !(wl?.activeAssignments > 0)) {
        return false;
      }
      if (workerAssignmentFilter === 'NO_ACTIVE' && (wl?.activeAssignments ?? 0) > 0) {
        return false;
      }
      if (
        workerAssignmentFilter === 'WITH_COMPLETED' &&
        !(wl?.completionSubmitted > 0)
      ) {
        return false;
      }
      if (q) {
        const match =
          w.full_name.toLowerCase().includes(q) ||
          (w.email ?? '').toLowerCase().includes(q) ||
          (w.mobile_number ?? '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [
    data?.workers,
    data?.workloadByWorkerId,
    workerSearch,
    workerVillageFilter,
    workerAccountFilter,
    workerAssignmentFilter,
  ]);

  const filteredAwaitingComplaints = useMemo(() => {
    const list = data?.verifiedAwaitingComplaints ?? [];
    const q = assignmentSearch.trim().toLowerCase();
    return list.filter((c) => {
      if (assignmentVillageFilter && c.village_id !== assignmentVillageFilter) {
        return false;
      }
      if (q) {
        const match =
          c.complaint_number.toLowerCase().includes(q) ||
          c.complaint_category.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [data?.verifiedAwaitingComplaints, assignmentSearch, assignmentVillageFilter]);

  const filteredAssignments = useMemo(() => {
    const list = data?.assignments ?? [];
    const complaintsById = data?.complaintsById ?? {};
    const profilesById = data?.profilesById ?? {};
    const q = assignmentSearch.trim().toLowerCase();

    return list.filter((a) => {
      const complaint = complaintsById[a.complaint_id];
      const worker = profilesById[a.worker_id];

      if (
        assignmentStatusFilter &&
        a.assignment_status !== assignmentStatusFilter
      ) {
        return false;
      }
      if (
        assignmentVillageFilter &&
        complaint?.village_id !== assignmentVillageFilter
      ) {
        return false;
      }
      if (
        assignmentDateFilter &&
        a.assigned_at.slice(0, 10) !== assignmentDateFilter
      ) {
        return false;
      }
      if (q) {
        const match =
          (complaint?.complaint_number ?? '').toLowerCase().includes(q) ||
          (worker?.full_name ?? '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [
    data?.assignments,
    data?.complaintsById,
    data?.profilesById,
    assignmentSearch,
    assignmentStatusFilter,
    assignmentVillageFilter,
    assignmentDateFilter,
  ]);

  const handleWorkerRegistered = async (result: RegisterWorkerResult) => {
    await loadModule('refresh');
    if (result.emailConfirmationPending) {
      showToast('info', copy.toasts.workerRegisteredPendingEmail);
    } else {
      showToast('success', copy.toasts.workerRegistered);
    }
  };

  const handleConfirmAssignment = async (payload: {
    workerId: string;
    workerName: string;
    instructions: string;
    reason: string;
  }) => {
    if (!assignModalState.complaint || !isAdmin) return;
    setIsSubmittingAssignment(true);

    if (assignModalState.mode === 'assign') {
      const result = await workerAssignmentService.assignComplaintToWorker({
        complaintId: assignModalState.complaint.id,
        complaintNumber: assignModalState.complaint.complaint_number,
        currentStatus: assignModalState.complaint.status,
        workerId: payload.workerId,
        workerName: payload.workerName,
        adminUserId: session.id,
        instructions: payload.instructions,
      });
      setIsSubmittingAssignment(false);

      if (result.error || !result.data) {
        showToast('error', result.error || copy.errorTitle);
        return;
      }

      setAssignModalState({
        open: false,
        mode: 'assign',
        complaint: null,
        previousAssignment: null,
      });
      await loadModule('refresh');
      showToast(
        result.data.notificationSent ? 'success' : 'info',
        result.data.notificationSent
          ? copy.toasts.assigned
          : copy.toasts.assignedNoNotif
      );
    } else if (assignModalState.previousAssignment) {
      const prevWorker =
        data?.profilesById[assignModalState.previousAssignment.worker_id];
      const result = await workerAssignmentService.reassignComplaint({
        complaintId: assignModalState.complaint.id,
        complaintNumber: assignModalState.complaint.complaint_number,
        currentComplaintStatus: assignModalState.complaint.status,
        previousAssignment: assignModalState.previousAssignment,
        previousWorkerName: prevWorker?.full_name ?? 'Previous worker',
        newWorkerId: payload.workerId,
        newWorkerName: payload.workerName,
        adminUserId: session.id,
        reason: payload.reason,
        instructions: payload.instructions,
      });
      setIsSubmittingAssignment(false);

      if (result.error || !result.data) {
        showToast('error', result.error || copy.errorTitle);
        return;
      }

      setAssignModalState({
        open: false,
        mode: 'assign',
        complaint: null,
        previousAssignment: null,
      });
      await loadModule('refresh');
      showToast(
        result.data.notificationSent ? 'success' : 'info',
        result.data.notificationSent
          ? copy.toasts.reassigned
          : copy.toasts.reassignedNoNotif
      );
    }
  };

  const selectedWorker =
    selectedWorkerId && data
      ? data.workers.find((w) => w.id === selectedWorkerId) ?? null
      : null;

  if (selectedWorkerId && selectedWorker && data && activeTab === 'workers') {
    return (
      <PageContainer>
        <WorkerProfileView
          worker={selectedWorker}
          village={
            selectedWorker.village_id
              ? (data.villagesById[selectedWorker.village_id] ?? null)
              : null
          }
          workload={
            data.workloadByWorkerId[selectedWorker.id] ?? {
              workerId: selectedWorker.id,
              activeAssignments: 0,
              pendingAcceptance: 0,
              acceptedTasks: 0,
              inspectionInProgress: 0,
              repairInProgress: 0,
              completionSubmitted: 0,
              totalAssignments: 0,
              declinedCount: 0,
            }
          }
          assignments={data.assignments}
          complaintsById={data.complaintsById}
          profilesById={data.profilesById}
          isAdmin={isAdmin}
          onBack={() => openWorkerProfile(null)}
          onOpenComplaint={onOpenComplaint}
          onStatusChanged={async (msg) => {
            await loadModule('refresh');
            showToast('success', msg);
          }}
          onError={(msg) => showToast('error', msg)}
          t={t}
        />
        <Toast
          toast={toast}
          onDismiss={() => setToast(null)}
          dismissLabel={t.user.dismiss}
        />
      </PageContainer>
    );
  }

  const workerSummary = data?.workerSummary ?? {
    totalFieldWorkers: 0,
    activeWorkers: 0,
    inactiveWorkers: 0,
    workersWithActiveAssignments: 0,
    workersWithCompletedSubmissions: 0,
  };

  const assignmentSummary = data?.assignmentSummary ?? {
    verifiedAwaitingAssignment: 0,
    activeAssignments: 0,
    acceptedTasks: 0,
    declinedTasks: 0,
    completionSubmissions: 0,
  };

  return (
    <PageContainer>
      {/* Header + route tabs */}
      <section className="rounded-lg border border-border-soft bg-surface p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark leading-tight">
              {activeTab === 'workers'
                ? copy.workersTitle
                : copy.assignmentsTitle}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {activeTab === 'workers'
                ? copy.workersSubtitle
                : copy.assignmentsSubtitle}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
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

            {isAdmin && activeTab === 'workers' ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setRegisterModalOpen(true)}
                leftIcon={
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                }
              >
                {copy.registerWorkerButton}
              </Button>
            ) : null}
          </div>
        </div>

        {/* Clean underline route tabs */}
        <div
          className="mt-5 flex items-center gap-6 border-t border-border-soft pt-4"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'workers'}
            onClick={() => onTabChange('workers')}
            className={`inline-flex items-center gap-2 border-b-2 pb-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'workers'
                ? 'border-forest text-forest-dark'
                : 'border-transparent text-ink-secondary hover:text-forest-dark'
            }`}
          >
            <HardHat className="h-4 w-4" aria-hidden="true" />
            <span>{copy.tabs.workers}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'assignments'}
            onClick={() => onTabChange('assignments')}
            className={`inline-flex items-center gap-2 border-b-2 pb-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'assignments'
                ? 'border-forest text-forest-dark'
                : 'border-transparent text-ink-secondary hover:text-forest-dark'
            }`}
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            <span>{copy.tabs.assignments}</span>
            {assignmentSummary.verifiedAwaitingAssignment > 0 ? (
              <span className="inline-flex min-w-[20px] items-center justify-center rounded bg-forest px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none text-ink-white tabular-nums">
                {assignmentSummary.verifiedAwaitingAssignment}
              </span>
            ) : null}
          </button>
        </div>
      </section>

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
            <div>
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
          >
            {copy.retry}
          </Button>
        </div>
      ) : null}

      {activeTab === 'workers' ? (
        <>
          {/* Part 1: 5 Worker Overview Cards */}
          <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <StatCard
              label={copy.workerStats.total}
              value={isInitialLoading ? '—' : workerSummary.totalFieldWorkers}
              icon={HardHat}
              tone="neutral"
            />
            <StatCard
              label={copy.workerStats.active}
              value={isInitialLoading ? '—' : workerSummary.activeWorkers}
              icon={UserCheck}
              tone="resolved"
            />
            <StatCard
              label={copy.workerStats.inactive}
              value={isInitialLoading ? '—' : workerSummary.inactiveWorkers}
              icon={UserX}
              tone="pending"
            />
            <StatCard
              label={copy.workerStats.withActive}
              value={
                isInitialLoading
                  ? '—'
                  : workerSummary.workersWithActiveAssignments
              }
              icon={ClipboardList}
              tone="assigned"
            />
            <StatCard
              label={copy.workerStats.withCompleted}
              value={
                isInitialLoading
                  ? '—'
                  : workerSummary.workersWithCompletedSubmissions
              }
              icon={CheckCircle2}
              tone="in-progress"
            />
          </section>

          {/* Filters */}
          <section className="mt-6 rounded-lg border border-border-soft bg-surface p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={workerSearch}
                  onChange={(e) => setWorkerSearch(e.target.value)}
                  placeholder={copy.filters.workerSearchPlaceholder}
                  aria-label={copy.filters.workerSearchPlaceholder}
                  className="h-9 w-full rounded-md border border-border-soft bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                />
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setWorkerSearch('');
                  setWorkerVillageFilter('');
                  setWorkerAccountFilter('');
                  setWorkerAssignmentFilter('');
                }}
                leftIcon={
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                }
              >
                {copy.clearFilters}
              </Button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-secondary">
                  {copy.filters.villageLabel}
                </span>
                <select
                  value={workerVillageFilter}
                  onChange={(e) => setWorkerVillageFilter(e.target.value)}
                  className={FIELD_CLASS}
                >
                  <option value="">{copy.allOption}</option>
                  {(data?.villages ?? []).map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.village_name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-secondary">
                  {copy.filters.accountStatusLabel}
                </span>
                <select
                  value={workerAccountFilter}
                  onChange={(e) =>
                    setWorkerAccountFilter(e.target.value as AccountStatus | '')
                  }
                  className={FIELD_CLASS}
                >
                  <option value="">{copy.allOption}</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="PENDING">PENDING</option>
                  <option value="INACTIVE">INACTIVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-secondary">
                  {copy.filters.assignmentStatusLabel}
                </span>
                <select
                  value={workerAssignmentFilter}
                  onChange={(e) =>
                    setWorkerAssignmentFilter(
                      e.target.value as
                        | ''
                        | 'HAS_ACTIVE'
                        | 'NO_ACTIVE'
                        | 'WITH_COMPLETED'
                    )
                  }
                  className={FIELD_CLASS}
                >
                  <option value="">{copy.allOption}</option>
                  <option value="HAS_ACTIVE">{copy.filters.hasActive}</option>
                  <option value="NO_ACTIVE">{copy.filters.noActive}</option>
                  <option value="WITH_COMPLETED">
                    {copy.filters.withCompleted}
                  </option>
                </select>
              </label>
            </div>
          </section>

          {/* Worker Directory */}
          <section className="mt-6 rounded-lg border border-border-soft bg-surface">
            <div className="flex items-center justify-between border-b border-border-soft px-6 py-4">
              <h3 className="font-display text-base font-semibold text-forest-dark">
                {copy.directory.title}
              </h3>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                {filteredWorkers.length}
              </span>
            </div>

            {isInitialLoading ? (
              <div className="divide-y divide-border-soft px-6 py-2">
                {[0, 1, 2].map((idx) => (
                  <div key={idx} className="flex items-center gap-4 py-4">
                    <div className="h-4 w-36 animate-pulse rounded bg-sage-pale" />
                    <div className="h-4 w-28 animate-pulse rounded bg-sage-pale" />
                    <div className="h-5 w-20 animate-pulse rounded bg-sage-pale" />
                  </div>
                ))}
              </div>
            ) : (data?.workers.length ?? 0) === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-sage-pale text-forest">
                  <HardHat className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-4 font-display text-base font-semibold text-forest-dark">
                  {copy.directory.emptyTitle}
                </p>
                <p className="mt-1.5 max-w-md text-xs text-ink-secondary leading-relaxed">
                  {copy.directory.emptyBody}
                </p>
              </div>
            ) : filteredWorkers.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-ink-secondary">
                {copy.directory.filteredEmptyTitle}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-soft bg-canvas/60 text-xs font-medium text-ink-secondary">
                      <th scope="col" className="px-6 py-3 whitespace-nowrap">
                        {copy.directory.columns.name}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.directory.columns.mobile}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.directory.columns.email}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.directory.columns.village}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.directory.columns.accountStatus}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.directory.columns.workload}
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-3 text-right whitespace-nowrap"
                      >
                        {copy.directory.columns.action}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-soft">
                    {filteredWorkers.map((worker) => {
                      const villageName = worker.village_id
                        ? (data?.villagesById[worker.village_id]?.village_name ??
                          '—')
                        : '—';
                      const wl = data?.workloadByWorkerId[worker.id];
                      const activeCount = wl?.activeAssignments ?? 0;

                      return (
                        <tr
                          key={worker.id}
                          className="transition-colors hover:bg-sage-pale/40"
                        >
                          <td className="px-6 py-3.5 font-medium text-ink whitespace-nowrap">
                            {worker.full_name}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-ink-secondary whitespace-nowrap tabular-nums">
                            {worker.mobile_number || '—'}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-ink-secondary">
                            {worker.email || '—'}
                          </td>
                          <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap">
                            {villageName}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <StatusBadge
                              label={worker.account_status}
                              tone={
                                worker.account_status === 'ACTIVE'
                                  ? 'resolved'
                                  : 'neutral'
                              }
                              showIcon={false}
                            />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="font-mono text-xs font-medium text-forest-dark tabular-nums">
                              {activeCount} {copy.directory.activeTasksLabel}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-right whitespace-nowrap">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openWorkerProfile(worker.id)}
                              rightIcon={
                                <ArrowRight
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              }
                            >
                              {copy.directory.viewProfile}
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
        </>
      ) : (
        <>
          {/* Part 2: 5 Assignment Dashboard Cards */}
          <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <StatCard
              label={copy.assignmentStats.awaitingAssignment}
              value={
                isInitialLoading
                  ? '—'
                  : assignmentSummary.verifiedAwaitingAssignment
              }
              icon={ClipboardList}
              tone="pending"
            />
            <StatCard
              label={copy.assignmentStats.activeAssignments}
              value={
                isInitialLoading ? '—' : assignmentSummary.activeAssignments
              }
              icon={HardHat}
              tone="assigned"
            />
            <StatCard
              label={copy.assignmentStats.acceptedTasks}
              value={isInitialLoading ? '—' : assignmentSummary.acceptedTasks}
              icon={UserCheck}
              tone="in-progress"
            />
            <StatCard
              label={copy.assignmentStats.declinedTasks}
              value={isInitialLoading ? '—' : assignmentSummary.declinedTasks}
              icon={XCircle}
              tone="error"
            />
            <StatCard
              label={copy.assignmentStats.completionSubmissions}
              value={
                isInitialLoading ? '—' : assignmentSummary.completionSubmissions
              }
              icon={CheckCircle2}
              tone="resolved"
            />
          </section>

          {/* Assignment Search & Filters */}
          <section className="mt-6 rounded-lg border border-border-soft bg-surface p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={assignmentSearch}
                  onChange={(e) => setAssignmentSearch(e.target.value)}
                  placeholder={copy.filters.complaintSearchPlaceholder}
                  aria-label={copy.filters.complaintSearchPlaceholder}
                  className="h-9 w-full rounded-md border border-border-soft bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                />
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAssignmentSearch('');
                  setAssignmentStatusFilter('');
                  setAssignmentVillageFilter('');
                  setAssignmentDateFilter('');
                }}
                leftIcon={
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                }
              >
                {copy.clearFilters}
              </Button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-secondary">
                  {copy.filters.assignmentStatusLabel}
                </span>
                <select
                  value={assignmentStatusFilter}
                  onChange={(e) =>
                    setAssignmentStatusFilter(
                      e.target.value as
                        | ''
                        | WorkerAssignmentRow['assignment_status']
                    )
                  }
                  className={FIELD_CLASS}
                >
                  <option value="">{copy.allOption}</option>
                  <option value="ASSIGNED">ASSIGNED</option>
                  <option value="ACCEPTED">ACCEPTED</option>
                  <option value="DECLINED">DECLINED</option>
                  <option value="COMPLETED_SUBMITTED">
                    COMPLETED_SUBMITTED
                  </option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-secondary">
                  {copy.filters.villageLabel}
                </span>
                <select
                  value={assignmentVillageFilter}
                  onChange={(e) => setAssignmentVillageFilter(e.target.value)}
                  className={FIELD_CLASS}
                >
                  <option value="">{copy.allOption}</option>
                  {(data?.villages ?? []).map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.village_name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-secondary">
                  {copy.filters.assignmentDateLabel}
                </span>
                <input
                  type="date"
                  value={assignmentDateFilter}
                  onChange={(e) => setAssignmentDateFilter(e.target.value)}
                  className={`${FIELD_CLASS} tabular-nums`}
                />
              </label>
            </div>
          </section>

          {/* Verified Complaints Awaiting Assignment */}
          <section className="mt-6 rounded-lg border border-border-soft bg-surface">
            <div className="flex items-center justify-between border-b border-border-soft px-6 py-4">
              <h3 className="font-display text-base font-semibold text-forest-dark">
                {copy.assignments.awaitingQueueTitle}
              </h3>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                {filteredAwaitingComplaints.length}
              </span>
            </div>

            {filteredAwaitingComplaints.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-ink-secondary">
                {copy.assignments.awaitingQueueEmpty}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-soft bg-canvas/60 text-xs font-medium text-ink-secondary">
                      <th scope="col" className="px-6 py-3 whitespace-nowrap">
                        {copy.assignments.columns.complaintNo}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.assignments.columns.category}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.assignments.columns.village}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.assignments.columns.priority}
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-3 text-right whitespace-nowrap"
                      >
                        {copy.assignments.columns.action}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-soft">
                    {filteredAwaitingComplaints.map((c) => (
                      <tr key={c.id} className="hover:bg-sage-pale/40">
                        <td className="px-6 py-3.5 font-mono text-xs font-medium text-forest-dark whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenComplaint(c.id)}
                            className="hover:underline cursor-pointer text-info"
                          >
                            {c.complaint_number}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-ink">
                          {c.complaint_category}
                        </td>
                        <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap">
                          {data?.villagesById[c.village_id]?.village_name ?? '—'}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <StatusBadge
                            label={t.adminDashboard.priorityLabels[c.priority]}
                            tone={getPriorityTone(c.priority)}
                            showIcon={false}
                          />
                        </td>
                        <td className="px-6 py-3.5 text-right whitespace-nowrap">
                          {isAdmin ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() =>
                                setAssignModalState({
                                  open: true,
                                  mode: 'assign',
                                  complaint: c,
                                  previousAssignment: null,
                                })
                              }
                            >
                              {copy.assignments.assignButton}
                            </Button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Assignment Tracking Table */}
          <section className="mt-6 rounded-lg border border-border-soft bg-surface">
            <div className="flex items-center justify-between border-b border-border-soft px-6 py-4">
              <h3 className="font-display text-base font-semibold text-forest-dark">
                {copy.assignments.trackingTitle}
              </h3>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                {filteredAssignments.length}
              </span>
            </div>

            {filteredAssignments.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-ink-secondary">
                {copy.assignments.trackingEmpty}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-soft bg-canvas/60 text-xs font-medium text-ink-secondary">
                      <th scope="col" className="px-6 py-3 whitespace-nowrap">
                        {copy.assignments.columns.complaintNo}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.assignments.columns.workerName}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.assignments.columns.assignedDate}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.assignments.columns.assignmentStatus}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.assignments.columns.complaintStatus}
                      </th>
                      <th scope="col" className="px-4 py-3 whitespace-nowrap">
                        {copy.assignments.columns.lastUpdated}
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-3 text-right whitespace-nowrap"
                      >
                        {copy.assignments.columns.action}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-soft">
                    {filteredAssignments.map((a) => {
                      const complaint = data?.complaintsById[a.complaint_id];
                      const worker = data?.profilesById[a.worker_id];
                      const canReassign =
                        isAdmin &&
                        complaint &&
                        isComplaintReassignable(complaint, a);

                      return (
                        <tr key={a.id} className="hover:bg-sage-pale/40">
                          <td className="px-6 py-3.5 font-mono text-xs font-medium whitespace-nowrap">
                            {complaint ? (
                              <button
                                type="button"
                                onClick={() => onOpenComplaint(complaint.id)}
                                className="text-info hover:underline cursor-pointer"
                              >
                                {complaint.complaint_number}
                              </button>
                            ) : (
                              a.complaint_id
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-ink whitespace-nowrap">
                            {worker?.full_name ?? '—'}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-ink-secondary whitespace-nowrap tabular-nums">
                            {formatShortDate(a.assigned_at)}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <StatusBadge
                              label={a.assignment_status}
                              tone={getAssignmentBadgeTone(a.assignment_status)}
                              showIcon={false}
                            />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            {complaint ? (
                              <StatusBadge
                                label={complaint.status}
                                tone={getComplaintStatusTone(complaint.status)}
                              />
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-ink-muted whitespace-nowrap tabular-nums">
                            {formatDateTime(a.updated_at)}
                          </td>
                          <td className="px-6 py-3.5 text-right whitespace-nowrap">
                            {canReassign && complaint ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  setAssignModalState({
                                    open: true,
                                    mode: 'reassign',
                                    complaint,
                                    previousAssignment: a,
                                  })
                                }
                              >
                                {copy.assignments.reassignButton}
                              </Button>
                            ) : (
                              <span className="text-xs text-ink-muted">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Register Field Worker Modal */}
      <RegisterWorkerModal
        isOpen={registerModalOpen}
        villages={data?.villages ?? []}
        defaultVillageId={data?.defaultVillageId ?? null}
        onSuccess={handleWorkerRegistered}
        onClose={() => setRegisterModalOpen(false)}
        t={t}
      />

      {/* Assign / Reassign Complaint Modal */}
      <AssignComplaintModal
        isOpen={assignModalState.open}
        mode={assignModalState.mode}
        complaint={assignModalState.complaint}
        previousAssignment={assignModalState.previousAssignment}
        eligibleWorkers={data?.workers ?? []}
        workloadByWorkerId={data?.workloadByWorkerId ?? {}}
        isSubmitting={isSubmittingAssignment}
        onConfirm={(payload) => void handleConfirmAssignment(payload)}
        onClose={() =>
          setAssignModalState({
            open: false,
            mode: 'assign',
            complaint: null,
            previousAssignment: null,
          })
        }
        t={t}
      />

      <Toast
        toast={toast}
        onDismiss={() => setToast(null)}
        dismissLabel={t.user.dismiss}
      />
    </PageContainer>
  );
}
