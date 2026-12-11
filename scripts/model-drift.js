#!/usr/bin/env node
// Compares src/model.js with Anthropic's model status table and says what is out of date: a listed
// model that is deprecated, retired or gone from the table, and a newer active model in a family
// Flytrap names. .github/workflows/model-drift.yml runs it monthly and turns a non-empty result into
// a claude-task issue, which the Nightly workflow picks up and fixes as a pull request.
//
// It reads the page's Markdown, not an API: the Models API needs an API key, and this repo only
// has CLAUDE_CODE_OAUTH_TOKEN. If the page stops looking like it does today, it fails rather than
// guessing, so a format change shows up as a failed run instead of a silent "all clear".
//
// Usage: node scripts/model-drift.js [--page <file>]
//   Prints the report as Markdown on stdout (empty when nothing is out of date). Reads the page from
//   <file> when given, else fetches $MODEL_DRIFT_URL or the default URL below.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { MODELS } from '../src/model.js';

export const DEPRECATIONS_URL = 'https://platform.claude.com/docs/en/about-claude/model-deprecations.md';

// The families a bare name in src/model.js can mean (ADR 0005). Others on the page, such as
// mythos, aren't offered by Flytrap, so a new one of those isn't drift.
const FAMILIES = ['fable', 'opus', 'sonnet', 'haiku'];

/**
 * The rows of the "## Model status" table, as `{ id, state, deprecated, retires }`.
 * @param {string} page
 */
export function parseStatusTable(page) {
  const lines = page.split('\n');
  const heading = lines.findIndex((line) => /^##\s+Model status\s*$/.test(line));
  if (heading === -1) throw new Error('no "## Model status" heading on the deprecations page');
  const rows = [];
  let inTable = false;
  for (const line of lines.slice(heading + 1)) {
    if (/^##\s/.test(line)) break;
    if (!line.trim().startsWith('|')) {
      if (inTable) break;
      continue;
    }
    inTable = true;
    const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim().replace(/`/g, ''));
    if (/^:?-+:?$/.test(cells[0]) || /^API model name$/i.test(cells[0])) continue;
    const [id, state, deprecated, retires] = cells;
    rows.push({ id, state, deprecated, retires });
  }
  if (rows.length === 0) throw new Error('the "Model status" table on the deprecations page has no rows');
  const states = new Set(rows.map((row) => row.state));
  for (const state of states) {
    if (!['Active', 'Legacy', 'Deprecated', 'Retired'].includes(state)) {
      throw new Error(`unknown model state "${state}" on the deprecations page`);
    }
  }
  return rows;
}

/**
 * The recommended replacement for each deprecated model ID, from the "Deprecation history" tables.
 * @param {string} page
 * @returns {Map<string, string>}
 */
export function parseReplacements(page) {
  const replacements = new Map();
  for (const match of page.matchAll(/^\|[^|\n]*\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|\s*$/gm)) {
    replacements.set(match[1], match[2]);
  }
  return replacements;
}

/**
 * The family and version of a model ID, or null when it isn't one of FAMILIES.
 * `claude-haiku-4-5-20251001` is haiku [4, 5]; `claude-opus-5` is opus [5, 0].
 * @param {string} id
 */
export function parseId(id) {
  const match = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$/.exec(id);
  if (!match || !FAMILIES.includes(match[1])) return null;
  return { family: match[1], version: [Number(match[2]), Number(match[3] ?? 0)] };
}

const newer = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);

/**
 * What is out of date in `models` (src/model.js's MODELS) against the page.
 * @param {Record<string, string[]>} models
 * @param {string} page
 * @returns {{ id: string, problem: string }[]}
 */
export function findDrift(models, page) {
  const rows = parseStatusTable(page);
  const byId = new Map(rows.map((row) => [row.id, row]));
  const replacements = parseReplacements(page);
  const findings = [];

  for (const id of Object.keys(models)) {
    const row = byId.get(id);
    const replacement = replacements.get(id);
    const instead = replacement ? ` Anthropic recommends \`${replacement}\` instead.` : '';
    if (!row) {
      findings.push({ id, problem: 'is listed in src/model.js but not on the model status table, so it is probably retired.' });
    } else if (row.state === 'Retired') {
      findings.push({ id, problem: `is retired (since ${row.retires}). Requests to it fail.${instead}` });
    } else if (row.state === 'Deprecated') {
      findings.push({ id, problem: `is deprecated and retires ${row.retires}.${instead}` });
    }
  }

  for (const family of FAMILIES) {
    const current = Object.entries(models).find(([, aliases]) => aliases.includes(family))?.[0];
    const currentVersion = current && parseId(current)?.version;
    for (const row of rows) {
      const parsed = parseId(row.id);
      if (!parsed || parsed.family !== family || row.state !== 'Active' || row.id in models) continue;
      if (!currentVersion || newer(parsed.version, currentVersion)) {
        findings.push({
          id: row.id,
          problem: current
            ? `is an active ${family} model newer than \`${current}\`, which \`${family}\` points at now.`
            : `is an active ${family} model, and src/model.js has no \`${family}\` entry.`,
        });
      }
    }
  }
  return findings;
}

/**
 * The issue body for the findings, written for whoever fixes it: the Nightly workflow or a person.
 * @param {{ id: string, problem: string }[]} findings
 * @param {string} source
 */
export function renderReport(findings, source) {
  if (findings.length === 0) return '';
  return `The monthly model drift check found models in \`src/model.js\` that are out of date with [Anthropic's model status table](${source.replace(/\.md$/, '')}):

${findings.map(({ id, problem }) => `- \`${id}\` ${problem}`).join('\n')}

To fix it, follow "A family name belongs to one model" and "An older model stays listed while it is still served" in AGENTS.md:

- For a newer model, add an entry for it and move the bare family name onto it. Keep the older entry under its version name while it is still served.
- For a retired model, remove its entry. For a deprecated one, leave it listed until it retires.
- Update the tests in \`test/model.test.js\` and any README text that names these models.
- Use a \`feat:\` PR title, since adopters get a different model for a family name. A release is needed before adopters get it.

This issue was opened by \`.github/workflows/model-drift.yml\`; the next run rewrites this text if it is still open.
`;
}

async function main() {
  const { values } = parseArgs({ options: { page: { type: 'string' } } });
  const source = process.env.MODEL_DRIFT_URL || DEPRECATIONS_URL;
  let page;
  if (values.page) {
    page = readFileSync(values.page, 'utf8');
  } else {
    const response = await fetch(source);
    if (!response.ok) throw new Error(`fetching ${source}: HTTP ${response.status}`);
    page = await response.text();
  }
  process.stdout.write(renderReport(findDrift(MODELS, page), source));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`model-drift: ${error.message}`);
    process.exit(1);
  });
}
