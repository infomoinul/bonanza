import 'server-only';

import type { PaymentMethod } from '@prisma/client';

/**
 * Payment architecture.
 *
 * Cash on Delivery is the only live method. Card payment is modelled here as a
 * provider interface so a UAE gateway (Network International N-Genius, Amazon
 * Payment Services, Telr, or Stripe where it fits) can be added without
 * touching the ordering code.
 *
 * Rules that must survive any future provider:
 *   • The site NEVER sees or stores a full card number, CVV or expiry.
 *   • The customer is redirected to the provider's hosted page, or the card
 *     fields are rendered inside the provider's iframe/SDK.
 *   • Only an opaque provider reference is stored on the order (`paymentRef`).
 *   • The order total sent to the provider is recomputed server-side.
 *   • Payment status is confirmed by a signed server-to-server webhook, never
 *     by a browser redirect alone.
 */

export interface PaymentIntentRequest {
  orderId: string;
  orderNumber: string;
  /** Major units, e.g. 52.50 AED. */
  amount: number;
  currency: string;
  customerEmail: string | null;
  customerPhone: string;
  returnUrl: string;
}

export interface PaymentIntentResult {
  /** Where to send the customer, when the provider uses a hosted page. */
  redirectUrl: string | null;
  /** Opaque provider reference stored on the order. */
  reference: string;
}

export interface PaymentProvider {
  readonly id: string;
  readonly label: string;
  readonly method: PaymentMethod;
  /** Whether this provider is usable with the current configuration. */
  isConfigured(): boolean;
  createIntent(request: PaymentIntentRequest): Promise<PaymentIntentResult>;
  /** Verifies a webhook signature and returns the resulting payment status. */
  verifyWebhook(
    rawBody: string,
    headers: Record<string, string>,
  ): Promise<{ reference: string; paid: boolean } | null>;
}

/** Cash on Delivery — no gateway involved. */
export const cashOnDelivery: PaymentProvider = {
  id: 'cod',
  label: 'Cash on Delivery',
  method: 'CASH_ON_DELIVERY',
  isConfigured: () => true,
  async createIntent(request): Promise<PaymentIntentResult> {
    return { redirectUrl: null, reference: `cod_${request.orderNumber}` };
  },
  async verifyWebhook(): Promise<null> {
    return null;
  },
};

/**
 * Card provider registry. Add an implementation here and set
 * PAYMENT_CARD_PROVIDER in .env to switch card payment on. Until then,
 * `cardProvider()` returns null and the checkout hides the card option.
 */
const CARD_PROVIDERS: Record<string, PaymentProvider> = {
  // 'network-international': networkInternationalProvider,
  // 'telr': telrProvider,
  // 'amazon-ps': amazonPaymentServicesProvider,
  // 'stripe': stripeProvider,
};

export function cardProvider(): PaymentProvider | null {
  const id = process.env.PAYMENT_CARD_PROVIDER ?? '';
  if (!id) return null;
  const provider = CARD_PROVIDERS[id];
  if (!provider || !provider.isConfigured()) return null;
  return provider;
}

export function availablePaymentMethods(): PaymentMethod[] {
  const methods: PaymentMethod[] = ['CASH_ON_DELIVERY'];
  if (cardProvider()) methods.push('CARD');
  return methods;
}
