'use client';

import { useFormStatus } from 'react-dom';

interface Props {
  children: React.ReactNode;
  className?: string;
  pendingLabel?: string;
  disabled?: boolean;
}

/**
 * Submit button that disables itself while the server action is in flight,
 * which also prevents accidental double-submits (double-charged orders).
 */
export function SubmitButton({
  children,
  className = 'btn-primary',
  pendingLabel,
  disabled = false,
}: Props) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending || disabled}>
      {pending ? (pendingLabel ?? 'Working…') : children}
    </button>
  );
}
