import type { EditsController } from '../../app/useEdits.ts';
import type { AuditType } from '../../storage/auditLog.ts';
import { AgentPanel } from './AgentPanel.tsx';
import { SUGGESTED } from './scripted.ts';
import { useConversation } from './useConversation.ts';
import { useMentions } from './useMentions.ts';

/** The "Ask" button and the panel it opens. Mounted once per open pair, so the conversation belongs to it. */
export function AgentDock({
  onAudit,
  onOpenActivity,
  edits,
  selected,
  open,
  onClose,
}: {
  onAudit: (type: AuditType, summary: string, actor: 'agent') => void;
  onOpenActivity: (code: string) => void;
  edits: EditsController;
  /** The activity selected in the grid, offered first when `#` is typed alone. */
  selected?: string;
  /** Whether the panel is showing. Ask, in the top bar, opens it (exploration 13). */
  open: boolean;
  onClose: () => void;
}) {
  // The conversation lives as long as the pair, whether or not the panel is showing.
  const conversation = useConversation(onAudit);
  const mentions = useMentions(selected);
  if (!open) return null;
  return (
    <div
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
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
