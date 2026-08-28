'use client';

import { useActionState } from 'react';
import { cancelOrderAction } from '@/app/actions/orders';
import { Alert } from '@/components/ui/Alert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { emptyActionState } from '@/types';

export function CancelOrderButton({ orderNumber }: { orderNumber: string }) {
  const [state, action] = useActionState(cancelOrderAction, emptyActionState);

  if (state.ok) {
    return <Alert tone="success">{state.message}</Alert>;
  }

  return (
    <form action={action} className="space-y-2">
      {state.message ? <Alert tone="error">{state.message}</Alert> : null}
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <SubmitButton className="btn-secondary text-sm" pendingLabel="Cancelling…">
        Cancel this order
      </SubmitButton>
      <p className="text-xs text-ink-500">
        You can cancel while the order is still waiting to be confirmed.
      </p>
    </form>
  );
}
