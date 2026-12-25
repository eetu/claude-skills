---
name: halo-design
description: The shared visual identity for eetu's homebrew web apps — Inter + Space Grotesk type, a single warm orange accent, soft 6px cards, light/dark via prefers-color-scheme. Use whenever building or styling a new personal/self-hosted web app, including throwaway static HTML mockups and docs pages. Provides canonical design tokens (colors_and_type.css), wordmark + glyph conventions, and a recipe for per-app design skills that layer glyph/voice/layout on top.
user-invocable: true
---

> **Priors, not rails.** This skill records the _why_ behind the house look.
> Fonts, accent, and the card/wordmark conventions are deliberately stable so
> the family stays recognizable — don't churn them on a whim. But everything
> else is open: new layouts, components, motion, and libraries are welcome, and
> if a token genuinely reads better tweaked today, propose it (and update the
> canonical css so the whole family moves together). Recognizability is the
> goal; the specific values serve it.

# halo-design — the homebrew family look

One visual language across every self-hosted app in the family — canonical
tokens use the `--halo-*` prefix (halo is the family origin). A person who's
used one should instantly recognize the next. Only four things differ per app:
the **wordmark glyph**, the **wordmark text**, the **layout/density**, and the
**voice**.

If invoked with no concrete task, ask what the user wants to build or design,
ask a couple of questions, then act as an expert designer — output static HTML
artifacts _or_ production code as appropriate.

## Files in this skill

- `colors_and_type.css` — **canonical tokens**. The source of truth. Copy
  verbatim into a new project. Light + dark, font families, geometry, shadow,
  motion, plus `.halo-wordmark` / `.halo-card` primitives. It loads no font:
  see [Fonts](#fonts-bundled-or-from-google).
- `assets/halo-logo.svg`, `assets/halo-wordmark.svg` — halo's ring glyph, the
  reference example of the glyph convention (see below).
- `assets/mermaid-halo.md` — the family theme for **Mermaid diagrams** (light +
  dark init blocks, accent classes, optional card-shadow CSS). Use for any
  diagram in a sibling app's docs (see below).

## The tokens (summary — `colors_and_type.css` is authoritative)

- **Type.** Inter (body, numerals, wordmark; weights 300–700) + Space Grotesk
  (section labels, nav, counters; 400–600).
- **Color.** Monochrome greys + **one** saturated accent: warm orange
  `#f78f08`. The accent means "alive" — active state, lit, warm trend, focus.
  As text or an icon it is `--halo-accent-ink`, the same hue dark enough to
  read on white. State has four functional colors, below. Everything else is
  grey. Optional domain hues (warm/cool/etc) only when data demands them.
- **Geometry.** `--halo-radius: 6px`. Cards: 6px radius + soft shadow in light;
  **shadow off in dark** (cards read via bg-vs-body contrast there). Card
  elevation is the shadow — **never a border on the card edge** (a border muddies
  the light-mode float; borders are for internal hairlines only).
- **Theme.** Light default; dark via `@media (prefers-color-scheme: dark)`.
  (halo also supports an explicit `[data-theme]` toggle — add only if needed.)
- **Icons.** [Lucide](https://lucide.dev) — the house icon set. No emoji, no
  hero imagery. Install the framework pack (Svelte: `@lucide/svelte`, React:
  `lucide-react`) and import per-icon for tree-shaking
  (`import RotateCw from "@lucide/svelte/icons/rotate-cw"`). Icons stroke in
  `currentColor`, so they inherit text colour — size ~18px inline, default
  stroke. (Was Material Icons Outlined; migrate on next touch.)
- **Motion.** Calm, with small wow moments: 150ms reveals, gentle pulses,
  counters that ease to new values. Restraint over flourish.

### State colors

Four colors say how something stands, each with a `-soft` tint for a pill, a
chip or a block:

| Token            | Light     | Dark      | For                                       |
| ---------------- | --------- | --------- | ----------------------------------------- |
| `--halo-danger`  | `#c21634` | `#fd8586` | failed, refused, denied; destructive acts |
| `--halo-warning` | `#666904` | `#b2b73e` | needs a look: risky, incomplete, missing  |
| `--halo-success` | `#197343` | `#68bb87` | worked, passed, allowed                   |
| `--halo-info`    | `#0a6d8a` | `#5db5d6` | worth knowing, nothing to do              |

- **State only.** Selected, active and "on" stay the accent, and a state never
  takes the accent: an app reads at a glance only when each color means one
  thing.
- **Readable as text.** Each is 4.5:1 or more on every surface, and on its own
  tint over any surface (`--halo-body` included), in both themes, so a state
  can be a word, not only a dot.
- **Color what to notice.** Success is news: a check that passed, an action
  that worked. A row that merely works stays plain, so the failures in a long
  list stand out.
- **Where they come from.** Wada plates that pair each hue with the accent
  (`design:color-combinations`), fitted in OKLCH lightness to the contrast
  above. Warning leans yellow-green so it never reads as the accent. A new state
  color comes the same way.
- `--halo-error`, `--halo-connected` and `--halo-disconnected` remain as aliases
  of danger and success, for apps that use them.

## Wordmark

`.halo-wordmark` is the canonical primitive and every app renders through it.
**The type, the glyph and the spacing all live in `colors_and_type.css`, which
pins the exact markup — follow it rather than rebuilding the layout**, which is
how a wordmark ends up reading `nib .`. An app supplies the glyph, the riff text,
and the breakpoint where the riff collapses; nothing else.

House convention: the full wordmark is a short, dry pop-culture riff ending in
the app's own name, and it **collapses to the bare app name** (+ accent dot)
below the mobile breakpoint. The name carries **exactly one** accent element — a
trailing period in `--halo-accent`. The brand reads in the same typeface as the
app's numerals so brand and data feel like one system. Each app writes its own;
keep it terse and lowercase.

**Sanctioned per-app overrides.** Two axes may deviate, but _only_ when the app's
`<app>-design` skill documents the deviation with a reason — everything else
(lowercase, `-0.04em`, single accent element, mobile collapse) still holds:

- **Font.** Swap `--halo-font-body` for another face when the app's identity calls
  for it — e.g. the scene apps (tracker, party) use an Amiga bitmap font for the
  demoscene look. Do _not_ route the wordmark through `--halo-font-heading` (Space
  Grotesk) by default — that's drift, not a choice.
- **Accent form.** Instead of the trailing period, an app may accent a _genuinely
  clever_ trailing letter-run — one that reveals a real word inside the name (e.g.
  represent → `re`+accent-`present`). Still exactly one accent element. If the
  substring isn't meaningful, use the period (dice is `dice.`, not `di`+`ce`).

Deeper deviations (the whole word in accent, no dot at all) are allowed for a
strong reason but must likewise be documented in the per-app skill — see
tracker/party, whose demoscene title-screen treatment colours the whole word in
`--halo-accent`.

## Glyph

64×64 SVG. The family stroke language:

- `currentColor` strokes so the outline inherits theme text color; the **only**
  hardcoded color is a warm dot `fill="#f78f08"` (the accent centre).
- Stroke weights ~3 (primary outline) and ~2.5 (interior detail), all
  `stroke-linecap: round` / `stroke-linejoin: round`.
- Must read at favicon size.

Reference example: halo = thin ring + warm centre (`assets/halo-logo.svg`, the
glyph shipped in this skill). Other apps follow the same stroke language with
their own motif (a bubble, a book + ripples, etc.); a new app = a new glyph in
the same family.

## Voice

Lowercase and brief, and the numbers do the talking. Brief means fewer facts, each
in a natural phrase (`coding-style:brevity`). No marketing voice, no exclamation
marks, no emoji. Empty states get at most one quiet line. Each app picks a
flavor (e.g. a localized tongue, archival, dry) but the restraint is shared.

## Mermaid diagrams

Any Mermaid diagram in a sibling app's docs uses the family theme:
`assets/mermaid-halo.md` maps the tokens onto Mermaid's `base` theme. Nodes are
cards, subgraphs are `--halo-bg-light` panels, edges are quiet
`--halo-text-muted` grey, and the accent is applied by hand (the
`halo-accent` / `halo-live` classes) to the one thing that's alive — the theme
never sprays it. Paste the light init block into READMEs (the family default);
apps that render diagrams client-side pick light/dark at
`mermaid.initialize` time. Derived from `colors_and_type.css` — when a token
moves there, move it in the Mermaid asset too.

## Fonts: bundled or from Google

`colors_and_type.css` names the families and loads none. A new app asks once,
at its scaffold (`sibling-app`), where they come from, and its `CLAUDE.md`
records the answer.

- **Bundled**: `@fontsource-variable/inter` and
  `@fontsource-variable/space-grotesk`, imported once after `halo.css`; woff2
  only, about 280 KB for every script. The CSP stays same-origin and the app
  works offline. Pick it when the app shows anything private (logs, a terminal,
  personal data) or runs on the LAN.
- **Google**: fine for public pages, docs and mockups. One line in the app's
  own stylesheet (a `<link>` in static HTML), never in `halo.css`; the CSP adds
  `https://fonts.googleapis.com` to `style-src` and `https://fonts.gstatic.com`
  to `font-src`. Every page load asks Google, from the visitor's address, and
  the browser fetches only the subsets for the scripts the page draws, so
  Google also learns which scripts it shows.

```css
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600&display=swap");
```

## Three ways to apply

**A. Static HTML** (mockups, docs pages, prototypes): `<link>` or inline
`colors_and_type.css`, use the `--halo-*` vars and `.halo-card` /
`.halo-wordmark` primitives directly. Don't re-derive tokens by hand — that's
how an app once drifted to its own names; copy the canonical file. Mockups take
the fonts from Google.

**B. Svelte** (the default for new apps): copy `colors_and_type.css` verbatim to
`src/lib/styles/halo.css` and import it once in the root `+layout.svelte`;
components read the `--halo-*` vars in their scoped `<style>` blocks. The fonts
come as the app chose ([Fonts](#fonts-bundled-or-from-google)). A theme setting writes the resolved `light`/`dark` to `<html data-theme>`, which
the tokens key off; without it they follow `prefers-color-scheme`. The wordmark
is a `Wordmark.svelte`. `dice` is the live example.

**C. React** (legacy, existing apps only): tokens live in
`frontend/src/themes.ts` as a typed Emotion `Theme`; components call
`useTheme()` and style via the `css={{}}` prop (CSS-in-JS — **not** tailwind /
CSS-modules). Here `themes.ts` **is** the in-repo source of truth — `css`-prop
styling can't read `--halo-*` CSS vars, so the tokens are mirrored once into TS
and the CSS file is not shipped. Seed a new React app by **deriving `themes.ts`
from the shipped canonical `colors_and_type.css`** (the CSS is the source of
truth, and React is the legacy path) — or, as a shortcut when a React sibling is
cloned, copy its `themes.ts` verbatim (the app's `CLAUDE.md` says which). Once
seeded, `themes.ts` is the in-repo source; keep it visually in lockstep when the
canonical CSS moves — a TS-token React app is **not** "CSS drift". The per-app
`CLAUDE.md` is authoritative on how its theme is sourced — follow it. See the
`sibling-app` skill for the app skeleton.

## Per-app design skill (the layering recipe)

Each app carries its own `.claude/skills/<app>-design/` (e.g. `<app>-design`).
Because a project skill overrides a same-named
plugin skill and plugin skills are namespaced, these coexist with this shared
one cleanly. A per-app skill should be **thin**:

1. Frontmatter `name: <app>-design`, `user-invocable: true`, description framing
   it as a sibling in the family.
2. Body: "Shared tokens + conventions come from `halo-design` — copy
   `colors_and_type.css` verbatim. Below is this app's delta."
3. The four deltas only: glyph SVG, wordmark text, layout/density, voice.
4. A short "Differences from the family baseline" table.
5. Point at the production source-of-truth files (`Wordmark.svelte` and
   `src/lib/styles/halo.css`; in a legacy React app `themes.ts` and
   `Wordmark.tsx`).

Copy an existing per-app skill as a template and swap the four deltas.
