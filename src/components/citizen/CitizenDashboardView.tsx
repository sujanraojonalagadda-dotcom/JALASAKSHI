import {
  Bell,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  MapPin,
  PlusCircle,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { CitizenPortalData } from '../../services/citizenPortalService';
import {
  formatShortDate,
  formatSqlTime,
} from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import {
  getCitizenFriendlyStatus,
  getCitizenStatusTone,
} from './citizenHelpers';

export interface CitizenDashboardViewProps {
  data: CitizenPortalData;
  onReportProblem: () => void;
  onOpenComplaints: (filter?: 'all' | 'pending' | 'resolved') => void;
  onOpenComplaint: (complaintId: string) => void;
  onOpenSchedule: () => void;
  onOpenNotifications: () => void;
  t: TranslationDictionary;
}

export function CitizenDashboardView({
  data,
  onReportProblem,
  onOpenComplaints,
  onOpenComplaint,
  onOpenSchedule,
  onOpenNotifications,
  t,
}: CitizenDashboardViewProps) {
  const copy = t.citizenPortal.dashboard;
  const { profile, village, summary, recentUpdates, complaints, schedules, notifications } =
    data;

  const complaintsById = new Map(complaints.map((c) => [c.id, c]));
  const previewSchedules = schedules.slice(0, 3);
  const previewNotifications = notifications.slice(0, 3);

  return (
    <div className="mx-auto max-w-[1100px] space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      {/* Friendly Welcome + Primary Action */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-forest-dark text-balance">
            {copy.welcomePrefix}, {profile?.full_name || t.roles.CITIZEN.label}
          </h2>
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-forest">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {copy.villageLabel}:{' '}
              {village ? `${village.village_name}` : copy.noVillage}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onReportProblem}
          className="flex min-h-[60px] w-full items-center justify-between gap-4 rounded-lg bg-forest px-5 py-4 text-left text-ink-white transition-colors hover:bg-forest-dark active:bg-forest-dark cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-water"
        >
          <span className="flex items-center gap-3.5 min-w-0">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-sage-pale text-forest-dark">
              <PlusCircle className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg font-bold leading-tight">
                {copy.reportCta}
              </span>
              <span className="block text-xs text-sage-pale mt-0.5 leading-snug">
                {copy.reportHint}
              </span>
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-water" aria-hidden="true" />
        </button>
      </section>

      {/* 3 Simple Stat Cards */}
      <section className="grid grid-cols-3 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onOpenComplaints('all')}
          className="flex flex-col items-start rounded-lg border border-border-soft bg-surface p-3.5 sm:p-5 text-left hover:border-sage cursor-pointer"
        >
          <ClipboardList className="h-5 w-5 text-forest" aria-hidden="true" />
          <span className="mt-3 font-mono text-2xl sm:text-3xl font-bold text-forest-dark tabular-nums leading-none">
            {summary.totalComplaints}
          </span>
          <span className="mt-1.5 text-xs font-medium text-ink-secondary leading-snug">
            {copy.myComplaints}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenComplaints('pending')}
          className="flex flex-col items-start rounded-lg border border-border-soft bg-surface p-3.5 sm:p-5 text-left hover:border-sage cursor-pointer"
        >
          <Clock className="h-5 w-5 text-warning" aria-hidden="true" />
          <span className="mt-3 font-mono text-2xl sm:text-3xl font-bold text-forest-dark tabular-nums leading-none">
            {summary.pendingComplaints}
          </span>
          <span className="mt-1.5 text-xs font-medium text-ink-secondary leading-snug">
            {copy.pendingComplaints}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenComplaints('resolved')}
          className="flex flex-col items-start rounded-lg border border-border-soft bg-surface p-3.5 sm:p-5 text-left hover:border-sage cursor-pointer"
        >
          <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
          <span className="mt-3 font-mono text-2xl sm:text-3xl font-bold text-forest-dark tabular-nums leading-none">
            {summary.resolvedComplaints}
          </span>
          <span className="mt-1.5 text-xs font-medium text-ink-secondary leading-snug">
            {copy.resolvedComplaints}
          </span>
        </button>
      </section>

      {/* Recent Complaint Updates */}
      <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {copy.recentUpdatesTitle}
          </h3>
          {complaints.length > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenComplaints('all')}
              rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
            >
              {copy.viewAllComplaints}
            </Button>
          ) : null}
        </div>

        {recentUpdates.length === 0 ? (
          <p className="text-sm text-ink-secondary leading-relaxed">
            {copy.noRecentUpdates}
          </p>
        ) : (
          <ul className="divide-y divide-border-soft">
            {recentUpdates.map((item) => {
              const parent = complaintsById.get(item.complaint_id);
              return (
                <li key={item.id} className="py-3 first:pt-1 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onOpenComplaint(item.complaint_id)}
                    className="flex w-full items-center justify-between gap-3 text-left cursor-pointer hover:opacity-80"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-forest-dark truncate">
                        {parent?.complaint_number ?? '—'} ·{' '}
                        {parent?.complaint_category ?? ''}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                        {formatShortDate(item.changed_at)}
                      </p>
                    </div>
                    <StatusBadge
                      label={getCitizenFriendlyStatus(item.new_status, t)}
                      tone={getCitizenStatusTone(item.new_status)}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Water Supply Schedule + Notifications */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 font-display text-base font-semibold text-forest-dark">
              <CalendarClock className="h-4 w-4 text-info" aria-hidden="true" />
              <span>{copy.scheduleTitle}</span>
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenSchedule}
              rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
            >
              {copy.viewFullSchedule}
            </Button>
          </div>

          {previewSchedules.length === 0 ? (
            <p className="text-sm text-ink-secondary leading-relaxed">
              {copy.noSchedule}
            </p>
          ) : (
            <ul className="space-y-2">
              {previewSchedules.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-border-soft bg-canvas px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-forest-dark truncate">
                      {s.supply_day}
                    </p>
                    <p className="text-ink-secondary truncate">{s.supply_area}</p>
                  </div>
                  <span className="shrink-0 font-mono text-forest-dark tabular-nums">
                    {formatSqlTime(s.start_time)} – {formatSqlTime(s.end_time)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-border-soft bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 font-display text-base font-semibold text-forest-dark">
              <Bell className="h-4 w-4 text-forest" aria-hidden="true" />
              <span>{copy.notificationsTitle}</span>
              {summary.unreadNotifications > 0 ? (
                <span className="font-mono text-xs text-error tabular-nums">
                  ({summary.unreadNotifications})
                </span>
              ) : null}
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenNotifications}
              rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
            >
              {copy.viewAllNotifications}
            </Button>
          </div>

          {previewNotifications.length === 0 ? (
            <p className="text-sm text-ink-secondary leading-relaxed">
              {copy.noNotifications}
            </p>
          ) : (
            <ul className="space-y-2">
              {previewNotifications.map((n) => (
                <li
                  key={n.id}
                  className={`rounded-md border px-3.5 py-2.5 text-xs ${
                    n.is_read
                      ? 'border-border-soft bg-canvas'
                      : 'border-forest/35 bg-sage-pale/35'
                  }`}
                >
                  <p className="font-semibold text-forest-dark truncate">
                    {n.title}
                  </p>
                  <p className="mt-0.5 text-ink-secondary line-clamp-2">
                    {n.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
