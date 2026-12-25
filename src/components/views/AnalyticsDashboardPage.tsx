import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  FileDown,
  HardHat,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  analyticsService,
  computeAnalytics,
  formatDurationHours,
  type AnalyticsFilterState,
  type AnalyticsRawDataset,
  type DateRangePreset,
} from '../../services/analyticsService';
import type { Language } from '../../types/app';
import { AnalyticsCharts } from '../analytics/AnalyticsCharts';
import { CategoryAndWorkerSection } from '../analytics/CategoryAndWorkerSection';
import { VillageAnalyticsSection } from '../analytics/VillageAnalyticsSection';
import { formatDateTime } from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';

export interface AnalyticsDashboardPageProps {
  language: Language;
  onOpenReports: () => void;
  onOpenComplaint: (complaintId: string) => void;
}

const DATE_PRESETS: Array<{ id: DateRangePreset; en: string; te: string }> = [
  { id: '7d', en: 'Last 7 days', te: 'గత 7 రోజులు' },
  { id: '30d', en: 'Last 30 days', te: 'గత 30 రోజులు' },
  { id: '3m', en: 'Last 3 months', te: 'గత 3 నెలలు' },
  { id: '6m', en: 'Last 6 months', te: 'గత 6 నెలలు' },
  { id: '12m', en: 'Last 12 months', te: 'గత 12 నెలలు' },
  { id: 'custom', en: 'Custom range', te: 'తేదీ ఎంపిక' },
];

export function AnalyticsDashboardPage({
  language,
  onOpenReports,
  onOpenComplaint,
}: AnalyticsDashboardPageProps) {
  const isTe = language === 'te';

  const [dataset, setDataset] = useState<AnalyticsRawDataset | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [filter, setFilter] = useState<AnalyticsFilterState>(() => {
    const today = new Date().toISOString().slice(0, 10);
    const thirtyAgo = new Date(Date.now() - 29 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    return {
      preset: '30d',
      customFrom: thirtyAgo,
      customTo: today,
      district: '',
      mandal: '',
      villageId: '',
      villageSearch: '',
    };
  });

  const loadData = useCallback(async (silent = false) => {
    if (silent) setIsRefreshing(true);
    else setIsLoading(true);
    setErrorMsg(null);

    const res = await analyticsService.fetchDataset();
    setIsLoading(false);
    setIsRefreshing(false);

    if (res.error || !res.data) {
      setErrorMsg(res.error || 'Unable to load analytics data.');
      return;
    }
    setDataset(res.data);
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const analytics = useMemo(() => {
    if (!dataset) return null;
    return computeAnalytics(dataset, filter);
  }, [dataset, filter]);

  const patchFilter = (patch: Partial<AnalyticsFilterState>) => {
    setFilter((prev) => ({ ...prev, ...patch }));
  };

  if (isLoading && !dataset) {
    return (
      <div className="mx-auto max-w-[1280px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="h-10 w-64 rounded-md bg-border-soft animate-pulse" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-lg border border-border-soft bg-surface animate-pulse"
            />
          ))}
        </div>
        <div className="h-72 rounded-lg border border-border-soft bg-surface animate-pulse" />
      </div>
    );
  }

  if (errorMsg && !dataset) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-error/40 bg-surface p-6 text-center space-y-3">
          <AlertCircle className="mx-auto h-7 w-7 text-error" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-forest-dark">
            {isTe ? 'విశ్లేషణ డేటా లోడ్ కాలేదు' : 'Unable to Load Analytics'}
          </h2>
          <p className="text-sm text-ink-secondary">{errorMsg}</p>
          <Button variant="outline" size="md" onClick={() => void loadData(false)}>
            {isTe ? 'మళ్లీ ప్రయత్నించండి' : 'Retry'}
          </Button>
        </div>
      </div>
    );
  }

  if (!dataset || !analytics) return null;

  const s = analytics.summary;
  const kpiCards = [
    {
      label: isTe ? 'మొత్తం ఫిర్యాదులు' : 'Total Complaints',
      value: String(s.totalComplaints),
      icon: BarChart3,
      tone: 'text-forest',
    },
    {
      label: isTe ? 'పరిశీలన పెండింగ్' : 'Pending Verification',
      value: String(s.pendingVerification),
      icon: Clock,
      tone: 'text-warning',
    },
    {
      label: isTe ? 'ధృవీకరించబడినవి' : 'Verified Complaints',
      value: String(s.verifiedComplaints),
      icon: ShieldCheck,
      tone: 'text-info',
    },
    {
      label: isTe ? 'కేటాయించినవి' : 'Assigned Complaints',
      value: String(s.assignedComplaints),
      icon: UserCheck,
      tone: 'text-info',
    },
    {
      label: isTe ? 'పనిలో ఉన్నవి' : 'Complaints In Progress',
      value: String(s.inProgressComplaints),
      icon: Wrench,
      tone: 'text-forest',
    },
    {
      label: isTe ? 'పరిష్కారమైనవి' : 'Resolved Complaints',
      value: String(s.resolvedComplaints),
      icon: CheckCircle2,
      tone: 'text-success',
    },
    {
      label: isTe ? 'తిరస్కరించబడినవి' : 'Rejected Complaints',
      value: String(s.rejectedComplaints),
      icon: XCircle,
      tone: 'text-error',
    },
    {
      label: isTe ? 'సగటు పరిష్కార సమయం' : 'Average Resolution Time',
      value: formatDurationHours(s.averageResolutionHours),
      icon: HardHat,
      tone: 'text-forest-dark',
      hint:
        s.resolvedWithTimestampCount > 0
          ? isTe
            ? `${s.resolvedWithTimestampCount} రికార్డుల ఆధారంగా`
            : `From ${s.resolvedWithTimestampCount} resolved record(s)`
          : isTe
            ? 'పరిష్కార రికార్డులు లేవు'
            : 'No resolved timestamps yet',
    },
  ];

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
            {isTe ? 'విశ్లేషణ డాష్‌బోర్డ్' : 'Analytics Dashboard'}
          </h2>
          <p className="mt-1 text-xs text-ink-secondary tabular-nums">
            {isTe
              ? `వాస్తవ Supabase రికార్డులు · చివరిగా అప్‌డేట్: ${formatDateTime(dataset.fetchedAt)}`
              : `Live Supabase records · Last refreshed: ${formatDateTime(dataset.fetchedAt)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="md"
            disabled={isRefreshing}
            onClick={() => void loadData(true)}
            leftIcon={
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            }
          >
            {isTe ? 'రిఫ్రెష్' : 'Refresh'}
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={onOpenReports}
            leftIcon={<FileDown className="h-4 w-4" aria-hidden="true" />}
          >
            {isTe ? 'నివేదికలు & ఎగుమతి' : 'Reports & Export'}
          </Button>
        </div>
      </div>

      {/* Date Range Filters */}
      <section className="rounded-lg border border-border-soft bg-surface p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {DATE_PRESETS.map((p) => {
            const active = filter.preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => patchFilter({ preset: p.id })}
                className={`min-h-[36px] rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'border-forest bg-forest text-ink-white'
                    : 'border-border-soft bg-canvas text-ink-secondary hover:bg-sage-pale'
                }`}
              >
                {isTe ? p.te : p.en}
              </button>
            );
          })}
        </div>

        {filter.preset === 'custom' ? (
          <div className="flex flex-wrap items-end gap-3 border-t border-border-soft pt-3 text-xs">
            <div>
              <label htmlFor="an-from" className="block font-medium text-ink">
                {isTe ? 'నుండి' : 'From date'}
              </label>
              <input
                id="an-from"
                type="date"
                value={filter.customFrom}
                onChange={(e) => patchFilter({ customFrom: e.target.value })}
                className="mt-1 h-9 rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink focus:border-forest focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="an-to" className="block font-medium text-ink">
                {isTe ? 'వరకు' : 'To date'}
              </label>
              <input
                id="an-to"
                type="date"
                value={filter.customTo}
                onChange={(e) => patchFilter({ customTo: e.target.value })}
                className="mt-1 h-9 rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink focus:border-forest focus:outline-none"
              />
            </div>
          </div>
        ) : null}
      </section>

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-error/40 bg-error/10 p-3 text-xs text-error"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {/* 8 Summary KPI Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.label}
              className="rounded-lg border border-border-soft bg-surface p-4 sm:p-5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-ink-secondary leading-snug">
                  {card.label}
                </p>
                <Icon className={`h-4 w-4 shrink-0 ${card.tone}`} aria-hidden="true" />
              </div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-forest-dark tabular-nums leading-none">
                {card.value}
              </p>
              {card.hint ? (
                <p className="text-[11px] text-ink-muted">{card.hint}</p>
              ) : null}
            </article>
          );
        })}
      </section>

      {/* Interactive Trend & Status Charts */}
      <AnalyticsCharts
        language={language}
        timeSeries={analytics.timeSeries}
        monthlySeries={analytics.monthlySeries}
        statusDistribution={analytics.statusDistribution}
        pendingVsResolved={analytics.pendingVsResolved}
      />

      {/* Village-Wise Analytics & Drill-down */}
      <VillageAnalyticsSection
        language={language}
        villages={analytics.villageAnalytics}
        allVillagesCount={dataset.villages.length}
        districts={analytics.districts}
        mandals={analytics.mandals}
        filter={filter}
        onFilterChange={patchFilter}
        filteredComplaints={analytics.filteredComplaints}
        onOpenComplaint={onOpenComplaint}
      />

      {/* Category & Field Worker Performance Analytics */}
      <CategoryAndWorkerSection
        language={language}
        categories={analytics.categoryAnalytics}
        workers={analytics.workerPerformance}
      />
    </div>
  );
}
