import { useState } from 'react';
import type {
  StatusDistributionItem,
  TimeSeriesPoint,
} from '../../services/analyticsService';
import type { Language } from '../../types/app';

export interface AnalyticsChartsProps {
  language: Language;
  timeSeries: TimeSeriesPoint[];
  monthlySeries: TimeSeriesPoint[];
  statusDistribution: StatusDistributionItem[];
  pendingVsResolved: {
    pending: number;
    inProgress: number;
    resolved: number;
    otherClosed: number;
  };
}

const STATUS_COLORS = [
  'var(--color-deep-forest)',
  'var(--color-status-success)',
  'var(--color-status-info)',
  'var(--color-status-warning)',
  'var(--color-water-blue)',
  'var(--color-status-error)',
  'var(--color-status-pending)',
  'var(--color-muted-sage)',
];

function niceMax(val: number): number {
  if (val <= 4) return 4;
  if (val <= 10) return Math.ceil(val / 2) * 2;
  if (val <= 50) return Math.ceil(val / 10) * 10;
  return Math.ceil(val / 20) * 20;
}

export function AnalyticsCharts({
  language,
  timeSeries,
  monthlySeries,
  statusDistribution,
  pendingVsResolved,
}: AnalyticsChartsProps) {
  const isTe = language === 'te';
  const [hoveredTimeIdx, setHoveredTimeIdx] = useState<number | null>(null);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [hoveredStatusIdx, setHoveredStatusIdx] = useState<number | null>(null);

  const timeMax = niceMax(
    Math.max(0, ...timeSeries.map((p) => Math.max(p.received, p.resolved)))
  );
  const monthMax = niceMax(
    Math.max(0, ...monthlySeries.map((p) => Math.max(p.received, p.resolved)))
  );

  const totalPvr =
    pendingVsResolved.pending +
    pendingVsResolved.inProgress +
    pendingVsResolved.resolved +
    pendingVsResolved.otherClosed;

  const pct = (n: number) =>
    totalPvr > 0 ? Math.round((n / totalPvr) * 1000) / 10 : 0;

  // Dual line chart geometry
  const W = 640;
  const H = 220;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xFor = (idx: number, len: number) =>
    len <= 1 ? padL + innerW / 2 : padL + (idx / (len - 1)) * innerW;
  const yFor = (val: number, maxVal: number) =>
    padT + innerH - (val / Math.max(1, maxVal)) * innerH;

  const receivedLine = timeSeries
    .map((p, i) => `${xFor(i, timeSeries.length)},${yFor(p.received, timeMax)}`)
    .join(' ');
  const resolvedLine = timeSeries
    .map((p, i) => `${xFor(i, timeSeries.length)},${yFor(p.resolved, timeMax)}`)
    .join(' ');

  const totalStatusCount = statusDistribution.reduce((acc, s) => acc + s.count, 0);

  // Donut arcs
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;
  const donutSegments = statusDistribution.map((item, idx) => {
    const frac = totalStatusCount > 0 ? item.count / totalStatusCount : 0;
    const len = frac * circumference;
    const seg = {
      ...item,
      color: STATUS_COLORS[idx % STATUS_COLORS.length],
      dasharray: `${len} ${circumference}`,
      dashoffset: -runningOffset,
    };
    runningOffset += len;
    return seg;
  });

  const labelStep = Math.max(1, Math.ceil(timeSeries.length / 8));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 1. Received vs Resolved Over Time */}
        <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-forest-dark">
                {isTe
                  ? 'వచ్చినవి vs పరిష్కారమైన ఫిర్యాదులు'
                  : 'Complaints Received vs. Resolved'}
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {isTe
                  ? 'అసలు సమర్పణ మరియు స్థితి చరిత్ర తేదీల ఆధారంగా'
                  : 'Based on actual submission and Resolved history timestamps'}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-forest" />
                {isTe ? 'వచ్చినవి' : 'Received'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-success" />
                {isTe ? 'పరిష్కారం' : 'Resolved'}
              </span>
            </div>
          </div>

          {timeSeries.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-ink-muted">
              {isTe ? 'ఈ తేదీలలో డేటా లేదు.' : 'No complaints in selected date range.'}
            </div>
          ) : (
            <div className="relative">
              <svg
                viewBox={`0 0 ${W} ${H}`}
                role="img"
                aria-label="Complaints received and resolved over time"
                className="w-full h-auto overflow-visible"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const val = Math.round(timeMax * t);
                  const y = yFor(val, timeMax);
                  return (
                    <g key={t}>
                      <line
                        x1={padL}
                        x2={W - padR}
                        y1={y}
                        y2={y}
                        stroke="var(--color-soft-grey)"
                        strokeDasharray={t === 0 ? undefined : '3 3'}
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        fill="var(--color-text-muted)"
                        fontSize="10"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                <polyline
                  fill="none"
                  stroke="var(--color-deep-forest)"
                  strokeWidth="2.25"
                  points={receivedLine}
                />
                <polyline
                  fill="none"
                  stroke="var(--color-status-success)"
                  strokeWidth="2.25"
                  points={resolvedLine}
                />

                {timeSeries.map((p, i) => {
                  const x = xFor(i, timeSeries.length);
                  const showLabel =
                    i % labelStep === 0 || i === timeSeries.length - 1;
                  const isHovered = hoveredTimeIdx === i;
                  return (
                    <g
                      key={p.key}
                      onMouseEnter={() => setHoveredTimeIdx(i)}
                      onMouseLeave={() => setHoveredTimeIdx(null)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={x - 10}
                        y={padT}
                        width={20}
                        height={innerH}
                        fill="transparent"
                      />
                      {isHovered ? (
                        <line
                          x1={x}
                          x2={x}
                          y1={padT}
                          y2={padT + innerH}
                          stroke="var(--color-muted-sage)"
                          strokeDasharray="2 2"
                        />
                      ) : null}
                      <circle
                        cx={x}
                        cy={yFor(p.received, timeMax)}
                        r={isHovered ? 4.5 : 3}
                        fill="var(--color-deep-forest)"
                      />
                      <circle
                        cx={x}
                        cy={yFor(p.resolved, timeMax)}
                        r={isHovered ? 4.5 : 3}
                        fill="var(--color-status-success)"
                      />
                      {showLabel ? (
                        <text
                          x={x}
                          y={H - 12}
                          textAnchor="middle"
                          fill="var(--color-text-muted)"
                          fontSize="10"
                        >
                          {p.label}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
              </svg>

              {hoveredTimeIdx !== null && timeSeries[hoveredTimeIdx] ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-soft bg-canvas px-3 py-1.5 text-xs">
                  <span className="font-semibold text-forest-dark">
                    {timeSeries[hoveredTimeIdx].label}
                  </span>
                  <span className="font-mono tabular-nums text-ink-secondary">
                    {isTe ? 'వచ్చినవి' : 'Received'}:{' '}
                    <strong className="text-forest-dark">
                      {timeSeries[hoveredTimeIdx].received}
                    </strong>{' '}
                    · {isTe ? 'పరిష్కారం' : 'Resolved'}:{' '}
                    <strong className="text-success">
                      {timeSeries[hoveredTimeIdx].resolved}
                    </strong>
                  </span>
                </div>
              ) : null}
            </div>
          )}
        </section>

        {/* 2. Monthly Complaint Trends */}
        <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-forest-dark">
                {isTe ? 'నెలవారీ ఫిర్యాదు ధోరణులు' : 'Monthly Complaint Trends'}
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {isTe
                  ? 'ఎంచుకున్న కాలపరిమితిలో నెలవారీ పోలిక'
                  : 'Month-by-month volume inside the selected date filter'}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-info" />
                {isTe ? 'వచ్చినవి' : 'Received'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-success" />
                {isTe ? 'పరిష్కారం' : 'Resolved'}
              </span>
            </div>
          </div>

          {monthlySeries.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-ink-muted">
              {isTe ? 'డేటా లేదు.' : 'No monthly data available.'}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex h-[200px] items-end gap-2 border-b border-border-soft px-2 pt-4">
                {monthlySeries.map((m, idx) => {
                  const recPct = (m.received / Math.max(1, monthMax)) * 100;
                  const resPct = (m.resolved / Math.max(1, monthMax)) * 100;
                  const isHovered = hoveredMonthIdx === idx;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onMouseEnter={() => setHoveredMonthIdx(idx)}
                      onMouseLeave={() => setHoveredMonthIdx(null)}
                      onFocus={() => setHoveredMonthIdx(idx)}
                      onBlur={() => setHoveredMonthIdx(null)}
                      aria-label={`${m.label}: ${m.received} received, ${m.resolved} resolved`}
                      className={`flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 rounded-t px-0.5 cursor-pointer ${
                        isHovered ? 'bg-sage-pale/55' : ''
                      }`}
                    >
                      <div className="flex h-full w-full items-end justify-center gap-1">
                        <span
                          style={{ height: `${Math.max(m.received > 0 ? 4 : 0, recPct)}%` }}
                          className="w-2.5 sm:w-3.5 rounded-t bg-info transition-all"
                        />
                        <span
                          style={{ height: `${Math.max(m.resolved > 0 ? 4 : 0, resPct)}%` }}
                          className="w-2.5 sm:w-3.5 rounded-t bg-success transition-all"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 px-2">
                {monthlySeries.map((m) => (
                  <span
                    key={m.key}
                    className="min-w-0 flex-1 truncate text-center text-[10px] text-ink-muted"
                  >
                    {m.label}
                  </span>
                ))}
              </div>
              {hoveredMonthIdx !== null && monthlySeries[hoveredMonthIdx] ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-soft bg-canvas px-3 py-1.5 text-xs">
                  <span className="font-semibold text-forest-dark">
                    {monthlySeries[hoveredMonthIdx].label}
                  </span>
                  <span className="font-mono tabular-nums text-ink-secondary">
                    {isTe ? 'వచ్చినవి' : 'Received'}:{' '}
                    <strong className="text-info">
                      {monthlySeries[hoveredMonthIdx].received}
                    </strong>{' '}
                    · {isTe ? 'పరిష్కారం' : 'Resolved'}:{' '}
                    <strong className="text-success">
                      {monthlySeries[hoveredMonthIdx].resolved}
                    </strong>
                  </span>
                </div>
              ) : null}
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 3. Pending vs Resolved Comparison */}
        <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-forest-dark">
              {isTe ? 'పెండింగ్ vs పరిష్కారమైన ఫిర్యాదులు' : 'Pending vs. Resolved Complaints'}
            </h3>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {isTe
                ? 'మొత్తం ఫిర్యాదులలో స్థితి వారీగా శాతం'
                : 'Share of filtered complaints across open and closed stages'}
            </p>
          </div>

          {totalPvr === 0 ? (
            <p className="py-8 text-center text-sm text-ink-muted">
              {isTe ? 'ఈ కాలపరిమితిలో ఫిర్యాదులు లేవు.' : 'No complaints to compare yet.'}
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex h-6 w-full overflow-hidden rounded-md bg-border-soft">
                {pendingVsResolved.pending > 0 ? (
                  <div
                    style={{ width: `${pct(pendingVsResolved.pending)}%` }}
                    className="bg-warning"
                    title={`Pending: ${pendingVsResolved.pending}`}
                  />
                ) : null}
                {pendingVsResolved.inProgress > 0 ? (
                  <div
                    style={{ width: `${pct(pendingVsResolved.inProgress)}%` }}
                    className="bg-info"
                    title={`In Progress: ${pendingVsResolved.inProgress}`}
                  />
                ) : null}
                {pendingVsResolved.resolved > 0 ? (
                  <div
                    style={{ width: `${pct(pendingVsResolved.resolved)}%` }}
                    className="bg-success"
                    title={`Resolved: ${pendingVsResolved.resolved}`}
                  />
                ) : null}
                {pendingVsResolved.otherClosed > 0 ? (
                  <div
                    style={{ width: `${pct(pendingVsResolved.otherClosed)}%` }}
                    className="bg-error"
                    title={`Rejected / Other: ${pendingVsResolved.otherClosed}`}
                  />
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                {[
                  {
                    label: isTe ? 'పెండింగ్ / పరిశీలన' : 'Pending / Verified',
                    count: pendingVsResolved.pending,
                    dot: 'bg-warning',
                  },
                  {
                    label: isTe ? 'పనిలో ఉన్నాయి' : 'Assigned / In Progress',
                    count: pendingVsResolved.inProgress,
                    dot: 'bg-info',
                  },
                  {
                    label: isTe ? 'పరిష్కారం' : 'Resolved',
                    count: pendingVsResolved.resolved,
                    dot: 'bg-success',
                  },
                  {
                    label: isTe ? 'తిరస్కరణ / ఇతర' : 'Rejected / Other',
                    count: pendingVsResolved.otherClosed,
                    dot: 'bg-error',
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-md border border-border-soft bg-canvas p-3"
                  >
                    <p className="flex items-center gap-1.5 text-ink-secondary">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${item.dot}`} />
                      <span className="truncate">{item.label}</span>
                    </p>
                    <p className="mt-2 font-mono text-lg font-bold text-forest-dark tabular-nums">
                      {item.count}
                    </p>
                    <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {pct(item.count)}%
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 4. Complaint Status Distribution Donut */}
        <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-forest-dark">
              {isTe ? 'ఫిర్యాదు స్థితి విభజన' : 'Complaint Status Distribution'}
            </h3>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {isTe
                ? 'ప్రస్తుత స్థితి వారీగా నిజమైన సంఖ్యలు'
                : 'Exact breakdown by current workflow status'}
            </p>
          </div>

          {statusDistribution.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-muted">
              {isTe ? 'డేటా లేదు.' : 'No complaint statuses recorded in this range.'}
            </p>
          ) : (
            <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
              <div className="relative h-40 w-40 shrink-0">
                <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="var(--color-soft-grey)"
                    strokeWidth="18"
                  />
                  {donutSegments.map((seg, idx) => (
                    <circle
                      key={seg.status}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={hoveredStatusIdx === idx ? 22 : 18}
                      strokeDasharray={seg.dasharray}
                      strokeDashoffset={seg.dashoffset}
                      onMouseEnter={() => setHoveredStatusIdx(idx)}
                      onMouseLeave={() => setHoveredStatusIdx(null)}
                      className="transition-all cursor-pointer"
                    />
                  ))}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-xl font-bold text-forest-dark tabular-nums">
                    {hoveredStatusIdx !== null && donutSegments[hoveredStatusIdx]
                      ? donutSegments[hoveredStatusIdx].count
                      : totalStatusCount}
                  </span>
                  <span className="text-[10px] text-ink-muted">
                    {hoveredStatusIdx !== null && donutSegments[hoveredStatusIdx]
                      ? `${donutSegments[hoveredStatusIdx].percentage}%`
                      : isTe
                        ? 'మొత్తం'
                        : 'Total'}
                  </span>
                </div>
              </div>

              <ul className="w-full flex-1 space-y-1.5 text-xs">
                {donutSegments.map((seg, idx) => (
                  <li
                    key={seg.status}
                    onMouseEnter={() => setHoveredStatusIdx(idx)}
                    onMouseLeave={() => setHoveredStatusIdx(null)}
                    className={`flex items-center justify-between gap-2 rounded px-2 py-1 transition-colors cursor-pointer ${
                      hoveredStatusIdx === idx ? 'bg-sage-pale/55' : ''
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        style={{ backgroundColor: seg.color }}
                        className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      />
                      <span className="truncate text-ink">{seg.status}</span>
                    </span>
                    <span className="shrink-0 font-mono text-forest-dark tabular-nums">
                      {seg.count}{' '}
                      <span className="text-ink-muted">({seg.percentage}%)</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
