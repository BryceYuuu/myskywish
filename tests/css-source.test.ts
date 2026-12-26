import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';

const project = dirname(dirname(fileURLToPath(import.meta.url)));
const source = join(project, 'src');
const within = (base: string, file: string) => {
  const path = relative(base, resolve(file));
  return path === '' || (!path.startsWith('..') && !isAbsolute(path));
};

test('实际 Tailwind 编译只监听源码目录，保留实用类和页面样式', async () => {
  const from = join(source, 'app', 'globals.css');
  const result = await postcss([tailwind({ base: project, optimize: false })]).process(await readFile(from, 'utf8'), { from });
  const files = result.messages.filter(message => message.type === 'dependency').map(message => String(message.file));
  const directories = result.messages.filter(message => message.type === 'dir-dependency').map(message => String(message.dir));
  // Tailwind's own imported stylesheets are build dependencies, not source scanning.
  const scannedFiles = files.filter(file => !within(join(project, 'node_modules'), file));
  assert.ok(scannedFiles.includes(join(source, 'components', 'explorer.tsx')), 'actual source file must be scanned');
  assert.ok(directories.length > 0, 'PostCSS must register source directory dependencies');
  for (const file of scannedFiles) assert.ok(within(source, file), `generated or unrelated file is watched: ${file}`);
  for (const directory of directories) assert.ok(within(source, directory), `directory outside src is watched: ${directory}`);

  // This candidate exists only in the test file and must not enter the output.
  const outsideSourceCandidate = 'text-[123.456px]';
  assert.ok(!result.css.includes('123.456px'), `${outsideSourceCandidate} leaked from tests into application CSS`);
  const selectors = new Set<string>();
  result.root.walkRules(rule => { selectors.add(rule.selector); });
  assert.ok(selectors.has('.sr-only'), 'Tailwind utility used by source must remain');
  for (const selector of ['.home-scene', '.site-header', '.button-primary']) {
    assert.ok(selectors.has(selector), `application style disappeared: ${selector}`);
  }
});
