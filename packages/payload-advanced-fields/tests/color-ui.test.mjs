import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { build } from 'esbuild';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { act, createElement } from 'react';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));
await mkdir(resolve(packageRoot, '.cache'), { recursive: true });
const directory = await mkdtemp(resolve(packageRoot, '.cache/color-ui-'));
const entry = resolve(directory, 'components.mjs');
const fixture = resolve(packageRoot, 'tests/fixtures/color-ui.tsx');
await build({
  entryPoints: [fixture],
  outfile: entry,
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  plugins: [
    {
      name: 'payload-ui-fixture',
      setup(build) {
        build.onResolve({ filter: /^@payloadcms\/ui(\/|$)/ }, () => ({ path: fixture }));
      },
    },
  ],
});

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  pretendToBeVisual: true,
});
for (const name of [
  'window',
  'Window',
  'document',
  'HTMLElement',
  'Element',
  'Node',
  'Event',
  'MouseEvent',
  'MutationObserver',
  'DOMRect',
  'requestAnimationFrame',
  'cancelAnimationFrame',
])
  globalThis[name] = dom.window[name];
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { createRoot } = await import('react-dom/client');
const { ColorField, Fixture } = await import(pathToFileURL(entry));
const root = createRoot(document.querySelector('#root'));

after(async () => {
  await act(async () => root.unmount());
  dom.window.close();
  await rm(directory, { recursive: true, force: true });
});

const pickerTypes = [
  'sketch',
  'block',
  'swatches',
  'compact',
  'slider',
  'github',
  'material',
  'colorful',
  'wheel',
  'chrome',
];

test('every picker type renders without passing unknown props to the DOM', async () => {
  const errors = [];
  const consoleError = console.error;
  console.error = (...args) => errors.push(args.map(String).join(' '));
  try {
    for (const pickerType of pickerTypes) {
      await act(async () =>
        root.render(
          createElement(
            Fixture,
            { key: pickerType, path: 'color' },
            createElement(ColorField, {
              key: pickerType,
              path: 'color',
              field: { name: 'color', type: 'json', label: 'Colour' },
              pickerType,
              presetColors: ['#ff0000', '#00ff00'],
            }),
          ),
        ),
      );
      const toggle = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Select Color'));
      if (toggle) await act(async () => toggle.click());
    }
  } finally {
    console.error = consoleError;
  }
  assert.deepEqual(
    errors.filter((message) =>
      /does not recognize|Unknown (event handler )?prop|Received `(true|false)` for a non-boolean/.test(message),
    ),
    [],
  );
});

test('preset colors reach the picker props that take them', async () => {
  for (const pickerType of ['sketch', 'block', 'github']) {
    await act(async () =>
      root.render(
        createElement(
          Fixture,
          { key: pickerType, path: 'color' },
          createElement(ColorField, {
            path: 'color',
            field: { name: 'color', type: 'json', label: 'Colour' },
            pickerType,
            presetColors: ['#123456'],
          }),
        ),
      ),
    );
    const toggle = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Select Color'));
    await act(async () => toggle.click());
    const swatches = [...document.querySelectorAll('[title]')].map((el) => el.getAttribute('title').toLowerCase());
    assert.ok(swatches.includes('#123456'), `${pickerType} shows the preset`);
  }
});
