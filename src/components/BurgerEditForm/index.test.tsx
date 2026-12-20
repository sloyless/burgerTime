import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';

import BurgerEditForm from 'components/BurgerEditForm';
import { makeBurger, photoUrl } from 'test-utils/burger';
import { renderWithApp } from 'test-utils/renderWithApp';
import { formItem, stars } from 'test-utils/ratings';

const mocks = vi.hoisted(() => ({
  allocateBurgerSlug: vi.fn(),
  deleteReplacedBurgerPhotoAfterSave: vi.fn(),
  updateBurger: vi.fn(),
  uploadBurgerPhotoReplacingPrevious: vi.fn(),
}));
vi.mock('utils/burgerSlug', () => ({
  allocateBurgerSlug: mocks.allocateBurgerSlug,
}));
vi.mock('libs/saveBurger', () => ({ updateBurger: mocks.updateBurger }));
vi.mock('libs/storage', () => ({
  deleteReplacedBurgerPhotoAfterSave: mocks.deleteReplacedBurgerPhotoAfterSave,
  uploadBurgerPhotoReplacingPrevious: mocks.uploadBurgerPhotoReplacingPrevious,
}));
vi.mock('firebase/firestore', () => ({
  Timestamp: { fromDate: (date: Date) => date.toISOString() },
}));

const burger = makeBurger();
const onCancel = vi.fn();
const onSaved = vi.fn();

const renderForm = () =>
  renderWithApp(
    <BurgerEditForm
      burgerId="abc"
      initial={burger}
      onCancel={onCancel}
      onSaved={onSaved}
    />
  );
const saveButton = () => screen.getByRole('button', { name: /Save changes/ });

beforeEach(() => {
  mocks.allocateBurgerSlug.mockResolvedValue('new-slug');
});

test('can only be saved after a real change', async () => {
  renderForm();
  const venue = screen.getByLabelText('Venue');
  expect(saveButton()).toBeDisabled();
  await userEvent.type(venue, '!');
  expect(saveButton()).toBeEnabled();
  await userEvent.type(venue, '{Backspace}');
  expect(saveButton()).toBeDisabled();
});

test('cannot be saved with something missing', async () => {
  renderForm();
  await userEvent.clear(screen.getByLabelText('Venue'));
  expect(saveButton()).toBeDisabled();
});

test('saves the changes with a new score and slug', async () => {
  renderForm();
  await userEvent.type(screen.getByLabelText('Venue'), ' II');
  await userEvent.click(stars(formItem('Meat'))[4]);
  await userEvent.click(saveButton());

  await waitFor(() => expect(onSaved).toHaveBeenCalledWith('new-slug'));
  expect(mocks.allocateBurgerSlug).toHaveBeenCalledWith(
    'Corner Bistro II',
    'Bistro Burger',
    '2026-01-02',
    'abc'
  );
  expect(mocks.updateBurger).toHaveBeenCalledWith(
    'abc',
    expect.objectContaining({
      bun: 4,
      image: burger.image,
      imageCard: burger.imageCard,
      meat: 5,
      slug: 'new-slug',
      timestamp: '2026-01-02T12:00:00.000Z',
      total: 83,
      venue: 'Corner Bistro II',
    })
  );
});

test('a new photo is saved before the old one is deleted', async () => {
  URL.createObjectURL = () => 'blob:1';
  URL.revokeObjectURL = () => undefined;
  const urls = {
    image: photoUrl('new.webp'),
    imageCard: photoUrl('new_card.webp'),
  };
  mocks.uploadBurgerPhotoReplacingPrevious.mockResolvedValue(urls);
  renderForm();
  await act(async () => {
    fireEvent.change(screen.getByLabelText('Burger photo'), {
      target: { files: [new File(['x'], 'b.jpg', { type: 'image/jpeg' })] },
    });
  });
  await waitFor(() => expect(saveButton()).toBeEnabled());
  await userEvent.click(saveButton());
  await waitFor(() => expect(onSaved).toHaveBeenCalled());

  expect(mocks.updateBurger).toHaveBeenCalledWith(
    'abc',
    expect.objectContaining(urls)
  );
  expect(mocks.deleteReplacedBurgerPhotoAfterSave).toHaveBeenCalledWith(
    burger.image,
    urls.image,
    burger.imageCard,
    urls.imageCard
  );
  expect(mocks.updateBurger.mock.invocationCallOrder[0]).toBeLessThan(
    mocks.deleteReplacedBurgerPhotoAfterSave.mock.invocationCallOrder[0]
  );
});

test('keeps the form open and the old photo when saving fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  mocks.updateBurger.mockRejectedValue(new Error('offline'));
  renderForm();
  await userEvent.type(screen.getByLabelText('Venue'), ' II');
  await userEvent.click(saveButton());
  expect(await screen.findByText(/Could not save changes/)).toBeInTheDocument();
  expect(screen.getByLabelText('Venue')).toHaveValue('Corner Bistro II');
  await waitFor(() => expect(saveButton()).toBeEnabled());
  expect(onSaved).not.toHaveBeenCalled();
  expect(mocks.deleteReplacedBurgerPhotoAfterSave).not.toHaveBeenCalled();
});

test('can be cancelled', async () => {
  renderForm();
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(onCancel).toHaveBeenCalledOnce();
  expect(mocks.updateBurger).not.toHaveBeenCalled();
});
