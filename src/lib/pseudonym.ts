// Generates a two-word pseudonym and a pastel aura, matching the style of
// the names already used in docs/carried-final.jsx (e.g. "Quiet Harbour").

const ADJECTIVES = [
  'Quiet',
  'Still',
  'Slow',
  'Early',
  'Second',
  'North',
  'Warm',
  'Open',
  'Gentle',
  'Soft',
  'Kind',
  'First',
];

const NOUNS = [
  'Harbour',
  'Frost',
  'Water',
  'River',
  'Wind',
  'Light',
  'Stone',
  'Door',
  'Compass',
  'Meadow',
  'Hollow',
  'Bay',
];

const AURAS: [string, string][] = [
  ['#FDEBD9', '#F6C89A'],
  ['#FFF3D6', '#FFDD94'],
  ['#E3EBFB', '#B7CBF2'],
  ['#E5F2E8', '#B9DCC2'],
  ['#E9E3FB', '#C9B8F0'],
  ['#FDE2E4', '#F6B8C0'],
];

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function generatePseudonym(): { pseudonym: string; aura: [string, string] } {
  return {
    pseudonym: `${pick(ADJECTIVES)} ${pick(NOUNS)}`,
    aura: pick(AURAS),
  };
}
