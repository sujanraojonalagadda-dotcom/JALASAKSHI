import {
  AlertTriangle,
  CalendarCheck2,
  ChevronRight,
  ClipboardList,
  Clock,
  FilePlus2,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { VolunteerComplaintDraft } from '../../services/volunteerOfflineQueue';
import {
  getVerificationStatusCategory,
  type VolunteerPortalData,
} from '../../services/volunteerPortalService';
import {
  formatShortDate,
  getComplaintStatusTone,
} from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';

export interface VolunteerDashboardViewProps {
  data: VolunteerPortalData;
  drafts: VolunteerComplaintDraft[];
  isRefreshing: boolean;
  onRefresh: () => void;
  onRegisterNew: () => void;
  onOpenReports: (filter?: 'all' | 'awaiting' | 'clarification') => void;
  onOpenComplaint: (complaintId: string) => void;
  onResumeDraft: (draftId: string) => void;
  t: TranslationDictionary;
}

export function VolunteerDashboardView({
  data,
  drafts,
  isRefreshing,
  onRefresh,
  onRegisterNew,
  onOpenReports,
  onOpenComplaint,
  onResumeDraft,
  t,
}: VolunteerDashboardViewProps) {
  const copy = t.volunteerPortal.dashboard;
  const reportsCopy = t.volunteerPortal.reports;
  const syncCopy = t.volunteerPortal.sync;
  const { summary, profile, village, records } = data;

  const unsyncedDrafts = drafts.filter((d) => d.status !== 'synced');
  const recentRecords = records.filter((r) => r.complaint !== null).slice(0, 5);

  const cards = [
    {
      label: copy.cards.totalAssisted,
      value: summary.totalAssisted,
      Icon: ClipboardList,
      toneClass: 'bg-sage-pale text-forest',
      onClick: () => onOpenReports('all'),
    },
    {
      label: copy.cards.submittedToday,
      value: summary.submittedToday,
      Icon: CalendarCheck2,
      toneClass: 'bg-water/25 text-forest-dark',
      onClick: () => onOpenReports('all'),
    },
    {
      label: copy.cards.awaitingVerification,
      value: summary.awaitingVerification,
      Icon: Clock,
      toneClass: 'bg-warning/15 text-warning',
      onClick: () => onOpenReports('awaiting'),
    },
    {
      label: copy.cards.clarificationRequired,
      value: summary.clarificationRequired,
      Icon: AlertTriangle,
      toneClass: 'bg-error/12 text-error',
      onClick: () => onOpenReports('clarification'),
    },
  ];

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      {/* Welcome header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-forest-dark text-balance">
            {copy.welcomePrefix}, {profile?.full_name || t.roles.VILLAGE_VOLUNTEER.label}
          </h2>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-secondary">
            <span className="inline-flex items-center gap-1.5 font-medium text-forest">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {copy.assignedVillageLabel}:{' '}
                {village
                  ? `${village.village_name}, ${village.mandal}`
                  : copy.villageNotAssigned}
              </span>
            </span>
          </p>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-secondary leading-relaxed">
            {copy.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="lg"
            onClick={onRefresh}
            disabled={isRefreshing}
            leftIcon={
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            }
          >
            {copy.refresh}
          </Button>
          <Button
            variant="primary"
            size="lg"
            onClick={onRegisterNew}
            className="min-h-[48px]"
            leftIcon={<FilePlus2 className="h-4 w-4" aria-hidden="true" />}
          >
            {copy.registerCta}
          </Button>
        </div>
      </section>

      {/* 4 Live Summary Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        {cards.map(({ label, value, Icon, toneClass, onClick }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className="flex flex-col items-start justify-between rounded-lg border border-border-soft bg-surface p-4 sm:p-5 text-left transition-colors hover:border-sage cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${toneClass}`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            </div>
            <div className="mt-4">
              <p className="font-mono text-2xl sm:text-3xl font-bold text-forest-dark tabular-nums leading-none">
                {value}
              </p>
              <p className="mt-1.5 text-xs font-medium text-ink-secondary leading-snug">
                {label}
              </p>
            </div>
          </button>
        ))}
      </section>

      {/* Unsynced Local Drafts Banner List */}
      {unsyncedDrafts.length > 0 ? (
        <section className="rounded-lg border border-warning/40 bg-warning/10 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-forest-dark">
                {copy.draftsTitle} ({unsyncedDrafts.length})
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {copy.draftsSubtitle}
              </p>
            </div>
          </div>

          <ul className="space-y-2">
            {unsyncedDrafts.slice(0, 3).map((draft) => (
              <li
                key={draft.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-soft bg-surface p-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-forest-dark truncate">
                    {draft.residentName || reportsCopy.labels.resident} ·{' '}
                    {draft.category || reportsCopy.labels.category}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {draft.status === 'failed'
                      ? `${syncCopy.syncFailed}${draft.errorMessage ? ` · ${draft.errorMessage}` : ''}`
                      : syncCopy.draftOnlyLabel}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onResumeDraft(draft.id)}
                >
                  {reportsCopy.labels.resumeDraft}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Recent Server-Confirmed Assisted Reports */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-semibold text-forest-dark">
              {copy.recentTitle}
            </h3>
            <p className="text-xs text-ink-secondary">{copy.recentSubtitle}</p>
          </div>
          {recentRecords.length > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenReports('all')}
              rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
            >
              {copy.viewReportsCta}
            </Button>
          ) : null}
        </div>

        {recentRecords.length === 0 ? (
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
            <Button
              variant="primary"
              size="lg"
              className="mt-5 min-h-[48px]"
              onClick={onRegisterNew}
              leftIcon={<FilePlus2 className="h-4 w-4" aria-hidden="true" />}
            >
              {copy.registerCta}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {recentRecords.map(({ assistance, complaint }) => {
              if (!complaint) return null;
              const verKey = getVerificationStatusCategory(complaint.status);
              return (
                <article
                  key={assistance.id}
                  className="flex flex-col justify-between rounded-lg border border-border-soft bg-surface p-4 sm:p-5 transition-colors hover:border-sage"
                >
                  <div className="space-y-2.5">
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
                      <p className="mt-1 text-xs text-ink-secondary">
                        {reportsCopy.labels.resident}:{' '}
                        <span className="font-medium text-ink">
                          {assistance.citizen_name}
                        </span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatShortDate(complaint.submitted_at)}
                        </span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{reportsCopy.verificationStates[verKey]}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenComplaint(complaint.id)}
                    className="mt-4 flex min-h-[44px] w-full items-center justify-between rounded-md border border-border-soft bg-canvas px-4 py-2 text-sm font-medium text-forest-dark hover:bg-sage-pale hover:border-sage cursor-pointer"
                  >
                    <span>{reportsCopy.labels.viewDetails}</span>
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
