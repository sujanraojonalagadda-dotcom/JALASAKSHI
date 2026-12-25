import {
  ChevronRight,
  ClipboardList,
  PlusCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { CitizenDraftRecord } from '../../services/citizenOfflineQueue';
import type { ComplaintRow, VillageRow } from '../../types/database';
import { formatShortDate } from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import {
  getCitizenFriendlyStatus,
  getCitizenStatusTone,
  matchesCitizenFilter,
  type CitizenComplaintFilter,
} from './citizenHelpers';

export interface CitizenComplaintsViewProps {
  complaints: ComplaintRow[];
  villagesById: Record<string, VillageRow>;
  drafts: CitizenDraftRecord[];
  activeFilter: CitizenComplaintFilter;
  onFilterChange: (filter: CitizenComplaintFilter) => void;
  isOnline: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenComplaint: (id: string) => void;
  onReportProblem: () => void;
  onRetryDraft: (id: string) => void;
  onDeleteDraft: (id: string) => void;
  t: TranslationDictionary;
}

export function CitizenComplaintsView({
  complaints,
  villagesById,
  drafts,
  activeFilter,
  onFilterChange,
  isOnline,
  isRefreshing,
  onRefresh,
  onOpenComplaint,
  onReportProblem,
  onRetryDraft,
  onDeleteDraft,
  t,
}: CitizenComplaintsViewProps) {
  const copy = t.citizenPortal.complaints;
  const filtered = complaints.filter((c) =>
    matchesCitizenFilter(c.status, activeFilter)
  );

  const tabs: Array<{ id: CitizenComplaintFilter; label: string }> = [
    { id: 'all', label: copy.filters.all },
    { id: 'pending', label: copy.filters.pending },
    { id: 'in-progress', label: copy.filters.inProgress },
    { id: 'resolved', label: copy.filters.resolved },
  ];

  return (
    <div className="mx-auto max-w-[1000px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
            {copy.title}
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">{copy.subtitle}</p>
        </div>

        <Button
          variant="outline"
          size="lg"
          disabled={isRefreshing}
          onClick={onRefresh}
          leftIcon={
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          }
        >
          {t.citizenPortal.dashboard.retry}
        </Button>
      </div>

      {/* Offline unsent drafts */}
      {drafts.length > 0 ? (
        <section className="space-y-2.5">
          {drafts.map((draft) => (
            <article
              key={draft.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/45 bg-warning/10 p-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-forest-dark">
                  {draft.category}
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {copy.labels.savedOffline}
                  {draft.errorMessage ? ` · ${draft.errorMessage}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isOnline ? (
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => onRetryDraft(draft.id)}
                  >
                    {copy.labels.retryNow}
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => onDeleteDraft(draft.id)}
                  leftIcon={<Trash2 className="h-4 w-4 text-error" aria-hidden="true" />}
                >
                  <span className="text-error">{copy.labels.deleteSaved}</span>
                </Button>
              </div>
            </article>
          ))}
        </section>
      ) : null}

      {/* Filter buttons */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const isActive = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onFilterChange(tab.id)}
              aria-pressed={isActive}
              className={`min-h-[44px] shrink-0 rounded-md border px-4 py-2 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                isActive
                  ? 'border-forest bg-forest text-ink-white'
                  : 'border-border-soft bg-surface text-ink-secondary hover:bg-sage-pale'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border-soft bg-surface px-6 py-14 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-sage-pale text-forest">
            <ClipboardList className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-base font-semibold text-forest-dark">
            {copy.emptyTitle}
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-ink-secondary leading-relaxed">
            {copy.emptyBody}
          </p>
          <Button
            variant="primary"
            size="lg"
            className="mt-5 min-h-[48px]"
            onClick={onReportProblem}
            leftIcon={<PlusCircle className="h-4 w-4" aria-hidden="true" />}
          >
            {copy.reportCta}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((c) => {
            const villageName = villagesById[c.village_id]?.village_name ?? '—';
            return (
              <article
                key={c.id}
                className="flex flex-col justify-between rounded-lg border border-border-soft bg-surface p-4 sm:p-5 hover:border-sage transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-forest-dark tabular-nums">
                      {c.complaint_number}
                    </span>
                    <StatusBadge
                      label={getCitizenFriendlyStatus(c.status, t)}
                      tone={getCitizenStatusTone(c.status)}
                    />
                  </div>

                  <div>
                    <h3 className="font-display text-base font-semibold text-forest-dark">
                      {c.complaint_category}
                    </h3>
                    <p className="mt-1.5 text-xs text-ink-secondary tabular-nums">
                      {copy.labels.village}: {villageName}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {copy.labels.submitted}: {formatShortDate(c.submitted_at)}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                      {copy.labels.updated}: {formatShortDate(c.updated_at)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenComplaint(c.id)}
                  className="mt-4 flex min-h-[46px] w-full items-center justify-between rounded-md border border-border-soft bg-canvas px-4 py-2 text-sm font-medium text-forest-dark hover:bg-sage-pale hover:border-sage cursor-pointer"
                >
                  <span>{copy.labels.viewDetails}</span>
                  <ChevronRight className="h-4 w-4 text-forest" aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
