import { z } from 'zod';

/**
 * Server-side environment validation. Imported by any module that needs a
 * secret, so a misconfigured deployment fails loudly at boot instead of
 * silently signing sessions with `undefined`.
 *
 * NOTE: never import this file from a client component.
 */
const serverSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  SESSION_SECRET: z
    .string()
    .min(32, 'SESSION_SECRET must be at least 32 characters (use 64 hex chars)'),
  SESSION_TTL_DAYS: z.coerce.number().int().positive().max(365).default(30),
  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
  GOOGLE_MAPS_SERVER_API_KEY: z.string().optional().default(''),
  STORAGE_DRIVER: z
    .enum(['local', 'vercel-blob', 'cloudinary', 's3'])
    .default('local'),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | null = null;

export function serverEnv(): ServerEnv {
  if (cached) return cached;

  const parsed = serverSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    SESSION_SECRET: process.env.SESSION_SECRET,
    SESSION_TTL_DAYS: process.env.SESSION_TTL_DAYS,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    GOOGLE_MAPS_SERVER_API_KEY: process.env.GOOGLE_MAPS_SERVER_API_KEY,
    STORAGE_DRIVER: process.env.STORAGE_DRIVER,
    NODE_ENV: process.env.NODE_ENV,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(
      `Invalid environment configuration. Copy .env.example to .env and fill it in.\n${details}`,
    );
  }

  cached = parsed.data;
  return cached;
}

/**
 * Public (browser-safe) config. Values must be referenced as literal
 * `process.env.NEXT_PUBLIC_*` so Next.js can inline them at build time.
 */
export const publicEnv = {
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
  googleMapsMapId: process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? '',
} as const;

export const isProduction = process.env.NODE_ENV === 'production';
