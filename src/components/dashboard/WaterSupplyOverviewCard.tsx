import { ArrowRight, CalendarClock } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type {
  VillageRow,
  WaterSupplyScheduleRow,
} from '../../types/database';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { formatSqlTime } from './dashboardFormatters';

export interface WaterSupplyOverviewCardProps {
  schedules: WaterSupplyScheduleRow[];
  villagesById: Record<string, VillageRow>;
  isLoading: boolean;
  onManageSchedule: () => void;
  t: TranslationDictionary;
}

export function WaterSupplyOverviewCard({
  schedules,
  villagesById,
  isLoading,
  onManageSchedule,
  t,
}: WaterSupplyOverviewCardProps) {
  const copy = t.adminDashboard.waterSupply;
  const cols = copy.columns;

  return (
    <section
      className="flex h-full flex-col rounded-lg border border-border-soft bg-surface"
      aria-labelledby="water-supply-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft px-6 py-4">
        <div className="min-w-0">
          <h3
            id="water-supply-heading"
            className="font-display text-base font-semibold text-forest-dark"
          >
            {copy.title}
          </h3>
          <p className="mt-0.5 text-xs text-ink-muted">{copy.subtitle}</p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={onManageSchedule}
          rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {copy.manageSchedule}
        </Button>
      </div>

      {isLoading ? (
        <div className="divide-y divide-border-soft px-6 py-2">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="h-4 w-28 animate-pulse rounded bg-sage-pale" />
              <div className="h-4 w-24 animate-pulse rounded bg-sage-pale" />
              <div className="h-5 w-20 animate-pulse rounded bg-sage-pale" />
            </div>
          ))}
        </div>
      ) : schedules.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-sage-pale text-info">
            <CalendarClock className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-sm font-semibold text-forest-dark">
            {copy.emptyTitle}
          </p>
          <p className="mt-1 max-w-sm text-xs text-ink-secondary leading-relaxed">
            {copy.emptyBody}
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-soft bg-canvas/60 text-xs font-medium text-ink-secondary">
                <th scope="col" className="px-6 py-3 whitespace-nowrap">
                  {cols.village}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.area}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.day}
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  {cols.time}
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-right whitespace-nowrap"
                >
                  {cols.status}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft">
              {schedules.map((schedule) => {
                const villageName =
                  villagesById[schedule.village_id]?.village_name ?? '—';
                return (
                  <tr
                    key={schedule.id}
                    className="transition-colors duration-150 hover:bg-sage-pale/40"
                  >
                    <td className="px-6 py-3.5 font-medium text-ink whitespace-nowrap">
                      {villageName}
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary">
                      <span className="block max-w-[160px] truncate">
                        {schedule.supply_area}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-secondary whitespace-nowrap">
                      {schedule.supply_day}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-forest-dark whitespace-nowrap tabular-nums">
                      {formatSqlTime(schedule.start_time)} –{' '}
                      {formatSqlTime(schedule.end_time)}
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <StatusBadge
                        label={copy.statusScheduled}
                        tone="water"
                      />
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
