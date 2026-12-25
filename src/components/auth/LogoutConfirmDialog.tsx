import { useEffect } from 'react';
import { LogOut, X } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import { Button } from '../ui/Button';

export interface LogoutConfirmDialogProps {
  isOpen: boolean;
  isLoading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  t: TranslationDictionary;
}

export function LogoutConfirmDialog({
  isOpen,
  isLoading = false,
  onCancel,
  onConfirm,
  t,
}: LogoutConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isLoading) {
        onCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest-dark/45 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-dialog-title"
      aria-describedby="logout-dialog-description"
    >
      <div className="w-full max-w-md rounded-lg border border-border-soft bg-surface p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-sage-pale text-forest-dark">
              <LogOut className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="logout-dialog-title"
                className="font-display text-lg font-semibold text-forest-dark"
              >
                {t.logoutDialog.title}
              </h2>
              <p
                id="logout-dialog-description"
                className="mt-1.5 text-sm text-ink-secondary leading-relaxed"
              >
                {t.logoutDialog.body}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            aria-label={t.logoutDialog.cancel}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-sage-pale hover:text-ink cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button
            variant="outline"
            size="md"
            onClick={onCancel}
            disabled={isLoading}
          >
            {t.logoutDialog.cancel}
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={onConfirm}
            disabled={isLoading}
            leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
          >
            {t.logoutDialog.confirm}
          </Button>
        </div>
      </div>
    </div>
  );
}
