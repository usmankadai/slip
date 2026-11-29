import type { Meta, StoryObj } from '@storybook/react-vite';
import { IconButton } from './IconButton.tsx';

const meta: Meta<typeof IconButton> = { title: 'Components/IconButton', component: IconButton };
export default meta;

type Story = StoryObj<typeof IconButton>;

export const Send: Story = { args: { icon: 'send', label: 'Send question' } };
export const SendNotReady: Story = {
  args: { icon: 'send', label: 'Send question', disabled: true },
};
export const Stop: Story = { args: { icon: 'stop', label: 'Stop the answer', variant: 'default' } };
export const Mention: Story = {
  args: { icon: 'mention', label: 'Name an activity or WBS', variant: 'quiet' },
};
