import imageCompression from 'browser-image-compression';

export type ImagePrepareOptions = {
  maxWidthOrHeight?: number;
  maxSizeMB?: number;
  initialQuality?: number;
  /** Skip re-encoding when the file is already small enough. */
  skipIfUnderBytes?: number;
};

const DEFAULT_DETAIL: Required<ImagePrepareOptions> = {
  maxWidthOrHeight: 1600,
  maxSizeMB: 1.2,
  initialQuality: 0.82,
  skipIfUnderBytes: 350_000,
};

const DEFAULT_CARD: Required<ImagePrepareOptions> = {
  maxWidthOrHeight: 640,
  maxSizeMB: 0.35,
  initialQuality: 0.78,
  skipIfUnderBytes: 0,
};

let webpEncodingSupported: boolean | undefined;

/**
 * Safari can show WebP but not create it: asking its canvas for WebP silently
 * returns a much larger PNG.
 */
function canEncodeWebp(): boolean {
  if (webpEncodingSupported === undefined) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    webpEncodingSupported = canvas
      .toDataURL('image/webp')
      .startsWith('data:image/webp');
  }
  return webpEncodingSupported;
}

function photoFormat(): { type: string; extension: string } {
  return canEncodeWebp()
    ? { type: 'image/webp', extension: 'webp' }
    : { type: 'image/jpeg', extension: 'jpg' };
}

/**
 * Downscale and re-encode burger photos before upload (WebP, or JPEG where the browser can't create WebP).
 */
export async function prepareImageForUpload(
  file: File,
  options?: ImagePrepareOptions
): Promise<File> {
  const opts = { ...DEFAULT_DETAIL, ...options };

  if (
    file.type &&
    !file.type.startsWith('image/') &&
    file.type !== 'application/octet-stream'
  ) {
    return file;
  }
  if (file.type === 'image/gif') {
    return file;
  }

  if (opts.skipIfUnderBytes > 0 && file.size <= opts.skipIfUnderBytes) {
    return file;
  }

  const { type: fileType, extension } = photoFormat();

  try {
    const compressed = await imageCompression(file, {
      maxWidthOrHeight: opts.maxWidthOrHeight,
      maxSizeMB: opts.maxSizeMB,
      initialQuality: opts.initialQuality,
      useWebWorker: true,
      fileType,
      preserveExif: false,
    });

    if (compressed.size >= file.size && opts.skipIfUnderBytes > 0) {
      return file;
    }

    const base = file.name.replace(/\.[^.]+$/, '') || 'burger-photo';
    return new File([compressed], `${base}.${extension}`, { type: fileType });
  } catch {
    return file;
  }
}

export function prepareBurgerDetailImage(file: File): Promise<File> {
  return prepareImageForUpload(file, DEFAULT_DETAIL);
}

export function prepareBurgerCardImage(file: File): Promise<File> {
  return prepareImageForUpload(file, DEFAULT_CARD);
}
