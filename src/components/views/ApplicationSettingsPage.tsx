import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  ClipboardList,
  Clock,
  Cog,
  Globe,
  Info,
  Loader2,
  MapPin,
  RotateCcw,
  Save,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { Language } from '../../types/app';
import type { UserSession } from '../../types/auth';
import type { Json } from '../../types/database';
import {
  checkSystemHealth,
  fetchSettingsSnapshot,
  saveSettingRecord,
  type SettingsDraftState,
  type SettingsSnapshot,
} from '../../services/settingsService';
import {
  ComplaintConfigPanel,
  GeneralSettingsPanel,
  LanguageAccessibilityPanel,
  MapSettingsPanel,
  NotificationConfigPanel,
  OperationalSettingsPanel,
  PanchayatInfoPanel,
  SettingsNoticeBanner,
  SystemInfoPanel,
} from '../settings/SettingsPanels';

type SettingsSectionId =
  | 'general'
  | 'panchayat'
  | 'complaints'
  | 'notifications'
  | 'language'
  | 'map'
  | 'operational'
  | 'system';

interface ApplicationSettingsPageProps {
  session: UserSession;
  language: Language;
  onLanguageChange: (language: Language) => void;
  onNavigateGeography: () => void;
}

export function ApplicationSettingsPage({
  session,
  language,
  onLanguageChange,
  onNavigateGeography,
}: ApplicationSettingsPageProps) {
  const te = language === 'te';
  const isGlobalAdmin = !session.villageId;
  const scopeType = isGlobalAdmin ? 'GLOBAL' : 'VILLAGE';
  const scopedVillageId = session.villageId ?? null;

  const [activeSection, setActiveSection] = useState<SettingsSectionId>('general');
  const [snapshot, setSnapshot] = useState<SettingsSnapshot | null>(null);
  const [draft, setDraft] = useState<SettingsDraftState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchSettingsSnapshot(scopedVillageId);
    if (res.error || !res.data) {
      setError(res.error ?? (te ? 'సెట్టింగ్‌లు లోడ్ కాలేదు.' : 'Unable to load settings.'));
    } else {
      setSnapshot(res.data);
      setDraft(res.data.draft);
    }
    setLoading(false);
  }, [scopedVillageId, te]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const isDirty = useMemo(() => {
    if (!snapshot || !draft) return false;
    return JSON.stringify(draft) !== JSON.stringify(snapshot.draft);
  }, [snapshot, draft]);

  // Warn browser before leaving with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const handleCancelChanges = () => {
    if (snapshot) setDraft(snapshot.draft);
    setFeedback(null);
    setError(null);
  };

  const handleConfirmSave = async () => {
    if (!snapshot || !draft) return;
    setConfirmOpen(false);
    setSaving(true);
    setError(null);
    setFeedback(null);

    const tasks: Array<Promise<{ error: string | null }>> = [];

    if (isGlobalAdmin) {
      if (JSON.stringify(draft.general) !== JSON.stringify(snapshot.draft.general)) {
        tasks.push(
          saveSettingRecord({
            existingRows: snapshot.rawSettings,
            scopeType: 'GLOBAL',
            villageId: null,
            category: 'GENERAL',
            settingKey: 'application_profile',
            settingValue: draft.general as unknown as Json,
          })
        );
      }
      if (JSON.stringify(draft.notifications) !== JSON.stringify(snapshot.draft.notifications)) {
        tasks.push(
          saveSettingRecord({
            existingRows: snapshot.rawSettings,
            scopeType: 'GLOBAL',
            villageId: null,
            category: 'NOTIFICATIONS',
            settingKey: 'in_app_preferences',
            settingValue: draft.notifications as unknown as Json,
          })
        );
      }
      if (JSON.stringify(draft.language) !== JSON.stringify(snapshot.draft.language)) {
        tasks.push(
          saveSettingRecord({
            existingRows: snapshot.rawSettings,
            scopeType: 'GLOBAL',
            villageId: null,
            category: 'LANGUAGE',
            settingKey: 'language_accessibility',
            settingValue: draft.language as unknown as Json,
          })
        );
      }
    }

    if (JSON.stringify(draft.panchayat) !== JSON.stringify(snapshot.draft.panchayat)) {
      tasks.push(
        saveSettingRecord({
          existingRows: snapshot.rawSettings,
          scopeType,
          villageId: scopedVillageId,
          category: 'PANCHAYAT',
          settingKey: 'office_contacts',
          settingValue: draft.panchayat as unknown as Json,
        })
      );
    }

    if (JSON.stringify(draft.map) !== JSON.stringify(snapshot.draft.map)) {
      tasks.push(
        saveSettingRecord({
          existingRows: snapshot.rawSettings,
          scopeType,
          villageId: scopedVillageId,
          category: 'MAP',
          settingKey: 'gis_defaults',
          settingValue: draft.map as unknown as Json,
        })
      );
    }

    if (JSON.stringify(draft.operational) !== JSON.stringify(snapshot.draft.operational)) {
      tasks.push(
        saveSettingRecord({
          existingRows: snapshot.rawSettings,
          scopeType,
          villageId: scopedVillageId,
          category: 'OPERATIONAL',
          settingKey: 'operational_defaults',
          settingValue: draft.operational as unknown as Json,
        })
      );
    }

    const results = await Promise.all(tasks);
    const failed = results.find((r) => r.error);
    setSaving(false);

    if (failed?.error) {
      setError(failed.error);
      return;
    }

    setFeedback(
      te
        ? 'సెట్టింగ్‌లు విజయవంతంగా సేవ్ చేయబడ్డాయి మరియు ఆడిట్ లాగ్‌లో నమోదయ్యాయి.'
        : 'Settings saved to Supabase and logged in the immutable audit trail.'
    );
    await loadSettings();
  };

  const handleRecheckHealth = async () => {
    setCheckingHealth(true);
    const nextHealth = await checkSystemHealth();
    setSnapshot((prev) => (prev ? { ...prev, health: nextHealth } : prev));
    setCheckingHealth(false);
  };

  const sections: Array<{
    id: SettingsSectionId;
    label: string;
    icon: typeof Cog;
  }> = [
    { id: 'general', label: te ? 'సాధారణ సెట్టింగ్‌లు' : 'General Settings', icon: Cog },
    { id: 'panchayat', label: te ? 'పంచాయతీ & గ్రామం' : 'Panchayat & Village', icon: Building2 },
    { id: 'complaints', label: te ? 'ఫిర్యాదు కాన్ఫిగరేషన్' : 'Complaint Config', icon: ClipboardList },
    { id: 'notifications', label: te ? 'నోటిఫికేషన్ సెట్టింగ్‌లు' : 'Notifications', icon: Bell },
    { id: 'language', label: te ? 'భాష & సౌలభ్యం' : 'Language & Accessibility', icon: Globe },
    { id: 'map', label: te ? 'మ్యాప్ & లొకేషన్' : 'Map & Location', icon: MapPin },
    { id: 'operational', label: te ? 'కార్యాచరణ సెట్టింగ్‌లు' : 'Operational', icon: SlidersHorizontal },
    { id: 'system', label: te ? 'సిస్టమ్ సమాచారం' : 'System Information', icon: Info },
  ];

  const activeMeta = sections.find((s) => s.id === activeSection) ?? sections[0];
  const disableEdits = Boolean(snapshot?.migrationPending) || saving;

  const formatTimestamp = (iso: string | null) => {
    if (!iso) return te ? 'ఇంకా మార్చబడలేదు' : 'Not yet modified';
    try {
      return new Intl.DateTimeFormat(te ? 'te-IN' : 'en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="mx-auto max-w-[1320px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
            {te ? 'అప్లికేషన్ సెట్టింగ్‌లు & సిస్టమ్ కాన్ఫిగరేషన్' : 'Application Settings & System Configuration'}
          </h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            {isGlobalAdmin
              ? te
                ? 'గ్లోబల్ అడ్మినిస్ట్రేటర్ పరిధి — అన్ని అప్లికేషన్ & సిస్టమ్ ప్రాధాన్యతలను నిర్వహించండి.'
                : 'Global administrator scope — manage application defaults, categories, notifications, and operational settings.'
              : te
                ? 'గ్రామ స్థాయి అడ్మినిస్ట్రేటర్ పరిధి — మీ గ్రామ పరిధిలోని సెట్టింగ్‌లను మాత్రమే నవీకరించగలరు.'
                : 'Village-scoped administrator — you may update jurisdiction contacts, map, and operational preferences for your village only.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!isDirty || saving}
            onClick={handleCancelChanges}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {te ? 'మార్పులు రద్దు' : 'Cancel Changes'}
          </button>
          <button
            type="button"
            disabled={!isDirty || disableEdits}
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-4 py-2 text-xs font-semibold text-ink-white hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-45"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {te ? 'మార్పులు సేవ్ చేయి' : 'Save Changes'}
          </button>
        </div>
      </div>

      {snapshot && (
        <SettingsNoticeBanner migrationPending={snapshot.migrationPending} language={language} />
      )}

      {isDirty && (
        <div className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-4 py-2.5 text-xs font-medium text-ink">
          <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
          {te
            ? 'మీ వద్ద సేవ్ చేయని మార్పులు ఉన్నాయి. సేవ్ చేయండి లేదా రద్దు చేయండి.'
            : 'You have unsaved changes. Click Save Changes to persist them to Supabase.'}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-xs font-medium text-error">
          {error}
        </div>
      )}

      {feedback && (
        <div className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-xs font-medium text-success">
          {feedback}
        </div>
      )}

      {loading || !snapshot || !draft ? (
        <div className="flex items-center justify-center rounded-xl border border-border-soft bg-surface py-16 text-sm text-ink-secondary">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-forest" />
          {te ? 'సెట్టింగ్‌లు లోడ్ అవుతున్నాయి...' : 'Loading settings from Supabase...'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_1fr]">
          {/* Left-side category navigation */}
          <nav
            aria-label="Settings sections"
            className="flex gap-1 overflow-x-auto rounded-xl border border-border-soft bg-surface p-2 lg:flex-col lg:self-start"
          >
            {sections.map((section) => {
              const Icon = section.icon;
              const active = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition ${
                    active
                      ? 'bg-forest text-ink-white'
                      : 'text-ink-secondary hover:bg-sage-pale hover:text-forest-dark'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{section.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right-side configuration panel */}
          <section className="flex flex-col rounded-xl border border-border-soft bg-surface">
            <div className="border-b border-border-soft px-5 py-4">
              <h2 className="font-display text-lg font-bold text-forest-dark">
                {activeMeta.label}
              </h2>
            </div>

            <div className="flex-1 p-5">
              {activeSection === 'general' && (
                <GeneralSettingsPanel
                  value={draft.general}
                  language={language}
                  disabled={disableEdits}
                  canEditGlobal={isGlobalAdmin}
                  onChange={(general) => setDraft({ ...draft, general })}
                />
              )}

              {activeSection === 'panchayat' && (
                <PanchayatInfoPanel
                  value={draft.panchayat}
                  language={language}
                  disabled={disableEdits}
                  states={snapshot.states}
                  districts={snapshot.districts}
                  mandals={snapshot.mandals}
                  gramPanchayats={snapshot.gramPanchayats}
                  villages={snapshot.villages}
                  selectedVillageId={scopedVillageId}
                  onChange={(panchayat) => setDraft({ ...draft, panchayat })}
                  onOpenGeography={onNavigateGeography}
                />
              )}

              {activeSection === 'complaints' && (
                <ComplaintConfigPanel
                  language={language}
                  categories={snapshot.categories}
                  usageCounts={snapshot.categoryUsageCounts}
                  canEditGlobal={isGlobalAdmin}
                  migrationPending={snapshot.migrationPending}
                  onReload={loadSettings}
                />
              )}

              {activeSection === 'notifications' && (
                <NotificationConfigPanel
                  value={draft.notifications}
                  language={language}
                  disabled={disableEdits}
                  canEditGlobal={isGlobalAdmin}
                  onChange={(notifications) => setDraft({ ...draft, notifications })}
                  onLanguageChange={onLanguageChange}
                />
              )}

              {activeSection === 'language' && (
                <LanguageAccessibilityPanel
                  value={draft.language}
                  language={language}
                  disabled={disableEdits}
                  canEditGlobal={isGlobalAdmin}
                  onChange={(langCfg) => setDraft({ ...draft, language: langCfg })}
                  onLanguageChange={onLanguageChange}
                />
              )}

              {activeSection === 'map' && (
                <MapSettingsPanel
                  value={draft.map}
                  language={language}
                  disabled={disableEdits}
                  villages={snapshot.villages}
                  onChange={(map) => setDraft({ ...draft, map })}
                />
              )}

              {activeSection === 'operational' && (
                <OperationalSettingsPanel
                  value={draft.operational}
                  language={language}
                  disabled={disableEdits}
                  onChange={(operational) => setDraft({ ...draft, operational })}
                />
              )}

              {activeSection === 'system' && (
                <SystemInfoPanel
                  language={language}
                  health={snapshot.health}
                  checking={checkingHealth}
                  onRecheck={handleRecheckHealth}
                />
              )}
            </div>

            {/* Metadata footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-soft bg-canvas px-5 py-3 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {te ? 'చివరిగా నవీకరించబడింది: ' : 'Last updated: '}
                <strong className="tabular-nums text-ink-secondary">
                  {formatTimestamp(snapshot.lastUpdatedAt)}
                </strong>
              </span>
              <span>
                {te ? 'నవీకరించినవారు: ' : 'Updated by: '}
                <strong className="text-ink-secondary">
                  {snapshot.lastUpdatedBy ?? (te ? 'సిస్టమ్ / నమోదు కాలేదు' : '—')}
                </strong>
              </span>
            </div>
          </section>
        </div>
      )}

      {/* Save Confirmation Modal (no window.confirm) */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[1300] flex items-center justify-center bg-forest-dark/40 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-xl border border-border-soft bg-surface p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-forest-dark">
                  {te ? 'మార్పులను సేవ్ చేయాలా?' : 'Confirm Configuration Changes'}
                </h3>
                <p className="mt-1 text-xs text-ink-secondary">
                  {te
                    ? 'ఈ మార్పులు Supabase లో సేవ్ చేయబడి ఆడిట్ లాగ్‌లో శాశ్వతంగా నమోదు చేయబడతాయి.'
                    : 'These updates will be saved to Supabase and recorded permanently in the immutable audit log.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg p-1 text-ink-secondary hover:bg-canvas"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg border border-border-soft px-3.5 py-1.5 text-xs font-semibold text-ink-secondary hover:bg-canvas"
              >
                {te ? 'రద్దు' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmSave()}
                className="rounded-lg bg-forest px-4 py-1.5 text-xs font-semibold text-ink-white hover:bg-forest-dark"
              >
                {te ? 'నిర్ధారించు & సేవ్' : 'Confirm & Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
