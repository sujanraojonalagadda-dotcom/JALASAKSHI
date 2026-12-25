import { ArrowRight } from 'lucide-react';
import { NAV_ICONS } from '../../config/navigation';
import type { TranslationDictionary } from '../../config/translations';
import type { NavId } from '../../types/app';

export interface QuickActionsCardProps {
  onSelectNav: (nav: NavId) => void;
  t: TranslationDictionary;
}

export function QuickActionsCard({ onSelectNav, t }: QuickActionsCardProps) {
  const copy = t.adminDashboard.quickActions;

  const actions: Array<{ navId: NavId; label: string }> = [
    { navId: 'complaints', label: copy.viewAllComplaints },
    { navId: 'verification', label: copy.verifyComplaints },
    { navId: 'workers', label: copy.manageWorkers },
    { navId: 'volunteers', label: copy.manageVolunteers },
    { navId: 'water-schedule', label: copy.manageWaterSupply },
    { navId: 'reports', label: copy.viewReports },
  ];

  return (
    <section
      className="flex h-full flex-col rounded-lg border border-border-soft bg-surface"
      aria-labelledby="quick-actions-heading"
    >
      <div className="border-b border-border-soft px-6 py-4">
        <h3
          id="quick-actions-heading"
          className="font-display text-base font-semibold text-forest-dark"
        >
          {copy.title}
        </h3>
        <p className="mt-0.5 text-xs text-ink-muted">{copy.subtitle}</p>
      </div>

      <ul className="flex-1 divide-y divide-border-soft">
        {actions.map((action) => {
          const Icon = NAV_ICONS[action.navId];
          return (
            <li key={action.navId}>
              <button
                type="button"
                onClick={() => onSelectNav(action.navId)}
                className="group flex w-full items-center justify-between gap-3 px-6 py-3 text-left transition-colors duration-150 hover:bg-sage-pale/70 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-forest"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sage-pale text-forest">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium text-ink truncate">
                    {action.label}
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-forest"
                  aria-hidden="true"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
