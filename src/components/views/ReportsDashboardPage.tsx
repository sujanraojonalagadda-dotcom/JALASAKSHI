import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Download,
  Printer,
  RefreshCw,
} from 'lucide-react';
import {
  analyticsService,
  computeAnalytics,
  downloadCsvFile,
  formatDurationHours,
  type AnalyticsFilterState,
  type AnalyticsRawDataset,
  type DateRangePreset,
} from '../../services/analyticsService';
import type { Language } from '../../types/app';
import { formatDateTime, formatShortDate } from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';

export interface ReportsDashboardPageProps {
  language: Language;
  onBackToAnalytics: () => void;
}

const DATE_PRESETS: Array<{ id: DateRangePreset; en: string; te: string }> = [
  { id: '7d', en: 'Last 7 days', te: 'గత 7 రోజులు' },
  { id: '30d', en: 'Last 30 days', te: 'గత 30 రోజులు' },
  { id: '3m', en: 'Last 3 months', te: 'గత 3 నెలలు' },
  { id: '6m', en: 'Last 6 months', te: 'గత 6 నెలలు' },
  { id: '12m', en: 'Last 12 months', te: 'గత 12 నెలలు' },
  { id: 'custom', en: 'Custom range', te: 'తేదీ ఎంపిక' },
];

export function ReportsDashboardPage({
  language,
  onBackToAnalytics,
}: ReportsDashboardPageProps) {
  const isTe = language === 'te';

  const [dataset, setDataset] = useState<AnalyticsRawDataset | null>(null);
  const [isLoading, setIsLoading] = useState(true);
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

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    const res = await analyticsService.fetchDataset();
    setIsLoading(false);
    if (res.error || !res.data) {
      setErrorMsg(res.error || 'Unable to load report data.');
      return;
    }
    setDataset(res.data);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const analytics = useMemo(() => {
    if (!dataset) return null;
    return computeAnalytics(dataset, filter);
  }, [dataset, filter]);

  const patchFilter = (patch: Partial<AnalyticsFilterState>) => {
    setFilter((prev) => ({ ...prev, ...patch }));
  };

  const villagesById = useMemo(() => {
    const map = new Map<string, { name: string; mandal: string; district: string }>();
    for (const v of dataset?.villages ?? []) {
      map.set(v.id, { name: v.village_name, mandal: v.mandal, district: v.district });
    }
    return map;
  }, [dataset]);

  const stamp = new Date().toISOString().slice(0, 10);

  const exportComplaintsCsv = () => {
    if (!analytics) return;
    downloadCsvFile(
      `jalasakhi_complaints_${stamp}.csv`,
      [
        'Complaint Number',
        'Category',
        'Status',
        'Priority',
        'Reporting Method',
        'Village',
        'Mandal',
        'District',
        'Submitted At',
        'Resolved At',
      ],
      analytics.filteredComplaints.map((c) => {
        const v = villagesById.get(c.village_id);
        return [
          c.complaint_number,
          c.complaint_category,
          c.status,
          c.priority,
          c.reporting_method,
          v?.name ?? '',
          v?.mandal ?? '',
          v?.district ?? '',
          formatDateTime(c.submitted_at),
          analytics.resolvedAtByComplaint.get(c.id)
            ? formatDateTime(analytics.resolvedAtByComplaint.get(c.id))
            : '',
        ];
      })
    );
  };

  const exportVillagesCsv = () => {
    if (!analytics) return;
    downloadCsvFile(
      `jalasakhi_villages_summary_${stamp}.csv`,
      [
        'Village',
        'Mandal',
        'District',
        'State',
        'Total Complaints',
        'Pending',
        'In Progress',
        'Resolved',
        'Rejected',
        'Avg Resolution Time',
      ],
      analytics.villageAnalytics.map((v) => [
        v.villageName,
        v.mandal,
        v.district,
        v.state,
        v.total,
        v.pending,
        v.inProgress,
        v.resolved,
        v.rejected,
        formatDurationHours(v.averageResolutionHours),
      ])
    );
  };

  const exportCategoriesCsv = () => {
    if (!analytics) return;
    downloadCsvFile(
      `jalasakhi_categories_summary_${stamp}.csv`,
      ['Category', 'Total', 'Percentage (%)', 'Resolved', 'Pending', 'In Progress', 'Rejected'],
      analytics.categoryAnalytics.map((c) => [
        c.category,
        c.total,
        c.percentage,
        c.resolved,
        c.pending,
        c.inProgress,
        c.rejected,
      ])
    );
  };

  const exportWorkersCsv = () => {
    if (!analytics) return;
    downloadCsvFile(
      `jalasakhi_worker_performance_${stamp}.csv`,
      [
        'Worker Name',
        'Village',
        'Account Status',
        'Total Assignments',
        'Accepted',
        'Declined',
        'Completion Submitted',
        'Resolved Complaints',
        'Avg Resolution Time',
      ],
      analytics.workerPerformance.map((w) => [
        w.workerName,
        w.villageName ?? '',
        w.accountStatus,
        w.totalAssignments,
        w.acceptedAssignments,
        w.declinedAssignments,
        w.completionSubmitted,
        w.resolvedComplaints,
        formatDurationHours(w.averageResolutionHours),
      ])
    );
  };

  if (isLoading && !dataset) {
    return (
      <div className="mx-auto max-w-[1280px] space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <div className="h-10 w-56 rounded-md bg-border-soft animate-pulse" />
        <div className="h-44 rounded-lg border border-border-soft bg-surface animate-pulse" />
      </div>
    );
  }

  if (errorMsg || !dataset || !analytics) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-error/40 bg-surface p-6 text-center space-y-3">
          <AlertCircle className="mx-auto h-7 w-7 text-error" aria-hidden="true" />
          <p className="text-sm text-ink-secondary">{errorMsg || 'No data loaded.'}</p>
          <Button variant="outline" size="md" onClick={() => void loadData()}>
            {isTe ? 'మళ్లీ ప్రయత్నించండి' : 'Retry'}
          </Button>
        </div>
      </div>
    );
  }

  const reportCards = [
    {
      title: isTe ? 'ఫిర్యాదుల రిజిస్టర్ (CSV)' : 'Complaints Register (CSV)',
      desc: isTe
        ? 'ఎంచుకున్న తేదీలలో వచ్చిన అన్ని ఫిర్యాదుల జాబితా.'
        : 'Row-by-row export of filtered complaints with status, priority, village, and timestamps.',
      count: `${analytics.filteredComplaints.length} ${isTe ? 'రికార్డులు' : 'rows'}`,
      onExport: exportComplaintsCsv,
    },
    {
      title: isTe ? 'గ్రామాల వారీ సారాంశం (CSV)' : 'Village-Wise Summary (CSV)',
      desc: isTe
        ? 'జిల్లా, మండలం మరియు గ్రామాల వారీగా మొత్తం, పెండింగ్, పరిష్కార సంఖ్యలు.'
        : 'Aggregated complaint counts and average resolution time per village.',
      count: `${analytics.villageAnalytics.length} ${isTe ? 'గ్రామాలు' : 'villages'}`,
      onExport: exportVillagesCsv,
    },
    {
      title: isTe ? 'వర్గాల వారీ నివేదిక (CSV)' : 'Category Breakdown (CSV)',
      desc: isTe
        ? 'ప్రతి సమస్య వర్గంలో వచ్చిన ఫిర్యాదులు మరియు శాతాలు.'
        : 'Counts, percentages, resolved, and pending figures per complaint category.',
      count: `${analytics.categoryAnalytics.length} ${isTe ? 'వర్గాలు' : 'categories'}`,
      onExport: exportCategoriesCsv,
    },
    {
      title: isTe ? 'ఫీల్డ్ వర్కర్ పనితీరు (CSV)' : 'Worker Performance Report (CSV)',
      desc: isTe
        ? 'అసైన్‌మెంట్‌లు, స్వీకరణలు, తిరస్కరణలు మరియు పరిష్కార సమయం.'
        : 'Assignment totals, accepted/declined counts, and average resolution times by worker.',
      count: `${analytics.workerPerformance.length} ${isTe ? 'వర్కర్లు' : 'workers'}`,
      onExport: exportWorkersCsv,
    },
  ];

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between print:hidden">
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onBackToAnalytics}
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          >
            {isTe ? 'విశ్లేషణ డాష్‌బోర్డ్‌కు తిరిగి' : 'Back to Analytics'}
          </Button>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-forest-dark">
            {isTe ? 'నివేదికలు & ఎగుమతి' : 'Reports & Exports'}
          </h2>
          <p className="mt-1 text-xs text-ink-secondary">
            {isTe
              ? 'వాస్తవ Supabase డేటా నుండి మాత్రమే CSV మరియు ప్రింట్ నివేదికలు రూపొందించబడతాయి.'
              : 'All CSV exports and printable summaries are generated directly from live Supabase records.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="md"
            onClick={() => void loadData()}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            {isTe ? 'రిఫ్రెష్' : 'Refresh'}
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={() => window.print()}
            leftIcon={<Printer className="h-4 w-4" aria-hidden="true" />}
          >
            {isTe ? 'నివేదిక ప్రింట్ చేయండి' : 'Print Summary Report'}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <section className="rounded-lg border border-border-soft bg-surface p-4 space-y-3 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          {DATE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={filter.preset === p.id}
              onClick={() => patchFilter({ preset: p.id })}
              className={`min-h-[36px] rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                filter.preset === p.id
                  ? 'border-forest bg-forest text-ink-white'
                  : 'border-border-soft bg-canvas text-ink-secondary hover:bg-sage-pale'
              }`}
            >
              {isTe ? p.te : p.en}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 pt-1">
          {filter.preset === 'custom' ? (
            <>
              <input
                type="date"
                aria-label="From date"
                value={filter.customFrom}
                onChange={(e) => patchFilter({ customFrom: e.target.value })}
                className="h-9 rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink"
              />
              <input
                type="date"
                aria-label="To date"
                value={filter.customTo}
                onChange={(e) => patchFilter({ customTo: e.target.value })}
                className="h-9 rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink"
              />
            </>
          ) : null}

          <select
            aria-label="District"
            value={filter.district}
            onChange={(e) =>
              patchFilter({ district: e.target.value, mandal: '', villageId: '' })
            }
            className="h-9 rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink"
          >
            <option value="">{isTe ? 'అన్ని జిల్లాలు' : 'All Districts'}</option>
            {analytics.districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Mandal"
            value={filter.mandal}
            onChange={(e) => patchFilter({ mandal: e.target.value, villageId: '' })}
            className="h-9 rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink"
          >
            <option value="">{isTe ? 'అన్ని మండలాలు' : 'All Mandals'}</option>
            {analytics.mandals.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* CSV Download Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 print:hidden">
        {reportCards.map((card) => (
          <article
            key={card.title}
            className="flex flex-col justify-between gap-4 rounded-lg border border-border-soft bg-surface p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-forest-dark">
                  {card.title}
                </h3>
                <span className="font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
                  {card.count}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-ink-secondary leading-relaxed">
                {card.desc}
              </p>
            </div>
            <div>
              <Button
                variant="outline"
                size="md"
                onClick={card.onExport}
                leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
              >
                {isTe ? 'CSV డౌన్‌లోడ్' : 'Download CSV'}
              </Button>
            </div>
          </article>
        ))}
      </section>

      {/* Printable Official Summary Preview */}
      <section className="rounded-lg border border-border-soft bg-surface p-6 space-y-5">
        <div className="border-b border-border-soft pb-4">
          <h3 className="font-display text-xl font-bold text-forest-dark">
            JALASAKHI — {isTe ? 'నీటి ఫిర్యాదుల సారాంశ నివేదిక' : 'Water Complaint Summary Report'}
          </h3>
          <p className="mt-1 text-xs text-ink-secondary tabular-nums">
            {formatShortDate(new Date(analytics.dateBounds.startMs).toISOString())} –{' '}
            {formatShortDate(new Date(analytics.dateBounds.endMs).toISOString())} ·{' '}
            {isTe ? 'రూపొందించిన సమయం' : 'Generated'}: {formatDateTime(dataset.fetchedAt)}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
          {[
            { l: isTe ? 'మొత్తం ఫిర్యాదులు' : 'Total Complaints', v: analytics.summary.totalComplaints },
            { l: isTe ? 'పరిశీలన పెండింగ్' : 'Pending Verification', v: analytics.summary.pendingVerification },
            { l: isTe ? 'పనిలో ఉన్నవి' : 'In Progress / Assigned', v: analytics.summary.assignedComplaints + analytics.summary.inProgressComplaints },
            { l: isTe ? 'పరిష్కారమైనవి' : 'Resolved', v: analytics.summary.resolvedComplaints },
            { l: isTe ? 'ధృవీకరించబడినవి' : 'Verified', v: analytics.summary.verifiedComplaints },
            { l: isTe ? 'తిరస్కరించబడినవి' : 'Rejected', v: analytics.summary.rejectedComplaints },
            { l: isTe ? 'సగటు పరిష్కార సమయం' : 'Avg Resolution Time', v: formatDurationHours(analytics.summary.averageResolutionHours) },
            { l: isTe ? 'గ్రామాలు' : 'Villages Covered', v: analytics.villageAnalytics.length },
          ].map((item) => (
            <div key={item.l} className="rounded-md border border-border-soft bg-canvas p-3">
              <dt className="text-ink-muted">{item.l}</dt>
              <dd className="mt-1 font-mono text-lg font-bold text-forest-dark tabular-nums">
                {item.v}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
