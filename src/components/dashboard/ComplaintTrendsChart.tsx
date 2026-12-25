import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { ComplaintTrendPoint } from '../../services/adminDashboardService';
import { formatChartDateLabel } from './dashboardFormatters';

export interface ComplaintTrendsChartProps {
  trends: ComplaintTrendPoint[];
  isLoading: boolean;
  t: TranslationDictionary;
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 220;
const PAD_TOP = 16;
const PAD_RIGHT = 20;
const PAD_BOTTOM = 36;
const PAD_LEFT = 36;

export function ComplaintTrendsChart({
  trends,
  isLoading,
  t,
}: ComplaintTrendsChartProps) {
  const copy = t.adminDashboard.trends;
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const plotW = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const maxValue = Math.max(
    1,
    ...trends.flatMap((d) => [d.received, d.resolved, d.pending])
  );

  // Build up to 4 clean integer Y-axis ticks
  const yMax = Math.max(2, Math.ceil(maxValue / 2) * 2);
  const yTicks = [0, Math.round(yMax / 2), yMax];

  const getX = (index: number) => {
    if (trends.length <= 1) return PAD_LEFT + plotW / 2;
    return PAD_LEFT + (index / (trends.length - 1)) * plotW;
  };

  const getY = (value: number) => {
    return PAD_TOP + plotH - (value / yMax) * plotH;
  };

  const buildPolyline = (
    selector: (point: ComplaintTrendPoint) => number
  ): string =>
    trends
      .map((point, idx) => `${getX(idx)},${getY(selector(point))}`)
      .join(' ');

  const activePoint =
    hoveredIndex !== null && trends[hoveredIndex] ? trends[hoveredIndex] : null;

  return (
    <section
      className="flex h-full flex-col rounded-lg border border-border-soft bg-surface"
      aria-labelledby="complaint-trends-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-soft px-6 py-4">
        <div className="min-w-0">
          <h3
            id="complaint-trends-heading"
            className="font-display text-base font-semibold text-forest-dark"
          >
            {copy.title}
          </h3>
          <p className="mt-0.5 text-xs text-ink-muted">{copy.subtitle}</p>
        </div>

        {/* Clean series legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="inline-block h-2 w-2 rounded-full bg-forest"
              aria-hidden="true"
            />
            {copy.received}
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="inline-block h-2 w-2 rounded-full bg-success"
              aria-hidden="true"
            />
            {copy.resolved}
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="inline-block h-2 w-2 rounded-full bg-warning"
              aria-hidden="true"
            />
            {copy.pending}
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="h-44 w-full animate-pulse rounded bg-sage-pale" />
        </div>
      ) : trends.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-sage-pale text-forest">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-sm font-semibold text-forest-dark">
            {copy.emptyTitle}
          </p>
          <p className="mt-1 max-w-sm text-xs text-ink-secondary leading-relaxed">
            {copy.emptyBody}
          </p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between p-6">
          {/* Readout strip for hovered point */}
          <div className="mb-3 flex min-h-[24px] flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
            {activePoint ? (
              <>
                <span className="font-mono font-medium text-forest-dark tabular-nums">
                  {formatChartDateLabel(activePoint.dateKey)}
                </span>
                <div className="flex items-center gap-4 tabular-nums">
                  <span>
                    {copy.received}:{' '}
                    <strong className="font-mono text-forest">
                      {activePoint.received}
                    </strong>
                  </span>
                  <span>
                    {copy.resolved}:{' '}
                    <strong className="font-mono text-success">
                      {activePoint.resolved}
                    </strong>
                  </span>
                  <span>
                    {copy.pending}:{' '}
                    <strong className="font-mono text-ink">
                      {activePoint.pending}
                    </strong>
                  </span>
                </div>
              </>
            ) : (
              <span className="text-ink-muted">{copy.dateLabel}</span>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
              className="h-52 w-full min-w-[360px]"
              role="img"
              aria-label={copy.title}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* Horizontal gridlines + Y ticks */}
              {yTicks.map((tick) => {
                const y = getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={PAD_LEFT}
                      x2={CHART_WIDTH - PAD_RIGHT}
                      y1={y}
                      y2={y}
                      stroke="var(--color-soft-grey)"
                      strokeWidth="1"
                    />
                    <text
                      x={PAD_LEFT - 10}
                      y={y + 4}
                      textAnchor="end"
                      fill="var(--color-text-muted)"
                      fontSize="11"
                      fontFamily="var(--font-mono)"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Series polylines when >= 2 dates */}
              {trends.length >= 2 ? (
                <>
                  <polyline
                    fill="none"
                    stroke="var(--color-deep-forest)"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={buildPolyline((d) => d.received)}
                  />
                  <polyline
                    fill="none"
                    stroke="var(--color-status-success)"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={buildPolyline((d) => d.resolved)}
                  />
                  <polyline
                    fill="none"
                    stroke="var(--color-status-warning)"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    strokeDasharray="4 3"
                    points={buildPolyline((d) => d.pending)}
                  />
                </>
              ) : null}

              {/* Data points + X axis labels */}
              {trends.map((point, idx) => {
                const x = getX(idx);
                const isHovered = hoveredIndex === idx;
                const showLabel =
                  trends.length <= 7 ||
                  idx === 0 ||
                  idx === trends.length - 1 ||
                  idx % Math.ceil(trends.length / 6) === 0;

                return (
                  <g
                    key={point.dateKey}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    className="cursor-pointer"
                  >
                    {/* Invisible vertical hit strip */}
                    <rect
                      x={x - 16}
                      y={PAD_TOP}
                      width="32"
                      height={plotH + PAD_BOTTOM}
                      fill="transparent"
                    />

                    {isHovered ? (
                      <line
                        x1={x}
                        x2={x}
                        y1={PAD_TOP}
                        y2={PAD_TOP + plotH}
                        stroke="var(--color-muted-sage)"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                    ) : null}

                    <circle
                      cx={x}
                      cy={getY(point.received)}
                      r={isHovered || trends.length === 1 ? 4.5 : 3}
                      fill="var(--color-deep-forest)"
                    />
                    <circle
                      cx={x}
                      cy={getY(point.resolved)}
                      r={isHovered || trends.length === 1 ? 4.5 : 3}
                      fill="var(--color-status-success)"
                    />
                    <circle
                      cx={x}
                      cy={getY(point.pending)}
                      r={isHovered || trends.length === 1 ? 4.5 : 3}
                      fill="var(--color-status-warning)"
                    />

                    {showLabel ? (
                      <text
                        x={x}
                        y={CHART_HEIGHT - 10}
                        textAnchor="middle"
                        fill="var(--color-text-secondary)"
                        fontSize="11"
                        fontFamily="var(--font-mono)"
                      >
                        {formatChartDateLabel(point.dateKey)}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </section>
  );
}
