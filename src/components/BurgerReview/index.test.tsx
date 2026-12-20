import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';

import BurgerReview from 'components/BurgerReview';
import { ADMINUID } from 'functions';
import { makeBurger } from 'test-utils/burger';
import { renderWithApp } from 'test-utils/renderWithApp';
import type { Burger } from 'utils/types';
import type { ServerBurger } from 'utils/serverBurger';

type ControlProps = {
  burgerId: string;
  onEditingChange: (isEditing: boolean) => void;
  onLiveBurger: (burger: Burger) => void;
};

const mocks = vi.hoisted(() => ({ user: null as { uid: string } | null }));
vi.mock('context/AuthContext', () => ({
  useAuth: () => ({ login: vi.fn(), logout: vi.fn(), user: mocks.user }),
}));
vi.mock('next/router', () => ({
  useRouter: () => ({ asPath: '/burger/x', pathname: '/burger/[slug]' }),
}));
vi.mock('components/BurgerAdminControls', () => ({
  default: ({ burgerId, onEditingChange, onLiveBurger }: ControlProps) => (
    <>
      <button onClick={() => onEditingChange(true)}>Edit {burgerId}</button>
      <button onClick={() => onLiveBurger(makeBurger({ venue: 'Renamed' }))}>
        Update
      </button>
    </>
  ),
}));

async function renderReview() {
  renderWithApp(
    <BurgerReview slug="x" initialBurger={makeBurger() as ServerBurger} />
  );
  // Let the admin controls load, if they are going to.
  await act(() => vi.dynamicImportSettled());
}
const heading = () => screen.queryByRole('heading', { level: 1 });

beforeEach(() => {
  mocks.user = null;
});

test.each([null, { uid: 'someone' }])(
  'visitors (%o) see the review without admin controls',
  async (user) => {
    mocks.user = user;
    await renderReview();
    expect(heading()).toHaveTextContent('Corner Bistro');
    expect(screen.getByText('How scoring works')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Edit/ })).toBeNull();
  }
);

test('the admin sees live changes, and only the form while editing', async () => {
  mocks.user = { uid: ADMINUID };
  await renderReview();
  await userEvent.click(await screen.findByRole('button', { name: 'Update' }));
  expect(heading()).toHaveTextContent('Renamed');
  await userEvent.click(
    screen.getByRole('button', { name: 'Edit abcdefghij0123456789' })
  );
  expect(heading()).toBeNull();
});
