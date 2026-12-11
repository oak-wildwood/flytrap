---
title: Model deprecations
---

A trimmed copy of https://platform.claude.com/docs/en/about-claude/model-deprecations.md as of
2026-12-10, for test/model-drift.test.js.

## Model status

Current and recently retired models are listed in the following table with their status:

| API model name | Current state | Deprecated | Tentative retirement date |
| :---- | :---- | :---- | :---- |
| claude-fable-5-2 | Active | N/A | Not sooner than November 9, 2027 |
| claude-mythos-5-2 | Active | N/A | Not sooner than November 9, 2027 |
| claude-fable-5-1 | Active | N/A | Not sooner than September 1, 2027 |
| claude-fable-5 | Active | N/A | Not sooner than June 9, 2027 |
| claude-opus-5-5 | Active | N/A | Not sooner than September 22, 2027 |
| claude-opus-5 | Active | N/A | Not sooner than July 24, 2027 |
| claude-opus-4-5-20251101 | Deprecated | November 23, 2026 | January 22, 2027 |
| claude-opus-4-1-20250805 | Retired | June 5, 2026 | August 5, 2026 |
| claude-sonnet-5-5 | Active | N/A | Not sooner than September 28, 2027 |
| claude-sonnet-4-5-20250929 | Retired | September 30, 2026 | November 30, 2026 |
| claude-haiku-5-5 | Active | N/A | Not sooner than October 7, 2027 |
| claude-haiku-4-5-20251001 | Active | N/A | Not sooner than October 15, 2026 |

## Deprecation history

### 2026-11-23: Claude Opus 4.5 model

| Retirement date | Deprecated model | Recommended replacement |
| ----- | ----- | ----- |
| January 22, 2027 | `claude-opus-4-5-20251101` | `claude-opus-5-5` |

### 2026-09-30: Claude Sonnet 4.5 model

| Retirement date | Deprecated model | Recommended replacement |
| ----- | ----- | ----- |
| November 30, 2026 | `claude-sonnet-4-5-20250929` | `claude-sonnet-5-5` |

## API parameter deprecations

| Parameter | Status | Behavior | Recommended replacement |
| ----- | ----- | ----- | ----- |
| `temperature` | Removed | Returns a 400 error. | Omit it. |
