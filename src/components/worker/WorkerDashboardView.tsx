import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Inbox,
  MapPin,
  RefreshCw,
  Search,
  Wrench,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { WorkerPortalData } from '../../services/workerPortalService';
import { formatCurrentDate } from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { WorkerTaskCard } from './WorkerTaskCard';
import type { WorkerTaskFilter } from './workerHelpers';

export interface WorkerDashboardViewProps {
  data: WorkerPortalData;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenTasks: (filter?: WorkerTaskFilter) => void;
  onOpenTask: (complaintId: string) => void;
  t: TranslationDictionary;
}

export function WorkerDashboardView({
  data,
  isRefreshing,
  onRefresh,
  onOpenTasks,
  onOpenTask,
  t,
}: WorkerDashboardViewProps) {
  const copy = t.workerPortal.dashboard;
  const { summary, profile, village, activeTasks } = data;

  const statItems: Array<{
    key: string;
    label: string;
    value: number;
    filter: WorkerTaskFilter;
    Icon: typeof Inbox;
    iconBg: string;
    iconColor: string;
  }> = [
    {
      key: 'new',
      label: copy.cards.newAssignments,
      value: summary.newAssignments,
      filter: 'new',
      Icon: Inbox,
      iconBg: 'bg-warning/12',
      iconColor: 'text-warning',
    },
    {
      key: 'accepted',
      label: copy.cards.acceptedTasks,
      value: summary.acceptedTasks,
      filter: 'accepted',
      Icon: ClipboardList,
      iconBg: 'bg-info/10',
      iconColor: 'text-info',
    },
    {
      key: 'inspection',
      label: copy.cards.inspectionInProgress,
      value: summary.inspectionInProgress,
      filter: 'inspection',
      Icon: Search,
      iconBg: 'bg-sage-pale',
      iconColor: 'text-forest',
    },
    {
      key: 'repair',
      label: copy.cards.repairInProgress,
      value: summary.repairInProgress + summary.waitingForMaterials,
      filter: 'repair',
      Icon: Wrench,
      iconBg: 'bg-water/18',
      iconColor: 'text-info',
    },
    {
      key: 'submitted',
      label: copy.cards.completionSubmissions,
      value: summary.completionSubmissions,
      filter: 'submitted',
      Icon: CheckCircle2,
      iconBg: 'bg-success/10',
      iconColor: 'text-success',
    },
  ];

  const previewTasks = activeTasks
    .filter((item) => item.complaint !== null)
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      {/* Welcome header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-muted tabular-nums">
            {formatCurrentDate()}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-forest-dark leading-tight sm:text-3xl">
            {copy.welcomePrefix}{' '}
            {profile?.full_name || t.roles.FIELD_WORKER.label}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-secondary">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
              <span>
                {village
                  ? `${village.village_name}, ${village.mandal}`
                  : copy.villageNotAssigned}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{copy.subtitle}</span>
          </div>
        </div>

        <Button
          variant="outline"
          size="lg"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="w-full sm:w-auto"
          leftIcon={
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          }
        >
          {isRefreshing ? copy.refreshing : copy.refresh}
        </Button>
      </section>

      {/* 5 Summary cards — 2-col on mobile, 5-col on desktop */}
      <section
        aria-label="Task summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4"
      >
        {statItems.map(({ key, label, value, filter, Icon, iconBg, iconColor }) => (
          <button
            key={key}
            type="button"
            onClick={() => onOpenTasks(filter)}
            className="flex min-h-[108px] flex-col justify-between rounded-lg border border-border-soft bg-surface p-4 text-left transition-colors hover:border-sage active:bg-sage-pale/40 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-ink-secondary leading-snug">
                {label}
              </span>
              <span
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${iconBg}`}
              >
                <Icon className={`h-4 w-4 ${iconColor}`} aria-hidden="true" />
              </span>
            </div>
            <span className="mt-3 font-display text-3xl font-bold tracking-tight text-forest-dark tabular-nums">
              {value}
            </span>
          </button>
        ))}
      </section>

      {/* Active tasks preview */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-forest-dark">
            {copy.activeSectionTitle}
          </h3>
          {previewTasks.length > 0 ? (
            <button
              type="button"
              onClick={() => onOpenTasks('all')}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-forest hover:text-forest-dark cursor-pointer"
            >
              <span>{copy.viewAllTasks}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {previewTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border-soft bg-surface px-6 py-14 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-sage-pale text-forest">
              <ClipboardList className="h-6 w-6" aria-hidden="true" />
            </span>
            <h4 className="mt-4 font-display text-base font-semibold text-forest-dark">
              {copy.emptyTitle}
            </h4>
            <p className="mt-1.5 max-w-md text-sm text-ink-secondary leading-relaxed">
              {copy.emptyBody}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {previewTasks.map((record) => (
              <WorkerTaskCard
                key={record.assignment.id}
                record={record}
                onOpenTask={onOpenTask}
                t={t}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
