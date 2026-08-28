/**
 * Values from the storage layer that client components need. Kept apart from
 * `lib/storage/index.ts` because that module is server-only.
 */
export const PLACEHOLDER_IMAGE = '/images/placeholder-dish.svg';
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/avif';
