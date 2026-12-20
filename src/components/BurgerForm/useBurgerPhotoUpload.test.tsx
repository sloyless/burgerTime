import { act, renderHook } from '@testing-library/react';
import type { FormInstance } from 'antd';
import type { MessageInstance } from 'antd/es/message/interface';
import { beforeEach, expect, test, vi } from 'vitest';

import type { BurgerFormValues } from './types';
import { useBurgerPhotoUpload } from './useBurgerPhotoUpload';

const upload = vi.hoisted(() => vi.fn());
vi.mock('libs/storage', () => ({ uploadBurgerPhotoReplacingPrevious: upload }));

const file = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
const saved = {
  retainCommittedImageCard: 'saved-card',
  retainCommittedUrl: 'saved',
};
const showError = vi.fn();
let values: Partial<BurgerFormValues>;
const form = {
  getFieldValue: (name: keyof BurgerFormValues) => values[name],
  setFields: (fields: { name: keyof BurgerFormValues; value: unknown }[]) => {
    for (const { name, value } of fields) {
      Object.assign(values, { [name]: value });
    }
  },
} as unknown as FormInstance<BurgerFormValues>;

const renderUpload = (onUploaded?: () => void) =>
  renderHook(() =>
    useBurgerPhotoUpload({
      ...saved,
      form,
      message: { error: showError } as unknown as MessageInstance,
      onUploaded,
    })
  );

beforeEach(() => {
  values = {};
});

test('puts the uploaded photo in the form', async () => {
  let finish: (urls: object) => void = () => undefined;
  upload.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  const onUploaded = vi.fn();
  const { result } = renderUpload(onUploaded);

  let uploading: Promise<void> | undefined;
  act(() => {
    uploading = result.current.uploadImage(file);
  });
  expect(result.current.isUploading).toBe(true);

  await act(async () => {
    finish({ image: 'new', imageCard: 'new-card' });
    await uploading;
  });
  expect(values).toEqual({ image: 'new', imageCard: 'new-card' });
  expect(onUploaded).toHaveBeenCalledOnce();
  expect(result.current.isUploading).toBe(false);
});

test('says which photo is replaced and which one is still in use', async () => {
  upload.mockResolvedValue({ image: 'new', imageCard: 'new-card' });
  const { result } = renderUpload();
  await act(() => result.current.uploadImage(file));
  expect(upload).toHaveBeenLastCalledWith(file, 'saved', {
    ...saved,
    previousImageCard: 'saved-card',
  });
  // A second try replaces the first one, not the saved photo.
  await act(() => result.current.uploadImage(file));
  expect(upload).toHaveBeenLastCalledWith(file, 'new', {
    ...saved,
    previousImageCard: 'new-card',
  });
});

test('a failure is shown and leaves the form alone', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const error = new Error('offline');
  upload.mockRejectedValue(error);
  const { result } = renderUpload();
  await act(() => expect(result.current.uploadImage(file)).rejects.toBe(error));
  expect(showError).toHaveBeenCalledWith('Photo upload failed.', 5);
  expect(values).toEqual({});
  expect(result.current.isUploading).toBe(false);
});
