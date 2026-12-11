# A monthly workflow checks the model list and keeps the schedules alive

`.github/workflows/model-drift.yml` runs on the 8th of each month. It compares `src/model.js` with
Anthropic's model status table and opens a `claude-task` issue when the list is out of date, and it
re-enables the repository's scheduled workflows so GitHub's inactivity rule can't turn them off.

**Model drift.** The model list goes stale from outside the repo: a family gets a newer model, or a
listed one is deprecated and then retired, after which requests to it fail. Until now that was
found by a person noticing. The check reads the Markdown version of the deprecations page rather
than the Models API, because the API needs an API key and this repo only has
`CLAUDE_CODE_OAUTH_TOKEN`; it is plain code, so it costs no usage. It fails when the page no longer
has the table it reads, so a format change shows as a failed run instead of a quiet "no drift". It
does not report a deprecated model: AGENTS.md keeps one listed while it is still served, so
the issue would have nothing to fix until the model retires, and a retired one is reported. It
opens an issue rather than a pull request so the fix goes through the Nightly and normal review, and
because a model change is an adopter-visible change that needs a release (ADR 0005).

**Keep-alive.** GitHub disables scheduled workflows in a public repository after 60 days without
repository activity, with no notice. The canary (ADR 0008) exists to catch breakage while nobody is
looking, which is exactly when that rule would stop it. Enabling a workflow through the API resets
the counter; that is what `gh-workflow-immortality` and `keepalive-workflow` rely on. The job
enables `flytrap-eval.yml`, `claude-nightly.yml` and `model-drift.yml` itself, monthly, well inside
60 days. It skips a workflow whose state is `disabled_manually`, so turning one off by hand sticks.
Add any new scheduled workflow to its list.

**Considered:** pushing an empty commit to keep the repository active, which adds noise to the
history this repo squash-merges to keep clean. **Also considered:** a Claude scheduled task doing
the drift check, which works but spends usage on what a table comparison answers, and reports in a
chat instead of an issue the Nightly can act on.
