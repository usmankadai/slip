import type { ButtonHTMLAttributes } from 'react';
import styles from './IconButton.module.css';

/** The icons a round button can carry. Drawn here, so nothing is fetched. */
const ICONS = {
  /** An arrow pointing up: send what was typed. */
  send: (
    <path
      d="M8 12.5V3.5M8 3.5L4 7.5M8 3.5L12 7.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  /** A hash: start naming an activity or WBS, as typing # does. */
  mention: (
    <path
      d="M6 2.5L5 13.5M11 2.5L10 13.5M3 6H13M2.75 10H12.75"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  ),
  /** A square: stop what is running. */
  stop: <rect x="4.5" y="4.5" width="7" height="7" rx="1.25" fill="currentColor" />,
} as const;

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-label'
> {
  icon: keyof typeof ICONS;
  /** What the button does, in words. Read out, and shown as a tooltip. Required: there is no visible text. */
  label: string;
  /** `primary` is filled with the accent; `default` is outlined; `quiet` is the icon alone, a tool. */
  variant?: 'primary' | 'default' | 'quiet';
}

/**
 * A round button with an icon and no visible text: the assistant's send and stop. The icon
 * repeats a word the planner already knows from the panel ("Ask"); `label` says it to everyone.
 */
export function IconButton({
  icon,
  label,
  variant = 'primary',
  type = 'button',
  className,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`${styles.button} ${styles[variant]} ${className ?? ''}`}
      {...rest}
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
        {ICONS[icon]}
      </svg>
    </button>
  );
}
