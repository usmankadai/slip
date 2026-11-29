import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../Button/Button.tsx';
import { AppBar } from './AppBar.tsx';

const SCREENS = [
  { id: 'summary', label: 'Summary' },
  { id: 'changes', label: 'Changes' },
  { id: 'health', label: 'Health' },
  { id: 'finish', label: 'Finish update' },
] as const;
type Screen = (typeof SCREENS)[number]['id'];

function Example({ start, trace }: { start: Screen; trace: boolean }) {
  const [screen, setScreen] = useState<Screen>(start);
  const [tracing, setTracing] = useState(trace);
  return (
    <AppBar
      project="RAIL-10000"
      pair="20 January 2027 against 23 December 2026"
      screens={SCREENS}
      current={tracing ? null : screen}
      onScreen={(id) => {
        setTracing(false);
        setScreen(id);
      }}
      path={
        tracing
          ? {
              from: SCREENS.find((entry) => entry.id === screen)!.label,
              onBack: () => setTracing(false),
              here: 'Trace of Project completion',
            }
          : null
      }
      onChangeFiles={() => {}}
      actions={
        <>
          <Button variant="quiet">Activity log</Button>
          <Button variant="primary">Ask</Button>
        </>
      }
    />
  );
}

const meta: Meta<typeof Example> = {
  title: 'Components/AppBar',
  component: Example,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<typeof Example>;

export const OnTheSummary: Story = { args: { start: 'summary', trace: false } };
export const OnChanges: Story = { args: { start: 'changes', trace: false } };
export const WithATraceOpen: Story = { args: { start: 'changes', trace: true } };
