export type Focal = { x: number; y: number };

export const DEFAULT_FOCAL: Focal = { x: 50, y: 50 };

const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

/** Coerces any stored or submitted value into a whole-percent focal point, centred when unusable. */
export const normalizeFocal = (value: unknown): Focal => {
  const { x, y } = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return {
    x: typeof x === 'number' && Number.isFinite(x) ? clamp(x) : DEFAULT_FOCAL.x,
    y: typeof y === 'number' && Number.isFinite(y) ? clamp(y) : DEFAULT_FOCAL.y,
  };
};

type Size = { width: number; height: number };

/** Focal point after dragging the media by dx/dy px inside a frame that crops it like object-fit: cover. */
export const dragFocal = (from: Focal, dx: number, dy: number, frame: Size, media: Size): Focal => {
  const scale = Math.max(frame.width / media.width, frame.height / media.height);
  const spareX = media.width * scale - frame.width;
  const spareY = media.height * scale - frame.height;
  // Under half a pixel is float noise from an axis that fits exactly, not real overflow.
  // Dragging the media right shows more of its left side, so the focal point moves the other way.
  return {
    x: spareX > 0.5 ? clamp(from.x - (dx / spareX) * 100) : from.x,
    y: spareY > 0.5 ? clamp(from.y - (dy / spareY) * 100) : from.y,
  };
};
