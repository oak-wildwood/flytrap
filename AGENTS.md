# Agent instructions

Instructions for AI coding agents working in this repository. Humans should read the README.

## What this project is, and why it constrains you

Read from the source this looks like a small CLI with a workflow that reviews this repo's own pull
requests. It is a published GitHub Action: other repositories run `oak-wildwood/flytrap@v1` in
their own workflows, with their own secrets, and get whatever the `v1` tag points at. So the inputs
in `action.yml`, the model names in `src/model.js`, the `@flytrap` comment syntax and what a Review
looks like are a public interface. Changing one changes other people's workflows at the next
release, without them editing anything.

When a change alters what an adopter sees or pays for (an input, a default, which model a name
means, when a Review runs or fails), say so in the README section that covers it, in terms of what
they have to do, if anything. The PR title is all that reaches the release notes.

## Hard rules

- Never give the model a tool beyond `Read`, `Glob` and `Grep`, and never move the permission check
  in `flytrap prepare` later or loosen it. A Review runs with the adopter's secrets on pull requests
  that anyone can open, fork PRs included, and the diff is written by the PR's author. Those two
  things are the whole reason that is safe (ADRs 0003 and 0004).
- Never remove or rename an input in `action.yml`, or change what an existing value means, in a 1.x
  release. Adopters' workflow files name those inputs, and GitHub only warns about an unknown one,
  so their setting is dropped without an error. Add a new input beside the old one, or save it for
  a major version. The one exception is a model family name (`sonnet`, `opus`, `fable`, `haiku`):
  it means the newest listed model of that family and is meant to move when one is added
  (ADR 0005).

## Invariants that are easy to break by accident

- **A family name belongs to one model.** In `src/model.js`, `sonnet`, `opus`, `fable` and `haiku`
  each sit on exactly one entry, the newest of that family. When adding a model, move the family
  name to the new entry rather than copying it: a name listed twice resolves to whichever entry
  comes last.
- **An older model stays listed while it is still served.** Adopters pin versions such as
  `haiku4.5` in comments and in habit. Deleting the entry turns their request into a "can't run"
  comment. Take one out when Anthropic retires the model, not when a newer one arrives.
- **`claude-code-action` is pinned to one commit, in two places.** `action.yml` and
  `.github/workflows/flytrap-eval.yml` name the same SHA, with the release tag in a comment, and a
  test fails if they differ. Never go back to a floating tag such as `@v1`: its 1.0.288 release
  stopped fork Reviews for every adopter with no change here (ADRs 0006 and 0007). Dependabot opens
  the bump PRs. Read the release notes in each one before merging: when the action declines to
  run, its step is still green and `structured_output` is empty, which only shows up as "no
  structured output" from `flytrap post-review`.
- **The two Adapter calls move together.** `action.yml` and `.github/workflows/flytrap-eval.yml`
  make the same `claude-code-action` call. A test compares them, but only their `with:` keys and
  `claude_args`; a new step around one of them is not compared.
- **The canary's model depends on its cron strings.** `.github/workflows/flytrap-eval.yml` picks
  `haiku` when `github.event.schedule` equals the 15th's cron line, and `opus` otherwise, so
  editing that cron line without editing the comparison silently runs every scheduled eval on
  `opus`. Change them together; `test/eval-workflow.test.js` fails if a compared string isn't one
  of the cron lines (ADR 0008).

- **Every scheduled workflow is in the keep-alive list.** `.github/workflows/model-drift.yml`
  re-enables `flytrap-eval.yml`, `claude-nightly.yml` and itself monthly, because GitHub disables a
  public repository's scheduled workflows after 60 days without activity. A new scheduled workflow
  that isn't added there stops on its own after two quiet months (ADR 0009).

## Working in this repo

### Spelling

Write American English everywhere: code, comments, docs, commit messages, PR text, and the
Reviews Flytrap posts. That means behavior, authorization, optimize, judgment and defense, not
behaviour, authorisation, optimise, judgement or defence.

### PR titles become commit messages

This repo squash-merges, and the squashed commit takes the **PR title** as its subject with an
empty body. So the PR title is not a label on a discussion — it is the permanent record of the
change in `git log`, and it is the only part that survives the merge.

Write it as a conventional commit: `type: imperative summary`, lowercase after the colon, no
trailing period, under about 70 characters.

```
feat: add CSV export to the reports page
fix: stop the date filter dropping the last day of the range
test: add coverage for the retry path
docs: record why we hand-roll the parser
ci: run the formatter check on pull requests
refactor: extract the pagination hook
chore: bump the linter to 10.2
```

Use `feat` and `fix` for changes a user would notice, and `refactor` for ones they wouldn't.
`test`, `docs`, `ci` and `chore` cover the rest. When a change spans several types, name the one
that carries the point of the PR rather than the one touching the most files.

Individual commits on the branch don't survive the squash, so they're for the reviewer rather than
for history. Use them to separate things worth reviewing apart — a mechanical reformat from a
behavioral change, say — and don't agonize over their wording.

### Releasing

Adopters pin `@v1`, so a merged change reaches them only when a release is cut. See
[Releasing](README.md#releasing) for when and how. Opening the `chore:` PR that bumps `version` in
`package.json` is fine. Do not run `npm run release` or `scripts/release.sh` unless the user asks
you to in this session: it pushes tags that can't be redone, and it publishes to every adopter.
