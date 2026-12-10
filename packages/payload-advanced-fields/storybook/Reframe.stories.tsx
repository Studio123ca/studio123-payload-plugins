import type { Meta, StoryObj } from '@storybook/react-vite';
import ReframeField from '../src/reframe-field/admin/ReframeField.js';
import { PayloadField, commonArgs, commonArgTypes } from './support/PayloadField.js';
import type { FieldControls } from './support/PayloadField.js';

type Args = FieldControls & { aspectRatio: string; mediaID: string };

// The field's group is `example`, so the value panel shows { media, focal }.
const state = (mediaID: string) => ({
  example: { value: undefined, initialValue: undefined, valid: true },
  'example.media': { value: mediaID || null, initialValue: mediaID || null, valid: true },
  'example.focal': { value: { x: 50, y: 50 }, initialValue: { x: 50, y: 50 }, valid: true },
});

const meta = {
  title: 'Fields/Reframe',
  tags: ['autodocs'],
  args: { ...commonArgs, label: 'Hero', aspectRatio: '1', mediaID: 'sample' },
  argTypes: {
    ...commonArgTypes,
    aspectRatio: { control: 'select', options: ['1', '16 / 9', '4 / 5', '21 / 9', '9 / 16'] },
    mediaID: { control: 'select', options: ['sample', ''], description: "'' shows the empty upload state." },
  },
  render: (args, { globals }) => (
    <PayloadField
      args={args}
      theme={globals.theme}
      locale={globals.locale}
      extraState={state(args.mediaID)}
      errorPath="example.media"
    >
      <div style={{ maxWidth: 480 }}>
        <ReframeField
          path="example.media"
          field={{
            name: 'media',
            type: 'upload',
            relationTo: 'media',
            label: args.label,
            required: args.required,
            admin: { description: args.description, sortOptions: undefined },
          }}
          readOnly={args.readOnly}
          aspectRatio={args.aspectRatio}
        />
      </div>
    </PayloadField>
  ),
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Square: Story = {};
export const Widescreen: Story = { args: { aspectRatio: '21 / 9' } };
export const Portrait: Story = { args: { aspectRatio: '4 / 5' } };
export const Empty: Story = { args: { mediaID: '' } };
export const ReadOnly: Story = { args: { readOnly: true } };
