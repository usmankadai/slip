import { useEffect, useState } from 'react';
import { ResizeHandle } from '@slip/ui';
import type { EditsController } from '../../app/useEdits.ts';
import type { AuditType } from '../../storage/auditLog.ts';
import { AgentPanel } from './AgentPanel.tsx';
import { SUGGESTED } from './scripted.ts';
import { useConversation } from './useConversation.ts';
import { useMentions } from './useMentions.ts';
import styles from './agent.module.css';

/** The narrowest the side panel may be dragged, and the share of the window it may take. */
export const PANEL_MIN = 320;
const PANEL_MAX_SHARE = 0.6;
const PANEL_MAX = 720;

/** The widest the side panel may be in a window this wide. */
export const panelMax = (windowWidth: number) =>
  Math.max(PANEL_MIN, Math.min(PANEL_MAX, Math.round(windowWidth * PANEL_MAX_SHARE)));

/** The width the panel opens at before the planner has dragged it: as `--side-panel-width`. */
export const panelDefault = (windowWidth: number) =>
  Math.min(420, Math.max(PANEL_MIN, Math.round(windowWidth * 0.32)));

function useWindowWidth() {
  const [width, setWidth] = useState(() => globalThis.innerWidth || 1280);
  useEffect(() => {
    const onResize = () => setWidth(innerWidth);
    addEventListener('resize', onResize);
    return () => removeEventListener('resize', onResize);
  }, []);
  return width;
}

/**
 * The assistant's panel, opened by Ask in the top bar. Mounted once per open pair, so the
 * conversation belongs to it; kept mounted while closed so it can slide in and out.
 */
export function AgentDock({
  onAudit,
  onOpenActivity,
  edits,
  selected,
  open,
  onClose,
  width,
  onWidth,
  onDragging,
  dragging = false,
}: {
  onAudit: (type: AuditType, summary: string, actor: 'agent') => void;
  onOpenActivity: (code: string) => void;
  edits: EditsController;
  /** The activity selected in the grid, offered first when `#` is typed alone. */
  selected?: string;
  /** Whether the panel is showing. Ask, in the top bar, opens it (exploration 13). */
  open: boolean;
  onClose: () => void;
  /** The width the planner dragged it to, or null for the default. */
  width: number | null;
  onWidth: (width: number) => void;
  onDragging: (dragging: boolean) => void;
  dragging?: boolean;
}) {
  // The conversation lives as long as the pair, whether or not the panel is showing.
  const conversation = useConversation(onAudit);
  const mentions = useMentions(selected);
  const windowWidth = useWindowWidth();
  const max = panelMax(windowWidth);
  return (
    <div
      className={`${open ? styles.dockOpen : styles.dockClosed} ${dragging ? styles.dragging : ''}`}
      // Closed, it is out of sight and out of the way of the keyboard and screen readers.
      inert={!open}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      {open ? (
        <div className={styles.edge}>
          <ResizeHandle
            label="Resize the assistant's panel"
            value={Math.min(width ?? panelDefault(windowWidth), max)}
            min={PANEL_MIN}
            max={max}
            grows="left"
            onChange={onWidth}
            onDragging={onDragging}
          />
        </div>
      ) : null}
      <AgentPanel
        {...conversation}
        suggested={SUGGESTED}
        edits={edits}
        mentions={mentions.list}
        onMentionQuery={mentions.onMentionQuery}
        onOpenActivity={(code) => {
          onClose();
          onOpenActivity(code);
        }}
        onClose={onClose}
      />
    </div>
  );
}
