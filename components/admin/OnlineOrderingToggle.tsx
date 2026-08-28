'use client';

import { useActionState } from 'react';
import { toggleOnlineOrderingAction } from '@/app/actions/admin-settings';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { emptyActionState } from '@/types';

export function OnlineOrderingToggle({ enabled }: { enabled: boolean }) {
  const [state, action] = useActionState(
    toggleOnlineOrderingAction,
    emptyActionState,
  );

  return (
    <form action={action} className="flex items-center gap-3">
      <input type="hidden" name="enabled" value={enabled ? 'false' : 'true'} />
      <span className="text-sm font-semibold text-ink-700">
        Accept online orders:{' '}
        <span className={enabled ? 'text-emerald-700' : 'text-rose-700'}>
          {enabled ? 'ON' : 'OFF'}
        </span>
      </span>
      <SubmitButton
        className={enabled ? 'btn-danger' : 'btn-primary'}
        pendingLabel="Updating…"
      >
        {enabled ? 'Switch OFF' : 'Switch ON'}
      </SubmitButton>
      {state.message ? (
        <span className="text-xs text-ink-600">{state.message}</span>
      ) : null}
    </form>
  );
}
