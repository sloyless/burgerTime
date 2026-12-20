import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { photoUrl } from 'test-utils/burger';
import { MAX_BURGER_PHOTO_UPLOAD_BYTES } from 'utils/burgerPhotoUpload';

import BurgerPhotoField from './BurgerPhotoField';

const onImageFile = vi.fn();
const photo = new File(['x'], 'burger.jpg', { type: 'image/jpeg' });

const field = (props: { imageUrl?: string; isUploading?: boolean } = {}) => (
  <BurgerPhotoField
    alt="My burger"
    isUploading={false}
    onImageFile={onImageFile}
    {...props}
  />
);
const choose = (file: File) =>
  fireEvent.change(screen.getByLabelText('Burger photo'), {
    target: { files: [file] },
  });

beforeEach(() => {
  // jsdom has no blob addresses.
  let count = 0;
  URL.createObjectURL = vi.fn(() => `blob:${++count}`);
  URL.revokeObjectURL = vi.fn();
});

test('asks for a photo, then shows the chosen one while it uploads', async () => {
  onImageFile.mockResolvedValue(undefined);
  const { rerender } = render(field());
  expect(screen.getByText(/Drag a photo here/)).toBeInTheDocument();
  expect(screen.getByText(/up to 100 MB/)).toBeInTheDocument();

  choose(photo);
  expect(await screen.findByRole('img', { name: 'My burger' })).toHaveAttribute(
    'src',
    'blob:1'
  );
  expect(onImageFile).toHaveBeenCalledWith(photo);

  rerender(field({ isUploading: true }));
  expect(screen.getByText('Uploading photo…')).toBeInTheDocument();
});

test('shows the uploaded photo and frees the preview', async () => {
  onImageFile.mockResolvedValue(undefined);
  const { rerender } = render(field());
  choose(photo);
  await screen.findByRole('img');
  rerender(field({ imageUrl: photoUrl('new.jpg') }));
  expect(
    decodeURIComponent(screen.getByRole('img').getAttribute('src') ?? '')
  ).toContain('new.jpg');
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
});

describe('refuses', () => {
  test('files that are not photos', async () => {
    render(field());
    choose(new File(['x'], 'notes.txt', { type: 'text/plain' }));
    expect(await screen.findByText(/File type must be/)).toBeInTheDocument();
    expect(onImageFile).not.toHaveBeenCalled();
  });

  test('photos over the size limit', async () => {
    const huge = new File(['x'], 'huge.jpg', { type: 'image/jpeg' });
    Object.defineProperty(huge, 'size', {
      value: MAX_BURGER_PHOTO_UPLOAD_BYTES + 1,
    });
    render(field());
    choose(huge);
    expect(await screen.findByText(/larger than/)).toBeInTheDocument();
    expect(onImageFile).not.toHaveBeenCalled();
  });
});

describe('when the upload fails', () => {
  beforeEach(async () => {
    onImageFile.mockRejectedValueOnce(new Error('offline'));
    render(field());
    choose(photo);
    await screen.findByRole('alert');
  });

  test('the same photo can be sent again', async () => {
    onImageFile.mockResolvedValueOnce(undefined);
    await userEvent.click(screen.getByRole('button', { name: 'Retry upload' }));
    expect(onImageFile).toHaveBeenCalledTimes(2);
    expect(onImageFile).toHaveBeenLastCalledWith(photo);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('another photo can be chosen', async () => {
    await userEvent.click(
      screen.getByRole('button', { name: 'Choose a different photo' })
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText(/Drag a photo here/)).toBeInTheDocument();
  });
});
