import imageCompression from 'browser-image-compression';
import { getFirebaseIdToken } from './googleAuth';
import { PRODUCT_IMAGES_BUCKET, getSupabaseAdminClient } from './supabase';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/heic',
  'image/heif',
]);

const MAX_INPUT_BYTES = 20 * 1024 * 1024; // 20 MB raw file safety ceiling

export interface UploadProductImageResult {
  publicUrl: string;
  path: string;
  originalSizeKB: number;
  compressedSizeKB: number;
}

function sanitizeProductIdForPath(productId: number | string): string {
  const cleaned = String(productId)
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || 'item';
}

export async function uploadProductImage(
  file: File,
  productId: number | string,
  onProgress?: (percent: number) => void
): Promise<UploadProductImageResult> {
  if (!file) {
    throw new Error('Please choose an image file first.');
  }

  const normalizedType = (file.type || '').toLowerCase();
  if (!normalizedType || !ALLOWED_IMAGE_TYPES.has(normalizedType)) {
    throw new Error('Unsupported file type. Upload a JPG, PNG, WebP, or HEIC photo.');
  }

  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Photo is too large (over 20 MB). Choose a smaller image.');
  }

  const client = getSupabaseAdminClient();
  if (!client) {
    throw new Error('Supabase Storage is not configured yet.');
  }

  const idToken = await getFirebaseIdToken();
  if (!idToken) {
    throw new Error('Please sign in with an authorized Google account before uploading.');
  }

  onProgress?.(5);

  const compressed = await imageCompression(file, {
    maxSizeMB: 0.15,
    maxWidthOrHeight: 1000,
    useWebWorker: true,
    fileType: 'image/webp',
    initialQuality: 0.82,
    onProgress: (pct) => {
      // Reserve 0-75% for compression, 75-100% for upload.
      onProgress?.(Math.min(75, Math.round(5 + pct * 0.7)));
    },
  });

  onProgress?.(80);

  const safeId = sanitizeProductIdForPath(productId);
  const path = `products/${safeId}-${Date.now()}.webp`;

  const { error: uploadError } = await client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(path, compressed, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: true,
    });

  if (uploadError) {
    throw new Error(
      uploadError.message ||
        'Image upload failed. Verify storage bucket "product-images" and RLS policies are configured.'
    );
  }

  onProgress?.(95);

  const { data } = client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(path);

  if (!data?.publicUrl) {
    throw new Error('Uploaded image, but could not generate a public URL.');
  }

  onProgress?.(100);

  return {
    publicUrl: data.publicUrl,
    path,
    originalSizeKB: Math.round(file.size / 1024),
    compressedSizeKB: Math.max(1, Math.round(compressed.size / 1024)),
  };
}
