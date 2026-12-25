import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, ShieldCheck, UserPlus, X } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  workerAssignmentService,
  type RegisterWorkerResult,
} from '../../services/workerAssignmentService';
import type { VillageRow } from '../../types/database';
import { Button } from '../ui/Button';

export interface RegisterWorkerModalProps {
  isOpen: boolean;
  villages: VillageRow[];
  defaultVillageId: string | null;
  onSuccess: (result: RegisterWorkerResult) => Promise<void>;
  onClose: () => void;
  t: TranslationDictionary;
}

export function RegisterWorkerModal({
  isOpen,
  villages,
  defaultVillageId,
  onSuccess,
  onClose,
  t,
}: RegisterWorkerModalProps) {
  const copy = t.workersModule.registerModal;

  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [villageId, setVillageId] = useState(defaultVillageId ?? '');
  const [accountStatus, setAccountStatus] = useState<'ACTIVE' | 'PENDING'>(
    'ACTIVE'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFullName('');
      setMobileNumber('');
      setEmail('');
      setPassword('');
      setShowPassword(false);
      setVillageId(defaultVillageId ?? villages[0]?.id ?? '');
      setAccountStatus('ACTIVE');
      setErrorMessage(null);
    }
  }, [isOpen, defaultVillageId, villages]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim() || !email.trim() || !password) {
      setErrorMessage('Full name, email address, and password are required.');
      return;
    }
    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    setIsSubmitting(true);
    const result = await workerAssignmentService.registerFieldWorker({
      fullName,
      mobileNumber,
      email,
      password,
      villageId: villageId || null,
      accountStatus,
    });
    setIsSubmitting(false);

    if (result.error || !result.data) {
      setErrorMessage(result.error || 'Unable to register field worker.');
      return;
    }

    await onSuccess(result.data);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest-dark/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-worker-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-lg border border-border-soft bg-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border-soft px-6 py-4">
          <div className="min-w-0">
            <h3
              id="register-worker-title"
              className="flex items-center gap-2 font-display text-base font-semibold text-forest-dark"
            >
              <UserPlus className="h-4 w-4 text-forest" aria-hidden="true" />
              <span>{copy.title}</span>
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={copy.cancel}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-sage-pale hover:text-forest-dark disabled:opacity-50 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="max-h-[70vh] space-y-4 overflow-y-auto px-6 py-5">
            <div className="flex items-start gap-2.5 rounded-md bg-sage-pale/60 px-3.5 py-2.5 text-xs text-ink-secondary">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="font-medium text-forest-dark">
                  {copy.roleFixedNote}
                </p>
                <p className="text-[11px] text-ink-secondary">
                  {copy.securityNote}
                </p>
              </div>
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="rounded-md border border-error/35 bg-error/10 px-3.5 py-2.5 text-xs text-error"
              >
                {errorMessage}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-ink">
                  {copy.fullNameLabel}
                </span>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-9 w-full rounded-md border border-border-soft bg-surface px-3 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink">
                  {copy.mobileLabel}
                </span>
                <input
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="9876543210"
                  className="h-9 w-full rounded-md border border-border-soft bg-surface px-3 font-mono text-xs text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink">
                  {copy.villageLabel}
                </span>
                <select
                  value={villageId}
                  onChange={(e) => setVillageId(e.target.value)}
                  className="h-9 w-full rounded-md border border-border-soft bg-surface px-3 text-xs text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                >
                  <option value="">{copy.villagePlaceholder}</option>
                  {villages.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.village_name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-ink">
                  {copy.emailLabel}
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="worker@example.com"
                  className="h-9 w-full rounded-md border border-border-soft bg-surface px-3 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-ink">
                  {copy.passwordLabel}
                </span>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-9 w-full rounded-md border border-border-soft bg-surface pl-3 pr-10 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-forest-dark cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <span className="mt-1 block text-[11px] text-ink-muted">
                  {copy.passwordHint}
                </span>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink">
                  {copy.statusLabel}
                </span>
                <select
                  value={accountStatus}
                  onChange={(e) =>
                    setAccountStatus(e.target.value as 'ACTIVE' | 'PENDING')
                  }
                  className="h-9 w-full rounded-md border border-border-soft bg-surface px-3 text-xs text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="PENDING">PENDING</option>
                </select>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border-soft px-6 py-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {copy.cancel}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
            >
              {isSubmitting ? copy.submitting : copy.submit}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
