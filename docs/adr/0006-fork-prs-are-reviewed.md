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
this before doing either.

`claude-code-action`'s security guide also advises against checking out an untrusted head into the
workspace root before the action runs, and Flytrap does exactly that so the model can read the
changed files. That was already so before the skip existed, and it applies to a same-repository
branch from any contributor as much as to a fork. It is the weakest part of this decision: the
checkout can put the PR's own agent configuration where the Harness looks for it, and how much of
that `claude-code-action` replaces with the base branch's copy has not been checked here.

**Considered:** leaving the default and documenting that fork PRs aren't reviewed. It is the safest
setting, but it drops a documented feature for every adopter and leaves a maintainer's `@flytrap`
on a fork PR answered with a failure. **Also considered:** an adopter-facing input to choose. It
moves a security decision to people who have less context than this file, and a fork PR would
fail by default with no hint that an input exists.
