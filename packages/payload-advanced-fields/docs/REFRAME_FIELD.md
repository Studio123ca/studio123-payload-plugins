# Reframe Field

The Reframe Field is an image or video upload shown in a frame at a fixed aspect ratio. While it's empty it's Payload's own upload field: drop a file, create new, or choose existing. Once media is set, editors drag it inside the frame (or focus it and use the arrow keys) to choose what stays in view, and hover to Edit the media doc, Replace it or Remove it. Replacing or removing resets the framing to the centre. The focal point is saved on the field, not on the upload, so the same file can be framed differently wherever it's used.

```typescript
import { reframeField } from '@studio123/payload-advanced-fields/reframe';

export const fields = [
  reframeField({
    name: 'hero',
    label: 'Hero',
    relationTo: 'media', // default
    aspectRatio: '16 / 9', // a positive number or 'width / height', default '16 / 9'
    required: true,
  }),
];
```

`aspectRatio` is set by the developer, not editors. It must be a positive number (`'1'`, `'1.5'`) or `'width / height'` (`'4 / 5'`, `'2.35 / 1'`); anything else, like `'16:9'`, throws when the config loads, because the browser would ignore it and the frame would have no height.

It stores a group with two fields, shown in the admin as one:

- `media`: an upload to `relationTo`, limited to `image/*` and `video/*`. It carries the label, `required` and any `admin` options you pass.
- `focal`: `{ x, y }`, whole percents from 0 to 100, defaulting to `{ x: 50, y: 50 }`. It's hidden; anything invalid is clamped or reset to the centre before validation.

Render it with `object-fit: cover` and the focal point as `object-position`, in a box with the same aspect ratio:

```tsx
const { media, focal } = doc.hero;

<div style={{ aspectRatio: '16 / 9', overflow: 'hidden' }}>
  <img
    src={media.url}
    alt={media.alt}
    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${focal.x}% ${focal.y}%` }}
  />
</div>;
```

Use a `<video>` with the same styles when `media.mimeType` starts with `video/`.
