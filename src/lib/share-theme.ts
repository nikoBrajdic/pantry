import type { Recipe } from "./types";

export type ShareThemeId =
  | "meat"
  | "poultry"
  | "seafood"
  | "pastry"
  | "pasta"
  | "vegan"
  | "vegetarian"
  | "vegetables"
  | "default";

const THEME_PRIORITY: ShareThemeId[] = [
  "meat",
  "poultry",
  "seafood",
  "pastry",
  "pasta",
  "vegan",
  "vegetarian",
  "vegetables",
];

const TAG_TO_THEME: Record<string, ShareThemeId> = {
  meat: "meat",
  beef: "meat",
  pork: "meat",
  lamb: "meat",
  veal: "meat",
  mutton: "meat",
  "red-meat": "meat",
  poultry: "poultry",
  chicken: "poultry",
  turkey: "poultry",
  seafood: "seafood",
  fish: "seafood",
  shellfish: "seafood",
  pastry: "pastry",
  pasta: "pasta",
  vegan: "vegan",
  vegetarian: "vegetarian",
  vegetables: "vegetables",
};

/** CSS custom properties applied to the one-pager so content matches the theme. */
export type ShareThemeVars = {
  "--share-bg": string;
  "--share-motif": string;
  "--share-card": string;
  "--share-fg": string;
  "--share-muted": string;
  "--share-border": string;
  "--share-primary": string;
  "--share-primary-fg": string;
  "--share-accent": string;
};

export type ThemeStyle = {
  id: ShareThemeId;
  background: string;
  pattern: string;
  /** CSS background-size for the repeating tile. */
  tileSize: string;
  vars: ShareThemeVars;
};

const TILE = 360;

/** Irregular placements inside the large tile (x, y, scale, rotate, opacity). */
const PLACEMENTS: { x: number; y: number; s: number; r: number; o: number }[] = [
  { x: 28, y: 34, s: 2.4, r: -18, o: 0.22 },
  { x: 168, y: 22, s: 1.9, r: 28, o: 0.18 },
  { x: 268, y: 88, s: 2.6, r: -8, o: 0.2 },
  { x: 72, y: 148, s: 2.1, r: 42, o: 0.16 },
  { x: 210, y: 172, s: 2.8, r: -32, o: 0.19 },
  { x: 18, y: 248, s: 2.0, r: 12, o: 0.17 },
  { x: 148, y: 268, s: 2.5, r: -48, o: 0.21 },
  { x: 288, y: 242, s: 1.8, r: 55, o: 0.15 },
];

function svgPattern(paths: string[], fill: string): string {
  const body = PLACEMENTS.map((p, i) => {
    const d = paths[i % paths.length]!;
    return `<g transform="translate(${p.x} ${p.y}) rotate(${p.r} 18 18) scale(${p.s})" opacity="${p.o}"><path d="${d}" fill="${fill}"/></g>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}" viewBox="0 0 ${TILE} ${TILE}">${body}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Four flat motif path variants (drawn in ~20×20 space, scaled in placements). */
const MOTIFS: Record<Exclude<ShareThemeId, "default">, string[]> = {
  meat: [
    "M4 10c0-3 3-6 8-6s8 3 8 6c0 4-3 8-8 10C7 18 4 14 4 10zm2.5-1.5c1.2 0 2 .8 2 2s-.8 2-2 2-2-.8-2-2 .8-2 2-2z",
    "M5 6h10l2 4-2 8H5L3 10l2-4zm2 3v7h6V9H7z",
    "M3 12c2-6 6-9 10-9 2 0 4 1 5 3l1 3c-2 1-4 2-6 5-3 3-6 4-10 1z",
    "M6 5c4-2 10-1 12 3 1 3-1 6-4 8L8 19c-2-2-4-5-3-8 1-2 2-4 1-6z",
  ],
  poultry: [
    "M5 12c0-4 3-7 7-7 2 0 3 .5 4 1.5V5l3 2-2 2c1 1 2 3 1 5-1 3-4 5-7 5-4 0-6-3-6-7zm8-4.5a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z",
    "M4 11c1-4 5-7 9-6 2 .5 3 2 3 4v1l3 1-3 2c0 3-3 6-7 6-4 0-6-3-5-8z",
    "M6 8c3-3 8-3 10 1 1 2 0 4-1 5l2 3h-4l-1-2c-3 2-7 1-8-3-1-3 0-5 2-4z",
    "M3 13c2-5 7-8 11-6 2 1 3 3 2 5l3 1-2 3c-1 2-4 4-8 3-4-1-7-3-6-6z",
  ],
  seafood: [
    "M2 10c4-4 9-5 13-2 2 1 3 3 3 4s-1 3-3 4c-4 3-9 2-13-2 2 0 4-.5 5-2S4 10 2 10zm11 0a1.3 1.3 0 1 0 0-2.6A1.3 1.3 0 0 0 13 10z",
    "M3 11c3-5 10-6 14-2l1 2-1 2c-4 4-11 3-14-2 2 .2 4 0 5-1.5S5 11 3 11z",
    "M4 9c5-3 10-2 12 2 1 2 0 4-2 5-3 2-7 2-10 0 2-1 4-2 5-3.5S6 10 4 9z",
    "M2 12c4-3 8-5 12-3 3 1 4 3 3 5-2 3-7 4-12 2 1-.5 3-1 4-2s-2.5-.5-7-2z",
  ],
  pastry: [
    "M9 3c4 0 7 3 7 7 0 5-3 9-7 11C5 19 2 15 2 10c0-4 3-7 7-7zm0 3c-1.5 1-2.5 3-2.5 5S7.5 16 9 17c1.5-1 2.5-3 2.5-6S10.5 7 9 6z",
    "M3 14c2-6 6-10 10-10 2 0 4 1 5 3L8 18C5 17 3 16 3 14zm9-8c1 1 2 3 1 5L8 16c0-2 1-5 4-10z",
    "M4 8h12l1 3-2 7H5L3 11l1-3zm3 3v5h6v-5H7z",
    "M5 6c3-2 8-2 11 1l1 3-4 8H8L4 10l1-4zm4 3 1 6h2l1-6H9z",
  ],
  pasta: [
    "M3 6c4 2 8 2 12 0v2c-4 2-8 2-12 0V6zm0 5c4 2 8 2 12 0v2c-4 2-8 2-12 0v-2zm0 5c4 2 8 2 12 0v2c-4 2-8 2-12 0v-2z",
    "M4 5c3 3 7 3 10 0l2 2c-4 3-9 3-13 0l1-2zm0 5c3 3 7 3 10 0l2 2c-4 3-9 3-13 0l1-2zm0 5c3 3 7 3 10 0l2 2c-4 3-9 3-13 0l1-2z",
    "M3 7c5 1 9 4 12 8l-2 1C10 12 7 9 3 8V7zm0 4c5 1 9 4 12 8l-2 1c-3-4-6-7-10-8v-1z",
    "M5 4c2 4 2 8 0 12l2 1c2-5 2-10 0-14l-2 1zm4 0c2 4 2 8 0 12l2 1c2-5 2-10 0-14l-2 1zm4 0c2 4 2 8 0 12l2 1c2-5 2-10 0-14l-2 1z",
  ],
  vegan: [
    "M10 2c4 3 6 8 5 13-3 1-6 2-9 1C4 11 5 5 10 2zm-1 5c-1 2-1 5 0 7 2 0 4-.5 5-1-.5-3-2-5-5-6z",
    "M4 14c2-6 6-10 10-11 1 4 0 9-3 12-3 2-6 2-7-1z",
    "M9 3c3 2 5 6 4 10H7c-1-4 1-8 2-10zm0 12c2 0 4 1 5 3H4c1-2 3-3 5-3z",
    "M6 4c5 0 9 4 9 9-3 2-7 3-11 1C3 10 3 6 6 4zm2 4c-1 2-1 4 0 6 2 .5 4 0 5-1 0-2-1-4-5-5z",
  ],
  vegetarian: [
    "M9 2c1 3 1 6 0 9 3 0 6-1 8-3-1 5-4 9-8 11-4-2-7-6-8-11 2 2 5 3 8 3V2z",
    "M4 10c3-5 8-7 12-4l1 3c-3 1-5 3-6 6-2 0-4-1-5-3L4 10zm9-2a1.2 1.2 0 1 0 0-2.4A1.2 1.2 0 0 0 13 8z",
    "M8 3c4 1 7 5 7 9 0 4-2 7-5 9-1-3-1-6 0-9-2 0-4 .5-6 2 1-4 2-8 4-11z",
    "M5 6c4-3 10-2 12 3 0 2-1 4-3 5l-2 5H8l-2-5C4 13 3 10 5 6zm5 2c-1 2-1 4 0 5h2c1-1 1-3 0-5h-2z",
  ],
  vegetables: [
    "M9 4c2 0 3 2 3 4 2-1 4 0 5 2-2 1-3 3-3 5 2 1 3 3 2 5-3 0-5-1-7-3-2 2-4 3-7 3-1-2 0-4 2-5 0-2-1-4-3-5 1-2 3-3 5-2 0-2 1-4 3-4z",
    "M10 3c3 2 4 6 2 9 3 1 5 4 4 7-4 0-7-2-9-5-2 3-5 5-9 5-1-3 1-6 4-7-2-3-1-7 2-9 2 2 4 2 6 0z",
    "M4 8c3-4 8-5 12-2 1 3 0 6-2 8 2 2 3 5 1 7-4-1-6-3-7-6-2 2-5 3-8 2 0-3 1-5 4-9z",
    "M9 2c1 4 0 7-2 10 3 1 5 3 5 6-3 1-6 1-9-1 0-3 2-5 5-6C6 8 5 5 6 2c1 1 2 1 3 0z",
  ],
};

type Palette = {
  background: string;
  motif: string;
  card: string;
  fg: string;
  muted: string;
  border: string;
  primary: string;
  primaryFg: string;
  accent: string;
};

const PALETTES: Record<ShareThemeId, Palette> = {
  meat: {
    background: "#f3e7e1",
    motif: "#b56b55",
    card: "#fff8f4",
    fg: "#3a241c",
    muted: "#7a5648",
    border: "#e2c4b6",
    primary: "#a85a45",
    primaryFg: "#fff8f4",
    accent: "#f0d5c8",
  },
  poultry: {
    background: "#f4efe4",
    motif: "#c4923c",
    card: "#fffaf0",
    fg: "#3a2e18",
    muted: "#7a6540",
    border: "#e2d2a8",
    primary: "#b8842e",
    primaryFg: "#fffaf0",
    accent: "#f0e4c4",
  },
  seafood: {
    background: "#e4eef4",
    motif: "#4f7f9a",
    card: "#f5fafc",
    fg: "#1c2f3a",
    muted: "#4a6675",
    border: "#b7ced9",
    primary: "#3f6f8a",
    primaryFg: "#f5fafc",
    accent: "#d0e4ee",
  },
  pastry: {
    background: "#f6ebe3",
    motif: "#c07a52",
    card: "#fff7f1",
    fg: "#3a2618",
    muted: "#7a5640",
    border: "#e4c8b4",
    primary: "#b06a44",
    primaryFg: "#fff7f1",
    accent: "#f0dcc8",
  },
  pasta: {
    background: "#f5f0dc",
    motif: "#b89a3d",
    card: "#fffcf0",
    fg: "#3a3218",
    muted: "#756640",
    border: "#ddd2a0",
    primary: "#a08830",
    primaryFg: "#fffcf0",
    accent: "#efe6bc",
  },
  vegan: {
    background: "#e7f1e6",
    motif: "#5a8f5c",
    card: "#f5faf4",
    fg: "#1e321f",
    muted: "#4a684c",
    border: "#b8d0ba",
    primary: "#4a7c4c",
    primaryFg: "#f5faf4",
    accent: "#d0e6d2",
  },
  vegetarian: {
    background: "#eef3e4",
    motif: "#7a9a45",
    card: "#f8faf2",
    fg: "#2a3218",
    muted: "#5a6840",
    border: "#c8d4a8",
    primary: "#6a8a38",
    primaryFg: "#f8faf2",
    accent: "#e0e8c4",
  },
  vegetables: {
    background: "#e8f2ea",
    motif: "#4f8f62",
    card: "#f4faf6",
    fg: "#1c3224",
    muted: "#486854",
    border: "#b4d0bc",
    primary: "#3f7f52",
    primaryFg: "#f4faf6",
    accent: "#cce6d4",
  },
  default: {
    background: "#f0ebe3",
    motif: "#8a8074",
    card: "#faf7f2",
    fg: "#2e2a24",
    muted: "#6a645c",
    border: "#d4cdc2",
    primary: "#6e6558",
    primaryFg: "#faf7f2",
    accent: "#e4ddd2",
  },
};

const DEFAULT_MOTIFS = [
  "M9 4a5 5 0 1 1 0 10A5 5 0 0 1 9 4z",
  "M4 9h10v2H4z",
  "M9 3l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z",
  "M5 5h8v8H5z",
];

function varsFromPalette(palette: Palette): ShareThemeVars {
  return {
    "--share-bg": palette.background,
    "--share-motif": palette.motif,
    "--share-card": palette.card,
    "--share-fg": palette.fg,
    "--share-muted": palette.muted,
    "--share-border": palette.border,
    "--share-primary": palette.primary,
    "--share-primary-fg": palette.primaryFg,
    "--share-accent": palette.accent,
  };
}

export function resolveShareTheme(tags: string[] | undefined): ShareThemeId {
  const set = new Set((tags ?? []).map((tag) => tag.trim().toLowerCase()));
  for (const theme of THEME_PRIORITY) {
    for (const [tag, mapped] of Object.entries(TAG_TO_THEME)) {
      if (mapped === theme && set.has(tag)) return theme;
    }
  }
  return "default";
}

export function shareThemeStyle(theme: ShareThemeId): ThemeStyle {
  const palette = PALETTES[theme];
  const motifs =
    theme === "default" ? DEFAULT_MOTIFS : MOTIFS[theme] ?? DEFAULT_MOTIFS;
  return {
    id: theme,
    background: palette.background,
    pattern: svgPattern(motifs, palette.motif),
    tileSize: `${TILE}px ${TILE}px`,
    vars: varsFromPalette(palette),
  };
}

export function shareThemeForRecipe(recipe: Pick<Recipe, "tags">): ThemeStyle {
  return shareThemeStyle(resolveShareTheme(recipe.tags));
}
