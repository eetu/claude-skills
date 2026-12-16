---
name: dependabot
description: How eetu's repos keep dependencies current with few pull requests — a dependabot.yaml with one entry per ecosystem the repo has, a cooldown on every release, groups so each ecosystem opens one or two PRs a week (frameworks and crates that must move together, the rest of the minors and patches, all GitHub Actions in one), and an automerge workflow on GitHub's native auto-merge that waits for the one required check. Covers the repository settings it needs, which updates stay out (formatters alone, majors a tool can't take yet, action bumps merged by hand), and how to get a stuck Dependabot PR moving, whether it conflicts, is behind main or fails CI. Use when setting up a new repo, adding a language or a folder with its own lockfile, when there are too many Dependabot PRs, or when they are red, conflicting or never merge.
user-invocable: true
---

> **Priors, not rails.** Distilled from `../i-got-your-back` and `../scene`, and
> from sorting out some 110 stuck dependency PRs in 19 repos (December 2026). A repo's own
> CLAUDE.md wins on its specifics.

# dependabot

A dependency update should merge itself when it's harmless and wait for you when
it isn't. Both stop working once a repo has ten open PRs, because each merge
changes the lockfile under the others.

Two templates sit beside this skill:

| File                      | Lands at                           |
| ------------------------- | ---------------------------------- |
| `dependabot.yaml.example` | `.github/dependabot.yaml`          |
| `automerge.yaml.example`  | `.github/workflows/automerge.yaml` |

## Set up a repo

1. **One entry per ecosystem the repo has**, and none for what it doesn't. Look for
   lockfiles: `yarn.lock` (`npm`), `Cargo.lock` (`cargo`), `uv.lock` (`uv`), then a
   `Dockerfile` (`docker`) and `.github/workflows/` (`github-actions`, always `/`).
   `directory` is where the lockfile is, so a workspace needs one entry at its root.
2. **Delete the groups that match nothing**, and add the families the repo has.
3. **Copy `automerge.yaml`** and turn the repository setting on, which is off by
   default. Without it the workflow fails:

   ```sh
   gh api --method PATCH repos/<owner>/<repo> -F allow_auto_merge=true
   ```

4. **Require one check on `main`**, the `CI gate` of [[gh-workflows]]. Auto-merge
   waits only for required checks, so without one a PR merges before its tests ran.
5. **Leave "require branches to be up to date" off.** Dependabot doesn't rebase a PR
   that is merely behind, so with the rule on, every merge strands the PRs that are
   still open.

## Groups

A dependency goes to the first group that matches it, so families come first and
the catch-all last.

- **`minor-and-patch`** takes every minor and patch update in the ecosystem. A major
  outside a family comes alone, since it usually needs code changes.
- **A family has no `update-types`**, so its majors arrive together as well. It is
  for packages that fail when only one of them moves: `vitest` and `@vitest/*`,
  `playwright` and `@playwright/test`, `svelte` and `@sveltejs/*`. Crates belong
  together when one's types appear in the other's API, such as `axum` and `tower-*`,
  `utoipa*`, or `opentelemetry*` with `tracing-opentelemetry`. Split up, they fail
  with E0277 or E0308 and never turn green.
- **`actions`** takes all GitHub Actions updates (`patterns: ["*"]`), majors
  included. They are merged by hand, and one PR a week is one review.
- **`format`** keeps Biome, Prettier and its plugins out of `minor-and-patch`. A new
  version can format code differently, and one reformatted file would hold back every
  other update in the group. `ruff` gets the same treatment in a `uv` entry, because a
  new version can turn on more rules.

## Cooldown

Every entry waits before it proposes a release, so a hijacked package has time to be
found. npm, cargo and uv take 14 days for a major, 7 for a minor and 5 for a patch.
Docker and GitHub Actions support only `default-days`; leave the `semver-*` keys out
of those two.

## What to ignore

Ignore a major only when a tool the repo depends on can't take it, with the reason in
a comment, and remove the line once it can:

- `typescript` in a repo with `typescript-eslint` or `svelte-check`, which need
  TypeScript 6
- `eslint` in a repo whose shared config doesn't support the new major

## Action bumps are merged by hand

The automerge job skips `dependabot/github_actions` branches. Those PRs change
`.github/workflows/`, which `GITHUB_TOKEN` may not merge, and a change to CI deserves
a look. A personal token for this alone isn't worth its reach.

## When a PR is stuck

Find the cause before touching the PR, and compare with its neighbours: a job that
fails the same way in all of them is broken on `main`.

| What you see                           | Cause                                 | What to do                                                       |
| -------------------------------------- | ------------------------------------- | ---------------------------------------------------------------- |
| Every PR fails the same job            | `main` or the toolchain, not the bump | Fix `main`, then comment `@dependabot rebase`                    |
| Conflict                               | Another PR changed the lockfile       | `@dependabot rebase`, or `@dependabot recreate` if it was edited |
| Green, auto-merge on, "behind"         | `main` requires up-to-date branches   | Turn the rule off (setup, step 5)                                |
| Green, no auto-merge                   | The setting is off, or an action bump | Setup, step 3, or merge it by hand                               |
| Type errors between two versions       | A family that was split               | Add the group; Dependabot replaces the single PRs                |
| Formatting or new lint findings        | The formatter itself was bumped       | Take it over, see below                                          |
| A module or a config file is not found | A major with a migration              | Take it over, see below                                          |

**Taking one over** means doing the update on a branch of your own. Don't push to
Dependabot's branch, because it stops rebasing a branch that someone else changed. It
closes its PR by itself once `main` has the new version.

- **Keep the proposed versions.** A fresh `yarn install` or `cargo update` resolves to
  the newest release and skips the cooldown. Pin each one afterwards, and check what
  the lockfile gained:

  ```sh
  yarn set resolution "vite@npm:^8.3.8" npm:8.3.8
  cargo update -p rusqlite --precise 0.43.0
  ```

- **Several PRs in one ecosystem go on one branch.** Their lockfiles conflict with
  each other anyway.
