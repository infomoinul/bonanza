import type {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Role,
} from '@prisma/client';

export type { OrderStatus, PaymentMethod, PaymentStatus, Role };

/**
 * View models. Everything that crosses the server -> client boundary uses
 * these: plain JSON (numbers, strings, ISO dates) with no Prisma `Decimal`
 * or `Date` instances, which do not serialise.
 */

export interface MenuItemView {
  id: string;
  itemNumber: number;
  name: string;
  nameBn: string | null;
  description: string | null;
  price: number;
  currency: string;
  available: boolean;
  featured: boolean;
  imageUrl: string | null;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  sectionId: string | null;
  sectionName: string | null;
  displayOrder: number;
  needsReview: boolean;
  variants: MenuVariantView[];
}

export interface MenuVariantView {
  id: string;
  name: string;
  nameBn: string | null;
  price: number;
  isDefault: boolean;
}

export interface MenuSectionView {
  id: string;
  slug: string;
  name: string;
  items: MenuItemView[];
}

export interface MenuCategoryView {
  id: string;
  slug: string;
  name: string;
  /** Items printed directly under the category with no sub-heading. */
  items: MenuItemView[];
  sections: MenuSectionView[];
  itemCount: number;
}

export interface RestaurantSettingsView {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  latitude: number;
  longitude: number;
  openingTime: string;
  closingTime: string;
  timezone: string;
  minimumOrder: number;
  deliveryFee: number;
  vatEnabled: boolean;
  vatRate: number;
  estimatedDeliveryMins: number;
  onlineOrderingEnabled: boolean;
  currency: string;
}

export interface AddressView {
  id: string;
  label: string;
  building: string;
  apartment: string | null;
  street: string;
  area: string;
  city: string;
  directions: string | null;
  latitude: number;
  longitude: number;
  formatted: string | null;
  isDefault: boolean;
}

export interface OrderItemView {
  id: string;
  itemNumber: number;
  name: string;
  nameBn: string | null;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  note: string | null;
}

export interface OrderView {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  address: {
    label: string;
    building: string;
    apartment: string | null;
    street: string;
    area: string;
    city: string;
    directions: string | null;
    formatted: string | null;
    latitude: number;
    longitude: number;
  };
  items: OrderItemView[];
  subtotal: number;
  deliveryFee: number;
  vatRate: number;
  vatAmount: number;
  discount: number;
  grandTotal: number;
  currency: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  customerNote: string | null;
  estimatedDeliveryMins: number | null;
  /** ISO strings. */
  placedAt: string;
  estimatedDeliveryAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
}

/** Standard shape returned by every server action used with useActionState. */
export interface ActionState {
  ok: boolean;
  message: string | null;
  errors: Record<string, string>;
  /**
   * Set by actions whose success needs client-side follow-up before
   * navigating (clearing the basket, for example), so they cannot simply call
   * `redirect()` on the server.
   */
  redirectTo?: string;
}

export const emptyActionState: ActionState = {
  ok: false,
  message: null,
  errors: {},
};

export function actionError(
  message: string,
  errors: Record<string, string> = {},
): ActionState {
  return { ok: false, message, errors };
}

export function actionSuccess(message: string | null = null): ActionState {
  return { ok: true, message, errors: {} };
}
