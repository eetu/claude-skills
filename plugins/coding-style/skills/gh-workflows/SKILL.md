---
name: gh-workflows
description: How eetu's repos run GitHub Actions — a ci.yaml that checks only what a pull request touches (a changes job on dorny/paths-filter, pass markers keyed by a hash of each job's inputs so an unchanged area never re-runs, docs running nothing), one always-run `CI gate` as the only required check, pull requests plus a weekly run instead of push-to-main, the release-pull-request flow (a Release check job and a Ship job that squash-merges, tags and dispatches the release), every action pinned to a commit SHA resolved through the commits API, tools from prebuilt releases rather than cargo install, and actionlint plus a real run before calling a workflow done. Use when writing or changing any GitHub Actions workflow, adding CI to a repo, making CI faster, setting a branch's required checks, or wiring a release that ships from a pull request.
user-invocable: true
---

> **Priors, not rails.** Distilled from `../umpio`'s `ci.yaml` (where most of
> this was found the slow way) and `../nib`'s. A repo's own CLAUDE.md wins on its
> specifics; deviate on purpose and say so there.

# gh-workflows

A pull request should wait only for the checks its change can break. A README fix
that waits five minutes for a Rust build and three browsers teaches everyone to
stop reading CI. `ci.yaml.example` beside this skill is the shape below, filled in
for the family's frontend + Rust layout.

## Triggers

```yaml
on:
  pull_request:
    branches: [main]
    types: [opened, synchronize, reopened, ready_for_review]
  schedule:
    - cron: "23 4 * * 1"
  workflow_dispatch:
```

- **No `push: main`.** main changes only through pull requests, and each was
  checked before it merged; re-running everything after the merge checks the same
  tree twice. If two pull requests can be green apart and broken together, turn on
  "require branches to be up to date" rather than adding the push back.
- **The weekly run** checks main as it stands, catches toolchain drift (stable
  Rust, `ubuntu-latest`), and keeps main's caches alive. A pull request reads its
  base branch's caches, and GitHub evicts a cache unused for 7 days; without a run
  on main, every pull request starts cold.
- `ready_for_review`: a draft marked ready gets its run, which is what ships it.
- Top-level `permissions: contents: read`, widened per job. `concurrency:
ci-${{ github.ref }}` with `cancel-in-progress: true`, so a newer push supersedes
  a run still going.

## Run only what a change touches

A `changes` job runs `dorny/paths-filter` and every other job gates on its output:

- **One filter per job, named for the files that job reads.** Share pieces with
  YAML anchors (`workflow: &workflow`, then `- *workflow`). Every filter includes
  the workflow itself (and any local actions it uses), so a pull request changing
  CI runs all of CI.
- **Find what a job reads outside its folder.** An npm package's version check that
  reads `Cargo.toml`, a tool version read from the `Dockerfile`, a frontend that
  links `core/pkg`. Grep the job's scripts for `../`. A missed input is a
  pull request that skips the job that would have failed.
- What no filter names (README, `docs/`, other markdown, LICENSE, samples) runs
  nothing but the gate.
- On any event other than `pull_request`, every output is true: the weekly and the
  manual run check everything.

```yaml
outputs:
  npm: ${{ github.event_name != 'pull_request' || steps.filter.outputs.npm }}
```

The job running `paths-filter` needs `pull-requests: read`; it lists the pull
request's files through the API.

## Don't re-run what already passed

Filters compare the pull request against main, so once a pull request touches
`frontend/`, every later push runs Frontend again, even one that only edits the
README. A **pass marker** fixes that for the expensive jobs:

1. `changes` hashes the same files the job's filter names, `hashFiles(...)`, into
   a key `passed-<job>-<hash>`.
2. It looks the key up with `actions/cache/restore` and `lookup-only: true`; a hit
   means these exact inputs passed already, and the output goes false.
3. The job, after passing, writes a one-line file and `actions/cache/save`s it
   under that key.

- **The hash list must name the same files as the filter**, or a marker vouches for
  inputs it never saw. Keep the two next to each other.
- A cache saved on a pull request is visible to later runs of that pull request
  only, so a marker never skips work for a different one.
- The weekly run ignores markers. It exists to catch drift the inputs don't show.
- Worth it for jobs measured in minutes, not for a 20-second lint.

## One required check: the gate

```yaml
ci-gate:
  name: CI gate
  if: always()
  needs: [changes, rust, frontend, npm, release]
  runs-on: ubuntu-latest
  steps:
    - if: contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled')
      run: exit 1
    - run: echo "every job that ran passed"
```

- **Require `CI gate` and nothing else.** A skipped job never reports, so a
  required check on a filtered job holds every pull request that skips it at
  "expected" forever.
- **See what applies before changing it**:
  `gh api repos/<owner>/<repo>/rules/branches/main` lists the rules from both
  places they can live. umpio sets them in a repository **ruleset** (squash only,
  linear history, `CI gate` required); nib in classic **branch protection**,
  where the check is changed with:

  ```sh
  echo '{"strict":false,"checks":[{"context":"CI gate","app_id":15368}]}' |
    gh api -X PATCH repos/<owner>/<repo>/branches/main/protection/required_status_checks --input -
  ```

  `app_id` 15368 is GitHub Actions. A 404 from `branches/main/protection` means
  only that classic protection is off; a ruleset may still hold the branch.

- **Converting a repo:** if the gate already runs, switch the required check
  first, then land the filters. Doing it the other way round, the first pull request
  that skips the old required job can never merge.
- **A job after a skippable job** loses the implicit `success()`. Give it
  `!cancelled()` and test the result itself: `needs.ci-gate.result == 'success'`,
  or `(needs.rust.result == 'success' || needs.rust.result == 'skipped')`.

## Release from a pull request

The flow umpio and nib use. `just release X.Y.Z` opens a pull request from
`release/X.Y.Z` with the version bumped everywhere it lives and the changelog's
`[Unreleased]` dated (→ [[npm-release]] for the publish half).

- **Release check** (pull requests only): the branch name is the version; the
  manifests, the changelog section and the absence of a tag `vX.Y.Z` agree with it.
  A non-release branch passes; a draft is checked once it's ready.
- **Ship** (`needs: [release, ci-gate]`): when the version is set, the gate passed,
  the pull request isn't a draft and isn't from a fork, it squash-merges with
  `--match-head-commit <sha>` (the commit CI checked, nothing pushed since), tags
  the merge commit through the API, and **dispatches** the release workflows.
  It re-reads the draft flag first: a pull request made a draft since the run began
  is held.
- **A merge or tag made with the workflow's own token starts no workflow.** That's
  why Ship ends with `gh workflow run release.yaml --ref "$TAG"` (and Pages, and an
  image for both the tag and `main`), and why each of those has a
  `workflow_dispatch` trigger. A dispatched release checks it is running on a
  `v*` tag, since a dispatch can name any ref.
- Ship's permissions: `contents: write`, `pull-requests: write`, `actions: write`.
- The release's notes are the changelog section and its compare link, never
  `--generate-notes`; the Release check shows them in its summary (→ [[release]]).

## Fast jobs

- **Tools from their prebuilt release, never `cargo install`** in CI: building
  wasm-pack from source costs 89s a run. Read the version from where the repo
  already pins it (the Dockerfile's `ARG`), so one bump moves both.
- **A step repeated across workflows is a local composite action**
  (`.github/actions/<name>/action.yml`, `uses: ./.github/actions/<name>` after
  checkout). Its steps ignore the job's `defaults.run.working-directory`, so it
  addresses files through `$GITHUB_WORKSPACE`.
- `Swatinem/rust-cache` after the toolchain; it keys per job by itself.
- **Don't cache Playwright's browsers.** Restoring them takes about as long as
  downloading, and `--with-deps` still has to apt-install the system libraries.
- Docker layers in the GitHub cache (`cache-from: type=gha,scope=<image>`), with
  only main writing it (`cache-to` set when `github.ref == 'refs/heads/main'`, from
  one matrix leg); pull requests read main's.
- **macOS runners** are often not acquired at all. A macOS job gets
  `continue-on-error: true` and nothing waits on it, when the project is developed
  on macOS anyway.
- Vendored yarn, no corepack: `yarn() { node .yarn/releases/yarn-*.cjs "$@"; }` at
  the top of the `run` block.

## Pins

- **Every `uses:` pins a full commit SHA**, with the version on the same line:
  `uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`.
  Dependabot still bumps both.
- **Resolve through the commits API**, which follows any tag to its commit:
  `gh api repos/<owner>/<action>/commits/<tag> --jq .sha`. The `git/ref/tags/<tag>`
  endpoint returns the _tag object's_ SHA when the tag is annotated
  (`Swatinem/rust-cache`'s are), which is not a commit.
- **Pin `dtolnay/rust-toolchain` too**, and pass `toolchain: stable`: the input is
  what rolls, so a pinned action still installs the current stable.
- Pins written from memory are stale. Copy them from a repo that ran green this
  week, or resolve them.

## Done means it ran

- `actionlint` on every workflow before pushing.
- A workflow is proven only by a run. Push the branch and open the pull request;
  one that changes `ci.yaml` runs every job, since the workflow is in every filter.
- To see the markers work, push a docs-only commit once it's green: the marked jobs
  skip and the gate passes.
