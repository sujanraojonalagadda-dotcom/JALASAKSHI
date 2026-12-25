import { ClipboardList, RefreshCw } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { WorkerTaskRecord } from '../../services/workerPortalService';
import { Button } from '../ui/Button';
import { WorkerTaskCard } from './WorkerTaskCard';
import {
  matchesWorkerTaskFilter,
  type WorkerTaskFilter,
} from './workerHelpers';

export interface WorkerTasksViewProps {
  tasks: WorkerTaskRecord[];
  activeFilter: WorkerTaskFilter;
  onFilterChange: (filter: WorkerTaskFilter) => void;
  onOpenTask: (complaintId: string) => void;
  isRefreshing: boolean;
  onRefresh: () => void;
  t: TranslationDictionary;
}

export function WorkerTasksView({
  tasks,
  activeFilter,
  onFilterChange,
  onOpenTask,
  isRefreshing,
  onRefresh,
  t,
}: WorkerTasksViewProps) {
  const copy = t.workerPortal.tasks;

  const filterDefs: Array<{ key: WorkerTaskFilter; label: string }> = [
    { key: 'all', label: copy.filters.all },
    { key: 'new', label: copy.filters.newAssignments },
    { key: 'accepted', label: copy.filters.accepted },
    { key: 'inspection', label: copy.filters.inspectionStarted },
    { key: 'repair', label: copy.filters.repairInProgress },
    { key: 'waiting', label: copy.filters.waitingForMaterials },
    { key: 'submitted', label: copy.filters.completionSubmitted },
  ];

  const validTasks = tasks.filter((r) => r.complaint !== null);
  const filteredTasks = validTasks.filter((r) =>
    matchesWorkerTaskFilter(r, activeFilter)
  );

  return (
    <div className="mx-auto max-w-[1200px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
            {copy.title}
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">{copy.subtitle}</p>
        </div>

        <Button
          variant="outline"
          size="md"
          onClick={onRefresh}
          disabled={isRefreshing}
          leftIcon={
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          }
        >
          {isRefreshing
            ? t.workerPortal.dashboard.refreshing
            : t.workerPortal.dashboard.refresh}
        </Button>
      </div>

      {/* Horizontal touch-friendly filter strip */}
      <div
        role="tablist"
        aria-label="Task status filters"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {filterDefs.map(({ key, label }) => {
          const count = validTasks.filter((r) =>
            matchesWorkerTaskFilter(r, key)
          ).length;
          const isActive = activeFilter === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onFilterChange(key)}
              className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                isActive
                  ? 'border-forest bg-forest text-ink-white'
                  : 'border-border-soft bg-surface text-ink-secondary hover:bg-sage-pale hover:text-ink'
              }`}
            >
              <span>{label}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isActive ? 'text-sage-pale' : 'text-ink-muted'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Task list */}
      {filteredTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border-soft bg-surface px-6 py-14 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-sage-pale text-forest">
            <ClipboardList className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-base font-semibold text-forest-dark">
            {copy.emptyTitle}
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-ink-secondary leading-relaxed">
            {activeFilter === 'all' ? copy.emptyBody : copy.emptyFilteredBody}
          </p>
          {activeFilter !== 'all' ? (
            <Button
              variant="outline"
              size="md"
              className="mt-4"
              onClick={() => onFilterChange('all')}
            >
              {copy.clearFilter}
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTasks.map((record) => (
            <WorkerTaskCard
              key={record.assignment.id}
              record={record}
              onOpenTask={onOpenTask}
              t={t}
            />
          ))}
        </div>
      )}
    </div>
  );
}
