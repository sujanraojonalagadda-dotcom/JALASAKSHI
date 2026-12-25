import { CalendarClock, Clock, Info, MapPin } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  doesScheduleApplyOnDate,
  formatSupplyDayLabel,
  getFrequencyLabel,
  getScheduleStatusLabel,
  getTodayIsoDate,
  normalizeScheduleRow,
  WEEKDAYS,
  type ScheduleRecord,
} from '../../services/waterScheduleService';
import type { Language } from '../../types/app';
import type { VillageRow, WaterSupplyScheduleRow } from '../../types/database';
import { formatDateTime, formatSqlTime } from '../dashboard/dashboardFormatters';

export interface CitizenScheduleViewProps {
  village: VillageRow | null;
  schedules: WaterSupplyScheduleRow[];
  language?: Language;
  t: TranslationDictionary;
}

export function CitizenScheduleView({
  village,
  schedules,
  language,
  t,
}: CitizenScheduleViewProps) {
  const effectiveLanguage: Language =
    language ??
    (typeof document !== 'undefined' && document.documentElement.lang === 'te'
      ? 'te'
      : 'en');
  const isTe = effectiveLanguage === 'te';
  const copy = t.citizenPortal.schedule;

  const villagesById = new Map<string, VillageRow>();
  if (village) villagesById.set(village.id, village);

  // Defense-in-depth: display only published schedules for citizen's own village
  const records: ScheduleRecord[] = schedules
    .filter((row) => !village || row.village_id === village.id)
    .map((row) => normalizeScheduleRow(row, villagesById))
    .filter((rec) => rec.status !== 'DRAFT');

  const todayIso = getTodayIsoDate();
  const todaysSchedules = records.filter(
    (rec) => rec.status === 'ACTIVE' && doesScheduleApplyOnDate(rec, todayIso)
  );
  const temporaryOrChanged = records.filter(
    (rec) =>
      rec.frequency === 'TEMPORARY' ||
      rec.status === 'SUSPENDED' ||
      rec.status === 'CANCELLED'
  );
  const activeSchedules = records.filter((rec) => rec.status === 'ACTIVE');

  return (
    <div className="mx-auto max-w-[960px] space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
          {copy.title}
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">{copy.subtitle}</p>
        {village ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-forest">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {copy.villageLabel}: {village.village_name}, {village.mandal}
            </span>
          </p>
        ) : null}
      </div>

      {records.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border-soft bg-surface px-6 py-14 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-water/25 text-forest-dark">
            <CalendarClock className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-base font-semibold text-forest-dark">
            {copy.emptyTitle}
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-ink-secondary leading-relaxed">
            {copy.emptyBody}
          </p>
        </div>
      ) : (
        <>
          {/* Today's schedule highlight */}
          <section className="space-y-3">
            <h3 className="font-display text-base font-bold text-forest-dark">
              {isTe ? 'నేటి నీటి సరఫరా సమయాలు' : "Today's Water Supply Schedule"}
            </h3>
            {todaysSchedules.length === 0 ? (
              <p className="rounded-lg border border-border-soft bg-surface px-4 py-4 text-sm text-ink-secondary">
                {isTe
                  ? 'ఈరోజుకు ప్రత్యేక నీటి సరఫరా షెడ్యూల్ నమోదు కాలేదు.'
                  : 'No active water supply schedule is listed for today.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {todaysSchedules.map((item) => (
                  <article
                    key={`today-${item.id}`}
                    className="rounded-lg border border-forest/35 bg-sage-pale/45 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-base font-bold text-forest-dark">
                          {item.supplyArea}
                        </p>
                        {item.habitationWard ? (
                          <p className="text-xs text-ink-secondary">{item.habitationWard}</p>
                        ) : null}
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-md bg-surface px-2.5 py-1 font-mono text-sm font-bold text-forest-dark tabular-nums whitespace-nowrap border border-border-soft">
                        <Clock className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                        {formatSqlTime(item.startTime)} – {formatSqlTime(item.endTime)}
                      </span>
                    </div>
                    {item.waterSource ? (
                      <p className="text-xs text-ink-secondary">
                        {isTe ? 'వనరు:' : 'Source:'} {item.waterSource}
                      </p>
                    ) : null}
                    {item.instructions ? (
                      <p className="text-xs text-ink bg-surface/80 rounded px-2.5 py-1.5 leading-relaxed">
                        {item.instructions}
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Temporary changes, suspended, or cancelled notices */}
          {temporaryOrChanged.length > 0 ? (
            <section className="space-y-3">
              <h3 className="font-display text-base font-bold text-forest-dark">
                {isTe ? 'తాత్కాలిక మార్పులు & రద్దు సమాచారం' : 'Temporary Changes & Cancellations'}
              </h3>
              <div className="space-y-2.5">
                {temporaryOrChanged.map((item) => {
                  const tone =
                    item.status === 'CANCELLED'
                      ? 'border-error/35 bg-error/10'
                      : item.status === 'SUSPENDED'
                        ? 'border-warning/40 bg-warning/10'
                        : 'border-info/35 bg-water/15';
                  return (
                    <article
                      key={`notice-${item.id}`}
                      className={`rounded-lg border p-4 space-y-1.5 ${tone}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-display text-sm font-bold text-forest-dark">
                          {item.supplyArea} — {formatSupplyDayLabel(item.supplyDay, effectiveLanguage)}
                        </p>
                        <span className="rounded border border-border-soft bg-surface px-2 py-0.5 text-[11px] font-semibold text-forest-dark">
                          {item.status === 'ACTIVE'
                            ? getFrequencyLabel(item.frequency, effectiveLanguage)
                            : getScheduleStatusLabel(item.status, effectiveLanguage)}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-forest-dark tabular-nums">
                        {formatSqlTime(item.startTime)} – {formatSqlTime(item.endTime)} ·{' '}
                        {isTe ? 'అమలు తేదీ:' : 'Effective:'} {item.effectiveStartDate}
                      </p>
                      {item.instructions ? (
                        <p className="text-xs text-ink leading-relaxed">{item.instructions}</p>
                      ) : null}
                      <p className="text-[11px] text-ink-muted tabular-nums">
                        {isTe ? 'చివరి నవీకరణ:' : 'Last updated:'} {formatDateTime(item.updatedAt)}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Weekly Schedule */}
          <section className="space-y-3">
            <h3 className="font-display text-base font-bold text-forest-dark">
              {isTe ? 'వారపు నీటి సరఫరా పట్టిక' : 'Weekly Schedule'}
            </h3>
            {activeSchedules.length === 0 ? (
              <p className="rounded-lg border border-border-soft bg-surface px-4 py-4 text-sm text-ink-secondary">
                {copy.emptyBody}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {WEEKDAYS.map((day) => {
                  const dayItems = activeSchedules.filter(
                    (rec) =>
                      rec.frequency === 'DAILY' ||
                      rec.supplyDay.toLowerCase().includes(day.toLowerCase()) ||
                      rec.supplyDay.toLowerCase().includes('daily') ||
                      rec.supplyDay.toLowerCase().includes('every day')
                  );
                  if (dayItems.length === 0) return null;
                  return (
                    <div
                      key={day}
                      className="rounded-lg border border-border-soft bg-surface p-4 space-y-2.5"
                    >
                      <h4 className="border-b border-border-soft pb-2 font-display text-sm font-bold text-forest-dark">
                        {formatSupplyDayLabel(day, effectiveLanguage)}
                      </h4>
                      <ul className="space-y-2.5">
                        {dayItems.map((item) => (
                          <li
                            key={`${day}-${item.id}`}
                            className="space-y-1 text-sm"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-medium text-ink">
                                {item.supplyArea}
                              </span>
                              <span className="rounded bg-sage-pale/65 px-2.5 py-1 font-mono text-xs font-semibold text-forest-dark tabular-nums whitespace-nowrap">
                                {formatSqlTime(item.startTime)} – {formatSqlTime(item.endTime)}
                              </span>
                            </div>
                            {item.instructions ? (
                              <p className="text-xs text-ink-secondary leading-relaxed">
                                {item.instructions}
                              </p>
                            ) : null}
                            <p className="text-[11px] text-ink-muted tabular-nums">
                              {isTe ? 'చివరి నవీకరణ:' : 'Last updated:'} {formatDateTime(item.updatedAt)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      <p className="flex items-start gap-2 rounded-md border border-border-soft bg-surface p-3.5 text-xs text-ink-secondary leading-relaxed">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
        <span>
          {copy.manualNote}{' '}
          {isTe
            ? 'షెడ్యూల్ ఉన్నంత మాత్రాన నీరు ప్రవహిస్తోందని అర్థం కాదు.'
            : 'A published schedule does not automatically confirm live water flow.'}
        </span>
      </p>
    </div>
  );
}
