import { BengaliText } from '@/components/ui/BengaliText';
import { formatMoney } from '@/lib/money';
import type { OrderView } from '@/types';

export function OrderItemsTable({ order }: { order: OrderView }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">Items in order {order.orderNumber}</caption>
        <thead>
          <tr className="border-b border-ink-200 text-left text-xs uppercase tracking-wide text-ink-500">
            <th scope="col" className="py-2 pr-2">
              Item
            </th>
            <th scope="col" className="py-2 px-2 text-center">
              Qty
            </th>
            <th scope="col" className="py-2 px-2 text-right">
              Unit
            </th>
            <th scope="col" className="py-2 pl-2 text-right">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.id} className="border-b border-ink-100 align-top">
              <td className="py-2 pr-2">
                <span className="font-medium text-ink-900">
                  #{item.itemNumber} {item.name}
                </span>
                {item.nameBn ? (
                  <BengaliText className="block text-ink-600">
                    {item.nameBn}
                  </BengaliText>
                ) : null}
                {item.variantName ? (
                  <span className="block text-ink-600">{item.variantName}</span>
                ) : null}
                {item.note ? (
                  <span className="mt-0.5 block rounded bg-amber-50 px-2 py-1 text-xs text-amber-900">
                    Note: {item.note}
                  </span>
                ) : null}
              </td>
              <td className="py-2 px-2 text-center font-semibold tabular-nums">
                {item.quantity}
              </td>
              <td className="py-2 px-2 text-right tabular-nums">
                {item.unitPrice.toFixed(2)}
              </td>
              <td className="py-2 pl-2 text-right font-semibold tabular-nums">
                {item.lineTotal.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function OrderTotalsList({ order }: { order: OrderView }) {
  return (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between">
        <dt className="text-ink-600">Subtotal</dt>
        <dd>{formatMoney(order.subtotal, order.currency)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-ink-600">Delivery fee</dt>
        <dd>
          {order.deliveryFee > 0
            ? formatMoney(order.deliveryFee, order.currency)
            : 'Free'}
        </dd>
      </div>
      {order.discount > 0 ? (
        <div className="flex justify-between text-emerald-700">
          <dt>Discount</dt>
          <dd>−{formatMoney(order.discount, order.currency)}</dd>
        </div>
      ) : null}
      {order.vatAmount > 0 ? (
        <div className="flex justify-between">
          <dt className="text-ink-600">
            VAT ({(order.vatRate * 100).toFixed(0)}%)
          </dt>
          <dd>{formatMoney(order.vatAmount, order.currency)}</dd>
        </div>
      ) : null}
      <div className="flex justify-between border-t border-ink-200 pt-2 text-base font-bold">
        <dt>Grand total</dt>
        <dd>{formatMoney(order.grandTotal, order.currency)}</dd>
      </div>
    </dl>
  );
}

export function OrderAddressBlock({ order }: { order: OrderView }) {
  const { address } = order;
  return (
    <address className="not-italic text-sm text-ink-700">
      <span className="font-semibold text-ink-900">{address.label}</span>
      <br />
      {[address.apartment, address.building].filter(Boolean).join(', ')}
      <br />
      {address.street}
      <br />
      {address.area}, {address.city}
      {address.directions ? (
        <>
          <br />
          <span className="text-ink-500">{address.directions}</span>
        </>
      ) : null}
    </address>
  );
}
