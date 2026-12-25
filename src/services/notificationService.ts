import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type { Language } from '../types/app';
import type {
  NotificationRow,
  NotificationType,
  ServiceResult,
} from '../types/database';

export const NOTIFICATIONS_PAGE_SIZE = 20;

export type NotificationDeliveryMode = 'realtime' | 'polling';

export interface NotificationPageResult {
  items: NotificationRow[];
  unreadCount: number;
  hasMore: boolean;
}

export function getNotificationTypeLabel(
  type: NotificationType,
  language: Language
): string {
  const isTe = language === 'te';
  switch (type) {
    case 'COMPLAINT_SUBMITTED':
      return isTe ? 'ఫిర్యాదు నమోదు' : 'Complaint Submitted';
    case 'VERIFICATION_UPDATE':
      return isTe ? 'పరిశీలన అప్‌డేట్' : 'Verification Update';
    case 'ASSIGNMENT_CREATED':
      return isTe ? 'కొత్త అసైన్‌మెంట్' : 'New Assignment';
    case 'ASSIGNMENT_UPDATE':
      return isTe ? 'అసైన్‌మెంట్ మార్పు' : 'Assignment Update';
    case 'REPAIR_PROGRESS':
      return isTe ? 'మరమ్మత్తు పురోగతి' : 'Repair Progress';
    case 'COMPLETION_SUBMITTED':
      return isTe ? 'పూర్తి సమర్పణ' : 'Completion Submitted';
    case 'RESOLUTION_APPROVED':
      return isTe ? 'పరిష్కారం ఆమోదం' : 'Resolution Approved';
    case 'CLARIFICATION_REQUESTED':
      return isTe ? 'స్పష్టత అవసరం' : 'Clarification Requested';
    case 'SCHEDULE_UPDATE':
      return isTe ? 'నీటి సరఫరా షెడ్యూల్' : 'Schedule Update';
    case 'SYSTEM_ALERT':
    default:
      return isTe ? 'సిస్టమ్ అలర్ట్' : 'System Alert';
  }
}

export const notificationService = {
  /**
   * Fetches strictly the authenticated user's own notifications, newest first,
   * with offset pagination and an exact unread count.
   */
  async fetchPage(
    userId: string,
    options?: { offset?: number; limit?: number }
  ): Promise<ServiceResult<NotificationPageResult>> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        data: null,
        error: SUPABASE_NOT_CONFIGURED_ERROR,
        configured: false,
      };
    }

    const offset = Math.max(0, options?.offset ?? 0);
    const limit = Math.min(50, Math.max(1, options?.limit ?? NOTIFICATIONS_PAGE_SIZE));

    try {
      const [rowsRes, unreadRes] = await Promise.all([
        supabase
          .from('notifications')
          .select('*')
          .eq('recipient_id', userId)
          .order('created_at', { ascending: false })
          .range(offset, offset + limit), // fetch limit + 1 to detect hasMore
        supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('recipient_id', userId)
          .eq('is_read', false),
      ]);

      const err = rowsRes.error || unreadRes.error;
      if (err) {
        return {
          data: null,
          error: err.message,
          errorCode: err.code ?? null,
          configured: true,
        };
      }

      const raw = rowsRes.data ?? [];
      const hasMore = raw.length > limit;
      const items = hasMore ? raw.slice(0, limit) : raw;

      return {
        data: {
          items,
          unreadCount: unreadRes.count ?? items.filter((n) => !n.is_read).length,
          hasMore,
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load notifications right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Marks a single notification owned by userId as read (is_read = true only).
   */
  async markRead(
    notificationId: string,
    userId: string
  ): Promise<ServiceResult<NotificationRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        data: null,
        error: SUPABASE_NOT_CONFIGURED_ERROR,
        configured: false,
      };
    }

    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('recipient_id', userId)
        .select('*')
        .single();

      if (error || !data) {
        return {
          data: null,
          error: error?.message || 'Unable to mark notification as read.',
          errorCode: error?.code ?? null,
          configured: true,
        };
      }

      return {
        data,
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to update notification right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Marks all unread notifications belonging strictly to userId as read.
   */
  async markAllRead(userId: string): Promise<ServiceResult<number>> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        data: null,
        error: SUPABASE_NOT_CONFIGURED_ERROR,
        configured: false,
      };
    }

    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('recipient_id', userId)
        .eq('is_read', false)
        .select('id');

      if (error) {
        return {
          data: null,
          error: error.message,
          errorCode: error.code ?? null,
          configured: true,
        };
      }

      return {
        data: data?.length ?? 0,
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to mark notifications as read right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Subscribes to live notifications via Supabase Realtime (postgres_changes)
   * filtered to recipient_id = userId. Falls back to controlled polling if
   * Realtime is unavailable, and cleans up all handles on unsubscribe.
   */
  subscribe(
    userId: string,
    handlers: {
      onNewRow: (row: NotificationRow) => void;
      onUpdatedRow: (row: NotificationRow) => void;
      onPollTick: () => void;
      onModeChange: (mode: NotificationDeliveryMode) => void;
    }
  ): () => void {
    let active = true;
    let pollTimer: number | null = null;
    const POLL_MS = 30_000;

    const startPolling = () => {
      if (pollTimer !== null || !active) return;
      handlers.onModeChange('polling');
      pollTimer = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          handlers.onPollTick();
        }
      }, POLL_MS);
    };

    const stopPolling = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    if (!isSupabaseConfigured || !supabase) {
      return () => {};
    }

    const client = supabase;
    const channel = client
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${userId}`,
        },
        (payload) => {
          if (!active) return;
          const row = payload.new as NotificationRow | undefined;
          if (row && row.recipient_id === userId) {
            handlers.onNewRow(row);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${userId}`,
        },
        (payload) => {
          if (!active) return;
          const row = payload.new as NotificationRow | undefined;
          if (row && row.recipient_id === userId) {
            handlers.onUpdatedRow(row);
          }
        }
      )
      .subscribe((status) => {
        if (!active) return;
        if (status === 'SUBSCRIBED') {
          stopPolling();
          handlers.onModeChange('realtime');
        } else if (
          status === 'CHANNEL_ERROR' ||
          status === 'TIMED_OUT' ||
          status === 'CLOSED'
        ) {
          startPolling();
        }
      });

    // Ensure polling starts cleanly if Realtime does not subscribe within 6s
    const fallbackTimeout = window.setTimeout(() => {
      if (active && pollTimer === null && channel.state !== 'joined') {
        startPolling();
      }
    }, 6_000);

    return () => {
      active = false;
      window.clearTimeout(fallbackTimeout);
      stopPolling();
      void client.removeChannel(channel);
    };
  },
};
