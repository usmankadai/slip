import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import styles from './ResizeHandle.module.css';

export interface ResizeHandleProps {
  /** What it resizes, for a screen reader: "Resize the assistant's panel". */
  label: string;
  /** The width now, in CSS pixels. */
  value: number;
  min: number;
  max: number;
  onChange: (width: number) => void;
  /** Which way dragging makes it wider: `left` for a panel docked at the right. */
  grows: 'left' | 'right';
  /** Told when a drag starts and ends, so the caller can pause transitions while it moves. */
  onDragging?: (dragging: boolean) => void;
}

const STEP = 16;
const BIG_STEP = 64;

export const clampWidth = (width: number, min: number, max: number) =>
  Math.round(Math.min(Math.max(width, min), Math.max(min, max)));

/**
 * The edge of a docked panel, to drag wider or narrower. From the keyboard: arrows move it
 * 16px, with Shift 64px; Home and End go to the narrowest and widest.
 */
export function ResizeHandle({
  label,
  value,
  min,
  max,
  onChange,
  grows,
  onDragging,
}: ResizeHandleProps) {
  const start = useRef<{ x: number; width: number } | null>(null);
  const sign = grows === 'left' ? -1 : 1;

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, width: value };
    onDragging?.(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    onChange(clampWidth(start.current.width + sign * (event.clientX - start.current.x), min, max));
  };
  const end = () => {
    if (!start.current) return;
    start.current = null;
    onDragging?.(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? BIG_STEP : STEP;
    const wider = grows === 'left' ? 'ArrowLeft' : 'ArrowRight';
    const narrower = grows === 'left' ? 'ArrowRight' : 'ArrowLeft';
    const next =
      event.key === wider
        ? value + step
        : event.key === narrower
          ? value - step
          : event.key === 'Home'
            ? min
            : event.key === 'End'
              ? max
              : null;
    if (next === null) return;
    event.preventDefault();
    onChange(clampWidth(next, min, max));
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={Math.max(min, max)}
      tabIndex={0}
      className={styles.handle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={onKeyDown}
    />
  );
}
