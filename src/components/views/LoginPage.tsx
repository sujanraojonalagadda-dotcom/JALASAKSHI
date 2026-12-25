import { ArrowLeft, Droplet, Globe } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import type { Language } from '../../types/app';
import type { UserRole, UserSession } from '../../types/auth';
import { LoginForm } from '../auth/LoginForm';
import { SupabaseStatusBadge } from '../auth/SupabaseStatusBadge';
import {
  USER_TYPE_ICONS,
  UserTypeSelection,
} from '../auth/UserTypeSelection';

export interface LoginPageProps {
  selectedRole: UserRole | null;
  onSelectRole: (role: UserRole) => void;
  onBackToSelection: () => void;
  language: Language;
  onLanguageChange: (language: Language) => void;
  onLoginSuccess: (session: UserSession) => void;
  t: TranslationDictionary;
}

export function LoginPage({
  selectedRole,
  onSelectRole,
  onBackToSelection,
  language,
  onLanguageChange,
  onLoginSuccess,
  t,
}: LoginPageProps) {
  const SelectedRoleIcon = selectedRole ? USER_TYPE_ICONS[selectedRole] : null;
  const selectedRoleCard = selectedRole
    ? t.login.selectionCards[selectedRole]
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Top bar with JALASAKHI brand logo + Telugu / English language switch */}
      <header className="flex h-16 items-center justify-between gap-4 border-b border-border-soft bg-surface px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBackToSelection}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest rounded-md cursor-pointer"
        >
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-sage-pale text-forest-dark">
            <Droplet className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-base font-bold tracking-tight text-forest-dark whitespace-nowrap">
            {t.brandName}
          </span>
        </button>

        <div
          role="group"
          aria-label={t.header.languageLabel}
          className="inline-flex h-9 items-center rounded-md border border-border-soft bg-canvas p-0.5"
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
            className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
              language === 'te'
                ? 'bg-forest text-ink-white'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            తెలుగు
          </button>
        </div>
      </header>

      {/* Step 1: User Type Selection OR Step 2: Role-filtered Login Form */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        {!selectedRole || !SelectedRoleIcon || !selectedRoleCard ? (
          <UserTypeSelection onSelectRole={onSelectRole} t={t} />
        ) : (
          <section
            aria-labelledby="jalasakhi-login-heading"
            className="w-full max-w-[440px] rounded-lg border border-border-soft bg-surface p-6 shadow-sm sm:p-8"
          >
            <button
              type="button"
              onClick={onBackToSelection}
              className="inline-flex items-center gap-1.5 rounded text-xs font-medium text-ink-secondary transition-colors duration-150 hover:text-forest-dark cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.login.backToSelection}</span>
            </button>

            {/* Selected role banner */}
            <div className="mt-5 flex items-center gap-3.5 rounded-md border border-border-soft bg-sage-pale px-4 py-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface text-forest-dark border border-border-soft">
                <SelectedRoleIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-ink-secondary">
                  {t.login.signingInAs}
                </p>
                <p className="font-display text-sm font-semibold text-forest-dark truncate">
                  {selectedRoleCard.title}
                </p>
              </div>
            </div>

            <div className="mt-6 mb-5">
              <h1
                id="jalasakhi-login-heading"
                className="font-display text-xl font-bold tracking-tight text-ink"
              >
                {t.login.formTitle}
              </h1>
              <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                {selectedRoleCard.description}
              </p>
            </div>

            <LoginForm
              selectedRole={selectedRole}
              onSuccess={onLoginSuccess}
              t={t}
            />
          </section>
        )}
      </main>

      <footer className="border-t border-border-soft bg-surface px-4 py-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-2 text-xs text-ink-muted sm:flex-row">
          <span>
            {t.brandName} · {t.panchayatName}
          </span>
          <SupabaseStatusBadge t={t} />
        </div>
      </footer>
    </div>
  );
}
