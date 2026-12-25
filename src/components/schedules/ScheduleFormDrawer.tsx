import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calendar, Plus, X } from 'lucide-react';
import {
  detectScheduleOverlaps,
  formatSupplyDayLabel,
  getFrequencyLabel,
  getScheduleStatusLabel,
  getTodayIsoDate,
  validateScheduleInput,
  WEEKDAYS,
  type ScheduleFormInput,
  type ScheduleFrequency,
  type ScheduleRecord,
  type ScheduleStatus,
} from '../../services/waterScheduleService';
import type { Language } from '../../types/app';
import type { VillageRow } from '../../types/database';
import { Button } from '../ui/Button';

export interface ScheduleFormDrawerProps {
  isOpen: boolean;
  mode: 'create' | 'edit' | 'duplicate';
  initialRecord: ScheduleRecord | null;
  villages: VillageRow[];
  existingSchedules: ScheduleRecord[];
  language: Language;
  isSaving: boolean;
  submitError: string | null;
  onClose: () => void;
  onSubmit: (input: ScheduleFormInput) => Promise<void>;
}

const FREQUENCIES: ScheduleFrequency[] = [
  'DAILY',
  'SELECTED_WEEKDAYS',
  'SPECIFIC_DATES',
  'TEMPORARY',
];

const STATUSES: ScheduleStatus[] = ['DRAFT', 'ACTIVE', 'SUSPENDED', 'CANCELLED'];

function buildInitialForm(
  mode: 'create' | 'edit' | 'duplicate',
  record: ScheduleRecord | null,
  villages: VillageRow[]
): ScheduleFormInput {
  if (!record) {
    return {
      villageId: villages[0]?.id ?? '',
      gramPanchayat: '',
      habitationWard: '',
      supplyArea: '',
      waterSource: '',
      supplyDay: 'Monday',
      startTime: '06:00',
      endTime: '07:30',
      frequency: 'SELECTED_WEEKDAYS',
      effectiveStartDate: getTodayIsoDate(),
      effectiveEndDate: '',
      specificDates: [],
      instructions: '',
      status: 'DRAFT',
      changeReason: '',
    };
  }

  return {
    villageId: record.villageId,
    gramPanchayat: record.gramPanchayat ?? '',
    habitationWard: record.habitationWard ?? '',
    supplyArea: mode === 'duplicate' ? `${record.supplyArea} (Copy)` : record.supplyArea,
    waterSource: record.waterSource ?? '',
    supplyDay: record.supplyDay,
    startTime: record.startTime,
    endTime: record.endTime,
    frequency: record.frequency,
    effectiveStartDate:
      mode === 'duplicate' ? getTodayIsoDate() : record.effectiveStartDate,
    effectiveEndDate: record.effectiveEndDate ?? '',
    specificDates: [...record.specificDates],
    instructions: record.instructions ?? '',
    status: mode === 'duplicate' ? 'DRAFT' : record.status,
    changeReason: '',
  };
}

export function ScheduleFormDrawer({
  isOpen,
  mode,
  initialRecord,
  villages,
  existingSchedules,
  language,
  isSaving,
  submitError,
  onClose,
  onSubmit,
}: ScheduleFormDrawerProps) {
  const isTe = language === 'te';
  const [form, setForm] = useState<ScheduleFormInput>(() =>
    buildInitialForm(mode, initialRecord, villages)
  );
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedMandal, setSelectedMandal] = useState('');
  const [newSpecificDate, setNewSpecificDate] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [confirmingSignificant, setConfirmingSignificant] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const next = buildInitialForm(mode, initialRecord, villages);
    setForm(next);
    setErrors([]);
    setConfirmingSignificant(false);
    setNewSpecificDate('');
    const matchedVillage = villages.find((v) => v.id === next.villageId);
    setSelectedDistrict(matchedVillage?.district ?? '');
    setSelectedMandal(matchedVillage?.mandal ?? '');
  }, [isOpen, mode, initialRecord, villages]);

  const districts = useMemo(
    () => Array.from(new Set(villages.map((v) => v.district))).sort(),
    [villages]
  );
  const mandals = useMemo(
    () =>
      Array.from(
        new Set(
          villages
            .filter((v) => !selectedDistrict || v.district === selectedDistrict)
            .map((v) => v.mandal)
        )
      ).sort(),
    [villages, selectedDistrict]
  );
  const filteredVillages = useMemo(
    () =>
      villages.filter(
        (v) =>
          (!selectedDistrict || v.district === selectedDistrict) &&
          (!selectedMandal || v.mandal === selectedMandal)
      ),
    [villages, selectedDistrict, selectedMandal]
  );

  const selectedDays = useMemo(() => {
    if (form.frequency === 'DAILY') return [...WEEKDAYS];
    return form.supplyDay
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean);
  }, [form.frequency, form.supplyDay]);

  const overlaps = useMemo(
    () =>
      detectScheduleOverlaps(
        form,
        existingSchedules,
        mode === 'edit' ? initialRecord?.id : null
      ),
    [form, existingSchedules, mode, initialRecord?.id]
  );

  if (!isOpen) return null;

  const toggleWeekday = (day: string) => {
    const set = new Set(
      form.supplyDay
        .split(',')
        .map((d) => d.trim())
        .filter((d) => d && d.toLowerCase() !== 'daily')
    );
    if (set.has(day)) {
      set.delete(day);
    } else {
      set.add(day);
    }
    const ordered = WEEKDAYS.filter((d) => set.has(d));
    setForm((prev) => ({ ...prev, supplyDay: ordered.join(', ') }));
  };

  const addSpecificDate = () => {
    if (!newSpecificDate) return;
    setForm((prev) => ({
      ...prev,
      specificDates: Array.from(new Set([...prev.specificDates, newSpecificDate])).sort(),
    }));
    setNewSpecificDate('');
  };

  const removeSpecificDate = (dateIso: string) => {
    setForm((prev) => ({
      ...prev,
      specificDates: prev.specificDates.filter((d) => d !== dateIso),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateScheduleInput(form, language);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setConfirmingSignificant(false);
      return;
    }
    setErrors([]);

    const isSignificantChange =
      (mode === 'create' && form.status === 'ACTIVE') ||
      (mode === 'duplicate' && form.status === 'ACTIVE') ||
      (mode === 'edit' &&
        initialRecord &&
        (initialRecord.status !== form.status ||
          initialRecord.startTime !== form.startTime ||
          initialRecord.endTime !== form.endTime ||
          initialRecord.supplyDay !== form.supplyDay ||
          initialRecord.effectiveStartDate !== form.effectiveStartDate ||
          overlaps.length > 0));

    if (isSignificantChange && !confirmingSignificant) {
      setConfirmingSignificant(true);
      return;
    }

    await onSubmit(form);
  };

  const heading =
    mode === 'edit'
      ? isTe
        ? 'నీటి సరఫరా షెడ్యూల్ సవరించండి'
        : 'Edit Water Supply Schedule'
      : mode === 'duplicate'
        ? isTe
          ? 'షెడ్యూల్ నకలు చేయండి'
          : 'Duplicate Schedule'
        : isTe
          ? 'కొత్త నీటి సరఫరా షెడ్యూల్'
          : 'Create Water Supply Schedule';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-forest-dark/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-form-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-border-soft bg-surface shadow-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border-soft px-5 py-4">
          <h3
            id="schedule-form-title"
            className="font-display text-lg font-bold text-forest-dark"
          >
            {heading}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={isTe ? 'మూసివేయండి' : 'Close'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border-soft text-ink-secondary hover:bg-sage-pale cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
            {errors.length > 0 ? (
              <div
                role="alert"
                className="rounded-md border border-error/40 bg-error/10 p-3 text-xs text-error space-y-1"
              >
                {errors.map((err) => (
                  <p key={err}>• {err}</p>
                ))}
              </div>
            ) : null}

            {submitError ? (
              <div
                role="alert"
                className="rounded-md border border-error/40 bg-error/10 p-3 text-xs text-error"
              >
                {submitError}
              </div>
            ) : null}

            {overlaps.length > 0 ? (
              <div
                role="status"
                className="flex items-start gap-2 rounded-md border border-warning/45 bg-warning/10 p-3 text-xs text-forest-dark"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {isTe
                      ? `హెచ్చరిక: ఇదే ప్రదేశంలో ${overlaps.length} చురుకైన షెడ్యూల్(లు) ఒకే సమయానికి ఉన్నాయి.`
                      : `Warning: ${overlaps.length} overlapping active schedule(s) exist for this location and time window.`}
                  </p>
                  <p className="text-ink-secondary">
                    {overlaps
                      .slice(0, 2)
                      .map((o) => `${o.supplyArea} (${formatSupplyDayLabel(o.supplyDay, language)} ${o.startTime}–${o.endTime})`)
                      .join(' · ')}
                  </p>
                </div>
              </div>
            ) : null}

            {/* Geography */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field label={isTe ? 'జిల్లా' : 'District'}>
                <select
                  value={selectedDistrict}
                  onChange={(e) => {
                    const nextDist = e.target.value;
                    setSelectedDistrict(nextDist);
                    setSelectedMandal('');
                    const firstV = villages.find(
                      (v) => !nextDist || v.district === nextDist
                    );
                    setForm((p) => ({ ...p, villageId: firstV?.id ?? '' }));
                  }}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                >
                  <option value="">{isTe ? 'అన్ని జిల్లాలు' : 'All districts'}</option>
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label={isTe ? 'మండలం' : 'Mandal'}>
                <select
                  value={selectedMandal}
                  onChange={(e) => {
                    const nextMandal = e.target.value;
                    setSelectedMandal(nextMandal);
                    const firstV = villages.find(
                      (v) =>
                        (!selectedDistrict || v.district === selectedDistrict) &&
                        (!nextMandal || v.mandal === nextMandal)
                    );
                    setForm((p) => ({ ...p, villageId: firstV?.id ?? '' }));
                  }}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                >
                  <option value="">{isTe ? 'అన్ని మండలాలు' : 'All mandals'}</option>
                  {mandals.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label={isTe ? 'గ్రామం *' : 'Village *'}>
                <select
                  value={form.villageId}
                  onChange={(e) => setForm((p) => ({ ...p, villageId: e.target.value }))}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                  required
                >
                  <option value="">{isTe ? 'ఎంచుకోండి' : 'Select village'}</option>
                  {filteredVillages.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.village_name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label={isTe ? 'గ్రామ పంచాయతీ (ఐచ్ఛికం)' : 'Gram Panchayat (optional)'}>
                <input
                  type="text"
                  value={form.gramPanchayat}
                  onChange={(e) => setForm((p) => ({ ...p, gramPanchayat: e.target.value }))}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-3 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </Field>

              <Field label={isTe ? 'హ్యాబిటేషన్ / వార్డు (ఐచ్ఛికం)' : 'Habitation / Ward (optional)'}>
                <input
                  type="text"
                  value={form.habitationWard}
                  onChange={(e) => setForm((p) => ({ ...p, habitationWard: e.target.value }))}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-3 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label={isTe ? 'సరఫరా ప్రదేశం *' : 'Supply Location / Area *'}>
                <input
                  type="text"
                  required
                  value={form.supplyArea}
                  onChange={(e) => setForm((p) => ({ ...p, supplyArea: e.target.value }))}
                  placeholder={isTe ? 'ఉదా: మెయిన్ రోడ్, ఎస్సీ కాలనీ' : 'e.g., Main Road, Ward 3 Tank'}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
                />
              </Field>

              <Field label={isTe ? 'నీటి వనరు (ఐచ్ఛికం)' : 'Water Source (optional)'}>
                <input
                  type="text"
                  value={form.waterSource}
                  onChange={(e) => setForm((p) => ({ ...p, waterSource: e.target.value }))}
                  placeholder={isTe ? 'ఉదా: ఓవర్‌హెడ్ ట్యాంక్, బోర్‌వెల్' : 'e.g., OHSR Tank, Borewell, Canal'}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
                />
              </Field>
            </div>

            {/* Frequency */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label={isTe ? 'సరఫరా తరచుదనం *' : 'Schedule Frequency *'}>
                <select
                  value={form.frequency}
                  onChange={(e) => {
                    const nextFreq = e.target.value as ScheduleFrequency;
                    setForm((p) => ({
                      ...p,
                      frequency: nextFreq,
                      supplyDay: nextFreq === 'DAILY' ? 'Daily' : p.supplyDay === 'Daily' ? 'Monday' : p.supplyDay,
                    }));
                  }}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                >
                  {FREQUENCIES.map((freq) => (
                    <option key={freq} value={freq}>
                      {getFrequencyLabel(freq, language)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label={isTe ? 'స్థితి *' : 'Schedule Status *'}>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, status: e.target.value as ScheduleStatus }))
                  }
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {getScheduleStatusLabel(st, language)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            {/* Day selector or specific dates */}
            {form.frequency === 'SPECIFIC_DATES' ? (
              <div className="space-y-2">
                <span className="block text-xs font-medium text-ink-secondary">
                  {isTe ? 'నిర్దిష్ట తేదీలు *' : 'Specific Dates *'}
                </span>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={newSpecificDate}
                    onChange={(e) => setNewSpecificDate(e.target.value)}
                    className="h-10 flex-1 rounded-md border border-border-soft bg-canvas px-3 text-sm text-ink focus:border-forest focus:outline-none"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={addSpecificDate}
                    leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                  >
                    {isTe ? 'జోడించు' : 'Add'}
                  </Button>
                </div>
                {form.specificDates.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {form.specificDates.map((d) => (
                      <span
                        key={d}
                        className="inline-flex items-center gap-1 rounded border border-border-soft bg-sage-pale px-2 py-1 text-xs font-mono text-forest-dark"
                      >
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {d}
                        <button
                          type="button"
                          onClick={() => removeSpecificDate(d)}
                          className="ml-1 text-ink-muted hover:text-error cursor-pointer"
                          aria-label={`Remove ${d}`}
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : form.frequency !== 'DAILY' ? (
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-ink-secondary">
                  {isTe ? 'సరఫరా రోజులు *' : 'Supply Days *'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAYS.map((day) => {
                    const active = selectedDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleWeekday(day)}
                        className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                          active
                            ? 'border-forest bg-forest text-ink-white'
                            : 'border-border-soft bg-canvas text-ink-secondary hover:bg-sage-pale'
                        }`}
                      >
                        {formatSupplyDayLabel(day, language)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Times & effective dates */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label={isTe ? 'ప్రారంభ సమయం *' : 'Start Time *'}>
                <input
                  type="time"
                  required
                  value={form.startTime}
                  onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 font-mono text-sm text-ink focus:border-forest focus:outline-none"
                />
              </Field>
              <Field label={isTe ? 'ముగింపు సమయం *' : 'End Time *'}>
                <input
                  type="time"
                  required
                  value={form.endTime}
                  onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 font-mono text-sm text-ink focus:border-forest focus:outline-none"
                />
              </Field>
              <Field label={isTe ? 'అమలు ప్రారంభ తేదీ *' : 'Effective From *'}>
                <input
                  type="date"
                  required
                  value={form.effectiveStartDate}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, effectiveStartDate: e.target.value }))
                  }
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink focus:border-forest focus:outline-none"
                />
              </Field>
              <Field label={isTe ? 'ముగింపు తేదీ (ఐచ్ఛికం)' : 'Effective Until'}>
                <input
                  type="date"
                  value={form.effectiveEndDate}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, effectiveEndDate: e.target.value }))
                  }
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-2.5 text-xs text-ink focus:border-forest focus:outline-none"
                />
              </Field>
            </div>

            <Field label={isTe ? 'అదనపు సూచనలు' : 'Additional Instructions'}>
              <textarea
                rows={3}
                value={form.instructions}
                onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))}
                placeholder={
                  isTe
                    ? 'పౌరులకు ముఖ్యమైన సూచనలు...'
                    : 'Any instructions visible to citizens (e.g., low pressure expected)...'
                }
                className="w-full rounded-md border border-border-soft bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
              />
            </Field>

            {mode === 'edit' ? (
              <Field label={isTe ? 'మార్పుకు కారణం (చరిత్రలో నమోదవుతుంది)' : 'Reason for Change (recorded in history)'}>
                <input
                  type="text"
                  value={form.changeReason}
                  onChange={(e) => setForm((p) => ({ ...p, changeReason: e.target.value }))}
                  placeholder={isTe ? 'ఉదా: మోటార్ మరమ్మత్తు కారణంగా సమయ మార్పు' : 'e.g., Timing shifted due to pump maintenance'}
                  className="h-10 w-full rounded-md border border-border-soft bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
                />
              </Field>
            ) : null}

            {confirmingSignificant ? (
              <div
                role="alert"
                className="rounded-md border border-forest/40 bg-sage-pale/60 p-3.5 text-xs text-forest-dark space-y-1"
              >
                <p className="font-semibold">
                  {isTe
                    ? 'దయచేసి మార్పును నిర్ధారించండి'
                    : 'Please confirm this published schedule change'}
                </p>
                <p className="text-ink-secondary">
                  {isTe
                    ? 'సేవ్ చేసిన తర్వాత సంబంధిత గ్రామంలోని చురుకైన పౌరులకు నోటిఫికేషన్ వెళుతుంది మరియు చరిత్రలో కొత్త వెర్షన్ నమోదవుతుంది.'
                    : 'Saving will record a new version in history and notify active citizens in this village.'}
                </p>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-soft bg-canvas px-5 py-3">
            <Button type="button" variant="outline" size="md" onClick={onClose}>
              {isTe ? 'రద్దు' : 'Cancel'}
            </Button>
            {confirmingSignificant ? (
              <Button type="submit" variant="primary" size="md" disabled={isSaving}>
                {isSaving
                  ? isTe
                    ? 'సేవ్ అవుతోంది...'
                    : 'Saving...'
                  : isTe
                    ? 'నిర్ధారించి సేవ్ చేయండి'
                    : 'Confirm & Save'}
              </Button>
            ) : (
              <Button type="submit" variant="primary" size="md" disabled={isSaving}>
                {isSaving
                  ? isTe
                    ? 'సేవ్ అవుతోంది...'
                    : 'Saving...'
                  : mode === 'edit'
                    ? isTe
                      ? 'మార్పులు సేవ్ చేయండి'
                      : 'Save Changes'
                    : isTe
                      ? 'షెడ్యూల్ సృష్టించండి'
                      : 'Create Schedule'}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-xs font-medium text-ink-secondary">{label}</span>
      {children}
    </label>
  );
}
