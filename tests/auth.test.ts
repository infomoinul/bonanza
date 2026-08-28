import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import {
  addressSchema,
  loginSchema,
  passwordSchema,
  phoneSchema,
  placeOrderSchema,
  registerSchema,
  settingsSchema,
} from '@/lib/validation/schemas';

describe('password hashing', () => {
  it('never stores the password in the hash', async () => {
    const hash = await hashPassword('Str0ngPassword');
    expect(hash).not.toContain('Str0ngPassword');
    expect(hash.startsWith('scrypt$')).toBe(true);
  });

  it('produces a different hash each time (random salt)', async () => {
    const a = await hashPassword('Str0ngPassword');
    const b = await hashPassword('Str0ngPassword');
    expect(a).not.toBe(b);
  });

  it('verifies the right password and rejects the wrong one', async () => {
    const hash = await hashPassword('Str0ngPassword');
    await expect(verifyPassword('Str0ngPassword', hash)).resolves.toBe(true);
    await expect(verifyPassword('str0ngpassword', hash)).resolves.toBe(false);
    await expect(verifyPassword('', hash)).resolves.toBe(false);
  });

  it('rejects a malformed stored hash instead of throwing', async () => {
    await expect(verifyPassword('anything', 'not-a-hash')).resolves.toBe(false);
    await expect(verifyPassword('anything', '')).resolves.toBe(false);
  });
});

describe('validation schemas', () => {
  it('requires a strong-enough password', () => {
    expect(passwordSchema.safeParse('short1A').success).toBe(false);
    expect(passwordSchema.safeParse('alllowercase1').success).toBe(false);
    expect(passwordSchema.safeParse('ALLUPPERCASE1').success).toBe(false);
    expect(passwordSchema.safeParse('NoDigitsHere').success).toBe(false);
    expect(passwordSchema.safeParse('GoodPass1').success).toBe(true);
  });

  it('normalises UAE phone numbers', () => {
    const parsed = phoneSchema.safeParse('+971 50 123 4567');
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data).toBe('+971501234567');
    expect(phoneSchema.safeParse('abc').success).toBe(false);
  });

  it('rejects mismatched registration passwords', () => {
    const result = registerSchema.safeParse({
      fullName: 'Test Customer',
      email: 'Test@Example.com',
      phone: '+971501234567',
      password: 'GoodPass1',
      confirmPassword: 'GoodPass2',
    });
    expect(result.success).toBe(false);
  });

  it('lower-cases emails on login', () => {
    const parsed = loginSchema.safeParse({
      email: 'ADMIN@Bonanza.AE',
      password: 'whatever',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.email).toBe('admin@bonanza.ae');
  });

  it('requires real coordinates on an address', () => {
    const base = {
      label: 'Home',
      building: 'Tower 1',
      street: 'Al Wasl Road',
      area: 'Jumeirah',
      city: 'Dubai',
      latitude: 25.2,
      longitude: 55.27,
    };
    expect(addressSchema.safeParse(base).success).toBe(true);
    expect(
      addressSchema.safeParse({ ...base, latitude: 999 }).success,
    ).toBe(false);
  });

  it('rejects an empty basket at checkout', () => {
    const result = placeOrderSchema.safeParse({
      addressId: 'clg0000000000000000000000',
      paymentMethod: 'CASH_ON_DELIVERY',
      lines: [],
    });
    expect(result.success).toBe(false);
  });

  it('rejects a non-positive quantity', () => {
    const result = placeOrderSchema.safeParse({
      addressId: 'clg0000000000000000000000',
      paymentMethod: 'CASH_ON_DELIVERY',
      lines: [{ menuItemId: 'clg0000000000000000000001', quantity: 0 }],
    });
    expect(result.success).toBe(false);
  });

  it('validates opening times', () => {
    const base = {
      name: 'Bonanza Restaurant',
      address: '',
      phone: '',
      email: '',
      latitude: 25.2,
      longitude: 55.27,
      openingTime: '11:00',
      closingTime: '23:30',
      minimumOrder: 0,
      deliveryFee: 0,
      vatEnabled: false,
      vatRate: 0.05,
      estimatedDeliveryMins: 45,
      onlineOrderingEnabled: true,
      currency: 'AED',
    };
    expect(settingsSchema.safeParse(base).success).toBe(true);
    expect(
      settingsSchema.safeParse({ ...base, openingTime: '25:00' }).success,
    ).toBe(false);
  });
});
