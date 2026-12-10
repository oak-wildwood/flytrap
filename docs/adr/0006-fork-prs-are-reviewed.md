# Fork pull requests are reviewed, so the adapter's fork skip is turned off

Since 1.0.288, `claude-code-action` skips any run on a pull request from a fork unless
`allow_fork_prs` is `'true'`. A skip is a green step with no `structured_output`, which Flytrap
reports as a failed Review. Flytrap sets `allow_fork_prs: 'true'` on its Adapter call, so a
`@flytrap` comment on a fork PR gets a Review, as it did before that release.

Reviewing contributors' PRs is much of what a reviewer is for, and Flytrap already has the
protections the skip stands in for. Only a commenter with write access starts a run (ADR 0004).
The model has `Read`, `Glob` and `Grep` and nothing else, and never writes to GitHub (ADR 0003).
The head commit is checked out without credentials, and nothing in it is installed, built or run.
Flytrap never asks the model to push, so the `pr-N` branch that `claude-code-action` warns about is
never created.

This rests on all four holding: the write-access check, the read-only tools, a checkout that holds
no credentials and is never run, and a model that is never asked to push. Changing any one of them
takes away the reason fork PRs are safe to review, so reconsider
this before doing so.

`claude-code-action`'s security guide also advises against checking out an untrusted head into the
workspace root before the action runs, and Flytrap does exactly that so the model can read the
changed files. That was already so before the skip existed, and it applies to a same-repository
branch from any contributor as much as to a fork. It is the weakest part of this decision: the
checkout puts the PR's own agent configuration where the Harness looks for it.

What covers it is in `claude-code-action`, not here. Before the model starts on any pull request,
comment-triggered runs included, it replaces `.claude/`, `.mcp.json`, `.claude.json`, `CLAUDE.md`,
`CLAUDE.local.md`, `AGENTS.md`, `.gitmodules`, `.ripgreprc` and `.husky/` at the repository root
with the default branch's copies, and it turns git hooks off when the PR's author has no write
access. This was read from its source (`main` at `d305b0f`, December 2026), not seen in a run. Its guide says the swap does
not cover symbolic links or files that those configs name. A subdirectory checkout passed with
`--add-dir`, which the guide recommends, would stop depending on that swap; it is not done yet.

One consequence shows up in Reviews: the root `AGENTS.md` and `CLAUDE.md` that the model reads as
Conventions are the default branch's, so a PR that edits them is reviewed against the rules as
they were. Ones in subdirectories are not swapped and are read as the PR has them.

**Considered:** leaving the default and documenting that fork PRs aren't reviewed. It is the safest
setting, but it drops a documented feature for every adopter and leaves a maintainer's `@flytrap`
on a fork PR answered with a failure. **Also considered:** an adopter-facing input to choose. It
moves a security decision to people who have less context than this file, and a fork PR would
fail by default with no hint that an input exists.
