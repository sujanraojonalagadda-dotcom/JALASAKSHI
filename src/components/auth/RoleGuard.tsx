import type { ReactNode } from 'react';
import type { TranslationDictionary } from '../../config/translations';
import { hasRoleAccess } from '../../services/authService';
import type { UserRole } from '../../types/auth';
import { AccessDeniedScreen } from './AccessDeniedScreen';
import { useAuth } from './AuthProvider';

export interface RoleGuardProps {
  allowedRoles: UserRole[];
  attemptedPath: string;
  onRedirect: (targetPath: string) => void;
  t: TranslationDictionary;
  children: ReactNode;
}

export function RoleGuard({
  allowedRoles,
  attemptedPath,
  onRedirect,
  t,
  children,
}: RoleGuardProps) {
  const { session } = useAuth();

  if (!session) {
    return null;
  }

  if (!hasRoleAccess(session.role, allowedRoles)) {
    return (
      <AccessDeniedScreen
        currentRole={session.role}
        requiredRoles={allowedRoles}
        attemptedPath={attemptedPath}
        onRedirect={onRedirect}
        t={t}
      />
    );
  }

  return <>{children}</>;
}
