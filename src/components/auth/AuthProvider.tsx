import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authService } from '../../services/authService';
import {
  supabaseService,
  type ConnectionStatus,
} from '../../services/supabaseService';
import type {
  AuthCredentials,
  AuthResult,
  UserSession,
} from '../../types/auth';

export type AuthConnectionState = 'checking' | ConnectionStatus;

export interface AuthContextValue {
  session: UserSession | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isLoading: boolean;
  isAuthConfigured: boolean;
  authMode: 'supabase';
  connectionStatus: AuthConnectionState;
  recheckConnection: () => Promise<void>;
  signIn: (credentials: AuthCredentials) => Promise<AuthResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<UserSession | null>(() =>
    authService.getSession()
  );
  const [isInitializing, setIsInitializing] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] =
    useState<AuthConnectionState>('checking');

  const recheckConnection = useCallback(async () => {
    setConnectionStatus('checking');
    const result = await supabaseService.verifyConnection();
    setConnectionStatus(result.status);
  }, []);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const check = await supabaseService.verifyConnection();
        if (active) {
          setConnectionStatus(check.status);
        }

        if (authService.isConfigured) {
          const restored = await authService.restoreSession();
          if (active) {
            setSession(restored);
          }
        } else if (active) {
          setSession(null);
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    };

    void bootstrap();

    const unsubscribe = authService.onAuthStateChange((nextSession) => {
      if (active) {
        setSession(nextSession);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(
    async (credentials: AuthCredentials): Promise<AuthResult> => {
      setIsLoading(true);
      try {
        const result = await authService.signIn(credentials);
        if (result.ok && result.session) {
          setSession(result.session);
        }
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    setIsLoading(true);
    try {
      await authService.signOut();
      setSession(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAuthenticated: session !== null,
      isInitializing,
      isLoading,
      isAuthConfigured: authService.isConfigured,
      authMode: authService.mode,
      connectionStatus,
      recheckConnection,
      signIn,
      signOut,
    }),
    [
      session,
      isInitializing,
      isLoading,
      connectionStatus,
      recheckConnection,
      signIn,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
