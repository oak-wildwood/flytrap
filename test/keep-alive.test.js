import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// GitHub disables a public repository's scheduled workflows after 60 days without activity, and
// model-drift.yml's keep-alive job re-enables them monthly (ADR 0009). A scheduled workflow it
// doesn't list would quietly stop after two quiet months.
const dir = new URL('../.github/workflows/', import.meta.url);

test('the keep-alive job enables every scheduled workflow', () => {
  const scheduled = readdirSync(dir)
    .filter((name) => /\.ya?ml$/.test(name))
    .filter((name) => /^\s*schedule:\s*$/m.test(readFileSync(new URL(name, dir), 'utf8')))
    .sort();
  const keepAlive = readFileSync(new URL('model-drift.yml', dir), 'utf8');
  const listed = keepAlive.match(/for workflow in ([^;]+);/)[1].trim().split(/\s+/).sort();
  assert.ok(scheduled.includes('flytrap-eval.yml'), 'found the scheduled workflows');
  assert.deepEqual(listed, scheduled);
});
