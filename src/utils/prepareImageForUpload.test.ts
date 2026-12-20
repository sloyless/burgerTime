import { beforeEach, describe, expect, test, vi } from 'vitest';

const compress = vi.hoisted(() => vi.fn());
vi.mock('browser-image-compression', () => ({ default: compress }));

const load = () => import('utils/prepareImageForUpload');

function photo(bytes: number, name = 'IMG_1.heic', type = 'image/heic') {
  return new File([new Uint8Array(bytes)], name, { type });
}

/** Safari answers a request for WebP with a PNG. */
function stubBrowser({ webp }: { webp: boolean }) {
  const toDataURL = () => (webp ? 'data:image/webp;' : 'data:image/png;');
  vi.stubGlobal('document', { createElement: () => ({ toDataURL }) });
}

beforeEach(() => {
  vi.resetModules();
  stubBrowser({ webp: true });
  compress.mockResolvedValue(new Blob([new Uint8Array(1000)]));
});

describe('photo for the review page', () => {
  test('is made smaller and saved as WebP', async () => {
    const { prepareBurgerDetailImage } = await load();
    const result = await prepareBurgerDetailImage(photo(500_000));
    expect(result).toMatchObject({
      name: 'IMG_1.webp',
      size: 1000,
      type: 'image/webp',
    });
    expect(compress).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ maxWidthOrHeight: 1600 })
    );
  });

  test('is saved as JPEG where the browser cannot create WebP', async () => {
    stubBrowser({ webp: false });
    const { prepareBurgerDetailImage } = await load();
    expect(await prepareBurgerDetailImage(photo(500_000))).toMatchObject({
      name: 'IMG_1.jpg',
      type: 'image/jpeg',
    });
  });

  test('is left alone when it is already small', async () => {
    const { prepareBurgerDetailImage } = await load();
    const file = photo(350_000);
    expect(await prepareBurgerDetailImage(file)).toBe(file);
    expect(compress).not.toHaveBeenCalled();
  });

  test('keeps the original if the new one is not smaller', async () => {
    compress.mockResolvedValue(new Blob([new Uint8Array(600_000)]));
    const { prepareBurgerDetailImage } = await load();
    const file = photo(500_000);
    expect(await prepareBurgerDetailImage(file)).toBe(file);
  });

  test('keeps the original if the browser cannot read it', async () => {
    compress.mockRejectedValue(new Error('unreadable'));
    const { prepareBurgerDetailImage } = await load();
    const file = photo(500_000);
    expect(await prepareBurgerDetailImage(file)).toBe(file);
  });
});

test('the card is always re-encoded, even from a small photo', async () => {
  const { prepareBurgerCardImage } = await load();
  expect(await prepareBurgerCardImage(photo(500))).toMatchObject({
    name: 'IMG_1.webp',
    type: 'image/webp',
  });
  expect(compress).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ maxWidthOrHeight: 640 })
  );
});

test.each(['image/gif', 'application/pdf'])(
  '%s files are not touched',
  async (type) => {
    const { prepareBurgerDetailImage } = await load();
    const file = photo(500_000, 'file', type);
    expect(await prepareBurgerDetailImage(file)).toBe(file);
    expect(compress).not.toHaveBeenCalled();
  }
);
