import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  tone: ToastTone;
  message: string;
}

export interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
  dismissLabel?: string;
}

const TOAST_STYLES: Record<
  ToastTone,
  { border: string; bg: string; iconColor: string; Icon: typeof CheckCircle2 }
> = {
  success: {
    border: 'border-success/40',
    bg: 'bg-surface',
    iconColor: 'text-success',
    Icon: CheckCircle2,
  },
  error: {
    border: 'border-error/40',
    bg: 'bg-surface',
    iconColor: 'text-error',
    Icon: AlertCircle,
  },
  info: {
    border: 'border-info/40',
    bg: 'bg-surface',
    iconColor: 'text-info',
    Icon: Info,
  },
};

export function Toast({
  toast,
  onDismiss,
  dismissLabel = 'Dismiss notification',
}: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 4500);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const { border, bg, iconColor, Icon } = TOAST_STYLES[toast.tone];

  return (
    <div
      className="fixed bottom-5 right-5 z-[60] w-[calc(100vw-2.5rem)] max-w-sm"
      role="status"
      aria-live="polite"
    >
      <div
        className={`flex items-start gap-3 rounded-lg border ${border} ${bg} px-4 py-3.5 shadow-sm`}
      >
        <Icon
          className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`}
          aria-hidden="true"
        />
        <p className="min-w-0 flex-1 text-sm text-ink leading-snug">
          {toast.message}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={dismissLabel}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-muted transition-colors hover:bg-sage-pale hover:text-forest-dark cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
