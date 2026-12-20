import Image from 'next/image';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import { useDropzone } from 'react-dropzone';
import { Spin, Typography } from 'antd';

import Button from 'components/Button';
import {
  formatMaxBurgerPhotoUploadSize,
  MAX_BURGER_PHOTO_UPLOAD_BYTES,
} from 'utils/burgerPhotoUpload';

const ACCEPT = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/heic': ['.heic'],
  'image/heif': ['.heif'],
  'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'],
} as const;

type Props = {
  alt: string;
  imageUrl?: string;
  isUploading: boolean;
  onImageFile: (file: File) => Promise<void>;
};

function PhotoOverlay({
  isDragActive,
  isUploading,
  uploadError,
}: Readonly<{
  isDragActive: boolean;
  isUploading: boolean;
  uploadError: string | null;
}>) {
  if (isUploading) {
    return (
      <div
        className="absolute inset-0 flex items-center justify-center bg-white/70"
        aria-live="polite"
      >
        <Spin size="large" description="Uploading photo…" />
      </div>
    );
  }
  if (isDragActive) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-stone-900/45 px-4 text-center text-sm font-medium text-white">
        Drop to replace photo
      </div>
    );
  }
  if (uploadError) return null;
  return (
    <div className="absolute inset-x-0 bottom-0 border-t border-stone-200/80 bg-stone-900/55 px-4 py-2 text-center text-sm text-white opacity-0 transition-opacity hover:opacity-100">
      Click or drag to replace photo
    </div>
  );
}

function PhotoPreview({ alt, src }: Readonly<{ alt: string; src: string }>) {
  if (src.startsWith('blob:')) {
    // eslint-disable-next-line @next/next/no-img-element -- blob preview before Firebase URL exists
    return <img src={src} alt={alt} className="block h-auto w-full" />;
  }
  return (
    <Image
      width={500}
      height={300}
      src={src}
      alt={alt}
      className="w-full"
      loading="lazy"
      style={{ width: '100%', height: 'auto', display: 'block' }}
    />
  );
}

function EmptyPhotoPrompt({
  isDragActive,
  isUploading,
}: Readonly<{ isDragActive: boolean; isUploading: boolean }>) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
      {isUploading ? (
        <Spin size="large" description="Uploading photo…" />
      ) : (
        <>
          <Typography.Text className="font-semibold text-stone-700">
            Photo
          </Typography.Text>
          <Typography.Text type="secondary" className="max-w-sm">
            {isDragActive
              ? 'Drop your burger photo here'
              : 'Drag a photo here, or click to choose'}
          </Typography.Text>
          <Typography.Text type="secondary" className="text-xs">
            JPEG, PNG, HEIC, or WebP · up to {formatMaxBurgerPhotoUploadSize()}{' '}
            (compressed before upload)
          </Typography.Text>
        </>
      )}
    </div>
  );
}

function UploadErrorBar({
  isUploading,
  message,
  onChooseDifferent,
  onRetry,
}: Readonly<{
  isUploading: boolean;
  message: string;
  onChooseDifferent: (event: MouseEvent) => void;
  onRetry: (event: MouseEvent) => void;
}>) {
  return (
    <div
      className="flex flex-col gap-3 border-t border-stone-200 bg-red-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      role="alert"
    >
      <Typography.Text className="text-sm text-red-800">
        {message}
      </Typography.Text>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          status="primary"
          disabled={isUploading}
          loading={isUploading}
          onClick={onRetry}
        >
          Retry upload
        </Button>
        <Button
          type="button"
          status="link"
          disabled={isUploading}
          onClick={onChooseDifferent}
        >
          Choose a different photo
        </Button>
      </div>
    </div>
  );
}

function BurgerPhotoFieldInner({
  alt,
  imageUrl,
  isUploading,
  onImageFile,
}: Readonly<Props>) {
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | undefined>();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const pendingFileRef = useRef<File | null>(null);

  const revokeLocalPreview = useCallback((url: string | undefined) => {
    if (url?.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }, []);

  useEffect(
    () => () => {
      revokeLocalPreview(localPreviewUrl);
    },
    [localPreviewUrl, revokeLocalPreview]
  );

  const displaySrc = localPreviewUrl ?? imageUrl;

  const runUpload = useCallback(
    async (file: File) => {
      pendingFileRef.current = file;
      setUploadError(null);

      const nextPreview = URL.createObjectURL(file);
      setLocalPreviewUrl((prev) => {
        revokeLocalPreview(prev);
        return nextPreview;
      });

      try {
        await onImageFile(file);
      } catch {
        setUploadError(
          'Photo upload failed. Check your connection and try again.'
        );
      }
    },
    [onImageFile, revokeLocalPreview]
  );

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;
      void runUpload(file);
    },
    [runUpload]
  );

  const { getRootProps, getInputProps, isDragActive, fileRejections } =
    useDropzone({
      accept: ACCEPT,
      maxFiles: 1,
      maxSize: MAX_BURGER_PHOTO_UPLOAD_BYTES,
      disabled: isUploading,
      onDrop,
    });

  const rejectionMessage = fileRejections[0]?.errors[0]?.message;

  function handleRetryClick(event: MouseEvent) {
    event.stopPropagation();
    const file = pendingFileRef.current;
    if (!file || isUploading) return;
    void runUpload(file);
  }

  function handleChooseDifferentClick(event: MouseEvent) {
    event.stopPropagation();
    pendingFileRef.current = null;
    setUploadError(null);
    setLocalPreviewUrl((prev) => {
      revokeLocalPreview(prev);
      return undefined;
    });
  }

  const rootProps = getRootProps();

  return (
    <div className="border-t border-stone-200">
      <div
        {...rootProps}
        className={[
          'relative outline-none',
          isUploading ? 'cursor-wait' : 'cursor-pointer',
          !displaySrc &&
            'min-h-48 border-b border-dashed border-stone-200 bg-stone-50',
          isDragActive && !displaySrc && 'border-orange-300 bg-orange-50/80',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <input {...getInputProps()} aria-label="Burger photo" />

        {displaySrc ? (
          <div className="relative">
            <PhotoPreview alt={alt} src={displaySrc} />
            <PhotoOverlay
              isDragActive={isDragActive}
              isUploading={isUploading}
              uploadError={uploadError}
            />
          </div>
        ) : (
          <EmptyPhotoPrompt
            isDragActive={isDragActive}
            isUploading={isUploading}
          />
        )}
      </div>

      {uploadError ? (
        <UploadErrorBar
          isUploading={isUploading}
          message={uploadError}
          onChooseDifferent={handleChooseDifferentClick}
          onRetry={handleRetryClick}
        />
      ) : null}

      {rejectionMessage ? (
        <p className="border-t border-stone-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {rejectionMessage}
        </p>
      ) : null}
    </div>
  );
}

function BurgerPhotoField(props: Readonly<Props>) {
  const resetKey = props.imageUrl ?? '';
  return <BurgerPhotoFieldInner key={resetKey} {...props} />;
}

export default BurgerPhotoField;
