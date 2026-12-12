import { writable } from 'svelte/store';

/**
 * App colour chosen by the user. Buttons, selected pages, links and charts follow it.
 * Text, white panels, stock warnings and printed invoices stay the same in every theme.
 * Keep THEMES identical to src/lib/appTheme.ts in the Ascel Bill mobile app.
 */
export const THEMES = [
  { id: 'blue', label: 'Steel Blue', color: '#4A7099' },
  { id: 'green', label: 'Forest Green', color: '#165535' },
  { id: 'olive', label: 'Olive', color: '#5F6B2A' },
  { id: 'teal', label: 'Teal', color: '#0F766E' },
  { id: 'royal', label: 'Royal Blue', color: '#1F5FBF' },
  { id: 'indigo', label: 'Indigo', color: '#4B45A6' },
  { id: 'plum', label: 'Plum', color: '#7A3B78' },
  { id: 'rose', label: 'Rose', color: '#A9325F' },
  { id: 'maroon', label: 'Maroon', color: '#7F1D2D' },
  { id: 'rust', label: 'Rust', color: '#A94A22' },
  { id: 'coffee', label: 'Coffee', color: '#6B4A36' },
  { id: 'graphite', label: 'Graphite', color: '#3A3D44' },
] as const;

const DEFAULT_THEME = 'green';
const storageKey = 'ascel-bill.theme';

/** Lightly tinted surfaces and borders, with their default values from styles.css. */
const TINTED = {
  '--line': '#d9e1da', '--ground': '#f4f6f3', '--sidebar': '#fafbf9', '--soft': '#f5f8f4', '--hover': '#edf4ed',
  '--edge': '#cad6cb', '--edge-strong': '#9cb49f', '--grid': '#ecf1ed',
} as const;

type Rgb = [number, number, number];
export const isHex = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as Rgb;
const hex = (color: number[]) => `#${color.map((n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('')}`;
const mix = (from: string, to: string, amount: number) => hex(rgb(from).map((n, i) => n + (rgb(to)[i] - n) * amount));

function contrastWithWhite(color: string) {
  const [r, g, b] = rgb(color).map((n) => {
    const s = n / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

/** White button text needs a contrast of 4.5, so a pale pick is darkened just enough. */
export function buttonColour(color: string) {
  let result = color;
  for (let i = 0; i < 24 && contrastWithWhite(result) < 4.5; i++) result = mix(result, '#000000', 0.08);
  return result;
}

/** Gives a near-white its tint from the chosen colour, keeping its lightness and how faint it is. */
function tinted(base: string, accent: string) {
  const b = rgb(base);
  const a = rgb(accent);
  const middle = (Math.max(...b) + Math.min(...b)) / 2;
  const spread = Math.max(...b) - Math.min(...b);
  const high = Math.max(...a);
  const low = Math.min(...a);
  const range = high - low;
  const strength = range ? Math.min(1, range / 63) : 0;
  return hex(a.map((n) => middle + (range ? (n - (high + low) / 2) / range : 0) * spread * strength));
}

export const themeColour = (value: string): string =>
  THEMES.find((theme) => theme.id === value)?.color ?? (isHex(value) ? value : themeColour(DEFAULT_THEME));
const isTheme = (value: unknown): value is string => THEMES.some((theme) => theme.id === value) || isHex(value);

function variables(value: string): Record<string, string> {
  const accent = buttonColour(themeColour(value));
  return {
    '--accent': accent,
    '--accent-deep': mix(accent, '#000000', 0.2),
    '--accent-pale': mix(accent, '#ffffff', 0.88),
    '--accent-focus': mix(accent, '#ffffff', 0.15),
    '--chart-accent': mix(accent, '#ffffff', 0.08),
    '--chart-light': mix(accent, '#ffffff', 0.5),
    ...Object.fromEntries(Object.entries(TINTED).map(([name, base]) => [name, tinted(base, accent)])),
  };
}

function savedTheme() {
  try {
    const value = globalThis.localStorage?.getItem(storageKey);
    if (isTheme(value)) return value;
  } catch {
    // The default colour is used when webview storage is unavailable.
  }
  return DEFAULT_THEME;
}

export const theme = writable<string>(savedTheme());

theme.subscribe((value) => {
  const style = globalThis.document?.documentElement.style;
  // The default theme uses the values in styles.css as they are.
  if (style) for (const [name, color] of Object.entries(variables(value))) {
    if (value === DEFAULT_THEME) style.removeProperty(name);
    else style.setProperty(name, color);
  }
  try { globalThis.localStorage?.setItem(storageKey, value); }
  catch { /* The current session keeps the chosen colour. */ }
});

export function setTheme(value: unknown) {
  if (isTheme(value)) theme.set(value);
}
