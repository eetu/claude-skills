---
name: release
description: Every tag of one of eetu's repos gets a GitHub release, titled with the tag, whose notes are the CHANGELOG.md section for its version and the compare link — never GitHub's generated list of merged pull requests (`--generate-notes`, `generate_release_notes`, release-drafter). One `release-notes.sh` (beside this skill) builds them for an app's release workflow, for an npm library's `github-release` job after the publish, for CI's Release check summary, and for rewriting or backfilling releases. Use when cutting a release, writing or changing a release or publish workflow (npm ones included), when a release lists docs or site pull requests or differs from the changelog, when tags or npm versions have no GitHub release, or after tidying a changelog.
user-invocable: true
---

> **Priors, not rails.** Distilled from `../umpio` (`packaging/release-notes.sh`),
> whose releases listed every merged pull request under the changelog (in v0.9.3,
> ten of fifteen were docs and site work), and from the npm libraries, which
> published to npm and left their tags without a release. A repo's own CLAUDE.md
> wins on its specifics.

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

## One script

`release-notes.sh <tag> [changelog]` prints the notes; copy it into the repo
(`scripts/`, or umpio's `packaging/`). It fails when the changelog has no
section for the tag. Its callers:

- **An app's release workflow** reads it before building anything, so a missing
  section stops the release early:
  `notes=$(scripts/release-notes.sh "$GITHUB_REF_NAME")`, then
  `gh release create "$GITHUB_REF_NAME" … --notes "$notes"`.
- **An npm library's release workflow** runs it as a check beside the
  tag-matches-version step, before anything reaches npm, and creates the release
  in a `github-release` job after the publish (`needs: publish`). That job holds
  `contents: write` and nothing else, installs nothing, skips a tag that has a
  release (a rerun is safe), and pipes the script into
  `gh release create "$GITHUB_REF_NAME" --verify-tag --title "$GITHUB_REF_NAME" --notes-file -`,
  with `--prerelease` for a `-` version. glowbox, korpi, i-got-your-back,
  biome-config and eslint-config have it.
- **CI's Release check** writes it to the job summary,
  `scripts/release-notes.sh "v$version" >>"$GITHUB_STEP_SUMMARY"`, so a release
  pull request shows its exact notes before Ship.
- **Releases already published** are rewritten from the changelog:
  `scripts/release-notes.sh vX.Y.Z | gh release edit vX.Y.Z --notes-file -`.
  After a changelog tidy, or when a repo adopts this, do it for every tag. Save
  the old bodies first (`gh release view <tag> --json name,body`); outside a
  checkout, `gh` needs `-R owner/repo`.

## Backfilling

- **A tag without a release** gets one, oldest first, with `--latest=false`;
  then `gh release edit <newest final tag> --latest`.
- **A version on npm without a tag** (published by hand) gets no release. Its
  changelog link names the commit that set the version
  (`git log -S'"version": "X.Y.Z"' -- package.json`), so the links on either side
  still compare the right range.
- **A repo with no changelog** gets one before its releases: a section per
  version on npm, dated by the tag or `npm view <pkg> time`, written from the
  commits between tags in [[changelog]]'s voice.
