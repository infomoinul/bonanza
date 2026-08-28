import 'server-only';

import { randomBytes } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { serverEnv } from '@/lib/env';
import { MAX_UPLOAD_BYTES, PLACEHOLDER_IMAGE } from './constants';

export { MAX_UPLOAD_BYTES, PLACEHOLDER_IMAGE };

/**
 * Food photo storage.
 *
 * The app only ever stores a URL in Postgres, so swapping drivers never
 * requires a migration. `local` is the default and writes to /public/uploads —
 * fine for a VPS or local development, but NOT durable on Vercel's read-only
 * filesystem. Implement `vercel-blob`, `cloudinary` or `s3` below (each is a
 * few lines against that provider's SDK) before deploying there.
 */

const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

export interface StoredFile {
  url: string;
  key: string;
}

export class UploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UploadError';
  }
}

/**
 * Validates an uploaded image. The extension is derived from the sniffed magic
 * bytes, never from the browser-supplied filename, so a `.php` or `.svg`
 * disguised as an image cannot be written to the public folder.
 */
export async function readImageUpload(
  file: File,
): Promise<{ buffer: Buffer; extension: string }> {
  if (file.size === 0) throw new UploadError('The file is empty.');
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new UploadError(
      `Image is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum is 5 MB.`,
    );
  }

  const declared = ALLOWED_MIME[file.type];
  if (!declared) {
    throw new UploadError('Only JPEG, PNG, WebP or AVIF images are allowed.');
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffImageType(buffer);
  if (!sniffed) {
    throw new UploadError('That file is not a valid image.');
  }
  if (sniffed !== declared) {
    throw new UploadError('The file contents do not match its type.');
  }

  return { buffer, extension: sniffed };
}

/** Magic-byte detection for the four formats we accept. */
export function sniffImageType(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';

  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }

  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') return 'webp';

  const brand = buffer.subarray(4, 8).toString('ascii');
  if (brand === 'ftyp') {
    const major = buffer.subarray(8, 12).toString('ascii');
    if (major.startsWith('avif') || major.startsWith('avis')) return 'avif';
  }

  return null;
}

export async function saveMenuImage(file: File): Promise<StoredFile> {
  const { buffer, extension } = await readImageUpload(file);
  const key = `menu/${Date.now()}-${randomBytes(8).toString('hex')}.${extension}`;
  const driver = serverEnv().STORAGE_DRIVER;

  switch (driver) {
    case 'local':
      return saveLocal(key, buffer);
    case 'vercel-blob':
    case 'cloudinary':
    case 's3':
      throw new UploadError(
        `STORAGE_DRIVER="${driver}" is not wired up yet. Implement it in lib/storage/index.ts, or set STORAGE_DRIVER="local".`,
      );
    default:
      return saveLocal(key, buffer);
  }
}

export async function deleteMenuImage(key: string | null): Promise<void> {
  if (!key) return;
  if (serverEnv().STORAGE_DRIVER !== 'local') return;
  // Guard against traversal in a stored key.
  if (key.includes('..') || path.isAbsolute(key)) return;
  const target = path.join(process.cwd(), 'public', 'uploads', key);
  await unlink(target).catch(() => undefined);
}

async function saveLocal(key: string, buffer: Buffer): Promise<StoredFile> {
  const target = path.join(process.cwd(), 'public', 'uploads', key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, buffer);
  return { url: `/uploads/${key}`, key };
}
