import type { CollectionConfig } from 'payload';

export const Media: CollectionConfig = {
  slug: 'media',
  access: { read: () => true },
  upload: { staticDir: 'public/media', mimeTypes: ['image/*', 'video/*'] },
  fields: [{ name: 'alt', type: 'text' }],
  hooks: {
    // shortcut: Payload 4.0.0-beta.13's /api/media/file route crashes under `next dev --webpack`
    // (file-type gets bundled), so serve uploads from public/ until that's fixed upstream.
    afterRead: [({ doc }) => ({ ...doc, url: doc.filename ? `/media/${doc.filename}` : doc.url })],
  },
};
