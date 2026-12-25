import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { NAV_ICONS, NAV_ITEMS } from '../../config/navigation';
import type { TranslationDictionary } from '../../config/translations';
import type { Language, NavId } from '../../types/app';
import { ROLE_DEFAULT_ROUTES, type UserRole } from '../../types/auth';
import { getNotificationTypeLabel } from '../../services/notificationService';
import { formatDateTime } from '../dashboard/dashboardFormatters';
import { useNotifications } from '../notifications/NotificationProvider';

export interface HeaderProps {
  activeNav: NavId;
  pageTitleOverride?: string;
  allowedNavIds?: NavId[];
  navLabelOverrides?: Partial<Record<NavId, string>>;
  userName?: string;
  userRoleLabel?: string;
  currentRole?: UserRole;
  canAccessSettings?: boolean;
  language: Language;
  onLanguageChange: (language: Language) => void;
  onSelectNav: (nav: NavId) => void;
  onNavigatePath?: (path: string) => void;
  onOpenSidebar: () => void;
  onLogoutClick: () => void;
  t: TranslationDictionary;
}

const ALL_ROLES: UserRole[] = [
  'ADMINISTRATOR',
  'FIELD_WORKER',
  'VILLAGE_VOLUNTEER',
  'CITIZEN',
];

export function Header({
  activeNav,
  pageTitleOverride,
  allowedNavIds,
  navLabelOverrides,
  userName,
  userRoleLabel,
  currentRole,
  canAccessSettings = true,
  language,
  onLanguageChange,
  onSelectNav,
  onNavigatePath,
  onOpenSidebar,
  onLogoutClick,
  t,
}: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const {
    notifications: liveNotifications,
    unreadCount: liveUnreadCount,
    isLoading: liveNotifLoading,
    error: liveNotifError,
    markRead: markNotifRead,
    markAllRead: markAllNotifRead,
  } = useNotifications();

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false);
        setProfileOpen(false);
        setSearchOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotificationsOpen(false);
        setProfileOpen(false);
        setSearchOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const availableItems = allowedNavIds
    ? NAV_ITEMS.filter((item) => allowedNavIds.includes(item.id))
    : NAV_ITEMS;

  const getLabel = (id: NavId) => navLabelOverrides?.[id] ?? t.nav[id].label;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchingModules = normalizedQuery
    ? availableItems.filter((item) => {
        const label = getLabel(item.id).toLowerCase();
        const desc = t.nav[item.id].description.toLowerCase();
        return label.includes(normalizedQuery) || desc.includes(normalizedQuery);
      })
    : availableItems;

  const handleToggleSearch = () => {
    setSearchOpen((prev) => !prev);
    setNotificationsOpen(false);
    setProfileOpen(false);
  };

  const handleToggleNotifications = () => {
    setNotificationsOpen((prev) => !prev);
    setProfileOpen(false);
    setSearchOpen(false);
  };

  const handleToggleProfile = () => {
    setProfileOpen((prev) => !prev);
    setNotificationsOpen(false);
    setSearchOpen(false);
  };

  const handlePickSearchResult = (id: NavId) => {
    onSelectNav(id);
    setSearchQuery('');
    setSearchOpen(false);
  };

  const currentPageTitle = pageTitleOverride ?? getLabel(activeNav);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border-soft bg-surface px-4 sm:px-6 lg:px-8"
    >
      {/* Left: Mobile menu button + Current page title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label={t.header.openMenu}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border-soft bg-surface text-ink hover:bg-sage-pale lg:hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <h1 className="font-display text-lg font-semibold tracking-tight text-forest-dark truncate sm:text-xl">
          {currentPageTitle}
        </h1>
      </div>

      {/* Right: Utility actions */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        {/* Search trigger & dropdown panel */}
        <div className="relative">
          <button
            type="button"
            onClick={handleToggleSearch}
            aria-label={searchOpen ? t.header.closeSearch : t.header.openSearch}
            aria-expanded={searchOpen}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-md border transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
              searchOpen
                ? 'border-forest bg-sage-pale text-forest'
                : 'border-transparent text-ink-secondary hover:bg-sage-pale hover:text-ink'
            }`}
          >
            {searchOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {searchOpen ? (
            <div className="fixed inset-x-4 top-[72px] z-50 rounded-lg border border-border-soft bg-surface p-3 shadow-sm sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80">
              <label className="sr-only" htmlFor="jalasakhi-module-search">
                {t.header.searchPlaceholder}
              </label>
              <div className="flex items-center gap-2 rounded-md border border-border-soft bg-surface px-3 py-2 focus-within:border-forest">
                <Search
                  className="h-4 w-4 shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  id="jalasakhi-module-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.header.searchPlaceholder}
                  className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={t.header.closeSearch}
                    className="text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div className="mt-2 max-h-64 overflow-y-auto">
                {matchingModules.length > 0 ? (
                  <ul className="space-y-0.5">
                    {matchingModules.map((item) => {
                      const Icon = NAV_ICONS[item.id];
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => handlePickSearchResult(item.id)}
                            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-ink-secondary hover:bg-sage-pale hover:text-ink cursor-pointer"
                          >
                            <Icon
                              className="h-4 w-4 shrink-0 text-forest"
                              aria-hidden="true"
                            />
                            <span className="truncate font-medium">
                              {getLabel(item.id)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="px-2.5 py-4 text-center text-xs text-ink-muted">
                    {t.header.searchNoResults}
                  </p>
                )}
              </div>
              {!normalizedQuery ? (
                <p className="mt-2 border-t border-border-soft px-2 pt-2 text-[11px] text-ink-muted">
                  {t.header.searchEmptyHint}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Telugu / English language selector */}
        <div
          role="group"
          aria-label={t.header.languageLabel}
          className="inline-flex h-10 items-center rounded-md border border-border-soft bg-canvas p-0.5"
        >
          <span
            className="hidden sm:inline-flex items-center pl-2 pr-1 text-ink-muted"
            aria-hidden="true"
          >
            <Globe className="h-3.5 w-3.5" />
          </span>
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            aria-pressed={language === 'en'}
            className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
              language === 'en'
                ? 'bg-forest text-ink-white border border-forest'
                : 'text-ink-secondary hover:text-ink border border-transparent'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('te')}
            aria-pressed={language === 'te'}
            className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
              language === 'te'
                ? 'bg-forest text-ink-white border border-forest'
                : 'text-ink-secondary hover:text-ink border border-transparent'
            }`}
          >
            తెలుగు
          </button>
        </div>

        {/* Notification bell */}
        <div className="relative">
          <button
            type="button"
            onClick={handleToggleNotifications}
            aria-label={t.header.notificationsLabel}
            aria-expanded={notificationsOpen}
            className={`relative inline-flex h-10 w-10 items-center justify-center rounded-md border transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
              notificationsOpen
                ? 'border-forest bg-sage-pale text-forest'
                : 'border-transparent text-ink-secondary hover:bg-sage-pale hover:text-ink'
            }`}
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {liveUnreadCount > 0 ? (
              <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-error px-1 font-mono text-[10px] font-semibold text-ink-white tabular-nums">
                {liveUnreadCount > 9 ? '9+' : liveUnreadCount}
              </span>
            ) : null}
          </button>

          {notificationsOpen ? (
            <div className="fixed inset-x-4 top-[72px] z-50 rounded-lg border border-border-soft bg-surface p-4 shadow-sm sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80">
              <div className="flex items-center justify-between border-b border-border-soft pb-2.5">
                <p className="text-sm font-semibold text-forest-dark">
                  {t.header.notificationsLabel}
                </p>
                <div className="flex items-center gap-2">
                  {liveUnreadCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => void markAllNotifRead()}
                      className="text-[11px] font-medium text-forest hover:underline cursor-pointer"
                    >
                      {language === 'te' ? 'అన్నీ చదవండి' : 'Mark all read'}
                    </button>
                  ) : null}
                  <span className="font-mono text-xs text-ink-muted tabular-nums">
                    {liveUnreadCount}
                  </span>
                </div>
              </div>

              {liveNotifLoading && liveNotifications.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-muted">
                  {language === 'te' ? 'లోడ్ అవుతోంది...' : 'Loading...'}
                </p>
              ) : liveNotifError ? (
                <p className="py-5 text-center text-xs text-error">{liveNotifError}</p>
              ) : liveNotifications.length === 0 ? (
                <div className="py-5 text-center">
                  <span className="mx-auto inline-flex h-9 w-9 items-center justify-center rounded-md bg-sage-pale text-forest">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-medium text-ink">
                    {t.header.notificationsEmptyTitle}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                    {t.header.notificationsEmptyBody}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border-soft max-h-72 overflow-y-auto">
                  {liveNotifications.slice(0, 5).map((item) => (
                    <li key={item.id} className="py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (!item.is_read) void markNotifRead(item.id);
                          setNotificationsOpen(false);
                          if (item.complaint_id && onNavigatePath && currentRole === 'ADMINISTRATOR') {
                            onNavigatePath(`/admin/complaints/${encodeURIComponent(item.complaint_id)}`);
                          } else {
                            onSelectNav('notifications');
                          }
                        }}
                        className="w-full text-left rounded px-1.5 py-1 hover:bg-sage-pale/45 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className="font-medium text-forest">
                            {getNotificationTypeLabel(item.notification_type, language)}
                          </span>
                          <span className="text-ink-muted tabular-nums">
                            {formatDateTime(item.created_at)}
                          </span>
                        </div>
                        <p className={`mt-0.5 text-xs truncate ${item.is_read ? 'text-ink-secondary' : 'font-semibold text-forest-dark'}`}>
                          {item.title}
                        </p>
                        <p className="text-[11px] text-ink-muted line-clamp-2">
                          {item.message}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(false);
                  onSelectNav('notifications');
                }}
                className="mt-2.5 flex min-h-[38px] w-full items-center justify-center rounded-md border border-border-soft bg-canvas text-xs font-medium text-forest-dark hover:bg-sage-pale cursor-pointer"
              >
                {language === 'te' ? 'అన్ని నోటిఫికేషన్‌లు చూడండి' : 'View all notifications'}
              </button>
            </div>
          ) : null}
        </div>

        {/* User profile menu */}
        <div className="relative pl-1 border-l border-border-soft">
          <button
            type="button"
            onClick={handleToggleProfile}
            aria-label={t.user.profileMenuLabel}
            aria-expanded={profileOpen}
            className={`inline-flex h-10 items-center gap-2 rounded-md border px-2 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
              profileOpen
                ? 'border-forest bg-sage-pale text-forest'
                : 'border-transparent text-ink hover:bg-sage-pale'
            }`}
          >
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-sage-pale text-forest-dark">
              <User className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="hidden md:block text-left">
              <span className="block text-xs font-semibold text-ink leading-tight whitespace-nowrap">
                {userName ?? t.user.name}
              </span>
              <span className="block text-[11px] text-ink-muted leading-tight whitespace-nowrap">
                {userRoleLabel ?? t.user.role}
              </span>
            </span>
            <ChevronDown
              className="hidden sm:block h-3.5 w-3.5 shrink-0 text-ink-muted"
              aria-hidden="true"
            />
          </button>

          {profileOpen ? (
            <div className="absolute right-0 top-12 z-50 w-64 rounded-lg border border-border-soft bg-surface p-2 shadow-sm">
              <div className="border-b border-border-soft px-3 py-2.5">
                <p className="text-sm font-semibold text-forest-dark">
                  {userName ?? t.user.name}
                </p>
                <p className="text-xs text-ink-secondary">
                  {userRoleLabel ?? t.user.role}
                </p>
                <p className="mt-1 text-[11px] text-ink-muted">
                  {t.panchayatName}
                </p>
              </div>

              {onNavigatePath && currentRole ? (
                <div className="border-b border-border-soft px-2 py-2">
                  <p className="px-1 pb-1.5 text-[11px] font-medium text-ink-muted flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-info" aria-hidden="true" />
                    <span>{t.roleDashboard.testRestrictedTitle}</span>
                  </p>
                  <div className="space-y-0.5">
                    {ALL_ROLES.filter((role) => role !== currentRole).map(
                      (role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            onNavigatePath(ROLE_DEFAULT_ROUTES[role]);
                          }}
                          className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs text-ink-secondary hover:bg-sage-pale hover:text-ink cursor-pointer"
                        >
                          <span>{t.roles[role].label}</span>
                          <span className="font-mono text-[10px] text-ink-muted">
                            {ROLE_DEFAULT_ROUTES[role]}
                          </span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              ) : null}

              <div className="pt-1.5 space-y-0.5">
                {canAccessSettings ? (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onSelectNav('settings');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-ink-secondary hover:bg-sage-pale hover:text-ink cursor-pointer"
                  >
                    <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.user.settings}</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogoutClick();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-ink-secondary hover:bg-sage-pale hover:text-ink cursor-pointer"
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.user.logout}</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
