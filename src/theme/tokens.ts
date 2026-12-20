/**
 * SINGLE SOURCE OF TRUTH for all design values.
 * Components never use raw colors or sizes: they use Tailwind classes mapped
 * to these tokens (see globals.css @theme) or the `tokens` object in JS.
 * To re-theme the app, edit only this file.
 */

export type Palette = {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryHover: string;
  primaryFg: string;
  primarySoft: string;
  accent: string;
  accentFg: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  success: string;
  successSoft: string;
  info: string;
  infoSoft: string;
  overlay: string;
  // waste categories
  wastePlastic: string;
  wasteGlass: string;
  wastePaper: string;
  wasteMetal: string;
  wasteOrganic: string;
  wasteHazardous: string;
  wasteTextile: string;
  wasteMixed: string;
  // spot status
  statusOpen: string;
  statusScheduled: string;
  statusCleaned: string;
};

const light: Palette = {
  bg: "#f4f8f3",
  surface: "#ffffff",
  surfaceAlt: "#eaf2e8",
  border: "#d6e3d2",
  text: "#13251a",
  textMuted: "#566a5c",
  primary: "#1f9d55",
  primaryHover: "#17814a",
  primaryFg: "#ffffff",
  primarySoft: "#dcf3e5",
  accent: "#f5a524",
  accentFg: "#2b1d00",
  danger: "#dc3545",
  dangerSoft: "#fde4e7",
  warning: "#e8890c",
  warningSoft: "#fdf0d9",
  success: "#1f9d55",
  successSoft: "#dcf3e5",
  info: "#2b7de9",
  infoSoft: "#e0ecfd",
  overlay: "rgba(10, 25, 15, 0.5)",
  wastePlastic: "#2b7de9",
  wasteGlass: "#14a8a0",
  wastePaper: "#e8a317",
  wasteMetal: "#6b7a8c",
  wasteOrganic: "#7a9a2e",
  wasteHazardous: "#dc3545",
  wasteTextile: "#9b5de5",
  wasteMixed: "#7d6b5d",
  statusOpen: "#dc3545",
  statusScheduled: "#e8890c",
  statusCleaned: "#1f9d55",
};

const dark: Palette = {
  bg: "#0d1711",
  surface: "#152119",
  surfaceAlt: "#1c2c22",
  border: "#2a3f31",
  text: "#e8f3ea",
  textMuted: "#92a89a",
  primary: "#34c776",
  primaryHover: "#4fdc8c",
  primaryFg: "#04180c",
  primarySoft: "#173a27",
  accent: "#ffb938",
  accentFg: "#2b1d00",
  danger: "#ff6b78",
  dangerSoft: "#3b161b",
  warning: "#ffa530",
  warningSoft: "#3a2a0e",
  success: "#34c776",
  successSoft: "#173a27",
  info: "#5ea2ff",
  infoSoft: "#14284a",
  overlay: "rgba(0, 0, 0, 0.65)",
  wastePlastic: "#5ea2ff",
  wasteGlass: "#2fd1c8",
  wastePaper: "#ffc23d",
  wasteMetal: "#9aa8b8",
  wasteOrganic: "#a3c94a",
  wasteHazardous: "#ff6b78",
  wasteTextile: "#b98af2",
  wasteMixed: "#b09a88",
  statusOpen: "#ff6b78",
  statusScheduled: "#ffa530",
  statusCleaned: "#34c776",
};

export const tokens = {
  palettes: { light, dark },
  radius: { sm: "8px", md: "14px", lg: "22px", full: "9999px" },
  shadow: {
    sm: "0 1px 2px rgba(10, 30, 15, 0.08)",
    md: "0 4px 14px rgba(10, 30, 15, 0.12)",
    lg: "0 12px 32px rgba(10, 30, 15, 0.2)",
  },
  font: {
    sans: "var(--font-sans-loaded), system-ui, -apple-system, 'Segoe UI', sans-serif",
  },
  motion: { fast: "120ms", base: "220ms", slow: "400ms" },
  layout: { maxWidth: "480px", navHeight: "64px", touch: "44px" },
  /** Basemap colors (Google-Maps-like light map). Used by components/map/mapStyle.ts. */
  map: {
    land: "#f8f7f5",
    water: "#90d4ec",
    park: "#c6efd8",
    building: "#fcf6e4",
    buildingEdge: "#f1e9d0",
    roadMinor: "#c4d0e0",
    roadMinorCasing: "#b3c1d3",
    roadMajor: "#aebdd1",
    roadMajorCasing: "#9aabc2",
    path: "#dfe3ea",
    landuseInst: "#eeebe6",
    label: "#3c4858",
    labelPoi: "#5b6bb8",
    labelPoiFood: "#d9620f",
    labelPoiShop: "#1a73e8",
    labelPoiLodging: "#c2185b",
    labelPoiPark: "#188038",
    labelWater: "#4a8db8",
    labelHalo: "#ffffff",
  },} as const;

export type ThemeName = keyof typeof tokens.palettes;
export type PaletteKey = keyof Palette;

/** camelCase -> kebab-case css variable name */
export const cssVarName = (key: string) =>
  "--c-" + key.replace(/([A-Z])/g, "-$1").toLowerCase();

/** Reads a palette color in JS (e.g. for map markers). Returns a css var reference. */
export const colorVar = (key: PaletteKey) => `var(${cssVarName(key)})`;

/** Generates the css text injected once in <head>. */
export function buildThemeCss(): string {
  const vars = (p: Palette) =>
    Object.entries(p)
      .map(([k, v]) => `${cssVarName(k)}:${v};`)
      .join("");
  const shared =
    `--r-sm:${tokens.radius.sm};--r-md:${tokens.radius.md};--r-lg:${tokens.radius.lg};--r-full:${tokens.radius.full};` +
    `--sh-sm:${tokens.shadow.sm};--sh-md:${tokens.shadow.md};--sh-lg:${tokens.shadow.lg};` +
    `--motion-fast:${tokens.motion.fast};--motion-base:${tokens.motion.base};--motion-slow:${tokens.motion.slow};` +
    `--layout-max:${tokens.layout.maxWidth};--nav-h:${tokens.layout.navHeight};--touch:${tokens.layout.touch};`;
  return (
    `:root{${vars(light)}${shared}color-scheme:light;}` +
    `[data-theme="dark"]{${vars(dark)}color-scheme:dark;}`
  );
}



