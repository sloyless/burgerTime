import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { User, UserCredential } from 'firebase/auth';

import { consumeAuthRedirectPending } from 'utils/authRedirectPending';

const AUTH_INIT_TIMEOUT_MS = 12_000;

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: () => Promise<UserCredential | void>;
  logout: () => Promise<void>;
};

/** Lets the page render and hydrate before the auth SDK downloads. */
function runWhenIdle(callback: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(callback, { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(callback, 200);
  return () => window.clearTimeout(id);
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Avoid top-level `utils/firebaseAuth` imports — they pull the client SDK into every page.
 */
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const finishLoading = () => {
      if (!cancelled) setLoading(false);
    };

    const timeoutId = window.setTimeout(finishLoading, AUTH_INIT_TIMEOUT_MS);

    const startAuth = async () => {
      const [{ auth }, firebaseAuth] = await Promise.all([
        import('utils/firebaseAuth'),
        import('firebase/auth'),
      ]);
      if (cancelled) return;

      if (consumeAuthRedirectPending()) {
        try {
          const redirectResult = await firebaseAuth.getRedirectResult(
            auth,
            firebaseAuth.browserPopupRedirectResolver
          );
          if (redirectResult?.user && !cancelled) {
            setUser(redirectResult.user);
          }
        } catch (error) {
          console.error('Firebase redirect sign-in failed:', error);
        }
        if (cancelled) return;
      }

      unsubscribe = firebaseAuth.onAuthStateChanged(
        auth,
        (userImp) => {
          setUser(userImp);
          finishLoading();
        },
        (error) => {
          console.error('Firebase auth state error:', error);
          finishLoading();
        }
      );
    };

    const cancelIdle = runWhenIdle(() => {
      startAuth().catch((error) => {
        console.error('Firebase auth failed to load:', error);
        finishLoading();
      });
    });

    return () => {
      cancelled = true;
      cancelIdle();
      window.clearTimeout(timeoutId);
      unsubscribe?.();
    };
  }, []);

  const login = useCallback(async () => {
    const { signInWithGoogle } = await import('utils/googleSignIn');
    return signInWithGoogle();
  }, []);

  const logout = useCallback(async () => {
    setUser(null);
    const [{ auth }, { signOut }] = await Promise.all([
      import('utils/firebaseAuth'),
      import('firebase/auth'),
    ]);
    await signOut(auth);
  }, []);

  const value = useMemo(
    () => ({ loading, user, login, logout }),
    [loading, user, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);

  if (context === null) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
