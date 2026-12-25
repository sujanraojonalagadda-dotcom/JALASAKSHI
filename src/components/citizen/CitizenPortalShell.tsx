import type { ReactNode } from 'react';
import {
  Bell,
  CalendarClock,
  ClipboardList,
  Droplet,
  Home,
  LogOut,
  PlusCircle,
  User,
  WifiOff,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { Language } from '../../types/app';

export type CitizenSection =
  | 'dashboard'
  | 'report'
  | 'complaints'
  | 'schedule'
  | 'notifications'
  | 'profile';

export interface CitizenPortalShellProps {
  activeSection: CitizenSection;
  pageTitle: string;
  userName: string;
  villageName: string | null;
  unreadNotificationsCount: number;
  isOnline: boolean;
  language: Language;
  onLanguageChange: (language: Language) => void;
  onNavigateSection: (section: CitizenSection) => void;
  onLogoutClick: () => void;
  t: TranslationDictionary;
  children: ReactNode;
}

const DESKTOP_NAV: Array<{ id: CitizenSection; Icon: typeof Home }> = [
  { id: 'dashboard', Icon: Home },
  { id: 'report', Icon: PlusCircle },
  { id: 'complaints', Icon: ClipboardList },
  { id: 'schedule', Icon: CalendarClock },
  { id: 'notifications', Icon: Bell },
  { id: 'profile', Icon: User },
];

const MOBILE_NAV: Array<{ id: CitizenSection; Icon: typeof Home }> = [
  { id: 'dashboard', Icon: Home },
  { id: 'report', Icon: PlusCircle },
  { id: 'complaints', Icon: ClipboardList },
  { id: 'schedule', Icon: CalendarClock },
  { id: 'profile', Icon: User },
];

export function CitizenPortalShell({
  activeSection,
  pageTitle,
  userName,
  villageName,
  unreadNotificationsCount,
  isOnline,
  language,
  onLanguageChange,
  onNavigateSection,
  onLogoutClick,
  t,
  children,
}: CitizenPortalShellProps) {
  const nav = t.citizenPortal.nav;

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop sidebar */}
      <aside
        aria-label="Citizen navigation"
        className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[252px] lg:shrink-0 lg:flex-col border-r border-forest bg-forest-dark text-ink-white"
      >
        <div className="flex h-16 items-center gap-3 border-b border-sage/20 px-5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-sage-pale text-forest-dark">
            <Droplet className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-base font-bold tracking-tight text-ink-white leading-tight truncate">
              {t.brandName}
            </span>
            <span className="block text-[11px] font-medium text-sage leading-tight mt-0.5 truncate">
              {t.roles.CITIZEN.shortLabel}
            </span>
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {DESKTOP_NAV.map(({ id, Icon }) => {
              const isActive = activeSection === id;
              const badgeCount =
                id === 'notifications' && unreadNotificationsCount > 0
                  ? unreadNotificationsCount
                  : 0;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onNavigateSection(id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex min-h-[46px] w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-water ${
                      isActive
                        ? 'bg-forest text-ink-white border border-sage/30'
                        : 'text-sage-pale/85 border border-transparent hover:bg-forest/70 hover:text-ink-white'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-water' : 'text-sage'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{nav[id]}</span>
                    </span>
                    {badgeCount > 0 ? (
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-water">
                        {badgeCount}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-sage/20 bg-forest/35 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-sage/25 bg-forest text-sage-pale">
              <User className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-white truncate leading-tight">
                {userName}
              </p>
              <p className="text-xs text-sage truncate leading-tight mt-0.5">
                {villageName || t.citizenPortal.dashboard.noVillage}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogoutClick}
            className="mt-3 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md border border-sage/25 px-3 py-2 text-xs font-medium text-sage-pale/90 transition-colors hover:bg-forest/70 hover:text-ink-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{nav.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact sticky top header (56px mobile, 64px desktop) */}
        <header className="sticky top-0 z-30 flex h-14 lg:h-16 shrink-0 items-center justify-between gap-2 border-b border-border-soft bg-surface px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sage-pale text-forest lg:hidden">
              <Droplet className="h-4 w-4" aria-hidden="true" />
            </span>
            <h1 className="font-display text-base sm:text-lg font-semibold tracking-tight text-forest-dark truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Mobile bell shortcut to /citizen/notifications */}
            <button
              type="button"
              onClick={() => onNavigateSection('notifications')}
              aria-label={nav.notifications}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-md border border-border-soft bg-canvas text-forest-dark hover:bg-sage-pale lg:hidden cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadNotificationsCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-error px-1 font-mono text-[10px] font-semibold text-ink-white tabular-nums">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              ) : null}
            </button>

            <div
              role="group"
              aria-label={t.header.languageLabel}
              className="inline-flex h-9 items-center rounded-md border border-border-soft bg-canvas p-0.5"
            >
              <button
                type="button"
                onClick={() => onLanguageChange('en')}
                aria-pressed={language === 'en'}
                className={`rounded px-2 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  language === 'en'
                    ? 'bg-forest text-ink-white'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onLanguageChange('te')}
                aria-pressed={language === 'te'}
                className={`rounded px-2 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  language === 'te'
                    ? 'bg-forest text-ink-white'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                తెలుగు
              </button>
            </div>
          </div>
        </header>

        {!isOnline ? (
          <div
            role="status"
            className="border-b border-warning/40 bg-warning/10 px-4 py-2 text-xs text-ink sm:px-6 lg:px-8"
          >
            <div className="mx-auto flex max-w-[1100px] items-center gap-2">
              <WifiOff className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <span>{t.citizenPortal.report.offlineSavedBody}</span>
            </div>
          </div>
        ) : null}

        <main className="flex-1 pb-24 lg:pb-10">{children}</main>

        <footer className="hidden lg:block border-t border-border-soft bg-surface px-8 py-4">
          <div className="mx-auto flex max-w-[1100px] items-center justify-between text-xs text-ink-muted">
            <span>
              {t.brandName} · {t.roles.CITIZEN.label}
            </span>
            <span>{villageName || t.citizenPortal.dashboard.noVillage}</span>
          </div>
        </footer>
      </div>

      {/* Mobile bottom tab bar (64px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 items-center border-t border-border-soft bg-surface lg:hidden"
      >
        {MOBILE_NAV.map(({ id, Icon }) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigateSection(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-1 px-1 transition-colors cursor-pointer ${
                isActive ? 'text-forest' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span
                className={`text-[10px] leading-none truncate max-w-full ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {nav[id]}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
