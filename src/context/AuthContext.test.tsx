import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { AuthProvider, useAuth } from 'context/AuthContext';
import { markAuthRedirectPending } from 'utils/authRedirectPending';

type Listener = (user: { displayName: string } | null) => void;

const mocks = vi.hoisted(() => ({
  getRedirectResult: vi.fn(),
  onAuthStateChanged: vi.fn(),
  signInWithGoogle: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('utils/firebaseAuth', () => ({ auth: 'auth' }));
vi.mock('utils/googleSignIn', () => ({
  signInWithGoogle: mocks.signInWithGoogle,
}));
vi.mock('firebase/auth', () => ({
  browserPopupRedirectResolver: 'resolver',
  getRedirectResult: mocks.getRedirectResult,
  onAuthStateChanged: mocks.onAuthStateChanged,
  signOut: mocks.signOut,
}));

function Status() {
  const { loading, login, logout, user } = useAuth();
  return (
    <>
      <p>{loading ? 'loading' : (user?.displayName ?? 'signed out')}</p>
      <button onClick={() => void login()}>login</button>
      <button onClick={() => void logout()}>logout</button>
    </>
  );
}

const renderStatus = () =>
  render(
    <AuthProvider>
      <Status />
    </AuthProvider>
  );

/** What Firebase reports once it has checked for a saved sign-in. */
function firebaseReports(user: Parameters<Listener>[0]) {
  const unsubscribe = vi.fn();
  mocks.onAuthStateChanged.mockImplementation(
    (_auth: unknown, listener: Listener) => {
      listener(user);
      return unsubscribe;
    }
  );
  return unsubscribe;
}

beforeEach(() => {
  sessionStorage.clear();
  vi.stubGlobal('requestIdleCallback', (callback: () => void) => {
    callback();
    return 1;
  });
  vi.stubGlobal('cancelIdleCallback', () => undefined);
});

describe('signing in state', () => {
  test('is loading until Firebase answers', async () => {
    firebaseReports({ displayName: 'Sam' });
    renderStatus();
    expect(screen.getByText('loading')).toBeInTheDocument();
    expect(await screen.findByText('Sam')).toBeInTheDocument();
  });

  test('can be signed out', async () => {
    firebaseReports(null);
    renderStatus();
    expect(await screen.findByText('signed out')).toBeInTheDocument();
    expect(mocks.getRedirectResult).not.toHaveBeenCalled();
  });

  test('stops loading if Firebase reports an error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mocks.onAuthStateChanged.mockImplementation(
      (_auth: unknown, _next: unknown, fail: (error: Error) => void) => {
        fail(new Error('offline'));
      }
    );
    renderStatus();
    expect(await screen.findByText('signed out')).toBeInTheDocument();
  });

  test('stops loading after 12 seconds without an answer', () => {
    vi.useFakeTimers();
    try {
      renderStatus();
      act(() => {
        vi.advanceTimersByTime(11_999);
      });
      expect(screen.getByText('loading')).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.getByText('signed out')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  test('is finished off after returning from Google', async () => {
    markAuthRedirectPending();
    mocks.getRedirectResult.mockResolvedValue({
      user: { displayName: 'Sam' },
    });
    renderStatus();
    await waitFor(() => expect(mocks.onAuthStateChanged).toHaveBeenCalled());
    expect(mocks.getRedirectResult).toHaveBeenCalledWith('auth', 'resolver');
  });

  test('still works when returning from Google fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    markAuthRedirectPending();
    mocks.getRedirectResult.mockRejectedValue(new Error('failed'));
    firebaseReports(null);
    renderStatus();
    expect(await screen.findByText('signed out')).toBeInTheDocument();
  });
});

test('waits for the page to be idle before loading Firebase', () => {
  const idle = vi.fn();
  vi.stubGlobal('requestIdleCallback', idle);
  renderStatus();
  expect(idle).toHaveBeenCalledOnce();
  expect(mocks.onAuthStateChanged).not.toHaveBeenCalled();
});

test('login uses Google sign-in', async () => {
  renderStatus();
  await userEvent.click(screen.getByText('login'));
  await waitFor(() => expect(mocks.signInWithGoogle).toHaveBeenCalledOnce());
});

test('logout signs out right away', async () => {
  firebaseReports({ displayName: 'Sam' });
  renderStatus();
  await screen.findByText('Sam');
  await userEvent.click(screen.getByText('logout'));
  expect(screen.getByText('signed out')).toBeInTheDocument();
  await waitFor(() => expect(mocks.signOut).toHaveBeenCalledWith('auth'));
});

test('stops listening when the page goes away', async () => {
  const unsubscribe = firebaseReports(null);
  const { unmount } = renderStatus();
  await screen.findByText('signed out');
  unmount();
  expect(unsubscribe).toHaveBeenCalledOnce();
});

test('useAuth explains when the provider is missing', () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  expect(() => render(<Status />)).toThrow('within an AuthProvider');
});
