import type { GroupField, UploadField } from 'payload';
import { DEFAULT_FOCAL, normalizeFocal } from '../shared/focal.js';

export type ReframeFieldConfig = {
  name: string;
  label?: UploadField['label'];
  /** Upload collection to pick from. Defaults to 'media'. */
  relationTo?: string;
  /** CSS aspect-ratio of the frame, e.g. '16 / 9', '1', '4 / 5'. Defaults to '16 / 9'. */
  aspectRatio?: string;
  required?: boolean;
  localized?: boolean;
  admin?: UploadField['admin'];
};

export type ReframeField = GroupField;

// A positive number, or "width / height": the part of CSS aspect-ratio worth configuring.
const ASPECT_RATIO = /^\s*(\d+(\.\d+)?|\.\d+)\s*(\/\s*(\d+(\.\d+)?|\.\d+)\s*)?$/;

// The browser ignores an invalid aspect-ratio, which leaves the frame with no height, so fail at startup instead.
const assertAspectRatio = (name: string, value: unknown) => {
  const valid =
    typeof value === 'string' && ASPECT_RATIO.test(value) && value.split('/').every((part) => Number(part) > 0);
  if (!valid)
    throw new Error(
      `reframeField "${name}": aspectRatio must be a positive number or "width / height", like "16 / 9". Got ${JSON.stringify(value)}.`,
    );
};

/**
 * A group holding `media` (an image or video upload) and `focal` ({ x, y } in percent).
 * The admin shows one field: Payload's upload UI until media is chosen, then a frame to drag.
 * Render it with `object-fit: cover; object-position: ${focal.x}% ${focal.y}%`.
 */
export const reframeField = ({
  name,
  label,
  relationTo = 'media',
  aspectRatio = '16 / 9',
  required = false,
  localized = false,
  admin,
}: ReframeFieldConfig): ReframeField => {
  assertAspectRatio(name, aspectRatio);
  return {
    name,
    type: 'group',
    label: false,
    localized,
    admin: { hideGutter: true, condition: admin?.condition, width: admin?.width },
    fields: [
      {
        name: 'media',
        type: 'upload',
        label: label ?? name,
        relationTo,
        required,
        filterOptions: { or: [{ mimeType: { contains: 'image/' } }, { mimeType: { contains: 'video/' } }] },
        admin: {
          ...admin,
          components: {
            Field: {
              path: '@studio123/payload-advanced-fields/reframe/client',
              exportName: 'ReframeField',
              clientProps: { aspectRatio },
            },
            ...(admin?.components ?? {}),
          },
        },
      } as UploadField,
      {
        name: 'focal',
        type: 'json',
        defaultValue: DEFAULT_FOCAL,
        hooks: { beforeValidate: [({ value }) => normalizeFocal(value)] },
        admin: { hidden: true },
      },
    ],
  };
};
