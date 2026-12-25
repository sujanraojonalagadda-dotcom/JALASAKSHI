import { LogOut, Mail, MapPin, Phone, User } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { ProfileRow, VillageRow } from '../../types/database';
import { Button } from '../ui/Button';

export interface CitizenProfileViewProps {
  profile: ProfileRow | null;
  village: VillageRow | null;
  fallbackName: string;
  fallbackEmail: string;
  onLogoutClick: () => void;
  t: TranslationDictionary;
}

export function CitizenProfileView({
  profile,
  village,
  fallbackName,
  fallbackEmail,
  onLogoutClick,
  t,
}: CitizenProfileViewProps) {
  const copy = t.citizenPortal.profile;

  return (
    <div className="mx-auto max-w-[700px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-forest-dark">
          {copy.title}
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">{copy.subtitle}</p>
      </div>

      <section className="rounded-lg border border-border-soft bg-surface p-5 sm:p-6 space-y-6">
        <div className="flex items-center gap-3.5 border-b border-border-soft pb-5">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-sage-pale text-forest">
            <User className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-xl font-bold text-forest-dark truncate">
              {profile?.full_name || fallbackName}
            </h3>
            <p className="text-xs text-ink-secondary">{t.roles.CITIZEN.label}</p>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.fullName}
            </dt>
            <dd className="mt-1 font-medium text-ink">
              {profile?.full_name || fallbackName}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.mobileNumber}
            </dt>
            <dd className="mt-1 inline-flex items-center gap-1.5 font-mono text-ink tabular-nums">
              <Phone className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              <span>{profile?.mobile_number || copy.notProvided}</span>
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.email}
            </dt>
            <dd className="mt-1 inline-flex items-center gap-1.5 text-ink break-all">
              <Mail className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span>{profile?.email || fallbackEmail || copy.notProvided}</span>
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-ink-muted">
              {copy.fields.village}
            </dt>
            <dd className="mt-1 inline-flex items-center gap-1.5 text-ink">
              <MapPin className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              <span>
                {village
                  ? `${village.village_name}, ${village.mandal}`
                  : copy.notProvided}
              </span>
            </dd>
          </div>
        </dl>

        <p className="rounded-md border border-border-soft bg-canvas p-3.5 text-xs text-ink-secondary leading-relaxed">
          {copy.readOnlyNote}
        </p>

        <Button
          variant="danger"
          size="lg"
          onClick={onLogoutClick}
          className="w-full min-h-[48px]"
          leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
        >
          {copy.signOut}
        </Button>
      </section>
    </div>
  );
}
