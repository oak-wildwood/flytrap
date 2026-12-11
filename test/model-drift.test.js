import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODELS } from '../src/model.js';
import { findDrift, parseId, parseReplacements, parseStatusTable, renderReport } from '../scripts/model-drift.js';

const page = readFileSync(new URL('./fixtures/model-deprecations.md', import.meta.url), 'utf8');

test('the status table is read row by row, without its header', () => {
  const rows = parseStatusTable(page);
  assert.equal(rows.length, 12);
  assert.deepEqual(rows[0], {
    id: 'claude-fable-5-2',
    state: 'Active',
    deprecated: 'N/A',
    retires: 'Not sooner than November 9, 2027',
  });
  assert.equal(rows.find((row) => row.id === 'claude-sonnet-4-5-20250929').state, 'Retired');
});

test('a page that no longer has the table fails instead of reporting no drift', () => {
  assert.throws(() => parseStatusTable('# Model deprecations\n\nNothing here.'), /Model status/);
  assert.throws(() => parseStatusTable('## Model status\n\nMoved elsewhere.\n'), /no rows/);
  assert.throws(
    () => parseStatusTable('## Model status\n\n| API model name | Current state |\n| --- | --- |\n| claude-x | Sunset |\n'),
    /unknown model state "Sunset"/,
  );
});

test('replacements come from the deprecation history, not the parameter table', () => {
  const replacements = parseReplacements(page);
  assert.equal(replacements.get('claude-opus-4-5-20251101'), 'claude-opus-5-5');
  assert.equal(replacements.has('temperature'), false);
});

test('model IDs parse to a family and a version', () => {
  assert.deepEqual(parseId('claude-haiku-4-5-20251001'), { family: 'haiku', version: [4, 5] });
  assert.deepEqual(parseId('claude-opus-5'), { family: 'opus', version: [5, 0] });
  assert.deepEqual(parseId('claude-opus-4-20250514'), { family: 'opus', version: [4, 0] });
  assert.equal(parseId('claude-mythos-5-2'), null, 'not a family Flytrap offers');
  assert.equal(parseId('claude-3-haiku-20240307'), null);
});

test("today's model list has no drift against today's page", () => {
  assert.deepEqual(findDrift(MODELS, page), []);
  assert.equal(renderReport([], 'https://example.test/page.md'), '');
});

test('a retired or unlisted model is reported, a deprecated one is not', () => {
  const models = {
    ...MODELS,
    'claude-sonnet-4-5-20250929': ['sonnet4.5'],
    'claude-opus-4-5-20251101': ['opus4.5'],
    'claude-opus-3-20240229': ['opus3'],
  };
  const drift = Object.fromEntries(findDrift(models, page).map(({ id, problem }) => [id, problem]));
  assert.match(drift['claude-sonnet-4-5-20250929'], /retired.*recommends `claude-sonnet-5-5`/);
  assert.equal(drift['claude-opus-4-5-20251101'], undefined, 'still served, so it stays listed');
  assert.match(drift['claude-opus-3-20240229'], /not on the model status table/);
  assert.equal(Object.keys(drift).length, 2);
});

test('a newer active model in a family is reported, an older or other-family one is not', () => {
  const models = {
    'claude-fable-5-2': ['fable'],
    'claude-opus-5-5': ['opus'],
    'claude-sonnet-5-5': ['sonnet'],
    'claude-haiku-4-5-20251001': ['haiku', 'haiku4.5'],
  };
  const drift = findDrift(models, page);
  assert.deepEqual(drift.map(({ id }) => id), ['claude-haiku-5-5']);
  assert.match(drift[0].problem, /newer than `claude-haiku-4-5-20251001`, which `haiku` points at now/);
});

test('the report names each finding and how to fix it', () => {
  const report = renderReport(
    [{ id: 'claude-haiku-5-5', problem: 'is newer.' }],
    'https://platform.claude.com/docs/en/about-claude/model-deprecations.md',
  );
  assert.match(report, /^- `claude-haiku-5-5` is newer\.$/m);
  assert.match(report, /\(https:\/\/platform\.claude\.com\/docs\/en\/about-claude\/model-deprecations\)/);
  assert.match(report, /AGENTS\.md/);
});
