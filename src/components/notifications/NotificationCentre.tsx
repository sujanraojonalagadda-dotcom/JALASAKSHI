import { useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  Lock,
  RefreshCw,
  Settings,
} from 'lucide-react';
import { getNotificationTypeLabel } from '../../services/notificationService';
import type { Language } from '../../types/app';
import type { NotificationRow } from '../../types/database';
import { formatDateTime } from '../dashboard/dashboardFormatters';
import { Button } from '../ui/Button';
import { CommunicationSettingsPanel } from './CommunicationSettingsPanel';
import { useNotifications } from './NotificationProvider';

export interface NotificationCentreProps {
  language: Language;
  onLanguageChange: (language: Language) => void;
  onOpenComplaint?: (complaintId: string) => void;
  titleOverride?: string;
  subtitleOverride?: string;
}

type ReadFilter = 'all' | 'unread' | 'read';

export function NotificationCentre({
  language,
  onLanguageChange,
  onOpenComplaint,
  titleOverride,
  subtitleOverride,
}: NotificationCentreProps) {
  const isTe = language === 'te';
  const {
    notifications,
    unreadCount,
    hasMore,
    isLoading,
    isLoadingMore,
    error,
    refresh,
    loadMore,
    markRead,
    markAllRead,
  } = useNotifications();

  const [filter, setFilter] = useState<ReadFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const visible = notifications.filter((n) => {
    if (filter === 'unread') return !n.is_read;
    if (filter === 'read') return n.is_read;
    return true;
  });

  const selected: NotificationRow | null = selectedId
    ? notifications.find((n) => n.id === selectedId) ?? null
    : null;

  const handleMarkOne = async (id: string) => {
    setActionError(null);
    setBusyId(id);
    const res = await markRead(id);
    setBusyId(null);
    if (!res.ok) setActionError(res.error);
  };

  const handleMarkAll = async () => {
    setActionError(null);
    setBusyAll(true);
    const res = await markAllRead();
    setBusyAll(false);
    if (!res.ok) setActionError(res.error);
  };

  const handleSelectItem = (item: NotificationRow) => {
    setSelectedId(item.id);
    if (!item.is_read) {
      void handleMarkOne(item.id);
    }
  };

  return (
    <div className="mx-auto max-w-[1100px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
            {titleOverride || (isTe ? 'నోటిఫికేషన్ కేంద్రం' : 'Notification Centre')}
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {subtitleOverride ||
              (isTe
                ? 'మీ ఖాతాకు వచ్చిన అధికారిక అప్‌డేట్‌లు మరియు అలర్ట్‌లు మాత్రమే ఇక్కడ కనిపిస్తాయి.'
                : 'Official alerts and updates addressed strictly to your account.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="md"
            onClick={() => setShowPrefs((v) => !v)}
            leftIcon={<Settings className="h-4 w-4" aria-hidden="true" />}
          >
            {isTe ? 'ప్రాధాన్యతలు' : 'Preferences'}
          </Button>
          <Button
            variant="outline"
            size="md"
            onClick={() => void refresh()}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            {isTe ? 'రిఫ్రెష్' : 'Refresh'}
          </Button>
          {unreadCount > 0 ? (
            <Button
              variant="primary"
              size="md"
              disabled={busyAll}
              onClick={() => void handleMarkAll()}
              leftIcon={<CheckCheck className="h-4 w-4" aria-hidden="true" />}
            >
              {isTe
                ? `అన్నీ చదివినట్లు గుర్తించండి (${unreadCount})`
                : `Mark All Read (${unreadCount})`}
            </Button>
          ) : null}
        </div>
      </div>

      {showPrefs ? (
        <CommunicationSettingsPanel
          language={language}
          onLanguageChange={onLanguageChange}
        />
      ) : null}

      {error || actionError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-error/40 bg-error/10 p-3.5 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError || error}</span>
        </div>
      ) : null}

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5">
        {(
          [
            { id: 'all', label: isTe ? 'అన్నీ' : 'All' },
            { id: 'unread', label: isTe ? `చదవనివి (${unreadCount})` : `Unread (${unreadCount})` },
            { id: 'read', label: isTe ? 'చదివినవి' : 'Read' },
          ] as Array<{ id: ReadFilter; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={filter === tab.id}
            onClick={() => setFilter(tab.id)}
            className={`min-h-[40px] rounded-md border px-4 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
              filter === tab.id
                ? 'border-forest bg-forest text-ink-white'
                : 'border-border-soft bg-surface text-ink-secondary hover:bg-sage-pale'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading skeleton */}
      {isLoading && notifications.length === 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-lg border border-border-soft bg-surface animate-pulse"
            />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border-soft bg-surface px-6 py-14 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-sage-pale text-forest">
            <Bell className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-base font-semibold text-forest-dark">
            {isTe ? 'నోటిఫికేషన్‌లు లేవు' : 'No notifications'}
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
            {isTe
              ? 'కొత్త ఫిర్యాదు అప్‌డేట్‌లు లేదా అసైన్‌మెంట్‌లు వచ్చినప్పుడు ఇక్కడ కనిపిస్తాయి.'
              : 'New complaint updates, assignments, and announcements will appear here.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
          {/* List */}
          <div className="space-y-3">
            <ul className="space-y-2.5">
              {visible.map((item) => {
                const isSelected = selected?.id === item.id;
                return (
                  <li key={item.id}>
                    <article
                      className={`rounded-lg border p-4 transition-colors ${
                        isSelected
                          ? 'border-forest bg-sage-pale/45'
                          : item.is_read
                            ? 'border-border-soft bg-surface hover:border-sage'
                            : 'border-forest/35 bg-sage-pale/25 hover:border-forest'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectItem(item)}
                        className="w-full text-left cursor-pointer space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-forest">
                            {getNotificationTypeLabel(item.notification_type, language)}
                          </span>
                          <span className="text-[11px] text-ink-muted tabular-nums">
                            {formatDateTime(item.created_at)}
                          </span>
                        </div>
                        <h3 className="font-display text-sm font-semibold text-forest-dark leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                          {item.message}
                        </p>
                      </button>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-soft pt-2.5">
                        <span
                          className={`text-[11px] font-medium ${
                            item.is_read ? 'text-ink-muted' : 'text-forest'
                          }`}
                        >
                          {item.is_read
                            ? isTe
                              ? 'చదివారు'
                              : 'Read'
                            : isTe
                              ? 'చదవలేదు'
                              : 'Unread'}
                        </span>

                        <div className="flex items-center gap-2">
                          {!item.is_read ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busyId === item.id}
                              onClick={() => void handleMarkOne(item.id)}
                              leftIcon={<Check className="h-3.5 w-3.5" aria-hidden="true" />}
                            >
                              {isTe ? 'చదివినట్లు గుర్తించండి' : 'Mark Read'}
                            </Button>
                          ) : null}

                          {item.complaint_id && onOpenComplaint ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onOpenComplaint(item.complaint_id!)}
                              rightIcon={<ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
                            >
                              {isTe ? 'ఫిర్యాదు చూడండి' : 'View Complaint'}
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>

            {hasMore ? (
              <div className="pt-1 text-center">
                <Button
                  variant="outline"
                  size="md"
                  disabled={isLoadingMore}
                  onClick={() => void loadMore()}
                >
                  {isLoadingMore
                    ? isTe
                      ? 'లోడ్ అవుతోంది...'
                      : 'Loading...'
                    : isTe
                      ? 'పాతవి మరిన్ని చూడండి'
                      : 'Load older notifications'}
                </Button>
              </div>
            ) : null}
          </div>

          {/* Detail View */}
          <aside className="rounded-lg border border-border-soft bg-surface p-5 h-fit lg:sticky lg:top-24 space-y-4">
            {selected ? (
              <>
                <div className="space-y-1 border-b border-border-soft pb-3">
                  <p className="text-xs font-medium text-forest">
                    {getNotificationTypeLabel(selected.notification_type, language)}
                  </p>
                  <h3 className="font-display text-base font-bold text-forest-dark leading-snug">
                    {selected.title}
                  </h3>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {formatDateTime(selected.created_at)}
                  </p>
                </div>

                <p className="text-sm text-ink leading-relaxed whitespace-pre-line">
                  {selected.message}
                </p>

                {selected.complaint_id && onOpenComplaint ? (
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => onOpenComplaint(selected.complaint_id!)}
                    rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
                    className="w-full"
                  >
                    {isTe ? 'సంబంధిత ఫిర్యాదు తెరవండి' : 'Open Related Complaint'}
                  </Button>
                ) : null}
              </>
            ) : (
              <p className="py-10 text-center text-xs text-ink-muted">
                {isTe
                  ? 'పూర్తి వివరాలు చూడటానికి ఏదైనా నోటిఫికేషన్‌ను ఎంచుకోండి.'
                  : 'Select a notification from the list to view full details.'}
              </p>
            )}
          </aside>
        </div>
      )}

      <p className="flex items-start gap-2 text-xs text-ink-muted">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          {isTe
            ? 'భద్రతా గమనిక: మీరు మీ స్వంత నోటిఫికేషన్‌లను మాత్రమే చూడగలరు మరియు చదివినట్లు గుర్తించగలరు.'
            : 'Security notice: You can only view your own notifications and update their read status. Notification content is read-only.'}
        </span>
      </p>
    </div>
  );
}
