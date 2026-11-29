import type { ReactNode } from 'react';
import styles from './AppBar.module.css';

export interface AppBarScreen<T extends string> {
  id: T;
  label: string;
}

export interface AppBarProps<T extends string> {
  /** The project the two updates belong to, as P6 names it. */
  project: string;
  /** The two updates, in words: "20 January 2027 against 23 December 2026". */
  pair: string;
  screens: readonly AppBarScreen<T>[];
  /** The screen open, or null when what is open is not one of them (a trace, the log). */
  current: T | null;
  onScreen: (id: T) => void;
  /**
   * What is open when it is not a screen of its own: where it was opened from, which is a way
   * back, and its name. Drawn as a short path under the bar.
   */
  path?: { from: string; onBack: () => void; here: string } | null;
  /** Quiet links and the one filled button, at the right: the activity log, Ask. */
  actions?: ReactNode;
  /** Before the screens: a quiet way to load other files. */
  onChangeFiles?: () => void;
}

/**
 * The frame of every screen once two updates are open (exploration 13, option A): the mark, the
 * project and the pair, the screens as tabs, and the actions. One line; a trace or the activity
 * log adds a short path beneath it.
 */
export function AppBar<T extends string>({
  project,
  pair,
  screens,
  current,
  onScreen,
  path = null,
  actions,
  onChangeFiles,
}: AppBarProps<T>) {
  return (
    <header className={styles.frame}>
      <div className={styles.bar}>
        <span className={styles.mark}>
          <span className={styles.bars} aria-hidden="true" />
          Slip
        </span>
        <span className={styles.divider} aria-hidden="true" />
        <span className={styles.where}>
          <span className={styles.project}>{project || 'Project with no name'}</span>
          <span className={styles.pair}>{pair}</span>
        </span>
        {onChangeFiles ? (
          <button
            type="button"
            className={`${styles.link} ${styles.changeFiles}`}
            onClick={onChangeFiles}
          >
            Change files
          </button>
        ) : null}
        {/* Only when the bar is narrow: ends the first row, so the screens start the second. */}
        <span className={styles.rowEnd} aria-hidden="true" />
        <nav className={styles.screens} aria-label="Screens">
          {screens.map((screen) => {
            const on = screen.id === current;
            return (
              <button
                key={screen.id}
                type="button"
                className={`${styles.screen} ${on ? styles.on : ''}`}
                aria-current={on ? 'page' : undefined}
                onClick={() => onScreen(screen.id)}
              >
                {screen.label}
              </button>
            );
          })}
        </nav>
        {actions ? (
          <>
            <span className={styles.divider} aria-hidden="true" />
            <div className={styles.actions}>{actions}</div>
          </>
        ) : null}
      </div>
      {path ? (
        <nav className={styles.path} aria-label="Where you are">
          <button type="button" className={styles.link} onClick={path.onBack}>
            {path.from}
          </button>
          <span className={styles.slash} aria-hidden="true">
            /
          </span>
          <span aria-current="page" className={styles.here}>
            {path.here}
          </span>
        </nav>
      ) : null}
    </header>
  );
}
