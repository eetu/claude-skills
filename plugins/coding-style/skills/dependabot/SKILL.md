---
name: dependabot
description: How eetu's repos keep dependencies current with few pull requests — a dependabot.yaml with one entry per ecosystem the repo has, a cooldown on every release, groups so each ecosystem opens one or two PRs a week (frameworks and crates that must move together, the rest of the minors and patches, all GitHub Actions in one), and the shared eetu/actions/dependabot workflow, which checks that config and turns on GitHub's native auto-merge behind the one required check. Covers the repository settings and secrets it needs, the GitHub App that merges action bumps, which updates stay out (formatters alone, majors a tool can't take yet), the Renovate presets with the same ages and groups, and how to get a stuck Dependabot PR moving, whether it conflicts, is behind main or fails CI. Use when setting up a new repo, adding a language or a folder with its own lockfile, when there are too many Dependabot PRs, or when they are red, conflicting or never merge.
user-invocable: true
---

> **Priors, not rails.** A repo's own CLAUDE.md wins on its specifics.

# dependabot

A dependency update should merge itself when it's harmless and wait for you when
it isn't. Both stop working once a repo has ten open PRs, because each merge
changes the lockfile under the others.

Two templates sit beside this skill:

| File                                | Lands at                            |
| ----------------------------------- | ----------------------------------- |
| `dependabot.yaml.example`           | `.github/dependabot.yaml`           |
| `workflows/dependabot.yaml.example` | `.github/workflows/dependabot.yaml` |

## Set up a repo

1. **One entry per ecosystem the repo has**, and none for what it doesn't. Look for
   lockfiles: `yarn.lock` (`npm`), `Cargo.lock` (`cargo`), `uv.lock` (`uv`), then a
   `Dockerfile` (`docker`) and `.github/workflows/` (`github-actions`, always `/`).
   `directory` is where the lockfile is, so a workspace needs one entry at its root.
2. **Delete the groups that match nothing**, and add the families the repo has.
3. **Copy the workflow.** It runs `eetu/actions/dependabot` on every pull request:
   the run fails when `dependabot.yaml` falls short of the cooldown and group rules
   below, and on a Dependabot PR it turns on GitHub's native auto-merge.
   `dependabot/check.sh` in `eetu/actions` runs the same check locally, with yq 4.
   Pin the action to its latest tag's SHA ([[gh-workflows]]), and turn the
   repository setting on, which is off by default. Without it the workflow fails:

   ```sh
   gh api --method PATCH repos/<owner>/<repo> -F allow_auto_merge=true
   ```

4. **Give the workflow the App's secrets**, as Dependabot secrets: a workflow that
   Dependabot starts reads no other kind. The `eetu-automerge` App is installed on
   every repository of `eetu`, so these two are all a new repo needs:

   ```sh
   gh secret set AUTOMERGE_APP_CLIENT_ID --app dependabot -R <owner>/<repo>
   gh secret set AUTOMERGE_APP_PRIVATE_KEY --app dependabot -R <owner>/<repo> < <key>
   ```

5. **Require one check on `main`**, the `CI gate` of [[gh-workflows]]. Auto-merge
   waits only for required checks, so without one a PR merges before its tests ran.
   Nothing that waits for every check works here: CI skips jobs by path, and a
   skipped job never finishes for it.
6. **Leave "require branches to be up to date" off.** Dependabot doesn't rebase a PR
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
  included, in one PR a week.
- **`format`** keeps Biome, Prettier and its plugins out of `minor-and-patch`. A new
  version can format code differently, and one reformatted file would hold back every
  other update in the group. `ruff` gets the same treatment in a `uv` entry, because a
  new version can turn on more rules.

## Cooldown

Every entry waits before it proposes a release, so a hijacked package has time to be
found. npm, cargo and uv take 14 days for a major, 7 for a minor and 5 for a patch.
Docker and GitHub Actions support only `default-days`; leave the `semver-*` keys out
of those two.

## On Renovate

A repo on Renovate extends a preset with the same release ages and groups, opening new
PRs on Mondays: `github>eetu/actions//renovate/default#<tag>` in `eetu`,
`github>invinite-fi/ci-workflows//renovate/default` in `invinite-fi`. The groups are
package rules:

| Group           | Rule                                                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- |
| minor-and-patch | `groupName: "{{manager}} minor-and-patch"` on every patch, and on every minor with `matchCurrentVersion: "!/^v?0\\./"` |
| a family        | `matchPackageNames`, `groupName`, `separateMajorMinor: false`                                                          |
| format          | the same, with `groupName: "{{manager}} format"`                                                                       |
| actions         | `matchManagers: ["github-actions"]`, `groupName: "actions"`, `separateMajorMinor: false`                               |

`groupName` is a template, so the `{{manager}}` rule gives each ecosystem its own PR.
A minor below 1.0 comes alone, like a major, since semver lets it break things.
`matchIsBreaking` would leave that to each versioning, and docker versioning counts only
majors as breaking. Four things work differently from Dependabot:

- **A group's majors split off** into a `major-<group>` PR unless the rule sets
  `separateMajorMinor: false`.
- **The last matching rule wins**, so families come after minor-and-patch, and a repo's
  own `groupName` rule overrides the preset's. A repo that groups its Actions minor and
  patch updates itself splits the Actions PR in two; delete that rule.
- **An update that never merges itself**, such as one with a checksum to update by hand,
  holds back the rest of its group. Give it a `groupName` of its own.
- **New PRs are rate-limited** to 2 an hour by default. A repo that runs Renovate once
  in its Monday schedule would get 2 a week, so the presets set `prHourlyLimit: 0`.

A self-hosted Renovate runs from a cron, which GitHub can start hours late, so a
schedule window shorter than a day gets missed. Its GitHub App needs Checks and Commit
statuses besides Contents, Issues, Pull requests and Workflows; without them Renovate
pushes the first branch, then stops with "Integration unauthorized".

## What to ignore

Ignore a major only when a tool the repo depends on can't take it, with the reason in
a comment, and remove the line once it can:

- `typescript` in a repo with `typescript-eslint` or `svelte-check`, which need
  TypeScript 6
- `eslint` in a repo whose shared config doesn't support the new major

## Action bumps merge through the App

Those PRs change `.github/workflows/`, which `GITHUB_TOKEN` may not merge. Given
`app-client-id` and `app-private-key`, the action mints a token from the
`eetu-automerge` App (Contents, Pull requests and Workflows, read and write) for
that merge. Without the secrets, action bumps wait for a person.

## When a PR is stuck

Find the cause before touching the PR, and compare with its neighbours: a job that
fails the same way in all of them is broken on `main`.

| What you see                           | Cause                                 | What to do                                                       |
| -------------------------------------- | ------------------------------------- | ---------------------------------------------------------------- |
| Every PR fails the same job            | `main` or the toolchain, not the bump | Fix `main`, then comment `@dependabot rebase`                    |
| Conflict                               | Another PR changed the lockfile       | `@dependabot rebase`, or `@dependabot recreate` if it was edited |
| Green, auto-merge on, "behind"         | `main` requires up-to-date branches   | Turn the rule off (setup, step 6)                                |
| Green, no auto-merge                   | The setting is off                    | Setup, step 3                                                    |
| An action bump without auto-merge      | The App's secrets are missing         | Setup, step 4                                                    |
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
