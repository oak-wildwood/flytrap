# claude-code-action is pinned to one commit

`action.yml` calls `anthropics/claude-code-action` at an exact commit SHA, with its release tag in a
comment, and Dependabot opens a pull request when a new release comes out. Before this it used the
action's floating `@v1` tag.

Under `@v1`, every adopter ran whatever the action's maintainers last released, the moment they
released it, with no Flytrap release in between. Release 1.0.288 started skipping fork pull
requests by default, and that turned every `@flytrap` on a fork PR into a failed job for every
adopter, found only by reading the action's changelog (ADR 0006). A skip is a green step with empty
outputs, so it doesn't show up as the action failing; only Flytrap's own post step notices.

Pinned, an upstream change reaches adopters only after a Dependabot PR is read, merged, and
released, and the Flytrap version an adopter pins means one exact set of behavior. A SHA rather
than a version tag because tags can be moved.

The cost is that the action's own fixes, security fixes included, also wait for a Flytrap release.
That is why Dependabot checks weekly and why a merged bump is a reason to cut a patch release
(README, "Releasing").

The eval workflow pins the same commit, so the eval measures what Reviews run;
`test/eval-workflow.test.js` checks the two match.

**Considered:** staying on `@v1` and watching the changelog. That is what missed 1.0.288. **Also
considered:** pinning a version tag such as `@v1.0.296`. It reads better, but a tag can be moved,
and Dependabot updates a SHA pin with a version comment just as well.
