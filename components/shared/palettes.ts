export const palettes = {
  Ocean: 253,
  Teal: 192,
  Forest: 151,
  Violet: 299,
  Plum: 329,
  Rose: 12,
  Copper: 53,
  Amber: 81,
  Slate: 237,
} as const;

export function paletteHue(name: string) {
  return Object.hasOwn(palettes, name)
    ? palettes[name as keyof typeof palettes]
    : palettes.Ocean;
}
