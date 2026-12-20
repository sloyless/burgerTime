import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import NavBar from 'components/NavBar';
import { ADMINUID } from 'functions';
import { renderWithApp } from 'test-utils/renderWithApp';

type User = { displayName: string; photoURL: null; uid: string };

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  logout: vi.fn(),
  router: { asPath: '/about', pathname: '/about', push: vi.fn() },
  user: null as unknown,
}));
vi.mock('utils/googleSignIn', () => ({ signInWithGoogle: vi.fn() }));
vi.mock('next/router', () => ({ useRouter: () => mocks.router }));
vi.mock('context/AuthContext', () => ({
  useAuth: () => ({
    login: mocks.login,
    logout: mocks.logout,
    user: mocks.user,
  }),
}));

const signedIn = (uid: string): User => ({
  displayName: 'Sam',
  photoURL: null,
  uid,
});
const visit = (path: string) =>
  Object.assign(mocks.router, { asPath: path, pathname: path });

beforeEach(() => {
  mocks.user = null;
  visit('/about');
});

describe('links', () => {
  test('visitors see search and about', () => {
    renderWithApp(<NavBar />);
    expect(screen.getByTitle('Search')).toHaveAttribute('href', '/search');
    expect(screen.getByTitle('About')).toHaveClass('text-brand-700');
    expect(screen.getByTitle('Search')).not.toHaveClass('text-brand-700');
    expect(screen.queryByTitle('Add review')).toBeNull();
  });

  test('only the admin can add a review', () => {
    mocks.user = signedIn('someone');
    const { unmount } = renderWithApp(<NavBar />);
    expect(screen.queryByTitle('Add review')).toBeNull();
    unmount();

    mocks.user = signedIn(ADMINUID);
    renderWithApp(<NavBar />);
    expect(screen.getByTitle('Add review')).toHaveAttribute('href', '/add');
  });
});

describe('login', () => {
  const clickLogin = () =>
    userEvent.click(screen.getByRole('button', { name: /Login/ }));

  test('signs in without a message when the popup works', async () => {
    mocks.login.mockResolvedValue({ user: {} });
    renderWithApp(<NavBar />);
    await clickLogin();
    expect(mocks.login).toHaveBeenCalledOnce();
    expect(screen.queryByText(/Redirecting/)).toBeNull();
  });

  test('says so when it goes to Google instead', async () => {
    mocks.login.mockResolvedValue(undefined);
    renderWithApp(<NavBar />);
    await clickLogin();
    expect(
      await screen.findByText('Redirecting to Google…')
    ).toBeInTheDocument();
  });

  test('explains a failure and can be tried again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mocks.login.mockRejectedValue({ code: 'auth/popup-blocked' });
    renderWithApp(<NavBar />);
    await clickLogin();
    expect(await screen.findByText(/popup was blocked/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Login/ })).toBeEnabled();
  });

  test('cannot be started twice', async () => {
    mocks.login.mockReturnValue(new Promise(() => undefined));
    renderWithApp(<NavBar />);
    await clickLogin();
    expect(screen.getByRole('button', { name: /Login/ })).toBeDisabled();
  });
});

test('logging out returns to the home page', async () => {
  mocks.user = signedIn('someone');
  renderWithApp(<NavBar />);
  await userEvent.click(screen.getByRole('button', { name: 'Sam' }));
  await userEvent.click(await screen.findByText('Logout'));
  expect(mocks.logout).toHaveBeenCalledOnce();
  await waitFor(() => expect(mocks.router.push).toHaveBeenCalledWith('/'));
});

describe('site name', () => {
  const brand = () => screen.getByText(/Burger/).closest('a');

  test('is always shown away from the home page', () => {
    renderWithApp(<NavBar />);
    expect(brand()).not.toHaveAttribute('aria-hidden', 'true');
  });

  test('on the home page it appears after scrolling past the big logo', () => {
    let report: (inView: boolean) => void = () => undefined;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(private callback: (entries: object[]) => void) {}
        disconnect() {}
        observe(element: Element) {
          if (element.id !== 'home-hero') return;
          report = (isIntersecting) => this.callback([{ isIntersecting }]);
        }
        unobserve() {}
      }
    );
    visit('/');
    renderWithApp(
      <>
        <NavBar />
        <div id="home-hero" />
      </>
    );
    expect(brand()).toHaveAttribute('aria-hidden', 'true');
    expect(brand()).toHaveAttribute('tabindex', '-1');
    act(() => report(false));
    expect(brand()).toHaveAttribute('aria-hidden', 'false');
    expect(brand()).not.toHaveAttribute('tabindex');
  });
});
