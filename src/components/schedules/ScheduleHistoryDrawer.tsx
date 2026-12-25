import { useEffect, useState } from 'react';
import { History, Info, Lock, X } from 'lucide-react';
import {
  waterScheduleService,
  type ScheduleRecord,
  type ScheduleVersionEntry,
} from '../../services/waterScheduleService';
import type { Language } from '../../types/app';
import type { ProfileRow } from '../../types/database';
import { formatDateTime } from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';

export interface ScheduleHistoryDrawerProps {
  schedule: ScheduleRecord | null;
  profilesById: Record<string, Pick<ProfileRow, 'id' | 'full_name' | 'role'>>;
  language: Language;
  onClose: () => void;
}

export function ScheduleHistoryDrawer({
  schedule,
  profilesById,
  language,
  onClose,
}: ScheduleHistoryDrawerProps) {
  const isTe = language === 'te';
  const [versions, setVersions] = useState<ScheduleVersionEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [migrationPending, setMigrationPending] = useState(false);

  useEffect(() => {
    if (!schedule) return;
    let active = true;
    setLoading(true);
    setError(null);
    setMigrationPending(false);

    void waterScheduleService
      .fetchVersionHistory(schedule.id, profilesById)
      .then((res) => {
        if (!active) return;
        setVersions(res.versions);
        setError(res.error);
        setMigrationPending(res.migrationPending);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [schedule, profilesById]);

  if (!schedule) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-forest-dark/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-history-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-border-soft bg-surface shadow-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border-soft px-5 py-4">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-forest">
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              {isTe ? 'వెర్షన్ చరిత్ర' : 'Version History'}
            </p>
            <h3
              id="schedule-history-title"
              className="mt-1 font-display text-base font-bold text-forest-dark truncate"
            >
              {schedule.supplyArea} — {schedule.villageName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isTe ? 'మూసివేయండి' : 'Close'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border-soft text-ink-secondary hover:bg-sage-pale cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-24 rounded-md bg-canvas animate-pulse" />
              ))}
            </div>
          ) : migrationPending ? (
            <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-3.5 text-xs text-forest-dark">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <span>
                {isTe
                  ? 'చరిత్రను చూడటానికి 20261225_water_schedules_system.sql మైగ్రేషన్‌ను రన్ చేయండి.'
                  : 'Run supabase/migrations/20261225_water_schedules_system.sql in Supabase SQL Editor to enable immutable schedule version history.'}
              </span>
            </div>
          ) : error ? (
            <p className="text-sm text-error">{error}</p>
          ) : versions.length === 0 ? (
            <p className="rounded-md border border-dashed border-border-soft bg-canvas p-6 text-center text-xs text-ink-muted">
              {isTe
                ? 'ఈ షెడ్యూల్‌కు ఇంతవరకు వెర్షన్ చరిత్ర లేదు.'
                : 'No previous versions recorded for this schedule yet.'}
            </p>
          ) : (
            <ol className="space-y-3">
              {versions.map((ver) => {
                const snap = ver.snapshot;
                return (
                  <li
                    key={ver.id}
                    className="rounded-lg border border-border-soft bg-canvas p-4 space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-forest-dark">
                        v{ver.versionNumber} · {ver.changeType}
                      </span>
                      <span className="text-ink-muted tabular-nums">
                        {formatDateTime(ver.createdAt)}
                      </span>
                    </div>
                    <p className="text-ink-secondary">
                      {isTe ? 'మార్చినవారు:' : 'Changed by:'}{' '}
                      <span className="font-medium text-ink">
                        {ver.changedByName || (isTe ? 'సిస్టమ్ / నిర్వాహకుడు' : 'System / Admin')}
                      </span>
                    </p>
                    <div className="grid grid-cols-2 gap-2 rounded border border-border-soft bg-surface p-2.5 font-mono text-[11px] text-ink">
                      <span>
                        {String(snap.supply_day ?? '—')}
                      </span>
                      <span>
                        {String(snap.start_time ?? '—')} – {String(snap.end_time ?? '—')}
                      </span>
                      <span>
                        {String(snap.status ?? '—')}
                      </span>
                      <span>
                        {String(snap.effective_start_date ?? '—')}
                      </span>
                    </div>
                    {ver.changeReason ? (
                      <p className="text-ink italic">“{ver.changeReason}”</p>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          )}

          <p className="flex items-start gap-2 text-xs text-ink-muted">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {isTe
                ? 'షెడ్యూల్ చరిత్ర రికార్డులు శాశ్వతమైనవి మరియు మార్చలేనివి.'
                : 'Version history snapshots are append-only and cannot be edited or deleted.'}
            </span>
          </p>
        </div>

        <div className="flex justify-end border-t border-border-soft bg-canvas px-5 py-3">
          <Button variant="outline" size="md" onClick={onClose}>
            {isTe ? 'మూసివేయండి' : 'Close'}
          </Button>
        </div>
      </div>
    </div>
  );
}
