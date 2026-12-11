# The Rubric eval also runs on a schedule, as a canary

`.github/workflows/flytrap-eval.yml` runs the Rubric eval set on the 1st of each month on `opus` and
on the 15th on `haiku`, as well as by hand. `flytrap eval-report --strict` fails the run when any
fixture gets no usable Review, and a failed scheduled run opens an issue (or comments on the open
one).

Flytrap depends on things outside this repo that change without a commit here:
`claude-code-action`, the models, and the OAuth token. `claude-code-action` 1.0.288 started
skipping fork pull requests, which turned every fork Review into a failed job for every adopter,
and that was found by reading a changelog rather than by anything failing (ADR 0006). ADR 0007
pins the action, which stops its releases from arriving unannounced; this catches what a pin can't,
such as an expired token or a model that stops answering, and a pinned version that breaks on its
own.

**Only a fixture with no usable Review fails the run.** That is a broken Adapter, which is what the
canary is for. A missed planted bug is the model's judgment, it varies between identical runs, and
failing on it would open issues nobody can act on.

**Twice a month, not weekly,** because the eval runs on the repo's `CLAUDE_CODE_OAUTH_TOKEN`, which
shares a subscription's usage limits with every Review, and the maintainer expects to be on a Pro
plan. A break is found within about two weeks.

**Opus on the 1st and haiku on the 15th.** Almost everything the canary watches for (the action, the
token, the tools, the structured output path) doesn't depend on the model, and `haiku` checks it
for much less usage. `opus` is the model Reviews default to, so a monthly `opus` run catches an
`opus`-specific problem and doubles as a real Rubric measurement. The model step tells the two
apart by `github.event.schedule`, so each cron line has to be its own entry and its string has to
match the workflow's expression exactly; `test/eval-workflow.test.js` checks that.

**Considered:** a weekly `opus` run, which would find a break sooner at about four times the usage.
**Also considered:** `haiku` only, which is cheapest but would never notice an `opus`-only problem
and would never measure the Rubric on the model Reviews use.
