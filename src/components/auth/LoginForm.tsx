import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Eye,
  EyeOff,
  Info,
  Loader2,
  LockKeyhole,
  Mail,
} from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import { isValidIdentifier } from '../../services/authService';
import type { UserRole, UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { useAuth } from './AuthProvider';

export interface LoginFormProps {
  selectedRole: UserRole;
  onSuccess: (session: UserSession) => void;
  t: TranslationDictionary;
}

export function LoginForm({ selectedRole, onSuccess, t }: LoginFormProps) {
  const { signIn, isLoading, isAuthConfigured, connectionStatus } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [identifierError, setIdentifierError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);

  const showConfigBanner =
    !isAuthConfigured || connectionStatus === 'configuration_missing';

  const validate = (): boolean => {
    let valid = true;
    const trimmedId = identifier.trim();

    if (!trimmedId) {
      setIdentifierError(t.login.validationMissing);
      valid = false;
    } else if (!isValidIdentifier(trimmedId)) {
      setIdentifierError(t.login.validationInvalidIdentifier);
      valid = false;
    } else {
      setIdentifierError(null);
    }

    if (!password) {
      setPasswordError(t.login.validationMissing);
      valid = false;
    } else {
      setPasswordError(null);
    }

    return valid;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!isAuthConfigured) {
      setErrorMessage(t.login.configMissingBody);
      return;
    }

    if (!validate()) {
      return;
    }

    const result = await signIn({
      identifier: identifier.trim(),
      password,
      expectedRole: selectedRole,
    });

    if (result.ok && result.session) {
      onSuccess(result.session);
      return;
    }

    switch (result.errorCode) {
      case 'MISSING_FIELDS':
        setErrorMessage(t.login.validationMissing);
        break;
      case 'INVALID_IDENTIFIER':
        setErrorMessage(t.login.validationInvalidIdentifier);
        break;
      case 'INVALID_CREDENTIALS':
        setErrorMessage(t.login.errorInvalidCredentials);
        break;
      case 'EMAIL_NOT_CONFIRMED':
        setErrorMessage(t.login.errorEmailNotConfirmed);
        break;
      case 'ROLE_MISMATCH': {
        const actualLabel = result.actualRole
          ? t.roles[result.actualRole].label
          : '';
        const selectedLabel = t.roles[selectedRole].label;
        setErrorMessage(
          t.login.errorRoleMismatch
            .replace('{actualRole}', actualLabel)
            .replace('{selectedRole}', selectedLabel)
        );
        break;
      }
      case 'PROFILE_NOT_FOUND':
        setErrorMessage(t.login.errorProfileNotFound);
        break;
      case 'PERMISSION_DENIED':
        setErrorMessage(t.login.errorPermissionDenied);
        break;
      case 'ACCOUNT_INACTIVE':
        setErrorMessage(t.login.errorAccountInactive);
        break;
      case 'NETWORK_ERROR':
        setErrorMessage(t.login.errorNetwork);
        break;
      case 'AUTH_DISABLED':
        setErrorMessage(t.login.configMissingBody);
        break;
      default:
        setErrorMessage(t.login.errorUnknown);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Honest Supabase configuration notice when env vars are missing */}
      {showConfigBanner ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-md border border-warning/45 bg-warning/10 px-3.5 py-3 text-xs leading-relaxed"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-warning"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-ink">{t.login.configMissingTitle}</p>
            <p className="mt-0.5 text-ink-secondary">
              {t.login.configMissingBody}
            </p>
          </div>
        </div>
      ) : null}

      {/* Login error state */}
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-error/40 bg-error/10 px-3.5 py-3 text-xs text-error leading-relaxed"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-error"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {/* Email / Registered Mobile Number field */}
      <div>
        <label
          htmlFor="jalasakhi-login-identifier"
          className="block text-sm font-medium text-ink"
        >
          {t.login.userIdLabel}
        </label>
        <div className="relative mt-1.5">
          <span
            className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-ink-muted"
            aria-hidden="true"
          >
            <Mail className="h-4 w-4" />
          </span>
          <input
            id="jalasakhi-login-identifier"
            type="text"
            autoComplete="username"
            value={identifier}
            disabled={isLoading || !isAuthConfigured}
            aria-invalid={Boolean(identifierError)}
            aria-describedby={
              identifierError ? 'jalasakhi-identifier-error' : undefined
            }
            onChange={(e) => {
              setIdentifier(e.target.value);
              if (identifierError) setIdentifierError(null);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder={t.login.userIdPlaceholder}
            className={`w-full rounded-md border bg-surface py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-muted transition-colors duration-150 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest/30 disabled:bg-border-soft disabled:text-ink-muted ${
              identifierError
                ? 'border-error focus:border-error'
                : 'border-border-soft focus:border-forest'
            }`}
          />
        </div>
        {identifierError ? (
          <p
            id="jalasakhi-identifier-error"
            className="mt-1.5 text-xs text-error"
          >
            {identifierError}
          </p>
        ) : null}
      </div>

      {/* Password field */}
      <div>
        <label
          htmlFor="jalasakhi-login-password"
          className="block text-sm font-medium text-ink"
        >
          {t.login.passwordLabel}
        </label>
        <div className="relative mt-1.5">
          <span
            className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-ink-muted"
            aria-hidden="true"
          >
            <LockKeyhole className="h-4 w-4" />
          </span>
          <input
            id="jalasakhi-login-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            disabled={isLoading || !isAuthConfigured}
            aria-invalid={Boolean(passwordError)}
            aria-describedby={
              passwordError ? 'jalasakhi-password-error' : undefined
            }
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordError) setPasswordError(null);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder={t.login.passwordPlaceholder}
            className={`w-full rounded-md border bg-surface py-2.5 pl-10 pr-11 text-sm text-ink placeholder:text-ink-muted transition-colors duration-150 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest/30 disabled:bg-border-soft disabled:text-ink-muted ${
              passwordError
                ? 'border-error focus:border-error'
                : 'border-border-soft focus:border-forest'
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={isLoading || !isAuthConfigured}
            aria-label={
              showPassword ? t.login.hidePassword : t.login.showPassword
            }
            className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-secondary hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-forest rounded-r-md disabled:cursor-not-allowed disabled:text-ink-muted"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {passwordError ? (
          <p
            id="jalasakhi-password-error"
            className="mt-1.5 text-xs text-error"
          >
            {passwordError}
          </p>
        ) : null}
      </div>

      {/* Forgot Password trigger */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={() => setForgotPasswordOpen((prev) => !prev)}
          className="text-xs font-medium text-info hover:text-forest-dark hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest rounded"
        >
          {t.login.forgotPassword}
        </button>
      </div>

      {forgotPasswordOpen ? (
        <div className="flex items-start gap-2.5 rounded-md border border-water/60 bg-water/15 px-3.5 py-3">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-info"
            aria-hidden="true"
          />
          <div className="text-xs leading-relaxed">
            <p className="font-semibold text-ink">
              {t.login.forgotPasswordTitle}
            </p>
            <p className="mt-0.5 text-ink-secondary">
              {t.login.forgotPasswordBody}
            </p>
          </div>
        </div>
      ) : null}

      {/* Primary Login button */}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={isLoading || !isAuthConfigured}
        className="w-full"
        leftIcon={
          isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : undefined
        }
      >
        {isLoading ? t.login.signingIn : t.login.submitButton}
      </Button>
    </form>
  );
}
