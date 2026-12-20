---
name: color-combinations
description: Curated color palettes from colorcombinations.org — all 348 plates of Sanzo Wada's 1933 Dictionary of Color Combinations plus 30 traditional Japanese palettes, 210 named colors, and 71 thematic collections, bundled offline with a zero-dep Node lookup, WCAG contrast, and export CLI. Use whenever picking a color palette, matching a brand or anchor hex to historical harmonies, mapping swatches to accessible light/dark UI tokens, or exporting CSS custom properties, Tailwind v4 themes, canvas arrays, or packed 0xAABBGGRR constants for web, branding, creative coding, or pixel-art games.
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/palette.mjs" *)
---

> **Priors, not rails.** Historical plates give tested hue relationships, not
> unbreakable UI rules. Keep the verified WCAG checks before setting body copy
> on any swatch, and keep the CC BY 4.0 credit when redistributing the data;
> tune neutrals, chroma, and role assignments freely for the medium at hand.

# color-combinations

An offline color-palette workbench built on the CC BY 4.0 archive at
[colorcombinations.org](https://colorcombinations.org/). Every lookup runs
locally through `palette.mjs` beside this file against the bundled CSVs in
`data/` (378 palettes, 210 named colors, 71 collections), so you can filter,
audit contrast, and export code without dumping the catalog into context.

## Two traits of the archive

Sanzo Wada compiled his six-volume _A Dictionary of Color Combinations_ in 1933
for textiles, interiors, and print — sixty-six years before WCAG existed. Two
measured traits shape how you search and apply it:

- **Warm dominance.** Ninety-two percent of Wada's 348 plates carry a warm
  dominant hue (red, yellow, or orange), while cool hues mostly appear as
  secondary swatches. Filter with `--has-hue blue` (219 matches) or
  `--collection` rather than `--hue blue` (20 matches) when looking for cool
  schemes.
- **Harmony over text contrast.** Only 39% of Wada's 348 plates contain a pair
  that passes WCAG AA (4.5:1), and 42% stay below 3:1. Plate 1 (English Red
  `#d96629` beside Cerulian Blue `#0093a5`) sits at 1.03:1 — vivid as adjacent
  color blocks, unreadable as text on a background. Most of the 30 editorial
  Japanese palettes (`--era editorial`) pair a paper (`Gofun`, `Kinari`) with
  an ink (`Sumi`, `Kon`): 25 pass AA and 20 AAA.

## Finding and inspecting palettes

Every command runs `palette.mjs` beside this file; `--help` lists every flag.

```sh
# Search by collection, mood, swatch hue, WCAG floor, or nearest OKLab match
node "${CLAUDE_SKILL_DIR}/palette.mjs" search --collection websites --wcag aa
node "${CLAUDE_SKILL_DIR}/palette.mjs" search --has-hue blue --mood serene --count 3
node "${CLAUDE_SKILL_DIR}/palette.mjs" search --near "#1f4e79" --limit 6
node "${CLAUDE_SKILL_DIR}/palette.mjs" search --era editorial --wcag aaa

# Inspect one palette by slug or Wada plate number (1..348)
node "${CLAUDE_SKILL_DIR}/palette.mjs" show kurenai-kon
node "${CLAUDE_SKILL_DIR}/palette.mjs" show 1

# Browse the 71 thematic collections or 210 named colors
node "${CLAUDE_SKILL_DIR}/palette.mjs" collections japan
node "${CLAUDE_SKILL_DIR}/palette.mjs" color --near "#f78f08" --palettes

# Audit arbitrary hex pairs against WCAG 2.x
node "${CLAUDE_SKILL_DIR}/palette.mjs" contrast "#f4eee0" "#1b2a4e" "#9a2a2a"
```

Inspect candidates with `show` before committing to one. The output lists every
swatch in hex, RGB, OKLCH, and packed `0xAABBGGRR`, prints the full pairwise
WCAG 2.x contrast matrix, and proposes UI roles for light and dark mode.

## Applying a palette by medium

Pick the workflow that fits what you are building, rather than forcing one
plate to play every role.

### Web and UI

Two clean strategies work for screens:

1. **Native paper and ink.** Pick a palette that already clears 4.5:1
   (`search --wcag aa`). Use the lightest swatch as the
   ground, the darkest as body ink, and the remaining swatches as accents —
   for example `kurenai-kon` (Gofun `#f4eee0` ground, Kon `#1b2a4e` ink at
   12.20:1 AAA, Kurenai `#9a2a2a` accent at 6.63:1 AA).
2. **Derived tinted neutrals.** When a decorative Wada plate has no AA pair,
   keep its raw swatches for accents, banners, badges, and illustrations, and
   anchor body copy on a light paper and dark ink tinted to the palette's anchor
   hue in OKLCH. Wada used the same tactic in print: Black `#111314` is his
   single most-used color across 23 plates. `palette.mjs export` generates these
   tinted light and dark neutrals automatically whenever the plate lacks a
   native AA ground/ink pair, and reports the resulting contrast ratio.

`show` and `export` fit every accent to 3:1 on each mode's surface: one that
falls short moves in OKLCH lightness, keeping its hue, and the CSS comment
names the swatch it came from. The raw swatches stay in `--<prefix>-swatch-N`.
3:1 suits large headings, icons, and borders; check 4.5:1 before setting 14 px
body links in an accent.

Personal self-hosted apps in the homebrew family still default to
`homebrew:halo-design` (monochrome greys + `#f78f08`); reach for
`color-combinations` when a project intentionally carries its own palette.

### Generative canvas and creative coding

Low-contrast Wada plates shine on a `<canvas>`. Equal-luminance pairs such as
English Red and Cerulian Blue (`wada-001`) or Grenadine Pink and Sea Green
produce chromatic vibration without harsh luminance jumps — ideal for fills,
gradients, generative posters, data art, and tinted `creative-coding:ascii-artist`
scenes. Export with `--format canvas`, and interpolate between stops in OKLab
or OKLCH rather than sRGB so midtones stay luminous instead of going grey.

### Pixel art and games

A 2–4 swatch plate acts as a set of hue anchors rather than a full value ramp.
Use the swatches for dominant materials or biome keys, then build lit and
shaded steps around each anchor by shifting lightness up toward warmer hues and
down toward cooler shadows. Export with `--format packed` to emit little-endian
`0xAABBGGRR` constants ready for `ImageData` and `game-maker:pixel-brushes`
(`@anarkisti/korpi`).

## Exporting tokens and code

```sh
node "${CLAUDE_SKILL_DIR}/palette.mjs" export kurenai-kon --format css --prefix brand
node "${CLAUDE_SKILL_DIR}/palette.mjs" export kurenai-kon --format tailwind
node "${CLAUDE_SKILL_DIR}/palette.mjs" export wada-001 --format canvas
node "${CLAUDE_SKILL_DIR}/palette.mjs" export wada-001 --format packed
```

| format     | emits                                                       | options                          |
| ---------- | ----------------------------------------------------------- | -------------------------------- |
| `css`      | `:root` swatches, light + dark semantic surface/ink/accents | `--prefix`, `--raw`, `--no-dark` |
| `tailwind` | Tailwind v4 `@theme` custom properties                      | `--raw`                          |
| `packed`   | `0xAABBGGRR` little-endian `as const` object                | —                                |
| `canvas`   | JS array of `{ name, hex, rgb }` entries                    | —                                |
| `json`     | Swatches (hex, RGB, OKLCH, packed) + light/dark roles       | —                                |

Pass `--raw` on `css` or `tailwind` when you want only the untouched historical
swatches without derived UI roles.

## Attribution

Data: [The Dictionary of Color Combinations](https://colorcombinations.org/data/)
(colorcombinations.org),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Full upstream credits (including
`mattdesl/dictionary-of-colour-combinations`, MIT, and Sanzo Wada's 1933 six-volume
original) live in `data/ATTRIBUTION.md`. Keep the attribution comment emitted by
`palette.mjs export` when shipping bundled palette data.
