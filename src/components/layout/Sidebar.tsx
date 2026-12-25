import { Droplet, LogOut, Settings, User, X } from 'lucide-react';
import { NAV_ICONS, NAV_ITEMS } from '../../config/navigation';
import type { TranslationDictionary } from '../../config/translations';
import type { NavId } from '../../types/app';

export interface SidebarProps {
  activeNav: NavId;
  allowedNavIds?: NavId[];
  navLabelOverrides?: Partial<Record<NavId, string>>;
  userName?: string;
  userRoleLabel?: string;
  canAccessSettings?: boolean;
  onSelectNav: (nav: NavId) => void;
  onLogoutClick: () => void;
  isOpen: boolean;
  onClose: () => void;
  t: TranslationDictionary;
}

const GROUP_ORDER: Array<'operations' | 'field' | 'administration'> = [
  'operations',
  'field',
  'administration',
];

export function Sidebar({
  activeNav,
  allowedNavIds,
  navLabelOverrides,
  userName,
  userRoleLabel,
  canAccessSettings = true,
  onSelectNav,
  onLogoutClick,
  isOpen,
  onClose,
  t,
}: SidebarProps) {
  const handleSelect = (id: NavId) => {
    onSelectNav(id);
    onClose();
  };

  const visibleItems = allowedNavIds
    ? NAV_ITEMS.filter((item) => allowedNavIds.includes(item.id))
    : NAV_ITEMS;

  const getLabel = (id: NavId) => navLabelOverrides?.[id] ?? t.nav[id].label;

  return (
    <>
      {/* Mobile / tablet backdrop */}
      {isOpen ? (
        <div
          className="fixed inset-0 z-40 bg-forest-dark/45 transition-opacity lg:hidden"
          aria-hidden="true"
          onClick={onClose}
        />
      ) : null}

      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] shrink-0 flex-col border-r border-forest bg-forest-dark text-ink-white transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between border-b border-sage/20 px-5">
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-water rounded-md cursor-pointer"
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-sage-pale text-forest-dark">
              <Droplet className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-base font-bold tracking-tight text-ink-white leading-tight truncate">
                {t.brandName}
              </span>
              <span className="block text-[11px] font-medium text-sage leading-tight mt-0.5 truncate">
                {t.brandSubtitle}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.header.closeMenu}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-sage hover:bg-forest hover:text-ink-white lg:hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-water"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {GROUP_ORDER.map((groupKey) => {
            const items = visibleItems.filter((item) => item.group === groupKey);
            if (items.length === 0) return null;

            const hasPriorGroup =
              GROUP_ORDER.slice(0, GROUP_ORDER.indexOf(groupKey)).some(
                (prevKey) => visibleItems.some((i) => i.group === prevKey)
              );

            return (
              <div
                key={groupKey}
                className={hasPriorGroup ? 'mt-5 pt-4 border-t border-sage/20' : ''}
              >
                <p className="px-3 mb-2 text-[11px] font-medium text-sage">
                  {t.groups[groupKey]}
                </p>
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = NAV_ICONS[item.id];
                    const isActive = activeNav === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleSelect(item.id)}
                          aria-current={isActive ? 'page' : undefined}
                          className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-water ${
                            isActive
                              ? 'bg-forest text-ink-white border border-sage/30'
                              : 'text-sage-pale/85 border border-transparent hover:bg-forest/70 hover:text-ink-white'
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-water' : 'text-sage'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">{getLabel(item.id)}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Bottom user footer */}
        <div className="border-t border-sage/20 bg-forest/35 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-sage/25 bg-forest text-sage-pale">
              <User className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-white truncate leading-tight">
                {userName ?? t.user.name}
              </p>
              <p className="text-xs text-sage truncate leading-tight mt-0.5">
                {userRoleLabel ?? t.user.role}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-1 border-t border-sage/20 pt-2.5">
            {canAccessSettings ? (
              <button
                type="button"
                onClick={() => handleSelect('settings')}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-water ${
                  activeNav === 'settings'
                    ? 'bg-forest text-ink-white border border-sage/30'
                    : 'text-sage-pale/85 border border-transparent hover:bg-forest/70 hover:text-ink-white'
                }`}
                title={t.user.settings}
              >
                <Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.user.settings}</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogoutClick();
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1.5 text-xs font-medium text-sage-pale/85 transition-colors duration-150 hover:bg-forest/70 hover:text-ink-white cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-water"
              title={t.user.logout}
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.user.logout}</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
