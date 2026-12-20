import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';

import ProtectedRoute from 'components/ProtectedRoute';
import { ADMINUID } from 'functions';

const mocks = vi.hoisted(() => ({
  auth: { loading: false, user: null as { uid: string } | null },
  router: { replace: vi.fn() },
}));
vi.mock('context/AuthContext', () => ({ useAuth: () => mocks.auth }));
vi.mock('next/router', () => ({ useRouter: () => mocks.router }));

function renderPage(requireAdmin?: boolean) {
  render(<ProtectedRoute requireAdmin={requireAdmin}>Secret</ProtectedRoute>);
}

beforeEach(() => {
  mocks.auth = { loading: false, user: null };
});

test('waits for the sign-in check before deciding', () => {
  mocks.auth.loading = true;
  renderPage();
  expect(screen.getByText('Checking sign-in…')).toBeInTheDocument();
  expect(screen.queryByText('Secret')).toBeNull();
  expect(mocks.router.replace).not.toHaveBeenCalled();
});

test('sends signed-out visitors home', () => {
  renderPage();
  expect(screen.queryByText('Secret')).toBeNull();
  expect(mocks.router.replace).toHaveBeenCalledWith('/');
});

test('admin pages send other users home', () => {
  mocks.auth.user = { uid: 'someone' };
  renderPage(true);
  expect(screen.queryByText('Secret')).toBeNull();
  expect(mocks.router.replace).toHaveBeenCalledWith('/');
});

test.each([
  ['a signed-in user', 'someone', false],
  ['the admin', ADMINUID, true],
])('shows the page to %s', (_name, uid, requireAdmin) => {
  mocks.auth.user = { uid };
  renderPage(requireAdmin);
  expect(screen.getByText('Secret')).toBeInTheDocument();
  expect(mocks.router.replace).not.toHaveBeenCalled();
});
