import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ResizeHandle } from './ResizeHandle.tsx';

function Example({ start }: { start: number }) {
  const [width, setWidth] = useState(start);
  return (
    <div style={{ position: 'relative', height: 240 }}>
      <aside
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          width,
          borderLeft: '1px solid var(--border-strong)',
          background: 'var(--surface-1)',
          padding: 'var(--space-3)',
        }}
      >
        <ResizeHandle
          label="Resize the assistant's panel"
          value={width}
          min={240}
          max={480}
          grows="left"
          onChange={setWidth}
        />
        A panel {width}px wide. Drag its left edge, or focus it and use the arrow keys.
      </aside>
    </div>
  );
}

const meta: Meta<typeof Example> = { title: 'Components/ResizeHandle', component: Example };
export default meta;

export const OnAPanel: StoryObj<typeof Example> = { args: { start: 320 } };
