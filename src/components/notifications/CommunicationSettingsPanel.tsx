import { Bell, Globe, Info, Volume2 } from 'lucide-react';
import { playNotificationChime } from '../../services/notificationPrefs';
import type { Language } from '../../types/app';
import { Button } from '../ui/Button';
import { useNotifications } from './NotificationProvider';

export interface CommunicationSettingsPanelProps {
  language: Language;
  onLanguageChange: (language: Language) => void;
}

export function CommunicationSettingsPanel({
  language,
  onLanguageChange,
}: CommunicationSettingsPanelProps) {
  const isTe = language === 'te';
  const { prefs, updatePrefs, deliveryMode } = useNotifications();

  return (
    <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-5">
      <div>
        <h3 className="font-display text-base font-semibold text-forest-dark">
          {isTe ? 'నోటిఫికేషన్ & కమ్యూనికేషన్ సెట్టింగ్‌లు' : 'Communication & Notification Preferences'}
        </h3>
        <p className="mt-1 text-xs text-ink-secondary">
          {isTe
            ? 'మీ ఖాతాకు మాత్రమే వర్తించే ఇన్-యాప్ అలర్ట్ మరియు భాషా ప్రాధాన్యతలు.'
            : 'Personal preferences for in-app alerts, notification sound, and display language.'}
        </p>
      </div>

      <div className="divide-y divide-border-soft text-sm">
        {/* In-app operational alerts (locked ON) */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0">
          <div className="flex items-start gap-3">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
            <div>
              <p className="font-medium text-forest-dark">
                {isTe ? 'ఇన్-యాప్ ముఖ్యమైన నోటిఫికేషన్‌లు' : 'In-App Operational Notifications'}
              </p>
              <p className="text-xs text-ink-secondary">
                {isTe
                  ? 'ముఖ్యమైన ఫిర్యాదులు మరియు పని అప్‌డేట్‌లను ఆపివేయలేరు.'
                  : 'Required for complaint updates, assignments, and Panchayat alerts.'}
              </p>
            </div>
          </div>
          <span className="rounded border border-success/35 bg-success/10 px-2.5 py-1 text-xs font-medium text-success whitespace-nowrap">
            {isTe ? 'ఎల్లప్పుడూ ఆన్' : 'Always On'}
          </span>
        </div>

        {/* Sound preference */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
          <div className="flex items-start gap-3">
            <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
            <div>
              <p className="font-medium text-forest-dark">
                {isTe ? 'నోటిఫికేషన్ శబ్దం' : 'Notification Sound'}
              </p>
              <p className="text-xs text-ink-secondary">
                {isTe
                  ? 'కొత్త నోటిఫికేషన్ వచ్చినప్పుడు చిన్న శబ్దం ప్లే చేయండి.'
                  : 'Play a gentle chime when a new notification arrives while this app is open.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => playNotificationChime()}
            >
              {isTe ? 'పరీక్షించండి' : 'Test Sound'}
            </Button>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.soundEnabled}
              onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
              className={`inline-flex h-8 min-w-[64px] items-center justify-center rounded-md border px-3 text-xs font-semibold cursor-pointer transition-colors ${
                prefs.soundEnabled
                  ? 'border-forest bg-forest text-ink-white'
                  : 'border-border-soft bg-canvas text-ink-secondary hover:bg-sage-pale'
              }`}
            >
              {prefs.soundEnabled ? (isTe ? 'ఆన్' : 'On') : (isTe ? 'ఆఫ్' : 'Off')}
            </button>
          </div>
        </div>

        {/* Language preference */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0">
          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
            <div>
              <p className="font-medium text-forest-dark">
                {isTe ? 'భాష ఎంపిక' : 'Language Preference'}
              </p>
              <p className="text-xs text-ink-secondary">
                {isTe
                  ? 'మెను మరియు నోటిఫికేషన్ లేబుల్స్‌ను తెలుగు లేదా ఇంగ్లీష్‌లో చూడండి.'
                  : 'Switch portal interface and notification type labels between English and Telugu.'}
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-md border border-border-soft bg-canvas p-0.5">
            <button
              type="button"
              aria-pressed={language === 'en'}
              onClick={() => onLanguageChange('en')}
              className={`rounded px-3 py-1.5 text-xs font-medium cursor-pointer ${
                language === 'en'
                  ? 'bg-forest text-ink-white'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              English
            </button>
            <button
              type="button"
              aria-pressed={language === 'te'}
              onClick={() => onLanguageChange('te')}
              className={`rounded px-3 py-1.5 text-xs font-medium cursor-pointer ${
                language === 'te'
                  ? 'bg-forest text-ink-white'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              తెలుగు
            </button>
          </div>
        </div>
      </div>

      <p className="flex items-start gap-2 rounded-md border border-border-soft bg-canvas p-3 text-xs text-ink-secondary leading-relaxed">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
        <span>
          {isTe
            ? `లైవ్ అప్‌డేట్ విధానం: ${deliveryMode === 'realtime' ? 'రియల్-టైమ్' : 'స్వయంచాలక రిఫ్రెష్ (30 సెకన్లు)'}. SMS / WhatsApp ప్రొవైడర్లు కాన్ఫిగర్ చేయబడలేదు కాబట్టి ఆ ఎంపికలు అందుబాటులో లేవు.`
            : `Delivery mode: ${deliveryMode === 'realtime' ? 'Supabase Realtime' : 'Auto-refresh (every 30s)'}. SMS and WhatsApp toggles are omitted because no external messaging provider is configured.`}
        </span>
      </p>
    </section>
  );
}
