import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Globe,
  Info,
  Loader2,
  Lock,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { Language } from '../../types/app';
import {
  COMPLAINT_STATUSES,
  type ComplaintCategoryRow,
  type DistrictRow,
  type GramPanchayatRow,
  type MandalRow,
  type StateRow,
  type VillageRow,
} from '../../types/database';
import {
  APP_DISPLAY_VERSION,
  deleteComplaintCategory,
  toggleComplaintCategoryActive,
  upsertComplaintCategory,
  type GeneralSettingsConfig,
  type LanguageAccessibilityConfig,
  type MapSettingsConfig,
  type NotificationSettingsConfig,
  type OperationalSettingsConfig,
  type PanchayatContactConfig,
  type SystemHealthSnapshot,
} from '../../services/settingsService';
import { CommunicationSettingsPanel } from '../notifications/CommunicationSettingsPanel';

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  te: boolean;
}

function ToggleRow({
  label,
  description,
  checked,
  disabled,
  onChange,
  te,
}: ToggleRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="max-w-xl">
        <p className="text-sm font-medium text-forest-dark">{label}</p>
        <p className="text-xs text-ink-secondary">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`inline-flex h-8 min-w-[74px] items-center justify-center rounded-md border px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          checked
            ? 'border-forest bg-forest text-ink-white'
            : 'border-border-soft bg-canvas text-ink-secondary hover:bg-sage-pale'
        }`}
      >
        {checked ? (te ? 'ఆన్' : 'Enabled') : te ? 'ఆఫ్' : 'Disabled'}
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. General Settings                                                        */
/* -------------------------------------------------------------------------- */
export function GeneralSettingsPanel({
  value,
  language,
  disabled,
  canEditGlobal,
  onChange,
}: {
  value: GeneralSettingsConfig;
  language: Language;
  disabled: boolean;
  canEditGlobal: boolean;
  onChange: (next: GeneralSettingsConfig) => void;
}) {
  const te = language === 'te';
  const locked = disabled || !canEditGlobal;

  return (
    <div className="space-y-4">
      {!canEditGlobal && (
        <div className="flex items-start gap-2 rounded-lg border border-info/30 bg-info/10 p-3 text-xs text-ink">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-info" />
          <span>
            {te
              ? 'గ్లోబల్ అడ్మినిస్ట్రేటర్లు మాత్రమే సాధారణ అప్లికేషన్ సెట్టింగ్‌లను మార్చగలరు.'
              : 'Read-only: only global administrators can modify application-wide general settings.'}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'అప్లికేషన్ పేరు' : 'Application Display Name'}
          </label>
          <input
            type="text"
            disabled={locked}
            value={value.displayName}
            onChange={(e) => onChange({ ...value, displayName: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-65"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'డిఫాల్ట్ రాష్ట్రం' : 'Default State'}
          </label>
          <input
            type="text"
            disabled={locked}
            value={value.defaultState}
            onChange={(e) => onChange({ ...value, defaultState: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-65"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'అప్లికేషన్ వివరణ' : 'Application Description'}
          </label>
          <textarea
            rows={2}
            disabled={locked}
            value={value.description}
            onChange={(e) => onChange({ ...value, description: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-65"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'అధికారిక సంప్రదింపు ఇమెయిల్' : 'Official Contact Email'}
          </label>
          <input
            type="email"
            disabled={locked}
            placeholder={te ? 'ఇంకా నమోదు చేయబడలేదు' : 'Not configured'}
            value={value.officialEmail}
            onChange={(e) => onChange({ ...value, officialEmail: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-65"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'అధికారిక ఫోన్ నంబర్' : 'Official Contact Phone'}
          </label>
          <input
            type="tel"
            disabled={locked}
            placeholder={te ? 'ఇంకా నమోదు చేయబడలేదు' : 'Not configured'}
            value={value.officialPhone}
            onChange={(e) => onChange({ ...value, officialPhone: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-65"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'డిఫాల్ట్ భాష' : 'Default Language'}
          </label>
          <select
            disabled={locked}
            value={value.defaultLanguage}
            onChange={(e) =>
              onChange({ ...value, defaultLanguage: e.target.value === 'te' ? 'te' : 'en' })
            }
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest disabled:opacity-65"
          >
            <option value="en">English (Primary)</option>
            <option value="te">తెలుగు / Telugu</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'డిఫాల్ట్ టైమ్‌జోన్' : 'Default Timezone'}
          </label>
          <input
            type="text"
            disabled={locked}
            value={value.timezone}
            onChange={(e) => onChange({ ...value, timezone: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest disabled:opacity-65"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'తేదీ ఫార్మాట్' : 'Date Format'}
          </label>
          <select
            disabled={locked}
            value={value.dateFormat}
            onChange={(e) =>
              onChange({
                ...value,
                dateFormat: e.target.value as GeneralSettingsConfig['dateFormat'],
              })
            }
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest disabled:opacity-65"
          >
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            <option value="DD MMM YYYY">DD MMM YYYY</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'సమయ ఫార్మాట్' : 'Time Format'}
          </label>
          <select
            disabled={locked}
            value={value.timeFormat}
            onChange={(e) =>
              onChange({
                ...value,
                timeFormat: e.target.value === '24h' ? '24h' : '12h',
              })
            }
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest disabled:opacity-65"
          >
            <option value="12h">12-hour (AM/PM)</option>
            <option value="24h">24-hour</option>
          </select>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Panchayat & Village Information                                         */
/* -------------------------------------------------------------------------- */
export function PanchayatInfoPanel({
  value,
  language,
  disabled,
  states,
  districts,
  mandals,
  gramPanchayats,
  villages,
  selectedVillageId,
  onChange,
  onOpenGeography,
}: {
  value: PanchayatContactConfig;
  language: Language;
  disabled: boolean;
  states: StateRow[];
  districts: DistrictRow[];
  mandals: MandalRow[];
  gramPanchayats: GramPanchayatRow[];
  villages: VillageRow[];
  selectedVillageId: string | null;
  onChange: (next: PanchayatContactConfig) => void;
  onOpenGeography: () => void;
}) {
  const te = language === 'te';
  const village = selectedVillageId
    ? villages.find((v) => v.id === selectedVillageId)
    : villages[0];
  const gp = village?.gram_panchayat_id
    ? gramPanchayats.find((g) => g.id === village.gram_panchayat_id)
    : undefined;
  const mandal = village?.mandal_id
    ? mandals.find((m) => m.id === village.mandal_id)
    : undefined;
  const district = mandal
    ? districts.find((d) => d.id === mandal.district_id)
    : undefined;
  const state = district
    ? states.find((s) => s.id === district.state_id)
    : undefined;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-border-soft bg-canvas p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-forest-dark">
            <MapPin className="h-3.5 w-3.5 text-forest" />
            {te ? 'నమోదైన భౌగోళిక పరిధి (Read-only)' : 'Registered Geographical Hierarchy'}
          </h4>
          <button
            type="button"
            onClick={onOpenGeography}
            className="text-xs font-semibold text-forest hover:underline"
          >
            {te ? 'భూగోళ నిర్వహణ తెరవండి →' : 'Manage in Geography →'}
          </button>
        </div>

        {village ? (
          <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
            <div><dt className="text-ink-muted">{te ? 'రాష్ట్రం' : 'State'}</dt><dd className="font-semibold text-ink">{state?.state_name ?? village.state}</dd></div>
            <div><dt className="text-ink-muted">{te ? 'జిల్లా' : 'District'}</dt><dd className="font-semibold text-ink">{district?.district_name ?? village.district}</dd></div>
            <div><dt className="text-ink-muted">{te ? 'మండలం' : 'Mandal'}</dt><dd className="font-semibold text-ink">{mandal?.mandal_name ?? village.mandal}</dd></div>
            <div>
              <dt className="text-ink-muted">{te ? 'గ్రామ పంచాయతీ' : 'Gram Panchayat'}</dt>
              <dd className="font-semibold text-ink">
                {gp?.panchayat_name ?? (
                  <span className="text-warning">
                    {te ? 'నిర్ధారించబడలేదు (పెండింగ్)' : 'Not yet confirmed (Pending)'}
                  </span>
                )}
              </dd>
            </div>
            <div><dt className="text-ink-muted">{te ? 'గ్రామం / ఆవాసం' : 'Village / Habitation'}</dt><dd className="font-semibold text-ink">{village.village_name}</dd></div>
            <div><dt className="text-ink-muted">{te ? 'పిన్ కోడ్' : 'PIN Code'}</dt><dd className="font-semibold tabular-nums text-ink">{village.pincode}</dd></div>
          </dl>
        ) : (
          <p className="text-xs text-ink-secondary">
            {te ? 'నమోదైన గ్రామాలు లేవు.' : 'No registered village records found.'}
          </p>
        )}
        <p className="mt-3 text-[11px] text-ink-muted">
          {te
            ? 'భౌగోళిక యాజమాన్యం మరియు గ్రామ పంచాయతీ అనుబంధాలను ఇక్కడి నుండి మార్చలేరు; గ్లోబల్ అడ్మినిస్ట్రేటర్లు భూగోళ నిర్వహణ మాడ్యూల్‌లో మాత్రమే నవీకరించగలరు.'
            : 'Geographical ownership and Gram Panchayat mappings are read-only here to prevent accidental jurisdiction changes.'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'పంచాయతీ కార్యదర్శి / అధికారి పేరు' : 'Designated Contact Officer'}
          </label>
          <input
            type="text"
            disabled={disabled}
            placeholder={te ? 'ఇంకా నమోదు చేయబడలేదు' : 'Not configured'}
            value={value.officerName}
            onChange={(e) => onChange({ ...value, officerName: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-65"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'అధికారిక ఫోన్ నంబర్' : 'Official Office Phone'}
          </label>
          <input
            type="tel"
            disabled={disabled}
            placeholder={te ? 'ఇంకా నమోదు చేయబడలేదు' : 'Not configured'}
            value={value.officialPhone}
            onChange={(e) => onChange({ ...value, officialPhone: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-65"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'అధికారిక ఇమెయిల్' : 'Official Office Email'}
          </label>
          <input
            type="email"
            disabled={disabled}
            placeholder={te ? 'ఇంకా నమోదు చేయబడలేదు' : 'Not configured'}
            value={value.officialEmail}
            onChange={(e) => onChange({ ...value, officialEmail: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-65"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'కార్యాలయ చిరునామా' : 'Office Address'}
          </label>
          <input
            type="text"
            disabled={disabled}
            placeholder={te ? 'ఇంకా నమోదు చేయబడలేదు' : 'Not configured'}
            value={value.officeAddress}
            onChange={(e) => onChange({ ...value, officeAddress: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-65"
          />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Complaint Configuration                                                 */
/* -------------------------------------------------------------------------- */
export function ComplaintConfigPanel({
  language,
  categories,
  usageCounts,
  canEditGlobal,
  migrationPending,
  onReload,
}: {
  language: Language;
  categories: ComplaintCategoryRow[];
  usageCounts: Record<string, number>;
  canEditGlobal: boolean;
  migrationPending: boolean;
  onReload: () => Promise<void>;
}) {
  const te = language === 'te';
  const [catKey, setCatKey] = useState('');
  const [catName, setCatName] = useState('');
  const [nameTe, setNameTe] = useState('');
  const [targetHours, setTargetHours] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    const hrs = targetHours.trim() ? Number.parseInt(targetHours, 10) : null;
    const res = await upsertComplaintCategory({
      categoryKey: catKey || catName.toUpperCase().replace(/[^A-Z0-9]+/g, '_'),
      categoryName: catName,
      nameTe,
      description: '',
      advisoryTargetHours: hrs && Number.isFinite(hrs) ? hrs : null,
      sortOrder: (categories.length + 1) * 10,
      isActive: true,
    });
    setSaving(false);
    if (res.error) {
      setFeedback({ type: 'err', msg: res.error });
      return;
    }
    setCatKey('');
    setCatName('');
    setNameTe('');
    setTargetHours('');
    setFeedback({
      type: 'ok',
      msg: te ? 'ఫిర్యాదు వర్గం జోడించబడింది.' : 'Complaint category saved.',
    });
    await onReload();
  };

  const handleToggle = async (cat: ComplaintCategoryRow) => {
    setFeedback(null);
    const res = await toggleComplaintCategoryActive(cat.id, !cat.is_active);
    if (res.error) {
      setFeedback({ type: 'err', msg: res.error });
      return;
    }
    await onReload();
  };

  const handleDelete = async (cat: ComplaintCategoryRow) => {
    setFeedback(null);
    const res = await deleteComplaintCategory(cat.id);
    if (res.error) {
      setFeedback({ type: 'err', msg: res.error });
      return;
    }
    await onReload();
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-lg px-3 py-2 text-xs ${
            feedback.type === 'ok' ? 'bg-success/10 text-success' : 'bg-error/10 text-error'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Database-backed categories */}
      <div>
        <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-forest-dark">
          {te ? 'ఫిర్యాదు వర్గాలు (Database-backed)' : 'Complaint Categories'}
        </h4>
        <div className="overflow-x-auto rounded-xl border border-border-soft">
          <table className="min-w-full divide-y divide-border-soft text-left text-xs">
            <thead className="bg-canvas text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
              <tr>
                <th className="px-3.5 py-2.5">{te ? 'వర్గం' : 'Category'}</th>
                <th className="px-3.5 py-2.5">{te ? 'తెలుగు పేరు' : 'Telugu Label'}</th>
                <th className="px-3.5 py-2.5">{te ? 'సూచించిన లక్ష్యం' : 'Advisory Target'}</th>
                <th className="px-3.5 py-2.5">{te ? 'రికార్డులు' : 'Referenced'}</th>
                <th className="px-3.5 py-2.5">{te ? 'స్థితి' : 'Status'}</th>
                {canEditGlobal && <th className="px-3.5 py-2.5 text-right">{te ? 'చర్యలు' : 'Actions'}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft bg-surface">
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-ink-muted">
                    {migrationPending
                      ? 'Run supabase/migrations/20261225_application_settings.sql to load database categories.'
                      : te
                        ? 'వర్గాలు లేవు.'
                        : 'No complaint categories found.'}
                  </td>
                </tr>
              ) : (
                categories.map((cat) => {
                  const refs =
                    (usageCounts[cat.category_name.toLowerCase()] ?? 0) +
                    (usageCounts[cat.category_key.toLowerCase()] ?? 0);
                  return (
                    <tr key={cat.id}>
                      <td className="px-3.5 py-2.5">
                        <div className="font-semibold text-forest-dark">{cat.category_name}</div>
                        <div className="font-mono text-[10px] text-ink-muted">{cat.category_key}</div>
                      </td>
                      <td className="px-3.5 py-2.5 text-ink-secondary">{cat.name_te ?? '—'}</td>
                      <td className="px-3.5 py-2.5 tabular-nums text-ink-secondary">
                        {cat.advisory_target_hours ? `${cat.advisory_target_hours}h` : '—'}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono tabular-nums text-ink-secondary">{refs}</td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                            cat.is_active ? 'bg-success/15 text-success' : 'bg-pending/25 text-ink-secondary'
                          }`}
                        >
                          {cat.is_active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      {canEditGlobal && (
                        <td className="px-3.5 py-2.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleToggle(cat)}
                              className="rounded border border-border-soft px-2 py-1 text-[10px] font-semibold text-forest hover:bg-sage-pale"
                            >
                              {cat.is_active ? (te ? 'ఆపు' : 'Deactivate') : te ? 'యాక్టివేట్' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              disabled={refs > 0}
                              title={refs > 0 ? 'Historical complaints reference this category' : 'Delete unused category'}
                              onClick={() => void handleDelete(cat)}
                              className="rounded p-1 text-error hover:bg-error/10 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {canEditGlobal && !migrationPending && (
          <form onSubmit={handleAdd} className="mt-3 grid grid-cols-1 gap-2.5 rounded-xl border border-border-soft bg-canvas p-3.5 sm:grid-cols-4">
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder={te ? 'కొత్త వర్గం పేరు' : 'Category name *'}
              className="rounded-lg border border-border-soft bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-forest"
            />
            <input
              type="text"
              value={nameTe}
              onChange={(e) => setNameTe(e.target.value)}
              placeholder={te ? 'తెలుగు లేబుల్' : 'Telugu label'}
              className="rounded-lg border border-border-soft bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-forest"
            />
            <input
              type="number"
              min={1}
              max={720}
              value={targetHours}
              onChange={(e) => setTargetHours(e.target.value)}
              placeholder={te ? 'సూచించిన గంటలు' : 'Advisory hours (opt)'}
              className="rounded-lg border border-border-soft bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-forest"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-ink-white disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              {te ? 'వర్గం జోడించు' : 'Add Category'}
            </button>
          </form>
        )}
      </div>

      {/* Priorities (read-only existing enum) */}
      <div>
        <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-forest-dark">
          {te ? 'ఫిర్యాదు ప్రాధాన్యతలు (Read-only Enum)' : 'Complaint Priorities'}
        </h4>
        <div className="flex flex-wrap gap-2">
          {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const).map((p) => (
            <span
              key={p}
              className={`rounded-md px-3 py-1 font-mono text-xs font-semibold ${
                p === 'CRITICAL'
                  ? 'bg-error/15 text-error'
                  : p === 'HIGH'
                    ? 'bg-warning/15 text-warning'
                    : p === 'MEDIUM'
                      ? 'bg-info/15 text-info'
                      : 'bg-sage-pale text-forest-dark'
              }`}
            >
              {p}
            </span>
          ))}
        </div>
      </div>

      {/* Workflow lifecycle (read-only) */}
      <div>
        <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-forest-dark">
          {te ? 'ఫిర్యాదు జీవితచక్రం (Read-only)' : 'Complaint Workflow Lifecycle'}
        </h4>
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-border-soft bg-canvas p-3.5">
          {COMPLAINT_STATUSES.map((status) => (
            <span
              key={status}
              className="rounded-md border border-border-soft bg-surface px-2.5 py-1 text-[11px] font-medium text-forest-dark"
            >
              {status}
            </span>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] text-ink-muted">
          {te
            ? 'ధృవీకరణ, కేటాయింపు మరియు పరిష్కార అనుమతులు డేటాబేస్ RLS మరియు ట్రిగ్గర్ల ద్వారా సురక్షితంగా ఉంటాయి.'
            : 'Historical statuses cannot be deleted and verification, assignment, or closure permissions cannot be bypassed via settings.'}
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Notification Settings                                                   */
/* -------------------------------------------------------------------------- */
export function NotificationConfigPanel({
  value,
  language,
  disabled,
  canEditGlobal,
  onChange,
  onLanguageChange,
}: {
  value: NotificationSettingsConfig;
  language: Language;
  disabled: boolean;
  canEditGlobal: boolean;
  onChange: (next: NotificationSettingsConfig) => void;
  onLanguageChange: (lang: Language) => void;
}) {
  const te = language === 'te';
  const locked = disabled || !canEditGlobal;

  return (
    <div className="space-y-5">
      <div className="divide-y divide-border-soft rounded-xl border border-border-soft bg-surface px-4">
        <div className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div>
            <p className="text-sm font-semibold text-forest-dark">
              {te ? 'ఇన్-యాప్ నోటిఫికేషన్‌లు' : 'In-App Notification Channel'}
            </p>
            <p className="text-xs text-ink-secondary">
              {te
                ? 'public.notifications మరియు డూప్లికేట్ నిరోధకత ఎల్లప్పుడూ సక్రియంగా ఉంటాయి.'
                : 'Uses existing public.notifications table with deduplication and RLS.'}
            </p>
          </div>
          <span className="rounded-md bg-success/15 px-2.5 py-1 text-xs font-semibold text-success">
            {te ? 'ఎల్లప్పుడూ ఆన్' : 'Active'}
          </span>
        </div>
        <ToggleRow
          te={te}
          disabled={locked}
          checked={value.complaintSubmitted}
          label={te ? 'ఫిర్యాదు నమోదు నోటిఫికేషన్‌లు' : 'Complaint Submission Notifications'}
          description={te ? 'కొత్త ఫిర్యాదు వచ్చినప్పుడు అడ్మిన్ అలర్ట్‌లు.' : 'Alert administrators when new complaints arrive.'}
          onChange={(v) => onChange({ ...value, complaintSubmitted: v })}
        />
        <ToggleRow
          te={te}
          disabled={locked}
          checked={value.verificationUpdates}
          label={te ? 'ధృవీకరణ అప్‌డేట్‌లు' : 'Verification Notifications'}
          description={te ? 'ఫిర్యాదు ధృవీకరణ లేదా స్పష్టత అభ్యర్థనలు.' : 'Notify relevant users on verification or clarification.'}
          onChange={(v) => onChange({ ...value, verificationUpdates: v })}
        />
        <ToggleRow
          te={te}
          disabled={locked}
          checked={value.workerAssignments}
          label={te ? 'వర్కర్ కేటాయింపు నోటిఫికేషన్‌లు' : 'Worker Assignment Notifications'}
          description={te ? 'ఫీల్డ్ వర్కర్లకు పని కేటాయించినప్పుడు అలర్ట్‌లు.' : 'Notify assigned field workers on new tasks.'}
          onChange={(v) => onChange({ ...value, workerAssignments: v })}
        />
        <ToggleRow
          te={te}
          disabled={locked}
          checked={value.resolutionApproved}
          label={te ? 'పరిష్కార నోటిఫికేషన్‌లు' : 'Resolution Notifications'}
          description={te ? 'ఫిర్యాదు పరిష్కరించబడినప్పుడు నివాసితులకు తెలియజేయండి.' : 'Notify citizens when complaints are resolved.'}
          onChange={(v) => onChange({ ...value, resolutionApproved: v })}
        />
        <ToggleRow
          te={te}
          disabled={locked}
          checked={value.scheduleChanges}
          label={te ? 'నీటి షెడ్యూల్ మార్పులు' : 'Water Schedule Change Notifications'}
          description={te ? 'సరఫరా సమయాలు మారినప్పుడు అలర్ట్‌లు.' : 'Notify villagers when supply schedules change.'}
          onChange={(v) => onChange({ ...value, scheduleChanges: v })}
        />
        <ToggleRow
          te={te}
          disabled={locked}
          checked={value.volunteerAnnouncements}
          label={te ? 'వాలంటీర్ ప్రకటనలు' : 'Volunteer Announcements'}
          description={te ? 'వాలంటీర్ సమన్వయ ప్రకటనలు.' : 'Allow in-app village volunteer announcements.'}
          onChange={(v) => onChange({ ...value, volunteerAnnouncements: v })}
        />
        <ToggleRow
          te={te}
          disabled={locked}
          checked={value.adminAnnouncements}
          label={te ? 'అడ్మినిస్ట్రేటివ్ ప్రకటనలు' : 'Administrative Announcements'}
          description={te ? 'ప్రాంతీయ మరియు వ్యవస్థ స్థాయి ప్రకటనలు.' : 'System and Panchayat-level operational alerts.'}
          onChange={(v) => onChange({ ...value, adminAnnouncements: v })}
        />
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-border-soft bg-canvas p-3 text-xs text-ink-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" />
        <span>
          {te
            ? 'SMS, Email, WhatsApp ప్రొవైడర్లు కాన్ఫిగర్ చేయబడలేదు మరియు పరీక్షించబడలేదు — ప్రస్తుతం ఇన్-యాప్ నోటిఫికేషన్‌లు మాత్రమే పనిచేస్తాయి.'
            : 'SMS, external Email, and WhatsApp delivery are not configured or tested. Only verified in-app notifications are enabled.'}
        </span>
      </div>

      {/* Preserve existing personal Notification & Sound preferences */}
      <CommunicationSettingsPanel language={language} onLanguageChange={onLanguageChange} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Language & Accessibility                                                */
/* -------------------------------------------------------------------------- */
export function LanguageAccessibilityPanel({
  value,
  language,
  disabled,
  canEditGlobal,
  onChange,
  onLanguageChange,
}: {
  value: LanguageAccessibilityConfig;
  language: Language;
  disabled: boolean;
  canEditGlobal: boolean;
  onChange: (next: LanguageAccessibilityConfig) => void;
  onLanguageChange: (lang: Language) => void;
}) {
  const te = language === 'te';
  const locked = disabled || !canEditGlobal;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'అప్లికేషన్ డిఫాల్ట్ భాష' : 'Application Default Language'}
          </label>
          <select
            disabled={locked}
            value={value.defaultLanguage}
            onChange={(e) =>
              onChange({ ...value, defaultLanguage: e.target.value === 'te' ? 'te' : 'en' })
            }
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest disabled:opacity-65"
          >
            <option value="en">English</option>
            <option value="te">తెలుగు (Telugu)</option>
          </select>
          <p className="mt-1 text-[11px] text-ink-muted">
            {te
              ? 'ఇది వ్యక్తిగత వినియోగదారుల సేవ్ చేసిన భాషను ఓవర్‌రైట్ చేయదు.'
              : 'Applies to new visitors only; individual saved preferences are preserved.'}
          </p>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'సూచించిన ఫాంట్ పరిమాణం' : 'Accessible Font Scale'}
          </label>
          <select
            disabled={locked}
            value={value.fontScale}
            onChange={(e) =>
              onChange({
                ...value,
                fontScale: e.target.value === 'LARGE' ? 'LARGE' : 'STANDARD',
              })
            }
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest disabled:opacity-65"
          >
            <option value="STANDARD">Standard</option>
            <option value="LARGE">Large (Enhanced Readability)</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-border-soft bg-surface px-4">
        <ToggleRow
          te={te}
          disabled={locked}
          checked={value.highContrast}
          label={te ? 'అధిక కాంట్రాస్ట్ బటన్లు & టెక్స్ట్' : 'High-Contrast Mode Preference'}
          description={te ? 'వెలితురు ఎక్కువగా ఉండే ప్రదేశాల్లో స్పష్టత కోసం.' : 'Prefer stronger foreground contrast on forms and controls.'}
          onChange={(v) => onChange({ ...value, highContrast: v })}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-soft bg-canvas p-4">
        <div className="flex items-start gap-2.5">
          <Globe className="mt-0.5 h-4 w-4 text-forest" />
          <div>
            <p className="text-sm font-semibold text-forest-dark">
              {te ? 'మీ ప్రస్తుత ఇంటర్‌ఫేస్ భాష' : 'Your Active Interface Language'}
            </p>
            <p className="text-xs text-ink-secondary">
              {te
                ? 'డేటాబేస్ enum విలువలు మరియు ఐడెంటిఫైయర్లు అనువదించబడవు.'
                : 'Database enum values and internal identifiers are never translated.'}
            </p>
          </div>
        </div>
        <div className="inline-flex rounded-lg border border-border-soft bg-surface p-0.5">
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${language === 'en' ? 'bg-forest text-ink-white' : 'text-ink-secondary'}`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('te')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${language === 'te' ? 'bg-forest text-ink-white' : 'text-ink-secondary'}`}
          >
            తెలుగు
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Map & Location Settings                                                 */
/* -------------------------------------------------------------------------- */
export function MapSettingsPanel({
  value,
  language,
  disabled,
  villages,
  onChange,
}: {
  value: MapSettingsConfig;
  language: Language;
  disabled: boolean;
  villages: VillageRow[];
  onChange: (next: MapSettingsConfig) => void;
}) {
  const te = language === 'te';
  const villagesWithCoords = villages.filter(
    (v) => typeof v.latitude === 'number' && typeof v.longitude === 'number'
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'డిఫాల్ట్ జూమ్ స్థాయి (5–18)' : 'Default Map Zoom (5–18)'}
          </label>
          <input
            type="number"
            min={5}
            max={18}
            disabled={disabled}
            value={value.defaultZoom}
            onChange={(e) =>
              onChange({
                ...value,
                defaultZoom: Math.min(18, Math.max(5, Number(e.target.value) || 7)),
              })
            }
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm tabular-nums text-ink outline-none focus:border-forest disabled:opacity-65"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'డిఫాల్ట్ కేంద్ర గ్రామం (నమోదైన అక్షాంశాలు ఉన్నవి మాత్రమే)' : 'Default Focus Village (Registered Coordinates)'}
          </label>
          <select
            disabled={disabled}
            value={value.defaultVillageId}
            onChange={(e) => onChange({ ...value, defaultVillageId: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest disabled:opacity-65"
          >
            <option value="">{te ? 'ప్రాంతీయ వీక్షణ (ఆంధ్రప్రదేశ్)' : 'Regional default view'}</option>
            {villagesWithCoords.map((v) => (
              <option key={v.id} value={v.id}>
                {v.village_name} ({v.latitude?.toFixed(4)}, {v.longitude?.toFixed(4)})
              </option>
            ))}
          </select>
          {villagesWithCoords.length === 0 && (
            <p className="mt-1 text-[11px] text-warning">
              {te
                ? 'ఏ గ్రామానికీ ఇంకా ధృవీకరించిన కోఆర్డినేట్‌లు నమోదు కాలేదు.'
                : 'No registered village has verified coordinates yet — add them in Geography Management.'}
            </p>
          )}
        </div>
      </div>

      <div className="divide-y divide-border-soft rounded-xl border border-border-soft bg-surface px-4">
        <ToggleRow
          te={te}
          disabled={disabled}
          checked={value.showComplaints}
          label={te ? 'ఫిర్యాదు మార్కర్ల దృశ్యమానత' : 'Show Complaint Markers'}
          description={te ? 'మ్యాప్ లోడ్ అయినప్పుడు ఫిర్యాదుల పిన్‌లు చూపు.' : 'Display geocoded complaints layer by default.'}
          onChange={(v) => onChange({ ...value, showComplaints: v })}
        />
        <ToggleRow
          te={te}
          disabled={disabled}
          checked={value.showInfrastructure}
          label={te ? 'నీటి మౌలిక సదుపాయాలు' : 'Show Infrastructure Markers'}
          description={te ? 'ట్యాంక్‌లు, బోర్‌వెల్స్, హ్యాండ్‌పంప్స్ చూపు.' : 'Display registered water assets layer by default.'}
          onChange={(v) => onChange({ ...value, showInfrastructure: v })}
        />
        <ToggleRow
          te={te}
          disabled={disabled}
          checked={value.showWardBoundaries}
          label={te ? 'వార్డు సరిహద్దులు' : 'Show Ward Boundaries'}
          description={te ? 'GeoJSON సరిహద్దు ఉన్న వార్డులను చూపు.' : 'Render GeoJSON ward polygons when present.'}
          onChange={(v) => onChange({ ...value, showWardBoundaries: v })}
        />
        <ToggleRow
          te={te}
          disabled={disabled}
          checked={value.enableClustering}
          label={te ? 'ఫిర్యాదుల క్లస్టరింగ్' : 'Enable Complaint Clustering'}
          description={te ? 'జూమ్-అవుట్ వీక్షణలో దగ్గరి ఫిర్యాదులను గ్రూప్ చేయి.' : 'Group nearby markers at low zoom levels.'}
          onChange={(v) => onChange({ ...value, enableClustering: v })}
        />
      </div>

      <p className="text-xs text-ink-muted">
        {te
          ? 'ఓపెన్‌స్ట్రీట్‌మ్యాప్ (ఉచిత టైల్స్) మాత్రమే ఉపయోగించబడుతుంది; చెల్లింపు మ్యాప్ API కీలు అవసరం లేదు.'
          : 'Uses free OpenStreetMap tiles with Leaflet. No paid map APIs or keys required.'}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Operational Settings                                                    */
/* -------------------------------------------------------------------------- */
export function OperationalSettingsPanel({
  value,
  language,
  disabled,
  onChange,
}: {
  value: OperationalSettingsConfig;
  language: Language;
  disabled: boolean;
  onChange: (next: OperationalSettingsConfig) => void;
}) {
  const te = language === 'te';

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'కార్యాలయ పని వేళలు' : 'Official Working Hours'}
          </label>
          <input
            type="text"
            disabled={disabled}
            placeholder={te ? 'కాన్ఫిగర్ చేయబడలేదు' : 'Not configured'}
            value={value.workingHours}
            onChange={(e) => onChange({ ...value, workingHours: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-65"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'డిఫాల్ట్ ఫాలో-అప్ రిమైండర్ (గంటలు)' : 'Default Follow-Up Reminder (Hours)'}
          </label>
          <input
            type="number"
            min={1}
            max={720}
            disabled={disabled}
            placeholder={te ? 'కాన్ఫిగర్ చేయబడలేదు' : 'Not configured'}
            value={value.followUpReminderHours ?? ''}
            onChange={(e) => {
              const raw = e.target.value.trim();
              onChange({
                ...value,
                followUpReminderHours: raw ? Number.parseInt(raw, 10) || null : null,
              });
            }}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm tabular-nums text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-65"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-ink">
            {te ? 'అధికారిక కార్యాలయ సంప్రదింపు వివరాలు' : 'Official Office Contact Info'}
          </label>
          <textarea
            rows={2}
            disabled={disabled}
            placeholder={te ? 'కాన్ఫిగర్ చేయబడలేదు' : 'Not configured'}
            value={value.officeContactInfo}
            onChange={(e) => onChange({ ...value, officeContactInfo: e.target.value })}
            className="w-full rounded-lg border border-border-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-forest focus:bg-surface disabled:opacity-65"
          />
        </div>
      </div>

      <div className="divide-y divide-border-soft rounded-xl border border-border-soft bg-surface px-4">
        <ToggleRow
          te={te}
          disabled={disabled}
          checked={value.notifyOnWorkerAssignment}
          label={te ? 'వర్కర్ కేటాయింపు హెచ్చరికలు' : 'Worker Assignment Workflow Alerts'}
          description={te ? 'పని కేటాయింపు జరిగినప్పుడు ఇన్-యాప్ అలర్ట్ పంపండి.' : 'Trigger in-app reminders upon worker assignment.'}
          onChange={(v) => onChange({ ...value, notifyOnWorkerAssignment: v })}
        />
        <ToggleRow
          te={te}
          disabled={disabled}
          checked={value.notifyOnVolunteerAnnouncement}
          label={te ? 'వాలంటీర్ ప్రకటనల ప్రాధాన్యత' : 'Volunteer Announcement Alerts'}
          description={te ? 'వాలంటీర్ ప్రకటనలను ఇన్-యాప్‌లో పంపడానికి అనుమతించు.' : 'Allow in-app broadcast notices to volunteers.'}
          onChange={(v) => onChange({ ...value, notifyOnVolunteerAnnouncement: v })}
        />
        <ToggleRow
          te={te}
          disabled={disabled}
          checked={value.notifyOnSchedulePublish}
          label={te ? 'నీటి షెడ్యూల్ ప్రచురణ హెచ్చరికలు' : 'Water Schedule Publication Alerts'}
          description={te ? 'కొత్త షెడ్యూల్ ప్రచురించినప్పుడు పౌరులకు తెలియజేయండి.' : 'Alert residents when schedules are published.'}
          onChange={(v) => onChange({ ...value, notifyOnSchedulePublish: v })}
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. System Information (Read-only, zero secrets)                            */
/* -------------------------------------------------------------------------- */
export function SystemInfoPanel({
  language,
  health,
  onRecheck,
  checking,
}: {
  language: Language;
  health: SystemHealthSnapshot;
  onRecheck: () => Promise<void>;
  checking: boolean;
}) {
  const te = language === 'te';

  const statusBadge = (ok: boolean, okLabel: string, badLabel: string) =>
    ok ? (
      <span className="inline-flex items-center gap-1 rounded-md bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-success">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {okLabel}
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 rounded-md bg-error/15 px-2.5 py-0.5 text-xs font-semibold text-error">
        <XCircle className="h-3.5 w-3.5" />
        {badLabel}
      </span>
    );

  const modules = [
    'Complaints Management',
    'Verification Workspace',
    'Field Workers & Assignments',
    'Volunteer Coordination',
    'Citizen Portal',
    'Water Supply Schedules',
    'Geography Hierarchy',
    'GIS Map View (OpenStreetMap)',
    'User & Role Management',
    'Notifications (In-App)',
    'Audit Logs (Immutable)',
    'Analytics & Reports',
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-soft bg-canvas px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-ink-secondary">
          <Database className="h-4 w-4 text-forest" />
          <span>
            {te ? 'చివరి హెల్త్ చెక్: ' : 'Last health check: '}
            <strong className="tabular-nums text-ink">
              {new Intl.DateTimeFormat(te ? 'te-IN' : 'en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              }).format(new Date(health.checkedAt))}
            </strong>
          </span>
        </div>
        <button
          type="button"
          onClick={() => void onRecheck()}
          disabled={checking}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface px-3 py-1.5 text-xs font-semibold text-forest hover:bg-sage-pale disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
          {te ? 'మళ్ళీ తనిఖీ చేయి' : 'Re-check Status'}
        </button>
      </div>

      <dl className="divide-y divide-border-soft rounded-xl border border-border-soft bg-surface px-4 text-sm">
        <div className="flex items-center justify-between py-3">
          <dt className="text-ink-secondary">{te ? 'అప్లికేషన్ పేరు' : 'Application Name'}</dt>
          <dd className="font-semibold text-forest-dark">JALASAKHI</dd>
        </div>
        <div className="flex items-center justify-between py-3">
          <dt className="text-ink-secondary">{te ? 'వెర్షన్' : 'Application Version'}</dt>
          <dd className="font-mono text-xs font-semibold text-ink">{APP_DISPLAY_VERSION}</dd>
        </div>
        <div className="flex items-center justify-between py-3">
          <dt className="text-ink-secondary">{te ? 'వాతావరణం' : 'Environment'}</dt>
          <dd className="rounded-md bg-sage-pale px-2.5 py-0.5 text-xs font-semibold text-forest-dark">{health.environment}</dd>
        </div>
        <div className="flex items-center justify-between py-3">
          <dt className="text-ink-secondary">{te ? 'Supabase కనెక్షన్' : 'Supabase Connection'}</dt>
          <dd>{statusBadge(health.supabaseConfigured, 'Connected', 'Not Configured')}</dd>
        </div>
        <div className="flex items-center justify-between py-3">
          <dt className="text-ink-secondary">{te ? 'డేటాబేస్ అందుబాటు' : 'Database Connectivity'}</dt>
          <dd>{statusBadge(health.databaseReachable, 'Healthy', 'Unreachable')}</dd>
        </div>
        <div className="flex items-center justify-between py-3">
          <dt className="text-ink-secondary">{te ? 'ప్రమాణీకరణ (Auth)' : 'Authentication Status'}</dt>
          <dd>{statusBadge(health.authActive, 'Active Session', 'Inactive')}</dd>
        </div>
        <div className="flex items-center justify-between py-3">
          <dt className="text-ink-secondary">{te ? 'GIS మ్యాప్ అందుబాటు' : 'GIS Map Availability'}</dt>
          <dd>{statusBadge(health.gisAvailable, 'Available (OSM)', 'Unavailable')}</dd>
        </div>
        <div className="flex items-center justify-between py-3">
          <dt className="text-ink-secondary">{te ? 'నోటిఫికేషన్ సిస్టమ్' : 'Notification System'}</dt>
          <dd>{statusBadge(health.notificationsAvailable, 'Operational (In-App)', 'Unavailable')}</dd>
        </div>
        <div className="flex items-center justify-between py-3">
          <dt className="text-ink-secondary">{te ? 'IVR టెలిఫోనీ' : 'IVR System'}</dt>
          <dd className="rounded-md bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-warning">
            {health.ivrStatus}
          </dd>
        </div>
      </dl>

      <div className="rounded-xl border border-border-soft bg-surface p-4">
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-forest-dark">
          {te ? 'సక్రియ అప్లికేషన్ మాడ్యూల్స్' : 'Enabled Application Modules'}
        </h4>
        <div className="flex flex-wrap gap-2">
          {modules.map((m) => (
            <span
              key={m}
              className="rounded-md border border-border-soft bg-sage-pale/60 px-2.5 py-1 text-[11px] font-medium text-forest-dark"
            >
              {m}
            </span>
          ))}
        </div>
      </div>

      <p className="flex items-start gap-2 rounded-lg border border-border-soft bg-canvas p-3 text-xs text-ink-secondary">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
        <span>
          {te
            ? 'భద్రతా కారణాల వల్ల సర్వీస్ రోల్ కీలు, రహస్యాలు, టోకెన్‌లు మరియు డేటాబేస్ క్రెడెన్షియల్స్ ఎప్పుడూ ప్రదర్శించబడవు.'
            : 'Service role keys, secrets, API credentials, passwords, and authentication tokens are intentionally hidden from this screen.'}
        </span>
      </p>
    </div>
  );
}

export function SettingsNoticeBanner({
  migrationPending,
  language,
}: {
  migrationPending: boolean;
  language: Language;
}) {
  if (!migrationPending) return null;
  const te = language === 'te';
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-xs text-ink">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
      <span>
        {te
          ? 'స్టెప్ 6.18 మైగ్రేషన్ ఇంకా అమలు కాలేదు. సెట్టింగ్‌లను సేవ్ చేయడానికి supabase/migrations/20261225_application_settings.sql ని Supabase SQL Editor లో రన్ చేయండి.'
          : 'Database migration pending: run supabase/migrations/20261225_application_settings.sql in Supabase SQL Editor to persist settings and database-backed complaint categories.'}
      </span>
    </div>
  );
}
