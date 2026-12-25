import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  loadNotificationPrefs,
  playNotificationChime,
  saveNotificationPrefs,
  type NotificationPreferences,
} from '../../services/notificationPrefs';
import {
  NOTIFICATIONS_PAGE_SIZE,
  notificationService,
  type NotificationDeliveryMode,
} from '../../services/notificationService';
import type { NotificationRow } from '../../types/database';

export interface NotificationContextValue {
  notifications: NotificationRow[];
  unreadCount: number;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
  deliveryMode: NotificationDeliveryMode;
  prefs: NotificationPreferences;
  updatePrefs: (patch: Partial<NotificationPreferences>) => void;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
  markRead: (notificationId: string) => Promise<{ ok: boolean; error: string | null }>;
  markAllRead: () => Promise<{ ok: boolean; error: string | null }>;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export interface NotificationProviderProps {
  userId: string | null;
  children: ReactNode;
}

export function NotificationProvider({
  userId,
  children,
}: NotificationProviderProps) {
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deliveryMode, setDeliveryMode] =
    useState<NotificationDeliveryMode>('polling');
  const [prefs, setPrefs] = useState<NotificationPreferences>(() =>
    userId ? loadNotificationPrefs(userId) : { inAppOperationalEnabled: true, soundEnabled: false }
  );

  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  useEffect(() => {
    if (userId) {
      setPrefs(loadNotificationPrefs(userId));
    } else {
      setNotifications([]);
      setUnreadCount(0);
      setHasMore(false);
      setError(null);
    }
  }, [userId]);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setError(null);
    const res = await notificationService.fetchPage(userId, {
      offset: 0,
      limit: NOTIFICATIONS_PAGE_SIZE,
    });
    if (res.error || !res.data) {
      setError(res.error || 'Unable to load notifications.');
      return;
    }
    setNotifications(res.data.items);
    setUnreadCount(res.data.unreadCount);
    setHasMore(res.data.hasMore);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const init = async () => {
      setIsLoading(true);
      setError(null);
      const res = await notificationService.fetchPage(userId, {
        offset: 0,
        limit: NOTIFICATIONS_PAGE_SIZE,
      });
      if (!active) return;
      setIsLoading(false);
      if (res.error || !res.data) {
        setError(res.error || 'Unable to load notifications.');
        return;
      }
      setNotifications(res.data.items);
      setUnreadCount(res.data.unreadCount);
      setHasMore(res.data.hasMore);
    };
    void init();

    const unsubscribe = notificationService.subscribe(userId, {
      onNewRow: (row) => {
        setNotifications((prev) => {
          if (prev.some((n) => n.id === row.id)) return prev;
          if (!row.is_read) {
            setUnreadCount((c) => c + 1);
            if (prefsRef.current.soundEnabled) {
              playNotificationChime();
            }
          }
          return [row, ...prev];
        });
      },
      onUpdatedRow: (row) => {
        setNotifications((prev) => {
          const existing = prev.find((n) => n.id === row.id);
          if (existing && !existing.is_read && row.is_read) {
            setUnreadCount((c) => Math.max(0, c - 1));
          } else if (existing && existing.is_read && !row.is_read) {
            setUnreadCount((c) => c + 1);
          }
          return prev.map((n) => (n.id === row.id ? row : n));
        });
      },
      onPollTick: () => {
        void refresh();
      },
      onModeChange: (mode) => {
        setDeliveryMode(mode);
      },
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [userId, refresh]);

  const loadMore = useCallback(async () => {
    if (!userId || isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    const res = await notificationService.fetchPage(userId, {
      offset: notifications.length,
      limit: NOTIFICATIONS_PAGE_SIZE,
    });
    setIsLoadingMore(false);
    if (res.error || !res.data) {
      setError(res.error || 'Unable to load older notifications.');
      return;
    }
    setNotifications((prev) => {
      const seen = new Set(prev.map((n) => n.id));
      const next = res.data!.items.filter((n) => !seen.has(n.id));
      return [...prev, ...next];
    });
    setUnreadCount(res.data.unreadCount);
    setHasMore(res.data.hasMore);
  }, [userId, isLoadingMore, hasMore, notifications.length]);

  const markRead = useCallback(
    async (notificationId: string) => {
      if (!userId) return { ok: false, error: 'Not signed in.' };
      const target = notifications.find((n) => n.id === notificationId);
      if (target?.is_read) return { ok: true, error: null };

      const res = await notificationService.markRead(notificationId, userId);
      if (res.error || !res.data) {
        setError(res.error || 'Unable to mark notification as read.');
        return { ok: false, error: res.error || 'Update failed.' };
      }

      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? res.data! : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      return { ok: true, error: null };
    },
    [userId, notifications]
  );

  const markAllRead = useCallback(async () => {
    if (!userId) return { ok: false, error: 'Not signed in.' };
    const res = await notificationService.markAllRead(userId);
    if (res.error) {
      setError(res.error);
      return { ok: false, error: res.error };
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    return { ok: true, error: null };
  }, [userId]);

  const updatePrefs = useCallback(
    (patch: Partial<NotificationPreferences>) => {
      if (!userId) return;
      setPrefs((prev) => saveNotificationPrefs(userId, { ...prev, ...patch }));
    },
    [userId]
  );

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      unreadCount,
      hasMore,
      isLoading,
      isLoadingMore,
      error,
      deliveryMode,
      prefs,
      updatePrefs,
      refresh,
      loadMore,
      markRead,
      markAllRead,
    }),
    [
      notifications,
      unreadCount,
      hasMore,
      isLoading,
      isLoadingMore,
      error,
      deliveryMode,
      prefs,
      updatePrefs,
      refresh,
      loadMore,
      markRead,
      markAllRead,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used inside NotificationProvider');
  }
  return ctx;
}
