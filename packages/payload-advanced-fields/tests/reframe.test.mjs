import assert from 'node:assert/strict';
import test from 'node:test';

import { reframeField } from '../dist/reframe-field/server/field.js';
import { dragFocal, normalizeFocal } from '../dist/reframe-field/shared/focal.js';

test('reframe field is one admin field: a custom upload plus a hidden focal point', () => {
  const field = reframeField({ name: 'hero', label: 'Hero', relationTo: 'files', aspectRatio: '4 / 5', required: true });
  const [media, focal] = field.fields;

  assert.equal(field.type, 'group');
  assert.equal(field.label, false);
  assert.equal(media.type, 'upload');
  assert.equal(media.label, 'Hero');
  assert.equal(media.relationTo, 'files');
  assert.equal(media.required, true);
  assert.deepEqual(media.admin.components.Field, {
    path: '@studio123/payload-advanced-fields/reframe/client',
    exportName: 'ReframeField',
    clientProps: { aspectRatio: '4 / 5' },
  });
  assert.equal(focal.name, 'focal');
  assert.equal(focal.admin.hidden, true);
  assert.deepEqual(focal.defaultValue, { x: 50, y: 50 });
  assert.deepEqual(focal.hooks.beforeValidate[0]({ value: { x: 140, y: '3' } }), { x: 100, y: 50 });
});

test('normalizeFocal clamps and rounds, and centres anything unusable', () => {
  assert.deepEqual(normalizeFocal({ x: -4, y: 33.6 }), { x: 0, y: 34 });
  assert.deepEqual(normalizeFocal(null), { x: 50, y: 50 });
  assert.deepEqual(normalizeFocal({ x: NaN, y: Infinity }), { x: 50, y: 50 });
});

test('dragFocal moves against the drag, only along the axis that overflows', () => {
  // A 200x100 image in a 100x100 frame is scaled to fit the height, leaving 100px spare across.
  const frame = { width: 100, height: 100 };
  const media = { width: 200, height: 100 };
  assert.deepEqual(dragFocal({ x: 50, y: 50 }, 25, 40, frame, media), { x: 25, y: 50 });
  assert.deepEqual(dragFocal({ x: 50, y: 50 }, -500, 0, frame, media), { x: 100, y: 50 });
  // 16:9 in a square frame whose height scales with float noise must not move y.
  assert.deepEqual(dragFocal({ x: 50, y: 50 }, 0, 10, { width: 333.33, height: 333.33 }, { width: 1600, height: 900 }), {
    x: 50,
    y: 50,
  });
});

test('reframe field accepts positive numbers and width / height ratios', () => {
  for (const aspectRatio of ['16 / 9', '4/5', '1', '2.35 / 1', '1.5', ' 21 / 9 ', '.75'])
    assert.equal(reframeField({ name: 'hero', aspectRatio }).fields[0].admin.components.Field.clientProps.aspectRatio, aspectRatio);
});

test('reframe field throws at config time on an aspect ratio CSS would ignore', () => {
  for (const aspectRatio of ['16:9', '16x9', '', 'auto', '0', '16 / 0', '-1', '16 / 9 / 2', 'wide', 16])
    assert.throws(() => reframeField({ name: 'hero', aspectRatio }), /reframeField "hero": aspectRatio must be/);
});
