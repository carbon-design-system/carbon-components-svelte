# Maintainer guide

This guide covers merging pull requests, releasing, and the checklist after a release.

The following applies only to project maintainers.

## Merging

| Do | Why |
| --- | --- |
| Merge in batches of PRs that touch different files. Check the combined result locally: apply the batch to a branch off master and run the [Checks](checks.md). Then merge it back to back, and wait for master's run to pass before the next batch | A PR runs only the tests its changes select; master runs every suite. One batch per run means a failure names the few PRs that could have caused it. |
| Expect no master run for a docs-only PR | `checks.yml` skips Markdown and `docs/**`, apart from the docs files tests import, on master as on a PR. It can merge at any time. |
| After a stacked PR's parent merges, replay only the child's own commits onto master (`git rebase --onto origin/master <old-parent-head> <child-branch>`) and push it before merging | GitHub retargets the child to master, but the rebase merge gave the parent's commits new hashes, so the child would otherwise list them again. |
| Recreate a PR whose branch is on a personal fork as a branch on this repository, and open a replacement PR that says `Supersedes #N` | A stacked PR can only target a branch in this repository, and whether a maintainer can push a rebase to a fork depends on the fork's settings. |

## Release

This library publishes to NPM with [provenance](https://docs.npmjs.com/generating-provenance-statements) via a [GitHub workflow](https://github.com/carbon-design-system/carbon-components-svelte/blob/master/.github/workflows/release.yml).

Pushing a tag that starts with `v` (for example `v0.81.1`) triggers the workflow. It runs `bun ci` and `bun run release:build` (generates docs and types, strips doc comments, builds every CSS theme, and prunes `package.json`), checks the package contents with `scripts/check-package-contents.ts`, then publishes to NPM.

On a clean `master` branch, run `bun run release`. That will:

- Bump the semantic version in `package.json`
- Generate notes in `CHANGELOG.md`

It does not commit or tag. Do that manually:

```sh
# 1. Commit the changes using the new version as the commit message.
git commit -am "v0.81.1"

# 2. Create a tag.
git tag v0.81.1

# 3. Push the tag to the remote.
# This triggers the `release.yml` workflow to publish a new package to NPM (with provenance).
git push origin v0.81.1
```

If the workflow succeeds, the [`release.yml` workflow](https://github.com/carbon-design-system/carbon-components-svelte/actions/workflows/release.yml) publishes the new version to NPM.

Once a stable version is on NPM, the same workflow deploys the docs site from the tag's commit, so the site shows what `npm install` gets. A `-next` tag leaves it alone, and pushes to master wait for the next release.

| Do | Why |
| --- | --- |
| Fix the docs between releases by running "Deploy docs" from the latest release tag | A run from master would publish docs for changes no release has yet. |
| Leave auto-deploy off on the Render service | Each deploy names its commit, which turns auto-deploy off. Turned back on, Render deploys every push to master again. |

## Post-release checklist

After the release is on NPM:

1. Create a [new release](https://github.com/carbon-design-system/carbon-components-svelte/releases/new) on GitHub. Click "Generate release notes" to list changes by commit with PR and author metadata. Drop notes that do not matter for the release (for example CI-only changes).

2. Mark it as the latest release.

3. Add screenshots for the release notes. The notes mark each spot with `<!-- screenshot: ... -->`; follow [Release screenshots](../docs/release-screenshots.md) to generate them.

4. On each related PR or issue, confirm the fix shipped. Future readers will want to know which version picked it up.

```md
Released in [v0.81.1](https://github.com/carbon-design-system/carbon-components-svelte/releases/tag/v0.81.1).
```
