'use client';

interface Props {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
  label?: string;
  disabled?: boolean;
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 50,
  size = 'md',
  label = 'Quantity',
  disabled = false,
}: Props) {
  const buttonSize = size === 'sm' ? 'h-9 w-9 text-lg' : 'h-11 w-11 text-xl';
  const boxSize = size === 'sm' ? 'h-9 w-10 text-sm' : 'h-11 w-12 text-base';

  return (
    <div
      className="inline-flex items-center rounded-lg border border-ink-300 bg-white"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className={`${buttonSize} rounded-l-lg font-semibold text-ink-700 hover:bg-ink-100 disabled:opacity-40`}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label={`Decrease ${label.toLowerCase()}`}
      >
        −
      </button>
      <span
        className={`${boxSize} grid place-items-center border-x border-ink-200 font-semibold tabular-nums`}
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        className={`${buttonSize} rounded-r-lg font-semibold text-ink-700 hover:bg-ink-100 disabled:opacity-40`}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label={`Increase ${label.toLowerCase()}`}
      >
        +
      </button>
    </div>
  );
}
