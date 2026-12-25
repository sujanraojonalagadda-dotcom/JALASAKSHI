import { RotateCcw, Search } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  COMPLAINT_STATUSES,
  type ComplaintPriority,
  type ComplaintStatus,
  type ReportingMethod,
  type VillageRow,
} from '../../types/database';
import { Button } from '../ui/Button';

export interface ComplaintFilterValues {
  search: string;
  category: string;
  status: ComplaintStatus | '';
  priority: ComplaintPriority | '';
  reportingMethod: ReportingMethod | '';
  submissionDate: string;
  villageId: string;
}

export interface ComplaintFiltersBarProps {
  filters: ComplaintFilterValues;
  categories: string[];
  villages: VillageRow[];
  defaultVillageId: string | null;
  filteredCount: number;
  totalCount: number;
  onChange: (patch: Partial<ComplaintFilterValues>) => void;
  onClear: () => void;
  t: TranslationDictionary;
}

const PRIORITIES: readonly ComplaintPriority[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
] as const;

const REPORTING_METHODS: readonly ReportingMethod[] = [
  'WEB',
  'MOBILE',
  'VOLUNTEER_ASSISTED',
  'IVR',
  'OFFICE_DESK',
] as const;

const FIELD_CLASS =
  'h-9 w-full rounded-md border border-border-soft bg-surface px-3 text-xs text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest';

export function ComplaintFiltersBar({
  filters,
  categories,
  villages,
  defaultVillageId,
  filteredCount,
  totalCount,
  onChange,
  onClear,
  t,
}: ComplaintFiltersBarProps) {
  const copy = t.complaintsModule.filters;
  const hasActiveFilters = Boolean(
    filters.search.trim() ||
      filters.category ||
      filters.status ||
      filters.priority ||
      filters.reportingMethod ||
      filters.submissionDate ||
      filters.villageId
  );

  return (
    <section
      className="rounded-lg border border-border-soft bg-surface p-5"
      aria-label={t.complaintsModule.table.title}
    >
      {/* Top search row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
            className="h-9 w-full rounded-md border border-border-soft bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-ink-secondary tabular-nums whitespace-nowrap">
            {copy.showingCount
              .replace('{count}', String(filteredCount))
              .replace('{total}', String(totalCount))}
          </span>

          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            disabled={!hasActiveFilters}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.complaintsModule.clearFilters}
          </Button>
        </div>
      </div>

      {/* Filter dropdowns grid */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-secondary">
            {copy.categoryLabel}
          </span>
          <select
            value={filters.category}
            onChange={(e) => onChange({ category: e.target.value })}
            className={FIELD_CLASS}
          >
            <option value="">{t.complaintsModule.allOption}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-secondary">
            {copy.statusLabel}
          </span>
          <select
            value={filters.status}
            onChange={(e) =>
              onChange({ status: e.target.value as ComplaintStatus | '' })
            }
            className={FIELD_CLASS}
          >
            <option value="">{t.complaintsModule.allOption}</option>
            {COMPLAINT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-secondary">
            {copy.priorityLabel}
          </span>
          <select
            value={filters.priority}
            onChange={(e) =>
              onChange({ priority: e.target.value as ComplaintPriority | '' })
            }
            className={FIELD_CLASS}
          >
            <option value="">{t.complaintsModule.allOption}</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {t.adminDashboard.priorityLabels[priority]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-secondary">
            {copy.methodLabel}
          </span>
          <select
            value={filters.reportingMethod}
            onChange={(e) =>
              onChange({
                reportingMethod: e.target.value as ReportingMethod | '',
              })
            }
            className={FIELD_CLASS}
          >
            <option value="">{t.complaintsModule.allOption}</option>
            {REPORTING_METHODS.map((method) => (
              <option key={method} value={method}>
                {t.adminDashboard.reportingMethodLabels[method]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-secondary">
            {copy.dateLabel}
          </span>
          <input
            type="date"
            value={filters.submissionDate}
            onChange={(e) => onChange({ submissionDate: e.target.value })}
            className={`${FIELD_CLASS} tabular-nums`}
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-secondary">
            {copy.villageLabel}
          </span>
          <select
            value={filters.villageId}
            onChange={(e) => onChange({ villageId: e.target.value })}
            className={FIELD_CLASS}
          >
            <option value="">{t.complaintsModule.allVillagesOption}</option>
            {villages.map((village) => (
              <option key={village.id} value={village.id}>
                {village.village_name}
                {defaultVillageId === village.id ? ' ★' : ''}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
