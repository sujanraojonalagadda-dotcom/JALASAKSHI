import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import { ROLE_DEFAULT_ROUTES, type UserRole } from '../../types/auth';
import { Button } from '../ui/Button';

export interface AccessDeniedScreenProps {
  currentRole: UserRole;
  requiredRoles: UserRole[];
  attemptedPath: string;
  onRedirect: (targetPath: string) => void;
  t: TranslationDictionary;
  autoRedirectSeconds?: number;
}

export function AccessDeniedScreen({
  currentRole,
  requiredRoles,
  attemptedPath,
  onRedirect,
  t,
  autoRedirectSeconds = 5,
}: AccessDeniedScreenProps) {
  const permittedPath = ROLE_DEFAULT_ROUTES[currentRole];
  const [secondsLeft, setSecondsLeft] = useState(autoRedirectSeconds);

  useEffect(() => {
    setSecondsLeft(autoRedirectSeconds);
  }, [attemptedPath, autoRedirectSeconds]);

  useEffect(() => {
    if (secondsLeft <= 0) {
      onRedirect(permittedPath);
      return;
    }

    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [secondsLeft, onRedirect, permittedPath]);

  const requiredLabel = requiredRoles
    .map((role) => t.roles[role].label)
    .join(', ');

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12 text-ink">
      <section
        role="alert"
        aria-labelledby="access-denied-heading"
        className="w-full max-w-lg rounded-lg border border-error/40 bg-surface p-7 sm:p-8"
      >
        <div className="flex items-start gap-4">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-error/12 text-error">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1
              id="access-denied-heading"
              className="font-display text-2xl font-bold tracking-tight text-forest-dark"
            >
              {t.accessDenied.title}
            </h1>
            <p className="mt-1.5 text-sm text-ink-secondary leading-relaxed">
              {t.accessDenied.subtitle}
            </p>
          </div>
        </div>

        <dl className="mt-6 divide-y divide-border-soft rounded-md border border-border-soft bg-canvas/60 text-sm">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-ink-secondary">
              {t.accessDenied.currentRoleLabel}
            </dt>
            <dd className="font-semibold text-forest-dark">
              {t.roles[currentRole].label}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-ink-secondary">
              {t.accessDenied.requiredRoleLabel}
            </dt>
            <dd className="font-semibold text-error">{requiredLabel}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-ink-secondary">
              {t.accessDenied.attemptedRouteLabel}
            </dt>
            <dd className="font-mono text-xs text-ink">{attemptedPath}</dd>
          </div>
        </dl>

        <p className="mt-5 text-xs text-ink-muted">
          {t.accessDenied.redirectNotice.replace(
            '{seconds}',
            String(Math.max(0, secondsLeft))
          )}
        </p>

        <div className="mt-4">
          <Button
            variant="primary"
            size="md"
            className="w-full sm:w-auto"
            onClick={() => onRedirect(permittedPath)}
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          >
            {t.accessDenied.goToPermitted}
          </Button>
        </div>
      </section>
    </div>
  );
}
