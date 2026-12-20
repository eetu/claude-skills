#!/usr/bin/env node
// Offline CLI for the colorcombinations.org archive (Sanzo Wada's 1933
// Dictionary of Color Combinations + traditional Japanese palettes).
// Zero external dependencies. Data: colorcombinations.org (CC BY 4.0).

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "data");

// --- CSV & data loading -----------------------------------------------------

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows;
  return body
    .filter((r) => r.length === header.length)
    .map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]])));
}

function loadData() {
  const rawPalettes = parseCsv(
    readFileSync(join(DATA_DIR, "palettes.csv"), "utf8"),
  );
  const rawColors = parseCsv(
    readFileSync(join(DATA_DIR, "colors.csv"), "utf8"),
  );
  const rawCollections = parseCsv(
    readFileSync(join(DATA_DIR, "collections.csv"), "utf8"),
  );
  const collectionMembers = JSON.parse(
    readFileSync(join(DATA_DIR, "collection-members.json"), "utf8"),
  );

  const colorByHex = new Map();
  const colorByName = new Map();
  const colors = rawColors.map((c) => {
    const hex = normalizeHex(c.hex);
    const entry = {
      slug: c.slug,
      name: c.name,
      nameJa: c.name_ja || null,
      meaning: c.meaning || null,
      hex,
      rgb: [Number(c.rgb_r), Number(c.rgb_g), Number(c.rgb_b)],
      hue: c.hue,
      paletteCount: Number(c.palette_count),
      url: c.canonical_url,
    };
    if (!colorByHex.has(hex)) colorByHex.set(hex, entry);
    colorByName.set(c.name.toLowerCase(), entry);
    return entry;
  });

  const paletteCollections = new Map();
  for (const [colSlug, members] of Object.entries(collectionMembers)) {
    for (const pSlug of members) {
      if (!paletteCollections.has(pSlug)) paletteCollections.set(pSlug, []);
      paletteCollections.get(pSlug).push(colSlug);
    }
  }

  const palettes = rawPalettes.map((p) => {
    const swatches = [];
    const count = Number(p.color_count);
    for (let i = 1; i <= count; i++) {
      const hex = normalizeHex(p[`hex_${i}`]);
      const name = p[`color_${i}`];
      const nameJa = p[`color_${i}_ja`] || null;
      const meta = colorByName.get(name.toLowerCase()) || colorByHex.get(hex);
      swatches.push({
        hex,
        name,
        nameJa: nameJa || meta?.nameJa || null,
        meaning: meta?.meaning || null,
        hue: meta?.hue || null,
        rgb: hexToRgb(hex),
        oklch: rgbToOklch(hexToRgb(hex)),
        luminance: relativeLuminance(hexToRgb(hex)),
      });
    }
    const pairs = allPairs(swatches);
    const bestPair = pairs[0] || null;
    const plateMatch = p.slug.match(/^wada-(\d+)-/);
    return {
      slug: p.slug,
      plate: plateMatch ? Number(plateMatch[1]) : null,
      source: plateMatch ? "wada" : "editorial",
      title: p.title,
      titleJa: p.title_ja || null,
      summary: p.summary,
      dominantHue: p.dominant_hue,
      moods: p.moods ? p.moods.split("|").filter(Boolean) : [],
      era: p.era,
      count,
      swatches,
      pairs,
      bestContrast: bestPair ? bestPair.ratio : 1,
      wcag: wcagLevel(bestPair ? bestPair.ratio : 1),
      collections: paletteCollections.get(p.slug) || [],
      url: p.canonical_url,
    };
  });

  const collections = rawCollections.map((c) => ({
    slug: c.slug,
    title: c.title,
    tagline: c.tagline,
    accentHex: normalizeHex(c.accent_hex),
    paletteCount: Number(c.palette_count),
    keywords: c.keywords ? c.keywords.split("|").filter(Boolean) : [],
    members: collectionMembers[c.slug] || [],
    url: c.canonical_url,
  }));

  return { palettes, colors, collections, collectionMembers };
}

// --- Color math: sRGB, WCAG 2.x, OKLab / OKLCH, packed RGBA -----------------

function normalizeHex(input) {
  const s = String(input || "")
    .trim()
    .replace(/^#/, "");
  const full =
    s.length === 3
      ? s
          .split("")
          .map((c) => c + c)
          .join("")
      : s;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    throw new Error(`Invalid hex color: ${input}`);
  }
  return `#${full.toLowerCase()}`;
}

function hexToRgb(hex) {
  const h = normalizeHex(hex).slice(1);
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function packRgba([r, g, b], a = 255) {
  const word =
    (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>>
    0;
  return `0x${word.toString(16).padStart(8, "0")}`;
}

function srgbToLinear(v) {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(c) {
  const clamped = Math.max(0, Math.min(1, c));
  const v =
    clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * clamped ** (1 / 2.4) - 0.055;
  return Math.round(v * 255);
}

function relativeLuminance([r, g, b]) {
  return (
    0.2126 * srgbToLinear(r) +
    0.7152 * srgbToLinear(g) +
    0.0722 * srgbToLinear(b)
  );
}

function contrastRatio(rgbA, rgbB) {
  const l1 = relativeLuminance(rgbA);
  const l2 = relativeLuminance(rgbB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function wcagLevel(ratio) {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA-large";
  return "fail";
}

// Björn Ottosson OKLab conversion (sRGB <-> OKLab / OKLCH)
function rgbToOklab([r, g, b]) {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const l = Math.cbrt(
    0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb,
  );
  const m = Math.cbrt(
    0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb,
  );
  const s = Math.cbrt(
    0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb,
  );
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

// Linear sRGB, unclamped: a channel outside 0..1 is out of gamut.
function oklabToLinear([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function oklabToRgb(lab) {
  return oklabToLinear(lab).map(linearToSrgb);
}

function rgbToOklch(rgb) {
  const [L, a, b] = rgbToOklab(rgb);
  const C = Math.hypot(a, b);
  const H = C < 1e-5 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return { L, C, H };
}

function oklchToHex(L, C, H) {
  const rad = (H * Math.PI) / 180;
  return rgbToHex(oklabToRgb([L, C * Math.cos(rad), C * Math.sin(rad)]));
}

// Lowers chroma until the color fits sRGB: clipping its channels instead
// would shift the hue.
function oklchToHexInGamut(L, C, H) {
  const rad = (H * Math.PI) / 180;
  for (let c = C; ; c *= 0.95) {
    const linear = oklabToLinear([L, c * Math.cos(rad), c * Math.sin(rad)]);
    if (c < 1e-4 || linear.every((v) => v >= -1e-6 && v <= 1 + 1e-6)) {
      return rgbToHex(linear.map(linearToSrgb));
    }
  }
}

function oklabDistance(rgbA, rgbB) {
  const [l1, a1, b1] = rgbToOklab(rgbA);
  const [l2, a2, b2] = rgbToOklab(rgbB);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

function allPairs(swatches) {
  const pairs = [];
  for (let i = 0; i < swatches.length; i++) {
    for (let j = i + 1; j < swatches.length; j++) {
      const ratio = contrastRatio(swatches[i].rgb, swatches[j].rgb);
      pairs.push({
        a: swatches[i],
        b: swatches[j],
        ratio,
        level: wcagLevel(ratio),
      });
    }
  }
  return pairs.sort((x, y) => y.ratio - x.ratio);
}

// --- Role assignment for UI tokens ------------------------------------------

// WCAG 1.4.11: icons, borders and large text need 3:1 against their surface.
const ACCENT_MIN = 3;

// Picks a mode's surface and ink. When the plate already has a WCAG AA pair
// (>= 4.5:1), the lighter swatch becomes surface (or darker in dark mode) and
// the darker becomes ink. Otherwise, tinted neutrals are derived at the anchor
// swatch's OKLCH hue so body copy stays legible while every raw Wada swatch
// remains intact as an accent or decorative surface.
function deriveGround(palette, mode) {
  const byLum = [...palette.swatches].sort((a, b) => a.luminance - b.luminance);
  const darkest = byLum[0];
  const lightest = byLum[byLum.length - 1];
  const anchorHue =
    [...palette.swatches].sort((a, b) => b.oklch.C - a.oklch.C)[0]?.oklch.H ??
    60;

  const nativeContrast = contrastRatio(darkest.rgb, lightest.rgb);
  const hasNativePair = nativeContrast >= 4.5;

  let surface;
  let surfaceRaised;
  let ink;
  let inkMuted;
  let derivedNeutrals = false;

  if (mode === "light") {
    if (
      hasNativePair &&
      lightest.luminance >= 0.45 &&
      darkest.luminance <= 0.25
    ) {
      surface = { hex: lightest.hex, source: lightest.name };
      ink = { hex: darkest.hex, source: darkest.name };
      const surfOklch = lightest.oklch;
      surfaceRaised = {
        hex: oklchToHex(
          Math.min(0.99, surfOklch.L + 0.03),
          surfOklch.C * 0.5,
          surfOklch.H,
        ),
        source: `derived from ${lightest.name}`,
      };
      inkMuted = {
        hex: oklchToHex(
          Math.min(0.46, darkest.oklch.L + 0.16),
          Math.min(0.04, darkest.oklch.C * 0.6),
          darkest.oklch.H || anchorHue,
        ),
        source: `derived from ${darkest.name}`,
      };
    } else {
      derivedNeutrals = true;
      surface = {
        hex: oklchToHex(0.965, 0.012, anchorHue),
        source: "derived paper neutral",
      };
      surfaceRaised = {
        hex: oklchToHex(0.99, 0.006, anchorHue),
        source: "derived elevated surface",
      };
      ink = {
        hex: oklchToHex(0.2, 0.018, anchorHue),
        source: "derived ink neutral",
      };
      inkMuted = {
        hex: oklchToHex(0.44, 0.018, anchorHue),
        source: "derived muted ink",
      };
    }
  } else {
    if (
      hasNativePair &&
      darkest.luminance <= 0.08 &&
      lightest.luminance >= 0.45
    ) {
      surface = { hex: darkest.hex, source: darkest.name };
      ink = { hex: lightest.hex, source: lightest.name };
      surfaceRaised = {
        hex: oklchToHex(
          Math.min(0.28, darkest.oklch.L + 0.06),
          darkest.oklch.C * 0.8,
          darkest.oklch.H || anchorHue,
        ),
        source: `derived from ${darkest.name}`,
      };
      inkMuted = {
        hex: oklchToHex(
          Math.max(0.68, lightest.oklch.L - 0.18),
          Math.min(0.04, lightest.oklch.C * 0.7),
          lightest.oklch.H || anchorHue,
        ),
        source: `derived from ${lightest.name}`,
      };
    } else {
      derivedNeutrals = true;
      surface = {
        hex: oklchToHex(0.17, 0.014, anchorHue),
        source: "derived dark ground",
      };
      surfaceRaised = {
        hex: oklchToHex(0.22, 0.016, anchorHue),
        source: "derived dark surface",
      };
      ink = {
        hex: oklchToHex(0.93, 0.012, anchorHue),
        source: "derived light ink",
      };
      inkMuted = {
        hex: oklchToHex(0.71, 0.016, anchorHue),
        source: "derived muted ink",
      };
    }
  }

  return { derivedNeutrals, surface, surfaceRaised, ink, inkMuted };
}

// An accent below ACCENT_MIN on its surface steps away from the surface in
// OKLCH lightness, keeping its hue, until it reaches ACCENT_MIN. `swatch` is
// the plate's color it came from.
function fitAccent(swatch, surfaceRgb, mode) {
  const step = mode === "dark" ? 0.01 : -0.01;
  let hex = swatch.hex;
  let ratio = contrastRatio(swatch.rgb, surfaceRgb);
  for (
    let L = swatch.oklch.L + step;
    ratio < ACCENT_MIN && L > 0 && L < 1;
    L += step
  ) {
    hex = oklchToHexInGamut(L, swatch.oklch.C, swatch.oklch.H);
    ratio = contrastRatio(hexToRgb(hex), surfaceRgb);
  }
  return {
    hex,
    name: swatch.name,
    swatch: swatch.hex,
    adjusted: hex !== swatch.hex,
    contrastOnSurface: ratio,
    levelOnSurface: wcagLevel(ratio),
  };
}

// Maps a palette's swatches onto surface, ink, and accents. An accent names
// the same swatch in both modes, so `accent-N` stays one color family when
// the scheme flips: the swatches the light surface and ink leave, by chroma.
function deriveRoles(palette, mode = "light") {
  const ground = deriveGround(palette, mode);
  const light = mode === "light" ? ground : deriveGround(palette, "light");
  const used = new Set([light.surface.hex, light.ink.hex]);
  const remaining = palette.swatches.filter((s) => !used.has(s.hex));
  const accents = (remaining.length ? remaining : palette.swatches)
    .slice()
    .sort((a, b) => b.oklch.C - a.oklch.C);

  const surfaceRgb = hexToRgb(ground.surface.hex);
  const ratio = contrastRatio(surfaceRgb, hexToRgb(ground.ink.hex));

  return {
    mode,
    ...ground,
    contrast: { ratio, level: wcagLevel(ratio) },
    accents: accents.map((s) => fitAccent(s, surfaceRgb, mode)),
  };
}

// --- Formatting helpers -----------------------------------------------------

function slugifyVar(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function fmtRatio(r) {
  return `${r.toFixed(2)}:1`;
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

// "Kurenai, 6.63:1", or "Kurenai #9a2a2a lightened, 3.01:1" for a fitted one.
function accentNote(a, mode) {
  const from = a.adjusted
    ? ` ${a.swatch} ${mode === "dark" ? "lightened" : "darkened"}`
    : "";
  return `${a.name}${from}, ${fmtRatio(a.contrastOnSurface)}`;
}

const ATTRIBUTION =
  "The Dictionary of Color Combinations (colorcombinations.org), CC BY 4.0: https://creativecommons.org/licenses/by/4.0/";

function fmtOklch({ L, C, H }) {
  return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)})`;
}

function resolvePalette(palettes, query) {
  const q = String(query || "")
    .trim()
    .toLowerCase();
  if (!q) throw new Error("Missing palette slug or plate number.");

  const exact = palettes.find((p) => p.slug === q);
  if (exact) return exact;

  const plateNum = q.match(/^(?:wada-|plate-)?0*(\d+)$/)?.[1];
  if (plateNum) {
    const byPlate = palettes.find((p) => p.plate === Number(plateNum));
    if (byPlate) return byPlate;
  }

  const byPrefix = palettes.filter((p) => p.slug.startsWith(q));
  if (byPrefix.length === 1) return byPrefix[0];

  const bySub = palettes.filter(
    (p) => p.slug.includes(q) || p.title.toLowerCase().includes(q),
  );
  if (bySub.length === 1) return bySub[0];
  if (bySub.length > 1) {
    throw new Error(
      `Ambiguous palette "${query}". Matches:\n` +
        bySub
          .slice(0, 8)
          .map((p) => `  ${p.slug} — ${p.title}`)
          .join("\n"),
    );
  }
  throw new Error(`Palette not found: "${query}"`);
}

// --- Argument parsing -------------------------------------------------------

function parseArgs(argv) {
  const positional = [];
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const [key, inline] = arg.slice(2).split("=", 2);
      if (inline !== undefined) {
        opts[key] = inline;
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith("--")) {
        const val = argv[++i];
        if (opts[key] === undefined) opts[key] = val;
        else if (Array.isArray(opts[key])) opts[key].push(val);
        else opts[key] = [opts[key], val];
      } else {
        opts[key] = true;
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, opts };
}

function listOpt(val) {
  if (!val || val === true) return [];
  const arr = Array.isArray(val) ? val : [val];
  return arr
    .flatMap((v) => String(v).split(","))
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

// --- Filtering --------------------------------------------------------------

function filterPalettes(data, query, opts) {
  let list = data.palettes;

  const colOpt = opts.collection && String(opts.collection).toLowerCase();
  if (colOpt) {
    const members = data.collectionMembers[colOpt];
    if (!members) {
      const close = data.collections
        .filter((c) => c.slug.includes(colOpt))
        .map((c) => c.slug);
      throw new Error(
        `Unknown collection "${colOpt}".` +
          (close.length
            ? ` Did you mean: ${close.join(", ")}?`
            : " Run `collections` to list all 71."),
      );
    }
    const set = new Set(members);
    list = list.filter((p) => set.has(p.slug));
  }

  const eras = listOpt(opts.era);
  if (eras.length) {
    list = list.filter((p) =>
      eras.some((e) => {
        if (e === "wada") return p.source === "wada";
        if (e === "editorial") return p.source === "editorial";
        return p.era === e;
      }),
    );
  }

  const hues = listOpt(opts.hue);
  if (hues.length) {
    list = list.filter((p) => hues.includes(p.dominantHue));
  }

  const hasHues = listOpt(opts["has-hue"]);
  if (hasHues.length) {
    list = list.filter((p) =>
      hasHues.every((h) => p.swatches.some((s) => s.hue === h)),
    );
  }

  const moods = listOpt(opts.mood);
  if (moods.length) {
    list = list.filter((p) => moods.every((m) => p.moods.includes(m)));
  }

  if (opts.count) {
    const n = Number(opts.count);
    list = list.filter((p) => p.count === n);
  }

  if (opts.wcag) {
    const tier = String(opts.wcag).toLowerCase();
    const min =
      tier === "aaa"
        ? 7
        : tier === "aa"
          ? 4.5
          : tier === "large"
            ? 3
            : Number(tier);
    if (Number.isNaN(min))
      throw new Error(`Invalid --wcag value: ${opts.wcag}`);
    list = list.filter((p) => p.bestContrast >= min);
  }

  if (query) {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    list = list.filter((p) => {
      const hay = [
        p.slug,
        p.title,
        p.titleJa || "",
        p.summary,
        p.dominantHue,
        p.era,
        ...p.moods,
        ...p.collections,
        ...p.swatches.flatMap((s) => [
          s.name,
          s.nameJa || "",
          s.hex,
          s.hue || "",
        ]),
      ]
        .join(" ")
        .toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }

  if (opts.near) {
    const target = hexToRgb(opts.near);
    list = list
      .map((p) => ({
        p,
        dist: Math.min(...p.swatches.map((s) => oklabDistance(s.rgb, target))),
      }))
      .sort((a, b) => a.dist - b.dist)
      .map((x) => x.p);
  } else if (opts.wcag) {
    list = [...list].sort((a, b) => b.bestContrast - a.bestContrast);
  }

  return list;
}

// --- Subcommands ------------------------------------------------------------

function cmdSearch(data, positional, opts) {
  const query = positional.join(" ");
  const matches = filterPalettes(data, query, opts);
  const limit = opts.limit ? Number(opts.limit) : 12;
  const shown = matches.slice(0, limit);

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          total: matches.length,
          palettes: shown.map((p) => ({
            slug: p.slug,
            plate: p.plate,
            title: p.title,
            titleJa: p.titleJa,
            era: p.era,
            dominantHue: p.dominantHue,
            moods: p.moods,
            bestContrast: Number(p.bestContrast.toFixed(2)),
            wcag: p.wcag,
            swatches: p.swatches.map((s) => ({
              hex: s.hex,
              name: s.name,
              hue: s.hue,
            })),
            url: p.url,
          })),
        },
        null,
        2,
      ),
    );
    return;
  }

  if (!shown.length) {
    console.log("No palettes matched.");
    return;
  }

  console.log(
    `Showing ${shown.length} of ${plural(matches.length, "palette")}:\n`,
  );
  for (const p of shown) {
    const ja = p.titleJa ? ` (${p.titleJa})` : "";
    const sw = p.swatches.map((s) => `${s.hex} ${s.name}`).join(" · ");
    console.log(
      `${p.slug} — ${p.title}${ja} [${p.era}, ${p.count} colors, best ${fmtRatio(p.bestContrast)} ${p.wcag}]`,
    );
    console.log(`  ${sw}`);
    console.log(`  moods: ${p.moods.join(", ")}`);
  }
}

function cmdShow(data, positional, opts) {
  const p = resolvePalette(data.palettes, positional[0]);
  const light = deriveRoles(p, "light");
  const dark = deriveRoles(p, "dark");

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          ...p,
          pairs: p.pairs.map((x) => ({
            a: x.a.hex,
            b: x.b.hex,
            names: [x.a.name, x.b.name],
            ratio: Number(x.ratio.toFixed(2)),
            level: x.level,
          })),
          roles: { light, dark },
        },
        null,
        2,
      ),
    );
    return;
  }

  const ja = p.titleJa ? ` (${p.titleJa})` : "";
  console.log(`${p.title}${ja}`);
  console.log(
    `slug: ${p.slug}${p.plate ? ` · Wada plate ${p.plate}` : " · editorial"}`,
  );
  console.log(
    `era: ${p.era} · dominant hue: ${p.dominantHue} · moods: ${p.moods.join(", ")}`,
  );
  console.log(`summary: ${p.summary}`);
  console.log(`url: ${p.url}`);
  if (p.collections.length) {
    console.log(`collections: ${p.collections.join(", ")}`);
  }

  console.log("\nSwatches:");
  for (const s of p.swatches) {
    const sJa = s.nameJa ? ` (${s.nameJa})` : "";
    const hue = s.hue ? ` [${s.hue}]` : "";
    console.log(
      `  ${s.hex}  ${s.name}${sJa}${hue}  rgb(${s.rgb.join(", ")})  ${fmtOklch(s.oklch)}  pack=${packRgba(s.rgb)}`,
    );
    if (s.meaning) console.log(`           ${s.meaning}`);
  }

  console.log("\nWCAG 2.x pairwise contrast:");
  for (const pair of p.pairs) {
    console.log(
      `  ${pair.a.hex} (${pair.a.name}) × ${pair.b.hex} (${pair.b.name})  →  ${fmtRatio(pair.ratio)}  [${pair.level}]`,
    );
  }

  for (const roles of [light, dark]) {
    console.log(`\nSuggested UI roles (${roles.mode}):`);
    console.log(
      `  surface: ${roles.surface.hex} (${roles.surface.source}) · ink: ${roles.ink.hex} (${roles.ink.source}) → ${fmtRatio(roles.contrast.ratio)} [${roles.contrast.level}]`,
    );
    for (const a of roles.accents) {
      const from = a.adjusted
        ? `, from ${a.swatch} ${roles.mode === "dark" ? "lightened" : "darkened"}`
        : "";
      console.log(
        `  accent:  ${a.hex} (${a.name}${from}) — on surface ${fmtRatio(a.contrastOnSurface)} [${a.levelOnSurface}]`,
      );
    }
    if (roles.derivedNeutrals) {
      console.log(
        `  note: plate has no AA text pair on a ${roles.mode} ground; surface/ink neutrals were tinted to the palette's hue.`,
      );
    }
  }
}

function cmdExport(data, positional, opts) {
  const p = resolvePalette(data.palettes, positional[0]);
  const format = String(opts.format || "css").toLowerCase();
  const prefix = String(opts.prefix || "cc").replace(/[^a-z0-9-]/gi, "");
  const light = deriveRoles(p, "light");
  const dark = deriveRoles(p, "dark");

  const headerComment = `${p.title} (${p.slug}) — ${ATTRIBUTION}`;

  if (format === "css") {
    const lines = [`/* ${headerComment} */`, ":root {"];
    p.swatches.forEach((s, i) => {
      lines.push(`  --${prefix}-swatch-${i + 1}: ${s.hex}; /* ${s.name} */`);
    });
    if (!opts.raw) {
      lines.push("");
      lines.push(
        `  /* Semantic UI roles — light (${fmtRatio(light.contrast.ratio)} ${light.contrast.level}) */`,
      );
      lines.push(`  --${prefix}-surface: ${light.surface.hex};`);
      lines.push(`  --${prefix}-surface-raised: ${light.surfaceRaised.hex};`);
      lines.push(`  --${prefix}-ink: ${light.ink.hex};`);
      lines.push(`  --${prefix}-ink-muted: ${light.inkMuted.hex};`);
      light.accents.forEach((a, i) => {
        lines.push(
          `  --${prefix}-accent-${i + 1}: ${a.hex}; /* ${accentNote(a, "light")} */`,
        );
      });
    }
    lines.push("}");
    if (!opts.raw && !opts["no-dark"]) {
      lines.push("");
      lines.push("@media (prefers-color-scheme: dark) {");
      lines.push("  :root {");
      lines.push(
        `    /* Semantic UI roles — dark (${fmtRatio(dark.contrast.ratio)} ${dark.contrast.level}) */`,
      );
      lines.push(`    --${prefix}-surface: ${dark.surface.hex};`);
      lines.push(`    --${prefix}-surface-raised: ${dark.surfaceRaised.hex};`);
      lines.push(`    --${prefix}-ink: ${dark.ink.hex};`);
      lines.push(`    --${prefix}-ink-muted: ${dark.inkMuted.hex};`);
      dark.accents.forEach((a, i) => {
        lines.push(
          `    --${prefix}-accent-${i + 1}: ${a.hex}; /* ${accentNote(a, "dark")} */`,
        );
      });
      lines.push("  }");
      lines.push("}");
    }
    console.log(lines.join("\n"));
    return;
  }

  if (format === "tailwind") {
    const lines = [`/* ${headerComment} */`, "@theme {"];
    for (const s of p.swatches) {
      lines.push(`  --color-${slugifyVar(s.name)}: ${s.hex};`);
    }
    if (!opts.raw) {
      lines.push("");
      lines.push(`  --color-surface: ${light.surface.hex};`);
      lines.push(`  --color-surface-raised: ${light.surfaceRaised.hex};`);
      lines.push(`  --color-ink: ${light.ink.hex};`);
      lines.push(`  --color-ink-muted: ${light.inkMuted.hex};`);
      light.accents.forEach((a, i) => {
        lines.push(
          `  --color-accent-${i + 1}: ${a.hex}; /* ${accentNote(a, "light")} */`,
        );
      });
    }
    lines.push("}");
    console.log(lines.join("\n"));
    return;
  }

  if (format === "packed") {
    const lines = [
      `// ${headerComment}`,
      `// Packed 0xAABBGGRR (little-endian ImageData / @anarkisti/korpi Rgba)`,
      "export const PALETTE = {",
    ];
    for (const s of p.swatches) {
      const key = slugifyVar(s.name).replace(/-/g, "_").toUpperCase();
      lines.push(`  ${key}: ${packRgba(s.rgb)}, // ${s.hex} ${s.name}`);
    }
    lines.push("} as const;");
    console.log(lines.join("\n"));
    return;
  }

  if (format === "canvas") {
    const lines = [`// ${headerComment}`, "export const PALETTE = ["];
    for (const s of p.swatches) {
      lines.push(
        `  { name: ${JSON.stringify(s.name)}, hex: ${JSON.stringify(s.hex)}, rgb: [${s.rgb.join(", ")}] },`,
      );
    }
    lines.push("];");
    console.log(lines.join("\n"));
    return;
  }

  if (format === "json") {
    console.log(
      JSON.stringify(
        {
          slug: p.slug,
          title: p.title,
          titleJa: p.titleJa,
          attribution: ATTRIBUTION,
          swatches: p.swatches.map((s) => ({
            name: s.name,
            nameJa: s.nameJa,
            hex: s.hex,
            rgb: s.rgb,
            oklch: fmtOklch(s.oklch),
            packedRgba: packRgba(s.rgb),
          })),
          roles: { light, dark },
        },
        null,
        2,
      ),
    );
    return;
  }

  throw new Error(
    `Unknown --format "${format}". Use: css, tailwind, packed, canvas, json`,
  );
}

function cmdColor(data, positional, opts) {
  const query = positional.join(" ").toLowerCase();
  let list = data.colors;
  const hues = listOpt(opts.hue);
  if (hues.length) list = list.filter((c) => hues.includes(c.hue));
  if (query) {
    list = list.filter((c) =>
      [c.slug, c.name, c.nameJa || "", c.meaning || "", c.hex, c.hue]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }
  if (opts.near) {
    const target = hexToRgb(opts.near);
    list = [...list].sort(
      (a, b) => oklabDistance(a.rgb, target) - oklabDistance(b.rgb, target),
    );
  }

  const limit = opts.limit ? Number(opts.limit) : 15;
  const shown = list.slice(0, limit);

  if (opts.json) {
    console.log(JSON.stringify({ total: list.length, colors: shown }, null, 2));
    return;
  }

  if (!shown.length) {
    console.log("No colors matched.");
    return;
  }

  console.log(
    `Showing ${shown.length} of ${plural(list.length, "named color")}:\n`,
  );
  for (const c of shown) {
    const ja = c.nameJa ? ` (${c.nameJa})` : "";
    console.log(
      `${c.hex}  ${c.name}${ja} [${c.hue}] — ${plural(c.paletteCount, "palette")} (${c.slug})`,
    );
    if (c.meaning) console.log(`         ${c.meaning}`);
    if (shown.length === 1 || opts.palettes) {
      const members = data.palettes.filter((p) =>
        p.swatches.some(
          (s) =>
            s.hex === c.hex || s.name.toLowerCase() === c.name.toLowerCase(),
        ),
      );
      if (members.length) {
        console.log(
          `         palettes: ${members
            .slice(0, 8)
            .map((p) => p.slug)
            .join(
              ", ",
            )}${members.length > 8 ? ` (+${members.length - 8} more)` : ""}`,
        );
      }
    }
  }
}

function cmdCollections(data, positional, opts) {
  const query = positional.join(" ").toLowerCase();
  let list = data.collections;
  if (query) {
    list = list.filter((c) =>
      [c.slug, c.title, c.tagline, ...c.keywords]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }
  if (opts.json) {
    console.log(JSON.stringify(list, null, 2));
    return;
  }
  for (const c of list) {
    console.log(
      `${c.slug.padEnd(16)} (${String(c.paletteCount).padStart(2)})  ${c.accentHex}  ${c.title} — ${c.tagline}`,
    );
  }
}

function cmdContrast(positional) {
  if (positional.length < 2) {
    throw new Error("Pass at least two hex colors: contrast #hex1 #hex2 [...]");
  }
  const entries = positional.map((h) => {
    const hex = normalizeHex(h);
    return { hex, rgb: hexToRgb(hex) };
  });
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const r = contrastRatio(entries[i].rgb, entries[j].rgb);
      console.log(
        `${entries[i].hex} × ${entries[j].hex}  →  ${fmtRatio(r)}  [${wcagLevel(r)}]`,
      );
    }
  }
}

function cmdRandom(data, positional, opts) {
  const matches = filterPalettes(data, positional.join(" "), opts);
  if (!matches.length) {
    console.log("No palettes matched.");
    return;
  }
  let idx;
  if (opts.seed !== undefined) {
    let h = Number(opts.seed) || 0;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    h = (h ^ (h >>> 16)) >>> 0;
    idx = h % matches.length;
  } else {
    idx = Math.floor(Math.random() * matches.length);
  }
  cmdShow(data, [matches[idx].slug], opts);
}

function printHelp() {
  console.log(`palette.mjs — offline Sanzo Wada & Japanese color palette CLI

Usage:
  node palette.mjs search [query] [--collection <slug>] [--mood <m>] [--hue <h>]
                                  [--has-hue <h>] [--era <e>] [--count <2|3|4>]
                                  [--wcag <aa|aaa|large>] [--near <#hex>] [--limit <n>] [--json]
  node palette.mjs show <slug|plate> [--json]
  node palette.mjs export <slug|plate> [--format css|tailwind|packed|canvas|json]
                                       [--prefix <name>] [--raw] [--no-dark]
  node palette.mjs color [query] [--hue <h>] [--near <#hex>] [--palettes] [--limit <n>]
  node palette.mjs collections [query] [--json]
  node palette.mjs contrast <#hex1> <#hex2> [...#hexN]
  node palette.mjs random [query] [same filter flags as search] [--seed <n>]`);
}

// --- Main -------------------------------------------------------------------

try {
  const { positional, opts } = parseArgs(process.argv.slice(2));
  const [cmd, ...rest] = positional;
  if (!cmd || cmd === "help" || opts.help) {
    printHelp();
    process.exit(0);
  }
  if (cmd === "contrast") {
    cmdContrast(rest);
    process.exit(0);
  }
  const data = loadData();
  switch (cmd) {
    case "search":
      cmdSearch(data, rest, opts);
      break;
    case "show":
      cmdShow(data, rest, opts);
      break;
    case "export":
      cmdExport(data, rest, opts);
      break;
    case "color":
    case "colors":
      cmdColor(data, rest, opts);
      break;
    case "collection":
    case "collections":
      cmdCollections(data, rest, opts);
      break;
    case "random":
      cmdRandom(data, rest, opts);
      break;
    default:
      throw new Error(`Unknown command "${cmd}". Run with --help for usage.`);
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
