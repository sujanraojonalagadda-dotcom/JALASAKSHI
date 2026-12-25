import { Check, Droplet, Info, ShieldAlert } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import {
  ROLE_DEFAULT_ROUTES,
  ROLE_PERMISSIONS_SUMMARY,
  type UserRole,
  type UserSession,
} from '../../types/auth';
import { LogoutButton } from '../auth/LogoutButton';
import { Button } from '../ui/Button';
import { PageContainer } from '../ui/PageContainer';
import { StatusBadge } from '../ui/StatusBadge';

export interface RoleDashboardPageProps {
  session: UserSession;
  onNavigatePath: (path: string) => void;
  onRequestLogout: () => void;
  t: TranslationDictionary;
}

const ALL_ROLES: UserRole[] = [
  'ADMINISTRATOR',
  'FIELD_WORKER',
  'VILLAGE_VOLUNTEER',
  'CITIZEN',
];

export function RoleDashboardPage({
  session,
  onNavigatePath,
  onRequestLogout,
  t,
}: RoleDashboardPageProps) {
  const roleInfo = t.roles[session.role];
  const activePath = ROLE_DEFAULT_ROUTES[session.role];
  const otherRoles = ALL_ROLES.filter((role) => role !== session.role);

  return (
    <PageContainer>
      {/* Role dashboard header card */}
      <section className="rounded-lg border border-border-soft bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-ink-secondary">
              <span className="inline-flex items-center gap-1.5 text-info">
                <Droplet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t.brandName}
              </span>
              <span aria-hidden="true" className="text-ink-muted">
                ·
              </span>
              <span>{t.panchayatName}</span>
            </div>

            <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-forest-dark sm:text-3xl leading-tight">
              {roleInfo.dashboardTitle}
            </h2>
            <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
              {roleInfo.description}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
              <span>
                {t.roleDashboard.routeLabel}:{' '}
                <code className="font-mono font-medium text-forest-dark">
                  {activePath}
                </code>
              </span>
              {session.ward ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{session.ward}</span>
                </>
              ) : null}
              <span aria-hidden="true">·</span>
              <span className="font-mono">{session.identifier}</span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <StatusBadge label={roleInfo.label} tone="resolved" />
            <LogoutButton onRequestLogout={onRequestLogout} t={t} />
          </div>
        </div>

        {/* Demo session notice */}
        <div className="mt-6 flex items-start gap-2.5 rounded-md border border-water/60 bg-water/15 px-4 py-3">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-info"
            aria-hidden="true"
          />
          <p className="text-xs text-ink-secondary leading-relaxed">
            {t.login.authModeNotice}
          </p>
        </div>
      </section>

      {/* Permissions + Restricted route check */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="rounded-lg border border-border-soft bg-surface p-6 lg:col-span-6">
          <h3 className="font-display text-base font-semibold text-forest-dark">
            {t.roleDashboard.permissionsTitle}
          </h3>
          <ul className="mt-4 space-y-2.5">
            {ROLE_PERMISSIONS_SUMMARY[session.role].map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-ink-secondary leading-relaxed"
              >
                <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-sage-pale text-forest">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 border-t border-border-soft pt-4">
            <p className="text-xs font-semibold text-forest-dark">
              {t.roleDashboard.placeholderBannerTitle}
            </p>
            <p className="mt-1 text-xs text-ink-muted leading-relaxed">
              {t.roleDashboard.placeholderBannerBody}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-border-soft bg-surface p-6 lg:col-span-6">
          <div className="flex items-start gap-2.5">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-warning"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-display text-base font-semibold text-forest-dark">
                {t.roleDashboard.testRestrictedTitle}
              </h3>
              <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                {t.roleDashboard.testRestrictedBody}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2">
            {otherRoles.map((role) => (
              <div
                key={role}
                className="flex items-center justify-between gap-3 rounded-md border border-border-soft bg-canvas/60 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink truncate">
                    {t.roles[role].label}
                  </p>
                  <p className="font-mono text-xs text-ink-muted truncate">
                    {ROLE_DEFAULT_ROUTES[role]}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onNavigatePath(ROLE_DEFAULT_ROUTES[role])}
                >
                  {t.overview.openModule}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageContainer>
  );
}
