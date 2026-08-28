/**
 * Creates (or promotes) an administrator.
 *
 *   npm run admin:create -- --email admin@bonanza.ae --name "Bonanza Admin" \
 *                           --phone +971501234567 --password "Str0ngPass"
 *
 * If --password is omitted the value of SEED_ADMIN_PASSWORD is used. The
 * password is hashed with scrypt before it is stored and is never logged.
 */
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../lib/auth/password';

const prisma = new PrismaClient();

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

async function main(): Promise<void> {
  const email = (arg('email') ?? process.env.SEED_ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = arg('password') ?? process.env.SEED_ADMIN_PASSWORD ?? '';
  const fullName = arg('name') ?? process.env.SEED_ADMIN_NAME ?? 'Bonanza Admin';
  const phone = arg('phone') ?? process.env.SEED_ADMIN_PHONE ?? '+971500000000';

  if (!email || !email.includes('@')) {
    throw new Error('Provide a valid --email');
  }
  if (password.length < 8) {
    throw new Error('Provide a --password of at least 8 characters');
  }

  const passwordHash = await hashPassword(password);
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { role: 'ADMIN', passwordHash, fullName, phone, isActive: true },
    });
    // Force a fresh sign-in everywhere after a credential change.
    await prisma.session.deleteMany({ where: { userId: existing.id } });
    console.info(`Updated existing user ${email} as ADMIN.`);
    return;
  }

  await prisma.user.create({
    data: { email, fullName, phone, passwordHash, role: 'ADMIN' },
  });
  console.info(`Created admin ${email}.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
