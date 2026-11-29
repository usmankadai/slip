import { useEffect } from 'react';
import { ImportView } from './ImportView.tsx';
import type { SlotFacts } from './types.ts';
import { useImport } from './useImport.ts';

export function ImportScreen({
  onCompare,
  onStarted,
}: {
  onCompare: (pair: { a: SlotFacts; b: SlotFacts }) => void;
  /** Told once a file starts loading or a sample is being made, so stale notices can go. */
  onStarted?: () => void;
}) {
  const { state, handlers } = useImport();
  const { a, b } = state;
  const started = a.status !== 'empty' || b.status !== 'empty' || state.generating;
  useEffect(() => {
    if (started) onStarted?.();
  }, [started, onStarted]);
  return (
    <ImportView
      state={state}
      {...handlers}
      onCompare={() => {
        if (a.status === 'ready' && b.status === 'ready') onCompare({ a: a.facts, b: b.facts });
      }}
    />
  );
}
