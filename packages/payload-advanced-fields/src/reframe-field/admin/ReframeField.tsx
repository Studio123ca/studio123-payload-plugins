'use client';

import {
  Button,
  FieldDescription,
  FieldError,
  FieldLabel,
  Pill,
  UploadField,
  fieldBaseClass,
  useConfig,
  useDocumentDrawer,
  useField,
  useListDrawer,
  useTranslation,
} from '@payloadcms/ui';
import type { UploadFieldClientProps } from 'payload';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { DEFAULT_FOCAL, dragFocal, normalizeFocal, type Focal } from '../shared/focal.js';

type Props = UploadFieldClientProps & { aspectRatio?: string };
type MediaDoc = { id?: number | string; url?: string; mimeType?: string; alt?: string };

// Past this many px a press is a drag, not a click.
const DRAG_THRESHOLD = 4;
const KEY_STEP = 5;

/** The `media` upload of a reframeField: Payload's own upload UI while empty, then a draggable frame. */
const ReframeField = (props: Props) => {
  const { field, path: pathFromProps, readOnly: readOnlyFromProps, aspectRatio = '16 / 9' } = props;
  const relationTo = field.relationTo as string;
  const { config } = useConfig();
  const { t } = useTranslation();
  const { path, value, setValue, filterOptions, disabled, showError } = useField<MediaDoc | number | string | null>({
    potentiallyStalePath: pathFromProps,
  });
  const focalField = useField<Focal>({ path: path.replace(/media$/, 'focal') });
  const focal = normalizeFocal(focalField.value);
  const readOnly = Boolean(readOnlyFromProps || disabled);
  const id = value && typeof value === 'object' ? value.id : value;

  const [media, setMedia] = useState<MediaDoc | null>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [active, setActive] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; from: Focal; moved: boolean } | null>(null);

  const [EditDrawer, , { openDrawer: openEdit }] = useDocumentDrawer({ collectionSlug: relationTo, id: id ?? undefined });
  const [ChooseDrawer, , { openDrawer: openChoose, closeDrawer: closeChoose }] = useListDrawer({
    collectionSlugs: [relationTo],
    filterOptions,
    uploads: true,
  });

  useEffect(() => {
    setSize(null);
    if (value && typeof value === 'object' && value.url) return setMedia(value);
    if (id == null || id === '') return setMedia(null);
    const controller = new AbortController();
    fetch(`${config.serverURL ?? ''}${config.routes.api}/${relationTo}/${id}?depth=0`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then(setMedia)
      .catch(() => {});
    return () => controller.abort();
  }, [id, value, relationTo, config.serverURL, config.routes.api]);

  // Empty: Payload's upload field handles drop, create new, choose existing and bulk upload.
  if (id == null || id === '') return <UploadField {...props} />;

  const choose = (next: number | string | null) => {
    setValue(next);
    focalField.setValue(DEFAULT_FOCAL);
  };

  const editable = Boolean(size && !readOnly);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!editable || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, from: focal, moved: false };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || !size) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    start.moved = true;
    setDragging(true);
    focalField.setValue(dragFocal(start.from, dx, dy, event.currentTarget.getBoundingClientRect(), size));
  };

  const onPointerUp = () => {
    drag.current = null;
    setDragging(false);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: [-KEY_STEP, 0], ArrowRight: [KEY_STEP, 0], ArrowUp: [0, -KEY_STEP], ArrowDown: [0, KEY_STEP] }[
      event.key
    ];
    if (!editable || !step) return;
    event.preventDefault();
    focalField.setValue(normalizeFocal({ x: focal.x + step[0], y: focal.y + step[1] }));
  };

  const fieldId = `field-${path.replace(/\./g, '__')}`;
  const showOverlay = active || dragging;
  const overlay = (style: CSSProperties): CSSProperties => ({
    position: 'absolute',
    opacity: showOverlay ? 1 : 0,
    transition: 'opacity 150ms',
    ...style,
  });
  const mediaStyle: CSSProperties = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: `${focal.x}% ${focal.y}%`,
    pointerEvents: 'none',
  };

  return (
    <div className={[fieldBaseClass, 'reframe-field', showError && 'error'].filter(Boolean).join(' ')}>
      <FieldLabel htmlFor={fieldId} label={field.label} path={path} required={field.required} />
      <div
        style={{ position: 'relative' }}
        onPointerEnter={() => setActive(true)}
        onPointerLeave={() => setActive(false)}
        onFocus={() => setActive(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setActive(false);
        }}
      >
        <FieldError path={path} showError={showError} />
        <div
          id={fieldId}
          className="reframe-field__frame"
          tabIndex={editable ? 0 : undefined}
          role="img"
          aria-label={`${media?.alt || 'Media'}, framed ${focal.x}% across and ${focal.y}% down. Drag or use the arrow keys to reframe.`}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={{
            position: 'relative',
            aspectRatio,
            overflow: 'hidden',
            borderRadius: 'var(--field-border-radius)',
            border: `var(--stroke-width-small) solid var(${showError ? '--field-color-border-error' : '--field-color-border'})`,
            background: 'var(--field-color-bg)',
            cursor: editable ? (dragging ? 'grabbing' : 'grab') : undefined,
            touchAction: 'none',
            userSelect: 'none',
          }}
        >
          {media?.url &&
            (media.mimeType?.startsWith('video/') ? (
              <video
                src={media.url}
                muted
                loop
                autoPlay
                playsInline
                style={mediaStyle}
                onLoadedMetadata={(event) =>
                  setSize({ width: event.currentTarget.videoWidth, height: event.currentTarget.videoHeight })
                }
              />
            ) : (
              <img
                src={media.url}
                alt=""
                draggable={false}
                style={mediaStyle}
                onLoad={(event) =>
                  setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })
                }
              />
            ))}
          {editable && (
            <span style={overlay({ bottom: 8, left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none' })}>
              <Pill pillStyle="dark" size="small" rounded aria-label="Drag to reframe">
                Drag to reframe
              </Pill>
            </span>
          )}
        </div>
        <div style={overlay({ top: 10, right: 10, display: 'flex', gap: 6 })}>
          <Button buttonStyle="pill" margin={false} onClick={() => openEdit()}>
            {t('general:edit')}
          </Button>
          {!readOnly && (
            <>
              <Button buttonStyle="pill" margin={false} onClick={() => openChoose()}>
                {t('upload:replaceFile')}
              </Button>
              <Button buttonStyle="pill" margin={false} onClick={() => choose(null)}>
                {t('general:remove')}
              </Button>
            </>
          )}
        </div>
      </div>
      <FieldDescription description={field.admin?.description} path={path} />
      <EditDrawer onSave={({ doc }) => setMedia(doc as MediaDoc)} />
      <ChooseDrawer
        onSelect={({ doc }) => {
          choose(doc.id);
          closeChoose();
        }}
      />
    </div>
  );
};

export default ReframeField;
