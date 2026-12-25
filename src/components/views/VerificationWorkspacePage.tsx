import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  computeVerificationSummary,
  VERIFICATION_PENDING_STATUSES,
  verificationService,
  type VerificationWorkspaceData,
} from '../../services/verificationService';
import type { UserSession } from '../../types/auth';
import {
  COMPLAINT_STATUSES,
  type ComplaintPriority,
  type ComplaintStatus,
  type ReportingMethod,
} from '../../types/database';
import { Button } from '../ui/Button';
import { PageContainer } from '../ui/PageContainer';
import { StatCard } from '../ui/StatCard';
import { Toast, type ToastMessage } from '../ui/Toast';
import { VerificationQueueTable } from '../verification/VerificationQueueTable';
import { VerificationReviewWorkspace } from '../verification/VerificationReviewWorkspace';

export interface VerificationWorkspacePageProps {
  session: UserSession;
  initialComplaintId?: string | null;
  onReviewRouteChange?: (complaintId: string | null) => void;
  onOpenComplaintInManagement: (complaintId: string) => void;
  t: TranslationDictionary;
}

const PRIORITIES: readonly ComplaintPriority[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
] as const;

const REPORTING_METHODS: readonly ReportingMethod[] = [
  'WEB',
  'MOBILE',
  'VOLUNTEER_ASSISTED',
  'IVR',
  'OFFICE_DESK',
] as const;

type StatusFilterValue = 'AWAITING' | 'ALL' | ComplaintStatus;

const FIELD_CLASS =
  'h-9 w-full rounded-md border border-border-soft bg-surface px-3 text-xs text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest';

export function VerificationWorkspacePage({
  session,
  initialComplaintId = null,
  onReviewRouteChange,
  onOpenComplaintInManagement,
  t,
}: VerificationWorkspacePageProps) {
  const copy = t.verificationModule;
  const isAdmin = session.role === 'ADMINISTRATOR';

  const [data, setData] = useState<VerificationWorkspaceData | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<ComplaintPriority | ''>('');
  const [methodFilter, setMethodFilter] = useState<ReportingMethod | ''>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('AWAITING');

  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(
    initialComplaintId
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    setSelectedComplaintId(initialComplaintId);
  }, [initialComplaintId]);

  const showToast = useCallback((tone: ToastMessage['tone'], message: string) => {
    setToast({ id: Date.now(), tone, message });
  }, []);

  const selectComplaintForReview = useCallback(
    (complaintId: string | null) => {
      setSelectedComplaintId(complaintId);
      onReviewRouteChange?.(complaintId);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [onReviewRouteChange]
  );

  const loadWorkspace = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'initial') {
        setIsInitialLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setErrorMessage(null);

      const result = await verificationService.fetchWorkspaceData(session.id);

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
    void loadWorkspace('initial');
  }, [loadWorkspace]);

  const summary = useMemo(() => {
    if (!data) {
      return {
        awaitingVerification: 0,
        verifiedToday: 0,
        clarificationRequired: 0,
        rejected: 0,
        duplicateComplaints: 0,
      };
    }
    const verifiedSet = new Set(data.verifiedTodayComplaintIds);
    return computeVerificationSummary(data.complaints, verifiedSet);
  }, [data]);

  const filteredQueue = useMemo(() => {
    const list = data?.complaints ?? [];
    const pendingSet = new Set<ComplaintStatus>(VERIFICATION_PENDING_STATUSES);

    return list.filter((complaint) => {
      if (statusFilter === 'AWAITING') {
        if (!pendingSet.has(complaint.status)) return false;
      } else if (statusFilter !== 'ALL') {
        if (complaint.status !== statusFilter) return false;
      }

      if (categoryFilter && complaint.complaint_category !== categoryFilter) {
        return false;
      }
      if (dateFilter && complaint.submitted_at.slice(0, 10) !== dateFilter) {
        return false;
      }
      if (priorityFilter && complaint.priority !== priorityFilter) {
        return false;
      }
      if (methodFilter && complaint.reporting_method !== methodFilter) {
        return false;
      }
      return true;
    });
  }, [
    data?.complaints,
    statusFilter,
    categoryFilter,
    dateFilter,
    priorityFilter,
    methodFilter,
  ]);

  const hasNonDefaultFilters = Boolean(
    categoryFilter ||
      dateFilter ||
      priorityFilter ||
      methodFilter ||
      statusFilter !== 'AWAITING'
  );

  const handleClearFilters = () => {
    setCategoryFilter('');
    setDateFilter('');
    setPriorityFilter('');
    setMethodFilter('');
    setStatusFilter('AWAITING');
  };

  const statCards = [
    {
      key: 'awaiting',
      label: copy.stats.awaitingVerification,
      value: summary.awaitingVerification,
      icon: ClipboardCheck,
      tone: 'pending' as const,
    },
    {
      key: 'verifiedToday',
      label: copy.stats.verifiedToday,
      value: summary.verifiedToday,
      icon: CheckCircle2,
      tone: 'resolved' as const,
    },
    {
      key: 'clarification',
      label: copy.stats.clarificationRequired,
      value: summary.clarificationRequired,
      icon: MessageSquare,
      tone: 'info' as const,
    },
    {
      key: 'rejected',
      label: copy.stats.rejected,
      value: summary.rejected,
      icon: XCircle,
      tone: 'error' as const,
    },
    {
      key: 'duplicates',
      label: copy.stats.duplicateComplaints,
      value: summary.duplicateComplaints,
      icon: Copy,
      tone: 'neutral' as const,
    },
  ];

  return (
    <PageContainer>
      {selectedComplaintId ? (
        <VerificationReviewWorkspace
          complaintId={selectedComplaintId}
          adminUserId={session.id}
          isAdmin={isAdmin}
          allComplaints={data?.complaints ?? []}
          onBack={() => selectComplaintForReview(null)}
          onDecisionComplete={async (msg, tone = 'success') => {
            await loadWorkspace('refresh');
            showToast(tone, msg);
          }}
          onErrorToast={(msg) => showToast('error', msg)}
          onOpenComplaintInManagement={onOpenComplaintInManagement}
          t={t}
        />
      ) : (
        <>
          {/* Header */}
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
                onClick={() => void loadWorkspace('refresh')}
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
                onClick={() => void loadWorkspace(data ? 'refresh' : 'initial')}
                leftIcon={
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                }
              >
                {copy.retry}
              </Button>
            </div>
          ) : null}

          {/* 1. Five Verification Summary Cards */}
          <section
            className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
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

          {/* Filters */}
          <section className="mt-6 rounded-lg border border-border-soft bg-surface p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-ink-secondary tabular-nums">
                {copy.filters.showingCount.replace(
                  '{count}',
                  String(filteredQueue.length)
                )}
              </span>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                disabled={!hasNonDefaultFilters}
                leftIcon={
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                }
              >
                {copy.clearFilters}
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-secondary">
                  {copy.filters.categoryLabel}
                </span>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className={FIELD_CLASS}
                >
                  <option value="">{copy.allOption}</option>
                  {(data?.categories ?? []).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-secondary">
                  {copy.filters.dateLabel}
                </span>
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className={`${FIELD_CLASS} tabular-nums`}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-secondary">
                  {copy.filters.priorityLabel}
                </span>
                <select
                  value={priorityFilter}
                  onChange={(e) =>
                    setPriorityFilter(e.target.value as ComplaintPriority | '')
                  }
                  className={FIELD_CLASS}
                >
                  <option value="">{copy.allOption}</option>
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {t.adminDashboard.priorityLabels[priority]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-secondary">
                  {copy.filters.methodLabel}
                </span>
                <select
                  value={methodFilter}
                  onChange={(e) =>
                    setMethodFilter(e.target.value as ReportingMethod | '')
                  }
                  className={FIELD_CLASS}
                >
                  <option value="">{copy.allOption}</option>
                  {REPORTING_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {t.adminDashboard.reportingMethodLabels[method]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-secondary">
                  {copy.filters.statusLabel}
                </span>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as StatusFilterValue)
                  }
                  className={FIELD_CLASS}
                >
                  <option value="AWAITING">{copy.filters.awaitingPreset}</option>
                  <option value="ALL">{copy.filters.allStatuses}</option>
                  {COMPLAINT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          {/* 2. Verification Queue */}
          <div className="mt-6">
            <VerificationQueueTable
              complaints={filteredQueue}
              totalAwaitingCount={summary.awaitingVerification}
              isAwaitingPresetActive={statusFilter === 'AWAITING'}
              profilesById={data?.profilesById ?? {}}
              villagesById={data?.villagesById ?? {}}
              isLoading={isInitialLoading}
              onReview={(c) => selectComplaintForReview(c.id)}
              onClearFilters={handleClearFilters}
              t={t}
            />
          </div>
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
