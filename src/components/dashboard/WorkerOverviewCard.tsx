import {
  ArrowRight,
  ClipboardList,
  Clock,
  HardHat,
  UserCheck,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { WorkerOverviewStats } from '../../services/adminDashboardService';
import { Button } from '../ui/Button';

export interface WorkerOverviewCardProps {
  stats: WorkerOverviewStats;
  isLoading: boolean;
  onManageWorkers: () => void;
  t: TranslationDictionary;
}

export function WorkerOverviewCard({
  stats,
  isLoading,
  onManageWorkers,
  t,
}: WorkerOverviewCardProps) {
  const copy = t.adminDashboard.workerOverview;

  const rows = [
    {
      key: 'total',
      label: copy.totalRegistered,
      value: stats.totalFieldWorkers,
      icon: HardHat,
      iconTone: 'bg-sage-pale text-forest',
    },
    {
      key: 'active',
      label: copy.activeWorkers,
      value: stats.activeWorkers,
      icon: UserCheck,
      iconTone: 'bg-success/12 text-success',
    },
    {
      key: 'assigned',
      label: copy.withAssignedTasks,
      value: stats.workersWithAssignedTasks,
      icon: ClipboardList,
      iconTone: 'bg-info/12 text-info',
    },
    {
      key: 'pending',
      label: copy.withPendingTasks,
      value: stats.workersWithPendingTasks,
      icon: Clock,
      iconTone: 'bg-warning/15 text-warning',
    },
  ];

  return (
    <section
      className="flex h-full flex-col rounded-lg border border-border-soft bg-surface"
      aria-labelledby="worker-overview-heading"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border-soft px-6 py-4">
        <div className="min-w-0">
          <h3
            id="worker-overview-heading"
            className="font-display text-base font-semibold text-forest-dark"
          >
            {copy.title}
          </h3>
          <p className="mt-0.5 text-xs text-ink-muted">{copy.subtitle}</p>
        </div>
      </div>

      <ul className="flex-1 divide-y divide-border-soft">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <li
              key={row.key}
              className="flex items-center justify-between gap-4 px-6 py-3.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${row.iconTone}`}
                  aria-hidden="true"
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-sm text-ink truncate">{row.label}</span>
              </div>

              {isLoading ? (
                <span className="h-5 w-8 animate-pulse rounded bg-sage-pale" />
              ) : (
                <span className="font-mono text-lg font-semibold text-forest-dark tabular-nums">
                  {row.value}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {!isLoading && stats.totalFieldWorkers === 0 ? (
        <div className="border-t border-border-soft bg-canvas/50 px-6 py-3">
          <p className="text-xs text-ink-secondary">{copy.emptyHint}</p>
        </div>
      ) : null}

      <div className="border-t border-border-soft px-6 py-3.5">
        <Button
          variant="secondary"
          size="sm"
          className="w-full justify-center"
          onClick={onManageWorkers}
          rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {copy.manageWorkers}
        </Button>
      </div>
    </section>
  );
}
