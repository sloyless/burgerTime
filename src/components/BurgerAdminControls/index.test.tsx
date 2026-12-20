import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import BurgerAdminControls from 'components/BurgerAdminControls';

type Snapshot = {
  data?: () => object;
  exists: () => boolean;
  id: string;
  metadata: { fromCache: boolean };
};

const mocks = vi.hoisted(() => ({
  onSnapshot: vi.fn(),
  router: { replace: vi.fn() },
  unsubscribe: vi.fn(),
}));
vi.mock('next/router', () => ({ useRouter: () => mocks.router }));
vi.mock('utils/firebase', () => ({ database: {} }));
vi.mock('firebase/firestore', () => ({
  doc: (_database: unknown, ...path: string[]) => path.join('/'),
  onSnapshot: mocks.onSnapshot,
}));
vi.mock('components/BurgerEditForm', () => ({
  default: (props: {
    initial: { venue: string };
    onCancel: () => void;
    onSaved: (slug: string) => void;
  }) => (
    <>
      <p>Editing {props.initial.venue}</p>
      <button onClick={props.onCancel}>Cancel</button>
      <button onClick={() => props.onSaved('old')}>Save</button>
      <button onClick={() => props.onSaved('new')}>Save renamed</button>
    </>
  ),
}));

const onLiveBurger = vi.fn();

function Controls() {
  const [isEditing, setIsEditing] = useState(false);
  return (
    <BurgerAdminControls
      burgerId="abc"
      isEditing={isEditing}
      onEditingChange={setIsEditing}
      onLiveBurger={onLiveBurger}
      slug="old"
    />
  );
}

const send = (snapshot: Snapshot) =>
  act(() => {
    mocks.onSnapshot.mock.calls[0][1](snapshot);
  });
const sendReview = (venue: string) =>
  send({
    data: () => ({ venue }),
    exists: () => true,
    id: 'abc',
    metadata: { fromCache: false },
  });
const sendMissing = (fromCache: boolean) =>
  send({ exists: () => false, id: 'abc', metadata: { fromCache } });
const button = (name: string) => screen.getByRole('button', { name });

beforeEach(() => {
  mocks.onSnapshot.mockReturnValue(mocks.unsubscribe);
  vi.stubGlobal('scrollTo', vi.fn());
});

test('editing waits for the latest version', () => {
  render(<Controls />);
  expect(mocks.onSnapshot.mock.calls[0][0]).toBe('burgers/abc');
  expect(button('Edit')).toBeDisabled();
  sendReview('A');
  expect(button('Edit')).toBeEnabled();
  expect(onLiveBurger).toHaveBeenCalledWith({ id: 'abc', venue: 'A' });
});

test('says why a review cannot be edited', () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  render(<Controls />);
  sendMissing(false);
  expect(screen.getByRole('status')).toHaveTextContent('has been deleted');
  sendMissing(true);
  expect(screen.getByRole('status')).toHaveTextContent("didn't load");
  sendReview('A');
  expect(screen.queryByRole('status')).toBeNull();
  act(() => {
    mocks.onSnapshot.mock.calls[0][2](new Error('denied'));
  });
  expect(screen.getByRole('status')).toHaveTextContent("didn't load");
  expect(button('Edit')).toBeDisabled();
});

describe('the edit form', () => {
  beforeEach(async () => {
    render(<Controls />);
    sendReview('A');
    await userEvent.click(button('Edit'));
  });

  test('is not changed by updates from elsewhere while open', () => {
    sendReview('B');
    expect(screen.getByText('Editing A')).toBeInTheDocument();
  });

  test('closes without moving when the address stays the same', async () => {
    await userEvent.click(button('Save'));
    expect(button('Edit')).toBeInTheDocument();
    expect(mocks.router.replace).not.toHaveBeenCalled();
  });

  test('goes to the new address when it changes', async () => {
    await userEvent.click(button('Save renamed'));
    expect(mocks.router.replace).toHaveBeenCalledWith('/burger/new');
  });

  test('closes when cancelled', async () => {
    await userEvent.click(button('Cancel'));
    expect(button('Edit')).toBeEnabled();
  });
});

test('stops listening when the page goes away', () => {
  render(<Controls />).unmount();
  expect(mocks.unsubscribe).toHaveBeenCalledOnce();
});
