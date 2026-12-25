import { useMemo, useState } from 'react';
import {
  ChevronRight,
  ClipboardList,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { VolunteerComplaintDraft } from '../../services/volunteerOfflineQueue';
import {
  getVerificationStatusCategory,
  type VolunteerAssistedRecord,
} from '../../services/volunteerPortalService';
import {
  formatDateTime,
  formatShortDate,
  getComplaintStatusTone,
} from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';

export type VolunteerReportsFilter =
  | 'all'
  | 'awaiting'
  | 'clarification'
  | 'verified'
  | 'closed';

export interface VolunteerAssistedReportsViewProps {
  records: VolunteerAssistedRecord[];
  drafts: VolunteerComplaintDraft[];
  activeFilter: VolunteerReportsFilter;
  onFilterChange: (filter: VolunteerReportsFilter) => void;
  isOnline: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenComplaint: (complaintId: string) => void;
  onResumeDraft: (draftId: string) => void;
  onRetryDraft: (draftId: string) => void;
  onDeleteDraft: (draftId: string) => void;
  t: TranslationDictionary;
}

const CLOSED_STATUSES = new Set(['Resolved', 'Rejected', 'Duplicate Linked']);
const AWAITING_STATUSES = new Set(['Submitted', 'Pending Verification']);

export function VolunteerAssistedReportsView({
  records,
  drafts,
  activeFilter,
  onFilterChange,
  isOnline,
  isRefreshing,
  onRefresh,
  onOpenComplaint,
  onResumeDraft,
  onRetryDraft,
  onDeleteDraft,
  t,
}: VolunteerAssistedReportsViewProps) {
  const copy = t.volunteerPortal.reports;
  const syncCopy = t.volunteerPortal.sync;
  const [query, setQuery] = useState('');

  const unsyncedDrafts = useMemo(
    () => drafts.filter((d) => d.status !== 'synced'),
    [drafts]
  );

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter(({ assistance, complaint }) => {
      if (!complaint) return false;

      if (activeFilter === 'awaiting' && !AWAITING_STATUSES.has(complaint.status)) {
        return false;
      }
      if (
        activeFilter === 'clarification' &&
        complaint.status !== 'Clarification Required'
      ) {
        return false;
      }
      if (
        activeFilter === 'verified' &&
        (AWAITING_STATUSES.has(complaint.status) ||
          complaint.status === 'Clarification Required' ||
          CLOSED_STATUSES.has(complaint.status))
      ) {
        return false;
      }
      if (activeFilter === 'closed' && !CLOSED_STATUSES.has(complaint.status)) {
        return false;
      }

      if (!q) return true;
      return (
        complaint.complaint_number.toLowerCase().includes(q) ||
        assistance.citizen_name.toLowerCase().includes(q) ||
        complaint.complaint_category.toLowerCase().includes(q)
      );
    });
  }, [records, activeFilter, query]);

  const filterTabs: Array<{ id: VolunteerReportsFilter; label: string }> = [
    { id: 'all', label: copy.filters.all },
    { id: 'awaiting', label: copy.filters.awaiting },
    { id: 'clarification', label: copy.filters.clarification },
    { id: 'verified', label: copy.filters.verified },
    { id: 'closed', label: copy.filters.closed },
  ];

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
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
          {t.volunteerPortal.dashboard.refresh}
        </Button>
      </div>

      {/* Local Drafts & Pending Sync (strictly separate from server-confirmed reports) */}
      {unsyncedDrafts.length > 0 ? (
        <section className="space-y-3">
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {copy.draftsSectionTitle} ({unsyncedDrafts.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {unsyncedDrafts.map((draft) => (
              <article
                key={draft.id}
                className="flex flex-col justify-between rounded-lg border border-warning/45 bg-warning/10 p-4 sm:p-5 space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-secondary">
                      {copy.labels.notSyncedYet}
                    </span>
                    <StatusBadge
                      label={
                        draft.status === 'failed'
                          ? syncCopy.syncFailed
                          : draft.status === 'syncing'
                            ? syncCopy.syncing
                            : syncCopy.pendingSync
                      }
                      tone={draft.status === 'failed' ? 'error' : 'pending'}
                    />
                  </div>
                  <h4 className="font-display text-base font-semibold text-forest-dark">
                    {draft.category || copy.labels.category}
                  </h4>
                  <p className="text-xs text-ink-secondary">
                    {copy.labels.resident}:{' '}
                    <span className="font-medium text-ink">
                      {draft.residentName || '—'}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatDateTime(draft.updatedAt)}
                    </span>
                  </p>
                  {draft.errorMessage ? (
                    <p className="text-xs text-error leading-relaxed">
                      {draft.errorMessage}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => onResumeDraft(draft.id)}
                  >
                    {copy.labels.resumeDraft}
                  </Button>
                  {isOnline && draft.consentConfirmed ? (
                    <Button
                      variant="primary"
                      size="md"
                      disabled={draft.status === 'syncing'}
                      onClick={() => onRetryDraft(draft.id)}
                    >
                      {copy.labels.retrySync}
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="md"
                    onClick={() => onDeleteDraft(draft.id)}
                    leftIcon={<Trash2 className="h-3.5 w-3.5 text-error" aria-hidden="true" />}
                  >
                    <span className="text-error">{syncCopy.deleteDraft}</span>
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* Search + Horizontal Filter Bar */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className="min-h-[44px] w-full rounded-md border border-border-soft bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {filterTabs.map((tab) => {
              const isActive = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onFilterChange(tab.id)}
                  aria-pressed={isActive}
                  className={`min-h-[40px] shrink-0 rounded-md border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    isActive
                      ? 'border-forest bg-forest text-ink-white'
                      : 'border-border-soft bg-surface text-ink-secondary hover:bg-sage-pale hover:text-forest-dark'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <h3 className="font-display text-base font-semibold text-forest-dark">
          {copy.submittedSectionTitle} ({filteredRecords.length})
        </h3>

        {filteredRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border-soft bg-surface px-6 py-12 text-center">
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
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredRecords.map(({ assistance, complaint, village }) => {
              if (!complaint) return null;
              const verKey = getVerificationStatusCategory(complaint.status);
              const verTone =
                verKey === 'verified'
                  ? 'resolved'
                  : verKey === 'clarification'
                    ? 'pending'
                    : verKey === 'rejected'
                      ? 'error'
                      : verKey === 'duplicate'
                        ? 'neutral'
                        : 'info';

              return (
                <article
                  key={assistance.id}
                  className="flex flex-col justify-between rounded-lg border border-border-soft bg-surface p-4 sm:p-5 transition-colors hover:border-sage"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-forest-dark tabular-nums">
                        {complaint.complaint_number}
                      </span>
                      <StatusBadge
                        label={complaint.status}
                        tone={getComplaintStatusTone(complaint.status)}
                      />
                    </div>

                    <div>
                      <h4 className="font-display text-base font-semibold text-forest-dark leading-snug">
                        {complaint.complaint_category}
                      </h4>
                      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                        <div>
                          <dt className="text-ink-muted">{copy.labels.resident}</dt>
                          <dd className="font-medium text-ink truncate">
                            {assistance.citizen_name}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-muted">{copy.labels.submittedDate}</dt>
                          <dd className="font-medium text-ink tabular-nums">
                            {formatShortDate(complaint.submitted_at)}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      <span className="text-ink-muted">
                        {village?.village_name ?? '—'}
                      </span>
                      <StatusBadge
                        label={`${copy.labels.verificationStatus}: ${copy.verificationStates[verKey]}`}
                        tone={verTone}
                        showIcon={false}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenComplaint(complaint.id)}
                    className="mt-4 flex min-h-[44px] w-full items-center justify-between rounded-md border border-border-soft bg-canvas px-4 py-2 text-sm font-medium text-forest-dark hover:bg-sage-pale hover:border-sage cursor-pointer"
                  >
                    <span>{copy.labels.viewDetails}</span>
                    <ChevronRight className="h-4 w-4 text-forest" aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
