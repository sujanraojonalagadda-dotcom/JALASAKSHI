import { useEffect, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from './AuthProvider';

export interface ProtectedRouteProps {
  onUnauthenticated: () => void;
  children: ReactNode;
}

export function ProtectedRoute({
  onUnauthenticated,
  children,
}: ProtectedRouteProps) {
  const { isAuthenticated, isInitializing } = useAuth();

  useEffect(() => {
    if (!isInitializing && !isAuthenticated) {
      onUnauthenticated();
    }
  }, [isInitializing, isAuthenticated, onUnauthenticated]);

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-ink-secondary">
        <div className="inline-flex items-center gap-2.5 text-sm font-medium">
          <Loader2
            className="h-4 w-4 animate-spin text-forest"
            aria-hidden="true"
          />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
