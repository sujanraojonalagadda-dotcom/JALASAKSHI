import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Copy,
  Edit3,
  History,
  Info,
  List,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  computeScheduleSummary,
  doesScheduleApplyOnDate,
  formatSupplyDayLabel,
  getFrequencyLabel,
  getScheduleStatusLabel,
  getTodayIsoDate,
  waterScheduleService,
  WEEKDAYS,
  type ScheduleFormInput,
  type ScheduleRecord,
  type ScheduleStatus,
} from '../../services/waterScheduleService';
import type { Language } from '../../types/app';
import type { ProfileRow, VillageRow } from '../../types/database';
import { formatDateTime, formatSqlTime } from '../dashboard/dashboardFormatters';
import { ScheduleFormDrawer } from '../schedules/ScheduleFormDrawer';
import { ScheduleHistoryDrawer } from '../schedules/ScheduleHistoryDrawer';
import { Button } from '../ui/Button';

export interface WaterScheduleManagementPageProps {
  language: Language;
}

type ViewMode = 'table' | 'weekly' | 'calendar';

interface PendingAction {
  schedule: ScheduleRecord;
  action: 'activate' | 'suspend' | 'cancel' | 'delete-draft';
}

export function WaterScheduleManagementPage({
  language,
}: WaterScheduleManagementPageProps) {
  const isTe = language === 'te';

  const [schedules, setSchedules] = useState<ScheduleRecord[]>([]);
  const [villages, setVillages] = useState<VillageRow[]>([]);
  const [profilesById, setProfilesById] = useState<
    Record<string, Pick<ProfileRow, 'id' | 'full_name' | 'role'>>
  >({});

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [migrationPending, setMigrationPending] = useState(false);

  // Filters
  const [districtFilter, setDistrictFilter] = useState('');
  const [mandalFilter, setMandalFilter] = useState('');
  const [villageFilter, setVillageFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<ScheduleStatus | 'ALL'>('ALL');
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  // Drawers & confirmations
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit' | 'duplicate'>('create');
  const [activeRecord, setActiveRecord] = useState<ScheduleRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [historyRecord, setHistoryRecord] = useState<ScheduleRecord | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionReason, setActionReason] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const res = await waterScheduleService.fetchAdminData();
    setSchedules(res.schedules);
    setVillages(res.villages);
    setProfilesById(res.profilesById);
    setError(res.error);
    setMigrationPending(res.migrationPending);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const districts = useMemo(
    () => Array.from(new Set(villages.map((v) => v.district))).sort(),
    [villages]
  );
  const mandals = useMemo(
    () =>
      Array.from(
        new Set(
          villages
            .filter((v) => !districtFilter || v.district === districtFilter)
            .map((v) => v.mandal)
        )
      ).sort(),
    [villages, districtFilter]
  );
  const villageOptions = useMemo(
    () =>
      villages.filter(
        (v) =>
          (!districtFilter || v.district === districtFilter) &&
          (!mandalFilter || v.mandal === mandalFilter)
      ),
    [villages, districtFilter, mandalFilter]
  );

  const filtered = useMemo(
    () =>
      schedules.filter((s) => {
        if (districtFilter && s.district !== districtFilter) return false;
        if (mandalFilter && s.mandal !== mandalFilter) return false;
        if (villageFilter && s.villageId !== villageFilter) return false;
        if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
        if (dateFilter && !doesScheduleApplyOnDate(s, dateFilter)) return false;
        return true;
      }),
    [schedules, districtFilter, mandalFilter, villageFilter, statusFilter, dateFilter]
  );

  const summary = useMemo(() => computeScheduleSummary(schedules), [schedules]);

  const openCreate = () => {
    setDrawerMode('create');
    setActiveRecord(null);
    setSubmitError(null);
    setDrawerOpen(true);
  };

  const openEdit = (rec: ScheduleRecord) => {
    setDrawerMode('edit');
    setActiveRecord(rec);
    setSubmitError(null);
    setDrawerOpen(true);
  };

  const openDuplicate = (rec: ScheduleRecord) => {
    setDrawerMode('duplicate');
    setActiveRecord(rec);
    setSubmitError(null);
    setDrawerOpen(true);
  };

  const handleSubmitForm = async (input: ScheduleFormInput) => {
    setIsSaving(true);
    setSubmitError(null);

    if (drawerMode === 'edit' && activeRecord) {
      const res = await waterScheduleService.updateSchedule(activeRecord.id, input);
      setIsSaving(false);
      if (res.error) {
        setSubmitError(res.error);
        return;
      }
    } else {
      const res = await waterScheduleService.createSchedule(input);
      setIsSaving(false);
      if (res.error) {
        setSubmitError(res.error);
        return;
      }
    }

    setDrawerOpen(false);
    await loadData();
  };

  const handleConfirmPendingAction = async () => {
    if (!pendingAction) return;
    setActionBusy(true);
    setError(null);

    let res: { error: string | null };
    if (pendingAction.action === 'delete-draft') {
      res = await waterScheduleService.deleteDraftSchedule(pendingAction.schedule.id);
    } else {
      const nextStatus: ScheduleStatus =
        pendingAction.action === 'activate'
          ? 'ACTIVE'
          : pendingAction.action === 'suspend'
            ? 'SUSPENDED'
            : 'CANCELLED';
      res = await waterScheduleService.setScheduleStatus(
        pendingAction.schedule.id,
        nextStatus,
        actionReason
      );
    }

    setActionBusy(false);
    setPendingAction(null);
    setActionReason('');
    if (res.error) {
      setError(res.error);
      return;
    }
    await loadData();
  };

  // Build simple current-month calendar days
  const calendarDays = useMemo(() => {
    const base = dateFilter ? new Date(`${dateFilter}T00:00:00`) : new Date();
    const year = base.getFullYear();
    const month = base.getMonth();
    const firstDay = new Date(year, month, 1);
    const totalDays = new Date(year, month + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday=0
    const cells: Array<{ dateIso: string; dayNum: number } | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateIso: iso, dayNum: d });
    }
    return {
      monthLabel: firstDay.toLocaleDateString(isTe ? 'te-IN' : 'en-IN', {
        month: 'long',
        year: 'numeric',
      }),
      cells,
    };
  }, [dateFilter, isTe]);

  const summaryCards = [
    {
      label: isTe ? 'చురుకైన షెడ్యూల్‌లు' : 'Total Active Schedules',
      value: summary.totalActive,
      tone: 'bg-success/10 text-success',
      icon: CheckCircle2,
    },
    {
      label: isTe ? 'నేటి షెడ్యూల్‌లు' : "Today's Schedules",
      value: summary.todayCount,
      tone: 'bg-water/25 text-forest-dark',
      icon: CalendarClock,
    },
    {
      label: isTe ? 'రాబోయే షెడ్యూల్‌లు' : 'Upcoming Schedules',
      value: summary.upcomingCount,
      tone: 'bg-sage-pale text-forest',
      icon: Calendar,
    },
    {
      label: isTe ? 'ఇటీవల నవీకరించినవి (7 రోజులు)' : 'Recently Updated (7d)',
      value: summary.recentlyUpdatedCount,
      tone: 'bg-info/15 text-info',
      icon: RefreshCw,
    },
    {
      label: isTe ? 'నిలిపివేసిన / రద్దైనవి' : 'Cancelled / Suspended',
      value: summary.inactiveCount,
      tone: 'bg-warning/15 text-warning',
      icon: PauseCircle,
    },
  ];

  const todayIso = getTodayIsoDate();

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
            {isTe ? 'నీటి సరఫరా షెడ్యూల్ నిర్వహణ' : 'Water Supply Schedule Management'}
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {isTe
              ? 'మానవీయంగా నిర్వహించే గ్రామ నీటి సరఫరా సమయాలు. ఇది ఆటోమేటిక్ నీటి ప్రవాహ పర్యవేక్షణ కాదు.'
              : 'Manually maintained village water supply timetables. Schedules do not indicate live water flow.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="md"
            disabled={isLoading}
            onClick={() => void loadData()}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            {isTe ? 'రిఫ్రెష్' : 'Refresh'}
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={openCreate}
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            {isTe ? 'కొత్త షెడ్యూల్' : 'New Schedule'}
          </Button>
        </div>
      </div>

      {migrationPending ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm text-forest-dark"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <p>
            {isTe
              ? 'పూర్తి షెడ్యూల్ ఫీల్డ్‌లు, చరిత్ర మరియు రక్షణల కోసం Supabase SQL ఎడిటర్‌లో 20261225_water_schedules_system.sql మైగ్రేషన్‌ను రన్ చేయండి.'
              : 'Run supabase/migrations/20261225_water_schedules_system.sql in Supabase SQL Editor to enable full schedule fields, version history, and village-scoped protections.'}
          </p>
        </div>
      ) : null}

      {/* Summary cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-lg border border-border-soft bg-surface p-4 flex flex-col justify-between gap-3"
            >
              <span className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${card.tone}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-2xl font-bold text-forest-dark tabular-nums">
                  {isLoading ? '—' : card.value.toLocaleString()}
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary leading-snug">
                  {card.label}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Filters & View Mode Switcher */}
      <section className="rounded-lg border border-border-soft bg-surface p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <FilterSelect
            label={isTe ? 'జిల్లా' : 'District'}
            value={districtFilter}
            onChange={(v) => {
              setDistrictFilter(v);
              setMandalFilter('');
              setVillageFilter('');
            }}
          >
            <option value="">{isTe ? 'అన్ని జిల్లాలు' : 'All districts'}</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            label={isTe ? 'మండలం' : 'Mandal'}
            value={mandalFilter}
            onChange={(v) => {
              setMandalFilter(v);
              setVillageFilter('');
            }}
          >
            <option value="">{isTe ? 'అన్ని మండలాలు' : 'All mandals'}</option>
            {mandals.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            label={isTe ? 'గ్రామం' : 'Village'}
            value={villageFilter}
            onChange={setVillageFilter}
          >
            <option value="">{isTe ? 'అన్ని గ్రామాలు' : 'All villages'}</option>
            {villageOptions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.village_name}
              </option>
            ))}
          </FilterSelect>

          <label className="block space-y-1">
            <span className="block text-[11px] font-medium text-ink-secondary">
              {isTe ? 'తేదీ' : 'Date'}
            </span>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-9 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink focus:border-forest focus:outline-none"
            />
          </label>

          <FilterSelect
            label={isTe ? 'స్థితి' : 'Status'}
            value={statusFilter}
            onChange={(v) => setStatusFilter(v as ScheduleStatus | 'ALL')}
          >
            <option value="ALL">{isTe ? 'అన్ని స్థితులు' : 'All statuses'}</option>
            <option value="ACTIVE">{getScheduleStatusLabel('ACTIVE', language)}</option>
            <option value="DRAFT">{getScheduleStatusLabel('DRAFT', language)}</option>
            <option value="SUSPENDED">{getScheduleStatusLabel('SUSPENDED', language)}</option>
            <option value="CANCELLED">{getScheduleStatusLabel('CANCELLED', language)}</option>
          </FilterSelect>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft pt-3">
          <p className="text-xs text-ink-muted tabular-nums">
            {isTe ? `${filtered.length} షెడ్యూల్‌లు చూపబడుతున్నాయి` : `Showing ${filtered.length} schedule(s)`}
          </p>

          <div className="inline-flex rounded-md border border-border-soft bg-canvas p-0.5">
            {(
              [
                { id: 'table', icon: List, label: isTe ? 'పట్టిక' : 'Table' },
                { id: 'weekly', icon: CalendarClock, label: isTe ? 'వారం' : 'Weekly' },
                { id: 'calendar', icon: Calendar, label: isTe ? 'క్యాలెండర్' : 'Calendar' },
              ] as Array<{ id: ViewMode; icon: typeof List; label: string }>
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={viewMode === tab.id}
                  onClick={() => setViewMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    viewMode === tab.id
                      ? 'bg-forest text-ink-white'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-error/40 bg-error/10 p-3.5 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Main Content */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 rounded-lg border border-border-soft bg-surface animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border-soft bg-surface px-6 py-14 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-water/25 text-forest-dark">
            <CalendarClock className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-base font-semibold text-forest-dark">
            {isTe ? 'షెడ్యూల్‌లు లేవు' : 'No water supply schedules found'}
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
            {isTe
              ? 'ప్రారంభించడానికి కొత్త నీటి సరఫరా షెడ్యూల్‌ను సృష్టించండి.'
              : 'Create a schedule to publish village water supply timings for citizens.'}
          </p>
        </div>
      ) : viewMode === 'table' ? (
        <section className="rounded-lg border border-border-soft bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border-soft text-left text-xs">
              <thead className="bg-canvas text-ink-secondary">
                <tr>
                  <th className="px-4 py-3 font-semibold">{isTe ? 'గ్రామం / ప్రదేశం' : 'Village / Location'}</th>
                  <th className="px-4 py-3 font-semibold">{isTe ? 'రోజు / తరచుదనం' : 'Day / Frequency'}</th>
                  <th className="px-4 py-3 font-semibold">{isTe ? 'సమయం' : 'Timing'}</th>
                  <th className="px-4 py-3 font-semibold">{isTe ? 'అమలు తేదీ' : 'Effective Dates'}</th>
                  <th className="px-4 py-3 font-semibold">{isTe ? 'స్థితి' : 'Status'}</th>
                  <th className="px-4 py-3 font-semibold">{isTe ? 'నవీకరణ' : 'Last Updated'}</th>
                  <th className="px-4 py-3 font-semibold text-right">{isTe ? 'చర్యలు' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft bg-surface">
                {filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-sage-pale/25">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-forest-dark">{rec.supplyArea}</p>
                      <p className="text-ink-secondary">
                        {rec.villageName}
                        {rec.habitationWard ? ` · ${rec.habitationWard}` : ''}
                      </p>
                      {rec.waterSource ? (
                        <p className="text-[11px] text-ink-muted">{rec.waterSource}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">
                        {formatSupplyDayLabel(rec.supplyDay, language)}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {getFrequencyLabel(rec.frequency, language)}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-forest-dark whitespace-nowrap tabular-nums">
                      {formatSqlTime(rec.startTime)} – {formatSqlTime(rec.endTime)}
                    </td>
                    <td className="px-4 py-3 text-ink-secondary whitespace-nowrap tabular-nums">
                      {rec.effectiveStartDate}
                      {rec.effectiveEndDate ? ` → ${rec.effectiveEndDate}` : ''}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={rec.status} language={language} />
                    </td>
                    <td className="px-4 py-3 text-ink-muted whitespace-nowrap tabular-nums">
                      <p>{formatDateTime(rec.updatedAt)}</p>
                      <p className="text-[11px]">
                        v{rec.versionNumber} · {rec.updatedBy ? profilesById[rec.updatedBy]?.full_name || 'Admin' : 'Admin'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <IconAction
                          label={isTe ? 'సవరించండి' : 'Edit'}
                          onClick={() => openEdit(rec)}
                          icon={Edit3}
                        />
                        <IconAction
                          label={isTe ? 'నకలు' : 'Duplicate'}
                          onClick={() => openDuplicate(rec)}
                          icon={Copy}
                        />
                        <IconAction
                          label={isTe ? 'చరిత్ర' : 'History'}
                          onClick={() => setHistoryRecord(rec)}
                          icon={History}
                        />
                        {rec.status === 'ACTIVE' ? (
                          <>
                            <IconAction
                              label={isTe ? 'నిలిపివేయండి' : 'Suspend'}
                              onClick={() => {
                                setActionReason('');
                                setPendingAction({ schedule: rec, action: 'suspend' });
                              }}
                              icon={PauseCircle}
                            />
                            <IconAction
                              label={isTe ? 'రద్దు చేయండి' : 'Cancel'}
                              onClick={() => {
                                setActionReason('');
                                setPendingAction({ schedule: rec, action: 'cancel' });
                              }}
                              icon={Ban}
                              danger
                            />
                          </>
                        ) : (
                          <IconAction
                            label={isTe ? 'చురుకుగా చేయండి' : 'Activate / Restore'}
                            onClick={() => {
                              setActionReason('');
                              setPendingAction({ schedule: rec, action: 'activate' });
                            }}
                            icon={PlayCircle}
                          />
                        )}
                        {rec.status === 'DRAFT' && !rec.publishedAt ? (
                          <IconAction
                            label={isTe ? 'డ్రాఫ్ట్ తొలగించండి' : 'Delete draft'}
                            onClick={() => {
                              setActionReason('');
                              setPendingAction({ schedule: rec, action: 'delete-draft' });
                            }}
                            icon={Trash2}
                            danger
                          />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : viewMode === 'weekly' ? (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {WEEKDAYS.map((day) => {
            const items = filtered.filter(
              (r) =>
                r.frequency === 'DAILY' ||
                r.supplyDay.toLowerCase().includes(day.toLowerCase())
            );
            return (
              <div
                key={day}
                className="rounded-lg border border-border-soft bg-surface p-3 space-y-2.5"
              >
                <h3 className="border-b border-border-soft pb-2 font-display text-xs font-bold text-forest-dark">
                  {formatSupplyDayLabel(day, language)}
                </h3>
                {items.length === 0 ? (
                  <p className="text-[11px] text-ink-muted py-2">—</p>
                ) : (
                  <ul className="space-y-2">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-md border border-border-soft bg-canvas p-2 text-[11px] space-y-1 cursor-pointer hover:border-forest"
                        onClick={() => openEdit(item)}
                      >
                        <p className="font-semibold text-forest-dark leading-tight">
                          {item.supplyArea}
                        </p>
                        <p className="text-ink-muted">{item.villageName}</p>
                        <p className="font-mono text-forest tabular-nums">
                          {formatSqlTime(item.startTime)}–{formatSqlTime(item.endTime)}
                        </p>
                        <StatusBadge status={item.status} language={language} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>
      ) : (
        <section className="rounded-lg border border-border-soft bg-surface p-4 space-y-3">
          <h3 className="font-display text-base font-bold text-forest-dark">
            {calendarDays.monthLabel}
          </h3>
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-ink-secondary">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1">
                {formatSupplyDayLabel(d, language).slice(0, 3)}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.cells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-20 rounded bg-canvas/40" />;
              const dayItems = filtered.filter((s) =>
                doesScheduleApplyOnDate(s, cell.dateIso)
              );
              const isToday = cell.dateIso === todayIso;
              return (
                <div
                  key={cell.dateIso}
                  className={`min-h-[82px] rounded-md border p-1.5 text-[10px] space-y-1 ${
                    isToday
                      ? 'border-forest bg-sage-pale/45'
                      : 'border-border-soft bg-canvas/60'
                  }`}
                >
                  <p className={`font-mono font-semibold ${isToday ? 'text-forest-dark' : 'text-ink-secondary'}`}>
                    {cell.dayNum}
                  </p>
                  {dayItems.slice(0, 2).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openEdit(item)}
                      className="block w-full truncate rounded bg-water/30 px-1 py-0.5 text-left font-medium text-forest-dark hover:bg-water/50 cursor-pointer"
                    >
                      {item.startTime} {item.supplyArea}
                    </button>
                  ))}
                  {dayItems.length > 2 ? (
                    <p className="text-ink-muted">+{dayItems.length - 2}</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Confirmation dialog for status changes / draft delete */}
      {pendingAction ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest-dark/40 px-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-lg border border-border-soft bg-surface p-5 space-y-4 shadow-sm">
            <h3 className="font-display text-base font-bold text-forest-dark">
              {pendingAction.action === 'delete-draft'
                ? isTe
                  ? 'డ్రాఫ్ట్ షెడ్యూల్ తొలగించాలా?'
                  : 'Delete Draft Schedule?'
                : pendingAction.action === 'suspend'
                  ? isTe
                    ? 'షెడ్యూల్ తాత్కాలికంగా నిలిపివేయాలా?'
                    : 'Suspend Schedule?'
                  : pendingAction.action === 'cancel'
                    ? isTe
                      ? 'షెడ్యూల్ రద్దు చేయాలా?'
                      : 'Cancel Schedule?'
                    : isTe
                      ? 'షెడ్యూల్ పునరుద్ధరించాలా?'
                      : 'Activate / Restore Schedule?'}
            </h3>
            <p className="text-xs text-ink-secondary leading-relaxed">
              {pendingAction.schedule.supplyArea} ({pendingAction.schedule.villageName}) —{' '}
              {formatSupplyDayLabel(pendingAction.schedule.supplyDay, language)}{' '}
              {pendingAction.schedule.startTime}–{pendingAction.schedule.endTime}.{' '}
              {pendingAction.action !== 'delete-draft'
                ? isTe
                  ? 'ప్రభావిత గ్రామ పౌరులకు నోటిఫికేషన్ పంపబడుతుంది మరియు చరిత్రలో నమోదవుతుంది.'
                  : 'Active citizens in this village will be notified and this change will be logged in history.'
                : isTe
                  ? 'ప్రచురించని డ్రాఫ్ట్ మాత్రమే శాశ్వతంగా తొలగించబడుతుంది.'
                  : 'Only unpublished drafts can be permanently deleted.'}
            </p>
            {pendingAction.action !== 'delete-draft' ? (
              <input
                type="text"
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder={isTe ? 'కారణం (ఐచ్ఛికం)' : 'Reason for this change (optional)'}
                className="h-9 w-full rounded-md border border-border-soft bg-canvas px-3 text-xs text-ink focus:border-forest focus:outline-none"
              />
            ) : null}
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="md"
                onClick={() => setPendingAction(null)}
              >
                {isTe ? 'వెనుకకు' : 'Back'}
              </Button>
              <Button
                variant="primary"
                size="md"
                disabled={actionBusy}
                onClick={() => void handleConfirmPendingAction()}
              >
                {actionBusy
                  ? isTe
                    ? 'ప్రాసెస్ అవుతోంది...'
                    : 'Processing...'
                  : isTe
                    ? 'నిర్ధారించండి'
                    : 'Confirm'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <ScheduleFormDrawer
        isOpen={drawerOpen}
        mode={drawerMode}
        initialRecord={activeRecord}
        villages={villages}
        existingSchedules={schedules}
        language={language}
        isSaving={isSaving}
        submitError={submitError}
        onClose={() => setDrawerOpen(false)}
        onSubmit={handleSubmitForm}
      />

      <ScheduleHistoryDrawer
        schedule={historyRecord}
        profilesById={profilesById}
        language={language}
        onClose={() => setHistoryRecord(null)}
      />
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="block text-[11px] font-medium text-ink-secondary">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink focus:border-forest focus:outline-none"
      >
        {children}
      </select>
    </label>
  );
}

function StatusBadge({
  status,
  language,
}: {
  status: ScheduleStatus;
  language: Language;
}) {
  const tone =
    status === 'ACTIVE'
      ? 'border-success/35 bg-success/10 text-success'
      : status === 'SUSPENDED'
        ? 'border-warning/40 bg-warning/10 text-warning'
        : status === 'CANCELLED'
          ? 'border-error/35 bg-error/10 text-error'
          : 'border-border-soft bg-canvas text-ink-muted';

  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-medium ${tone}`}>
      {getScheduleStatusLabel(status, language)}
    </span>
  );
}

function IconAction({
  label,
  icon: Icon,
  onClick,
  danger = false,
}: {
  label: string;
  icon: typeof Edit3;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent cursor-pointer ${
        danger
          ? 'text-error hover:bg-error/10'
          : 'text-ink-secondary hover:bg-sage-pale hover:text-forest-dark'
      }`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}
