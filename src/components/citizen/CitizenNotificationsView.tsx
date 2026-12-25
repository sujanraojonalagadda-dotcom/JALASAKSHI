import type { TranslationDictionary } from '../../config/translations';
import type { Language } from '../../types/app';
import type { NotificationRow } from '../../types/database';
import { NotificationCentre } from '../notifications/NotificationCentre';

export interface CitizenNotificationsViewProps {
  notifications?: NotificationRow[];
  isOnline?: boolean;
  onMarkRead?: (id: string) => Promise<void>;
  onMarkAllRead?: () => Promise<void>;
  onOpenComplaint: (complaintId: string) => void;
  language?: Language;
  onLanguageChange?: (language: Language) => void;
  t: TranslationDictionary;
}

export function CitizenNotificationsView({
  onOpenComplaint,
  language,
  onLanguageChange,
  t,
}: CitizenNotificationsViewProps) {
  const effectiveLanguage: Language =
    language ??
    (typeof document !== 'undefined' && document.documentElement.lang === 'te'
      ? 'te'
      : 'en');
  const copy = t.citizenPortal.notifications;

  return (
    <NotificationCentre
      language={effectiveLanguage}
      onLanguageChange={onLanguageChange ?? (() => {})}
      onOpenComplaint={onOpenComplaint}
      titleOverride={copy.title}
      subtitleOverride={copy.subtitle}
    />
  );
}
