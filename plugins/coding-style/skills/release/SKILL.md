---
name: release
description: What a GitHub release of one of eetu's repos says — the CHANGELOG.md section for its version and the compare link, nothing else, never GitHub's generated list of merged pull requests (`--generate-notes`, `generate_release_notes`, release-drafter). One `release-notes.sh` (beside this skill) builds them for the release workflow, for CI's Release check summary, and for rewriting releases already published. Use when cutting a release, writing or changing a workflow that creates a GitHub release, when a release lists docs or site pull requests or differs from the changelog, or after tidying a changelog.
user-invocable: true
---

> **Priors, not rails.** Distilled from `../umpio` (`packaging/release-notes.sh`),
> whose releases listed every merged pull request under the changelog: in v0.9.3,
> ten of fifteen were docs and site work. A repo's own CLAUDE.md wins on its
> specifics.

# release

A release page is read by someone deciding whether to upgrade. It says what the
changelog says for that version ([[changelog]]), and no more. The flow that gets
there (release branch, Ship, tag, dispatch) is [[gh-workflows]]'s; publishing a
package is [[npm-release]]'s.

## The notes

- **The version's changelog section, then its compare link**:
  `**Full Changelog**: https://github.com/<owner>/<repo>/compare/vPREV...vX.Y.Z`,
  taken from the changelog's own link reference for the version.
- **Never GitHub's generated notes.** `gh release create --generate-notes`,
  `generate_release_notes: true` and release-drafter list every pull request
  merged since the last tag: docs, site, logo and CI work, and the release pull
  request itself, none of which a user acts on.
- A prerelease (`vX.Y.Z-rc.1`) gets X.Y.Z's section, its link ending at its own
  tag. The first release has no link.
- The section's links are absolute: a release page resolves a relative one
  against nothing.

## One script

`release-notes.sh <tag> [changelog]` prints the notes; copy it into the repo
(umpio keeps it in `packaging/`). It fails when the changelog has no section for
the tag. Its callers:

- **The release workflow** reads it before building anything, so a missing
  section stops the release early:
  `notes=$(packaging/release-notes.sh "$GITHUB_REF_NAME")`, then
  `gh release create "$GITHUB_REF_NAME" … --notes "$notes"`.
- **CI's Release check** writes it to the job summary,
  `packaging/release-notes.sh "v$version" >>"$GITHUB_STEP_SUMMARY"`, so a release
  pull request shows its exact notes before Ship.
- **A release already published** is rewritten from the changelog:
  `packaging/release-notes.sh vX.Y.Z | gh release edit vX.Y.Z --notes-file -`.
  After a changelog tidy, or when a repo adopts this, run it for every tag from
  `gh release list --json tagName`. Save the old bodies first
  (`gh release view <tag> --json body -q .body`); outside a checkout, `gh` needs
  `-R owner/repo`.
