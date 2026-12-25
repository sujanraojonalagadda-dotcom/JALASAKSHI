import type { TranslationDictionary } from '../../config/translations';
import type { StatusTone } from '../../types/app';
import { StatusBadge } from '../ui/StatusBadge';
import { useAuth, type AuthConnectionState } from './AuthProvider';

export interface SupabaseStatusBadgeProps {
  t: TranslationDictionary;
}

const STATUS_TONE_MAP: Record<AuthConnectionState, StatusTone> = {
  checking: 'neutral',
  connected: 'resolved',
  connection_failed: 'error',
  configuration_missing: 'pending',
};

/**
 * Displays strictly safe connection status text without exposing
 * project URLs, keys, or secrets.
 */
export function SupabaseStatusBadge({ t }: SupabaseStatusBadgeProps) {
  const { connectionStatus } = useAuth();
  const label = t.login.connectionStatus[connectionStatus];
  const tone = STATUS_TONE_MAP[connectionStatus];

  return (
    <div className="inline-flex items-center gap-2 text-xs text-ink-muted">
      <span>{t.login.connectionLabel}:</span>
      <StatusBadge label={label} tone={tone} />
    </div>
  );
}
