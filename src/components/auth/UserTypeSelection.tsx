import {
  ArrowRight,
  HardHat,
  Home,
  Landmark,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { UserRole } from '../../types/auth';
import { Button } from '../ui/Button';

export const USER_TYPE_ICONS: Record<UserRole, LucideIcon> = {
  ADMINISTRATOR: Landmark,
  FIELD_WORKER: HardHat,
  VILLAGE_VOLUNTEER: Users,
  CITIZEN: Home,
};

const ORDERED_ROLES: UserRole[] = [
  'ADMINISTRATOR',
  'FIELD_WORKER',
  'VILLAGE_VOLUNTEER',
  'CITIZEN',
];

export interface UserTypeSelectionProps {
  onSelectRole: (role: UserRole) => void;
  t: TranslationDictionary;
}

export function UserTypeSelection({
  onSelectRole,
  t,
}: UserTypeSelectionProps) {
  return (
    <div className="w-full max-w-4xl">
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold tracking-tight text-forest-dark sm:text-4xl">
          {t.login.selectionHeading}
        </h1>
        <p className="mt-2.5 text-sm text-ink-secondary sm:text-base">
          {t.login.selectionSubtitle}
        </p>
        <p className="mt-1 text-xs font-medium text-ink-muted">
          {t.login.supportingText} · {t.login.panchayatShort}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {ORDERED_ROLES.map((role) => {
          const Icon = USER_TYPE_ICONS[role];
          const card = t.login.selectionCards[role];

          return (
            <article
              key={role}
              className="group flex flex-col justify-between rounded-lg border border-border-soft bg-surface p-6 shadow-sm transition-colors duration-150 hover:border-sage sm:p-7"
            >
              <div>
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-sage-pale text-forest-dark transition-colors duration-150 group-hover:bg-forest group-hover:text-ink-white">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>

                <h2 className="mt-5 font-display text-lg font-semibold text-forest-dark">
                  {card.title}
                </h2>
                <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
                  {card.description}
                </p>
              </div>

              <div className="mt-6">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={() => onSelectRole(role)}
                  className="w-full justify-between"
                  rightIcon={
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  }
                >
                  <span>{card.cta}</span>
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
