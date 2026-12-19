---
name: release
description: Every tag of one of eetu's repos gets a GitHub release, titled with the tag, whose notes are the CHANGELOG.md section for its version and the compare link — never GitHub's generated list of merged pull requests (`--generate-notes`, `generate_release_notes`, release-drafter). The `eetu/actions/release-notes` action builds them, checks the section exists before a publish, and creates the release; an app's release workflow, an npm library's `github-release` job after the publish, and CI's Release check summary all use it, and its script rewrites or backfills releases already published. Use when cutting a release, writing or changing a release or publish workflow (npm ones included), when a release lists docs or site pull requests or differs from the changelog, when tags or npm versions have no GitHub release, or after tidying a changelog.
user-invocable: true
---

> **Priors, not rails.** Distilled from `../umpio`, whose releases listed every
> merged pull request under the changelog (in v0.9.3, ten of fifteen were docs
> and site work), and from the npm libraries, which published to npm and left
> their tags without a release. A repo's own CLAUDE.md wins on its specifics.

# release

A release page is read by someone deciding whether to upgrade. It says what the
changelog says for that version ([[changelog]]). The flow that gets there
(release branch, Ship, tag, dispatch) is [[gh-workflows]]'s; publishing a
package is [[npm-release]]'s.

## The notes

- **The version's changelog section, then its compare link**:
  `**Full Changelog**: https://github.com/<owner>/<repo>/compare/vPREV...vX.Y.Z`,
  taken from the changelog's own link reference for the version.
- **Never GitHub's generated notes.** `gh release create --generate-notes`,
  `generate_release_notes: true` and release-drafter list every pull request
  merged since the last tag: docs, site, logo and CI work, dependency bumps, and
  the release pull request itself, none of which a user acts on.
- The title is the tag. A prerelease (`vX.Y.Z-rc.1`) is marked one and gets its
  own section if the changelog has one, else X.Y.Z's; its link ends at its tag.
  The first release links nothing.
- The section's links are absolute: a release page resolves a relative one
  against nothing.

## The action

[`eetu/actions/release-notes`](https://github.com/eetu/actions) (`../actions`)
holds the only copy of the logic; a repo pins it by commit, version beside it,
and Dependabot's `github-actions` updates move the pin. It fails when the
changelog has no section for the tag, outputs `notes-file`, and with
`create: true` makes the release (a tag that has one is skipped, so a rerun is
safe). Its uses:

- **An npm library** checks before anything reaches npm, a step beside the
  tag-matches-version one, and releases in a job after the publish that holds
  `contents: write` and installs nothing:

  ```yaml
  github-release:
    needs: publish
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@<sha> # v7.0.1
      - uses: eetu/actions/release-notes@<sha> # v1.0.0
        with:
          create: true
  ```

  glowbox, korpi, i-got-your-back, biome-config and eslint-config have it.

- **An app whose release carries assets** (umpio, mcp-mesh-bridge) reads the
  notes before building anything, so a missing section stops the release early,
  and passes `steps.<id>.outputs.notes-file` to its own
  `gh release create … --notes-file`.
- **CI's Release check** writes the file to `$GITHUB_STEP_SUMMARY`, so a release
  pull request shows its exact notes before Ship.

A change to the action is a pull request to `eetu/actions` with its changelog
line, then a tag, which releases itself through the action.

## Releases already published

`../actions/release-notes/release-notes.sh <tag> [changelog]` prints the notes
from a checkout of the repo:
`release-notes.sh vX.Y.Z | gh release edit vX.Y.Z --notes-file -`. After a
changelog tidy, or when a repo adopts this, do it for every tag. Save the old
bodies first (`gh release view <tag> --json name,body`); outside a checkout,
`gh` needs `-R owner/repo`.

- **A tag without a release** gets one, oldest first, titled with the tag, with
  `--latest=false` (and `--prerelease` for a `-` version); then
  `gh release edit <newest final tag> --latest`.
- **A version on npm without a tag** (published by hand) gets no release. Its
  changelog link names the commit that set the version
  (`git log -S'"version": "X.Y.Z"' -- package.json`), so the links on either side
  still compare the right range.
- **A repo with no changelog** gets one before its releases: a section per
  version on npm, dated by the tag or `npm view <pkg> time`, written from the
  commits between tags in [[changelog]]'s voice.
