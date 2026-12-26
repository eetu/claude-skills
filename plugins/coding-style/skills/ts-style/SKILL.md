---
name: ts-style
description: TypeScript/JavaScript house code style for eetu's projects — enforced by the shared @anarkisti/biome-config npm package (presets for node and plain web, React, Svelte; @anarkisti/eslint-config only in apps not yet moved to it). Covers the conventions that aren't auto-fixable: named function declarations for components vs const-arrow for callbacks, type over interface, inline type imports, default-export-per-component, nullish/optional-chaining, comment discipline (the final model, never the iteration journey), and how import sorting + formatting are delegated to tooling. Use when writing or reviewing any TS/JS in any project (frontend, node, scripts) — not tied to any framework or app stack.
user-invocable: true
---

> **Priors, not rails.** These are the current house conventions, enforced by
> `biome-config`. They keep diffs boring and code uniform. If
> a convention actively fights a better pattern (new language feature, a rule
> that's aged out), propose the change _to the shared config's repo_ so the whole
> fleet moves together — don't silently diverge in one project.

# ts-style

## Toolchain: yarn (latest) + a pinned node version

**Package manager — always yarn (latest), vendored, never npm/pnpm.** Every
JS/TS project uses **yarn** (latest), pinned **and vendored** into the repo with
`yarn set version <ver> --yarn-path`: it commits `.yarn/releases/yarn-<ver>.cjs`
and sets `yarnPath` in `.yarnrc.yml`. The `--yarn-path` flag is **required** —
modern `yarn set version` only bumps the `packageManager` field otherwise.
**No corepack** — node ≥25 dropped the bundled corepack, so a committed binary is
what makes the toolchain reproducible and node-version-independent. Run scripts
and manage deps with `yarn` — `yarn install`, `yarn add`, `yarn <script>`,
`yarn dlx` (not `npx`). Commit `yarn.lock` and `.yarn/releases/*.cjs` (berry's
`.gitignore` drops `.yarn/cache`/`install-state` but keeps `releases`); CI and
Docker invoke `yarn install --immutable`. Don't mix in `npm`/`pnpm` — a stray
`package-lock.json` is a bug.

**Yarn does not run lifecycle scripts implicitly** (no `prepare`/`postinstall`
on `yarn install` — deliberate, for supply-chain safety). So don't put one-time
setup (e.g. git-hook wiring) in a `prepare` script expecting it to fire; it
won't. Use an explicit, committed-executable `install-hooks.sh` run by hand
after clone (see `sibling-app`).

**Node version — always a `.node-version` file.** Every project (frontend or
node) commits a `.node-version` pinning the node major, set to the **latest**
release. `.node-version` over `.nvmrc` — broadest tool
support (fnm, nodenv, asdf all read it). fnm picks it up on `cd`; CI reads it via
`actions/setup-node` `node-version-file: .node-version` (don't hardcode the
version in the workflow). Bump the file to move the floor; keep it in step with
the Dockerfile's node stage.

## Tooling does the mechanical work — don't hand-fight it

Every project lints and formats with **`@anarkisti/biome-config`**, a published
npm package with one preset per kind of project:

| Project                  | Preset                           |
| ------------------------ | -------------------------------- |
| library, node, plain web | `@anarkisti/biome-config`        |
| React                    | `@anarkisti/biome-config/react`  |
| Svelte, SvelteKit        | `@anarkisti/biome-config/svelte` |

### Biome (`@anarkisti/biome-config`)

`yarn add -D @anarkisti/biome-config` and `yarn add -D -E @biomejs/biome`, then a
`biome.json` beside `package.json`: `{ "extends": ["@anarkisti/biome-config"] }`
(or `/react`, `/svelte`; Svelte specifics in `coding-style:svelte`).
Scripts: `"lint": "biome check ."`, `"lint:fix": "biome check --write ."` —
formatting, linting and import order in one pass, so there is no separate
`format` script. The preset formats in Prettier's style (2 spaces, double quotes,
semicolons, trailing commas, 100 columns), sorts imports (type-only imports
become `import type`, mixed ones keep inline `type` specifiers), errors on unused
imports and warns on unused variables (`_`-prefixed ones are ignored).

- **Biome doesn't depend on the `typescript` package**, so it never holds back a
  TypeScript upgrade. typescript-eslint pins a TS peer range; a project on a new
  TS major (korpi is on TS 7) can't wait for it.
- **`@biomejs/biome` is pinned exactly** (`-E`). A Biome release can reformat
  code or promote a rule, so each bump lands as its own PR with its fixes.
- An `extends` inside an extended config is not applied, so a preset is
  self-contained. The presets leave `vcs` off: list exclusions in
  `files.includes` (`["**", "!dist", "!.yarn"]`).
- Project rules go in `overrides` in the project's `biome.json` (korpi denies
  `document`/`window` globals in library code there).

### Apps still on eslint (`@anarkisti/eslint-config`)

Older apps run **`@anarkisti/eslint-config`** (`/node`, `/react`, `/svelte`,
`/web`) with Prettier, and scripts `lint`, `lint:fix`, `format`, `format:fix`,
`typecheck`, `validate` (= all three). Don't start a project on it; move an app
to `biome-config` when its lint setup next needs work. nib's `frontend/` shows the
move for a Svelte app: ESLint, Prettier and their configs out, `biome.json` in,
`format` scripts gone, then `biome check --write` and the remaining findings by
hand. Use the published package, never the `github:eetu/eslint-config` git dep
(its tags are gone, and yarn trips a Node `require(esm)` assertion on it).

## Zero warnings — TS specifics

The general posture lives in **lint-format**: tooling always present, defaults
unless overridden, `validate` clean before landing, fix-or-disable-with-reason.
Here that floor is concrete: TS/JS tooling is **pinned by the shared config**
(`biome-config`, per the table above) — that's the project rule that overrides
"community default", so use it, don't bring your own. When you must disable,
scope it with a reason: `// biome-ignore lint/<group>/<rule>: reason` (on
eslint: `// eslint-disable-next-line <rule> -- reason`). Recurring disables mean the rule
is mis-tuned — fix it in the shared config (per the priors note above), not
per-project.

## The conventions tooling can't enforce

- **Components = named `function` declarations, default-exported, one per file.**
  `export default function AccountRow({ account }: Props) { … }`. **Not** a
  `const Foo = () => …` arrow. The function-declaration form is the component;
  arrows are for everything smaller.
- **Callbacks, handlers, locals, derived values = `const` arrow.** Inside a
  component: `const onRefresh = async () => { … }`, `const label = x ?? y`.
- **Props typed with `type`, not `interface`.** Local `type Props = { … }` for
  one-offs, or a named `type WordmarkProps = { … }` when exported/shared. Use
  `type` over `interface` everywhere unless declaration-merging is genuinely
  needed.
- **Inline type imports:** `import { type Account, api } from "../api"` — keep
  the `type` modifier on the specifier, not a separate `import type` line, when
  mixing values and types from one module.
- **Module-level data = `UPPER_SNAKE` consts**, often `Record<string, T>`:
  `const LOCALE_LABEL: Record<string, string> = { … }`.
- **Reach for `??` and `?.`**, not `||` / manual null guards, for nullish cases.
- **Prefix intentionally-unused bindings with `_`** so the linter stays quiet.
- **JSDoc block comments** on non-obvious exported components/functions —
  short, says _why_, not _what_.

## Comments: the final model, never the journey

[[no-iteration-narration]] has the whole rule, and [[brevity]] says which comments
earn their place. In short, comments describe the code **as it is** — a
constraint, an invariant, a non-obvious why. They are read by someone months later with no memory of how
the code got here, so:

- **Never narrate iteration history.** No "previously X, now Y", no discarded
  approaches, no corrections explained ("the earlier model was wrong because…"),
  no session play-by-play. When a first version went off track and was pulled
  back, the comments present the final design as if it had always been the
  design. Git history holds the journey; comments hold the destination.
- **No reviewer-directed commentary.** "This fixes the bug where…" and "changed
  to match the new API" belong in the commit message, not the source.
- **No provenance of working materials.** Don't cite the photo, recording,
  screenshot or conversation that informed a value — state the resulting fact
  (with numbers where they matter). Citable public sources (a spec, a patent,
  Wikipedia) are fine when they genuinely help the next reader.
- **Default to fewer.** If the code can say it, delete the comment. A wrong or
  stale comment is worse than none — and every comment written for the person
  watching the change (rather than the person reading the file) is noise the
  moment it merges.

## Reference

Live examples (if cloned): `korpi` (a Biome library on TS 7), `nib`'s
`frontend/` (SvelteKit on `biome-config/svelte`). The presets' source: the
`biome-config` repo's `{base,react,svelte}.json`.
