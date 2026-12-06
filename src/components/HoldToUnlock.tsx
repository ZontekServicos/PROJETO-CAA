import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '../ui/icons';

interface HoldToUnlockProps {
  onUnlock: () => void;
  label: string;
  holdMs?: number;
}

/**
 * Child-safe gate: the caregiver must keep the button pressed for `holdMs`.
 * A quick tap (what a child usually does) does nothing. Works with touch,
 * mouse and keyboard (hold Enter/Space).
 */
export default function HoldToUnlock({ onUnlock, label, holdMs = 1500 }: HoldToUnlockProps) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);

  const cancel = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };

  const start = () => {
    if (timer.current !== null) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onUnlock();
    }, holdMs);
  };

  useEffect(() => cancel, []);

  return (
    <button
      type="button"
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          start();
        }
      }}
      onKeyUp={cancel}
      onBlur={cancel}
      className="relative w-full overflow-hidden rounded-2xl py-4 font-800 text-sm select-none"
      style={{ background: '#FFF1D6', color: '#8A4B00', border: '2px solid #F5C451', touchAction: 'none' }}
      aria-label={`${label}. Mantenha pressionado para entrar.`}
    >
      <span
        className={`hold-fill absolute inset-0${holding ? ' is-holding' : ''}`}
        style={{ background: '#F5C451', ['--hold-ms' as string]: `${holdMs}ms` } as CSSProperties}
        aria-hidden="true"
      />
      <span className="relative flex items-center justify-center gap-2">
        <Icon.lock size={17} strokeWidth={2.4} aria-hidden="true" />
        {holding ? 'Continue segurando…' : label}
      </span>
    </button>
  );
}
