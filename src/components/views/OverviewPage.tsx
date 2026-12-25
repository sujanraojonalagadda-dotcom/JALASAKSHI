import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CalendarDays,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { OVERVIEW_STAT_META, type OverviewStatKey } from '../../config/navigation';
import type { TranslationDictionary } from '../../config/translations';
import {
  adminDashboardService,
  type AdminDashboardData,
} from '../../services/adminDashboardService';
import type { NavId } from '../../types/app';
import type { UserSession } from '../../types/auth';
import type { ComplaintRow } from '../../types/database';
import { ComplaintDetailModal } from '../dashboard/ComplaintDetailModal';
import { ComplaintTrendsChart } from '../dashboard/ComplaintTrendsChart';
import {
  formatCurrentDate,
  formatTimeOnly,
} from '../dashboard/dashboardFormatters';
import { QuickActionsCard } from '../dashboard/QuickActionsCard';
import { RecentComplaintsTable } from '../dashboard/RecentComplaintsTable';
import { VerificationQueueCard } from '../dashboard/VerificationQueueCard';
import { WaterSupplyOverviewCard } from '../dashboard/WaterSupplyOverviewCard';
import { WorkerOverviewCard } from '../dashboard/WorkerOverviewCard';
import { Button } from '../ui/Button';
import { PageContainer } from '../ui/PageContainer';
import { StatCard } from '../ui/StatCard';

export interface OverviewPageProps {
  session: UserSession;
  onSelectNav: (nav: NavId) => void;
  t: TranslationDictionary;
}

const EMPTY_SUMMARY = {
  totalComplaints: 0,
  pendingVerification: 0,
  verifiedOrAssigned: 0,
  inProgress: 0,
  resolved: 0,
};

const EMPTY_WORKERS = {
  totalFieldWorkers: 0,
  activeWorkers: 0,
  workersWithAssignedTasks: 0,
  workersWithPendingTasks: 0,
};

const STAT_KEY_MAP: Record<OverviewStatKey, keyof typeof EMPTY_SUMMARY> = {
  total: 'totalComplaints',
  pending: 'pendingVerification',
  assigned: 'verifiedOrAssigned',
  inProgress: 'inProgress',
  resolved: 'resolved',
};

export function OverviewPage({ session, onSelectNav, t }: OverviewPageProps) {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedComplaint, setSelectedComplaint] =
    useState<ComplaintRow | null>(null);

  const loadDashboard = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'initial') {
        setIsInitialLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setErrorMessage(null);

      const result = await adminDashboardService.fetchDashboardData({
        adminUserId: session.id,
      });

      if (result.error || !result.data) {
        setErrorMessage(result.error || t.adminDashboard.errorTitle);
      } else {
        setData(result.data);
      }

      setIsInitialLoading(false);
      setIsRefreshing(false);
    },
    [session.id, t.adminDashboard.errorTitle]
  );

  useEffect(() => {
    void loadDashboard('initial');
  }, [loadDashboard]);

  const adminName =
    data?.profile?.full_name || session.displayName || t.roles.ADMINISTRATOR.label;

  const villageName =
    data?.village?.village_name ||
    session.villageName ||
    t.adminDashboard.allVillages;

  const mandal = data?.village?.mandal ?? session.mandal;
  const district = data?.village?.district ?? session.district;

  const mandalDistrictText =
    mandal && district
      ? t.adminDashboard.mandalDistrictFormat
          .replace('{mandal}', mandal)
          .replace('{district}', district)
      : mandal || district || '';

  const summary = data?.summary ?? EMPTY_SUMMARY;
  const workerStats = data?.workerStats ?? EMPTY_WORKERS;
  const villagesById = data?.villagesById ?? {};
  const unreadCount = data?.unreadNotificationsCount ?? 0;

  return (
    <PageContainer>
      {/* 1. Dashboard Header */}
      <section className="rounded-lg border border-border-soft bg-surface p-6 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink-secondary">
              {t.adminDashboard.welcomeGreeting}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-forest-dark sm:text-[28px] leading-tight">
              {adminName}
            </h2>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <MapPin
                  className="h-3.5 w-3.5 shrink-0 text-forest"
                  aria-hidden="true"
                />
                <span className="font-medium text-ink">{villageName}</span>
                {mandalDistrictText ? (
                  <>
                    <span aria-hidden="true" className="text-ink-muted">
                      ·
                    </span>
                    <span>{mandalDistrictText}</span>
                  </>
                ) : null}
              </span>

              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <CalendarDays
                  className="h-3.5 w-3.5 shrink-0 text-info"
                  aria-hidden="true"
                />
                <span>{formatCurrentDate()}</span>
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:pt-1">
            {data?.lastRefreshedAt ? (
              <span className="mr-1 text-xs text-ink-muted tabular-nums whitespace-nowrap">
                {t.adminDashboard.lastUpdatedFormat.replace(
                  '{time}',
                  formatTimeOnly(data.lastRefreshedAt)
                )}
              </span>
            ) : null}

            <Button
              variant="secondary"
              size="sm"
              onClick={() => void loadDashboard('refresh')}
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
              {isRefreshing
                ? t.adminDashboard.refreshing
                : t.adminDashboard.refresh}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => onSelectNav('notifications')}
              aria-label={
                unreadCount > 0
                  ? `${t.adminDashboard.notificationsButton} (${unreadCount} ${t.adminDashboard.unreadLabel})`
                  : t.adminDashboard.notificationsButton
              }
              leftIcon={<Bell className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              <span>{t.adminDashboard.notificationsButton}</span>
              {unreadCount > 0 ? (
                <span className="ml-1 inline-flex min-w-[20px] items-center justify-center rounded bg-forest px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none text-ink-white tabular-nums">
                  {unreadCount}
                </span>
              ) : null}
            </Button>
          </div>
        </div>
      </section>

      {/* Error banner with retry */}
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
                {t.adminDashboard.errorTitle}
              </p>
              <p className="mt-0.5 text-xs text-ink break-words">
                {errorMessage}
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadDashboard(data ? 'refresh' : 'initial')}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.adminDashboard.retry}
          </Button>
        </div>
      ) : null}

      {/* 2. Five Summary Cards */}
      <section className="mt-7" aria-labelledby="overview-stats-heading">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h3
            id="overview-stats-heading"
            className="font-display text-base font-semibold text-forest-dark"
          >
            {t.overview.summarySectionTitle}
          </h3>
          <p className="text-xs text-ink-muted">
            {isInitialLoading
              ? t.adminDashboard.loadingLabel
              : t.adminDashboard.summarySubtitleLive}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {OVERVIEW_STAT_META.map((stat) => {
            const copy = t.overview.stats[stat.key];
            const metricKey = STAT_KEY_MAP[stat.key];
            return (
              <StatCard
                key={stat.key}
                label={copy.label}
                value={isInitialLoading ? '—' : summary[metricKey]}
                caption={copy.caption}
                icon={stat.icon}
                tone={stat.tone}
              />
            );
          })}
        </div>
      </section>

      {/* 3. Complaint Trends + Quick Actions */}
      <section className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8">
          <ComplaintTrendsChart
            trends={data?.trends ?? []}
            isLoading={isInitialLoading}
            t={t}
          />
        </div>
        <div className="lg:col-span-4">
          <QuickActionsCard onSelectNav={onSelectNav} t={t} />
        </div>
      </section>

      {/* 4. Complaint Overview (Recent Complaints Table) */}
      <div className="mt-7">
        <RecentComplaintsTable
          complaints={data?.recentComplaints ?? []}
          villagesById={villagesById}
          isLoading={isInitialLoading}
          onViewDetails={(complaint) => setSelectedComplaint(complaint)}
          onViewAll={() => onSelectNav('complaints')}
          t={t}
        />
      </div>

      {/* 5. Verification Queue + Worker Overview */}
      <section className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8">
          <VerificationQueueCard
            queue={data?.verificationQueue ?? []}
            totalPendingCount={summary.pendingVerification}
            isLoading={isInitialLoading}
            onOpenVerification={() => onSelectNav('verification')}
            t={t}
          />
        </div>
        <div className="lg:col-span-4">
          <WorkerOverviewCard
            stats={workerStats}
            isLoading={isInitialLoading}
            onManageWorkers={() => onSelectNav('workers')}
            t={t}
          />
        </div>
      </section>

      {/* 6. Water Supply Overview */}
      <div className="mt-7">
        <WaterSupplyOverviewCard
          schedules={data?.waterSchedules ?? []}
          villagesById={villagesById}
          isLoading={isInitialLoading}
          onManageSchedule={() => onSelectNav('water-schedule')}
          t={t}
        />
      </div>

      {/* Read-only Complaint Details Modal */}
      <ComplaintDetailModal
        complaint={selectedComplaint}
        village={
          selectedComplaint
            ? (villagesById[selectedComplaint.village_id] ?? null)
            : null
        }
        onClose={() => setSelectedComplaint(null)}
        onNavigate={onSelectNav}
        t={t}
      />
    </PageContainer>
  );
}
