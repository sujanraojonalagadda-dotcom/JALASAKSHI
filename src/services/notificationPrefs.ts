export interface NotificationPreferences {
  /** Operational in-app notifications cannot be silently disabled. */
  inAppOperationalEnabled: true;
  /** Optional subtle Web Audio chime when a new notification arrives. */
  soundEnabled: boolean;
}

const PREFS_KEY_PREFIX = 'jalasakhi_notif_prefs_';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  inAppOperationalEnabled: true,
  soundEnabled: false,
};

export function loadNotificationPrefs(userId: string): NotificationPreferences {
  try {
    const raw = window.localStorage.getItem(`${PREFS_KEY_PREFIX}${userId}`);
    if (!raw) return DEFAULT_NOTIFICATION_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotificationPreferences>;
    return {
      inAppOperationalEnabled: true,
      soundEnabled: Boolean(parsed.soundEnabled),
    };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export function saveNotificationPrefs(
  userId: string,
  prefs: NotificationPreferences
): NotificationPreferences {
  const safe: NotificationPreferences = {
    inAppOperationalEnabled: true,
    soundEnabled: Boolean(prefs.soundEnabled),
  };
  try {
    window.localStorage.setItem(
      `${PREFS_KEY_PREFIX}${userId}`,
      JSON.stringify(safe)
    );
  } catch {
    // Ignore storage errors in restricted iframes
  }
  return safe;
}

export function playNotificationChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 350);
  } catch {
    // Ignore browser autoplay or Web Audio restrictions
  }
}
