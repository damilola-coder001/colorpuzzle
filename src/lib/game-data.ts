// ============================================================
// Color Balance – Game Data & Utility Functions
// ============================================================

// ---------- Types ----------

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface Ingredient {
  id: string;
  name: string;
  rgb: RGB;
  emoji: string;
}

export interface LevelDef {
  id: number;
  target: RGB;
  targetName: string;
  available: string[];       // ingredient ids
  maxAttempts: number;
  tolerance: number;         // Euclidean RGB distance to pass
  hint?: string;             // flavour hint text
  hintIngredients?: string[]; // ingredient ids revealed by Hint power-up
  hintProportions?: Record<string, string>; // rough direction per ingredient
}

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  emoji: string;
}

export interface LevelResult {
  levelId: number;
  accuracy: number;   // 0-100
  score: number;
  stars: number;      // 0-3
  attemptsUsed: number;
  passed: boolean;
}

// ---------- Ingredients ----------

export const INGREDIENTS: Record<string, Ingredient> = {
  red:    { id: 'red',    name: 'Red',    rgb: { r: 255, g: 0,   b: 0   }, emoji: '🔴' },
  yellow: { id: 'yellow', name: 'Yellow', rgb: { r: 255, g: 255, b: 0   }, emoji: '🟡' },
  blue:   { id: 'blue',   name: 'Blue',   rgb: { r: 0,   g: 0,   b: 255 }, emoji: '🔵' },
  white:  { id: 'white',  name: 'White',  rgb: { r: 255, g: 255, b: 255 }, emoji: '⚪'  },
  black:  { id: 'black',  name: 'Black',  rgb: { r: 20,  g: 20,  b: 20  }, emoji: '⚫'  },
  orange: { id: 'orange', name: 'Orange', rgb: { r: 255, g: 140, b: 0   }, emoji: '🟠' },
  green:  { id: 'green',  name: 'Green',  rgb: { r: 0,   g: 200, b: 0   }, emoji: '🟢' },
  purple: { id: 'purple', name: 'Purple', rgb: { r: 148, g: 0,   b: 211 }, emoji: '🟣' },
};

// ---------- Shop ----------

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'hint',
    name: 'Hint',
    description: 'Reveals which ingredients to use and rough proportions',
    cost: 50,
    emoji: '💡',
  },
  {
    id: 'analyzer',
    name: 'Color Analyzer',
    description: 'Shows the RGB breakdown of the target color',
    cost: 80,
    emoji: '🔍',
  },
  {
    id: 'auto_solve',
    name: 'Auto Solve',
    description: 'Automatically finds the best mix for this level',
    cost: 250,
    emoji: '🤖',
  },
];

// ---------- Levels ----------

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    target: { r: 255, g: 165, b: 0 },
    targetName: 'Orange',
    available: ['red', 'yellow'],
    maxAttempts: 5,
    tolerance: 35,
    hint: 'Think about mixing warm colors together!',
    hintIngredients: ['red', 'yellow'],
    hintProportions: { red: 'a lot', yellow: 'a lot' },
  },
  {
    id: 2,
    target: { r: 128, g: 0, b: 128 },
    targetName: 'Purple',
    available: ['red', 'blue'],
    maxAttempts: 5,
    tolerance: 35,
    hint: 'A classic combination of fire and ocean.',
    hintIngredients: ['red', 'blue'],
    hintProportions: { red: 'equal parts', blue: 'equal parts' },
  },
  {
    id: 3,
    target: { r: 50, g: 205, b: 50 },
    targetName: 'Lime Green',
    available: ['blue', 'yellow', 'green'],
    maxAttempts: 5,
    tolerance: 32,
    hint: 'Yellow is the star here. Blue can add depth.',
    hintIngredients: ['yellow', 'blue'],
    hintProportions: { yellow: 'a lot', blue: 'a little' },
  },
  {
    id: 4,
    target: { r: 255, g: 182, b: 193 },
    targetName: 'Light Pink',
    available: ['red', 'white', 'yellow'],
    maxAttempts: 5,
    tolerance: 28,
    hint: 'Start with the lightest color and add a splash of warmth.',
    hintIngredients: ['white', 'red'],
    hintProportions: { white: 'a lot', red: 'a little' },
  },
  {
    id: 5,
    target: { r: 139, g: 10, b: 10 },
    targetName: 'Dark Red',
    available: ['red', 'black', 'white'],
    maxAttempts: 5,
    tolerance: 25,
    hint: 'Deepen a bright color with the darkest one.',
    hintIngredients: ['red', 'black'],
    hintProportions: { red: 'a lot', black: 'moderate' },
  },
  {
    id: 6,
    target: { r: 218, g: 165, b: 32 },
    targetName: 'Goldenrod',
    available: ['red', 'yellow', 'green', 'white'],
    maxAttempts: 4,
    tolerance: 22,
    hint: 'Yellow dominates, with a warm accent.',
    hintIngredients: ['yellow', 'red'],
    hintProportions: { yellow: 'a lot', red: 'moderate' },
  },
  {
    id: 7,
    target: { r: 70, g: 130, b: 180 },
    targetName: 'Steel Blue',
    available: ['blue', 'white', 'black', 'red'],
    maxAttempts: 4,
    tolerance: 20,
    hint: 'Blue is the base. Lighten it and add a tiny warm touch.',
    hintIngredients: ['blue', 'white'],
    hintProportions: { blue: 'a lot', white: 'moderate' },
  },
  {
    id: 8,
    target: { r: 255, g: 127, b: 80 },
    targetName: 'Coral',
    available: ['red', 'yellow', 'white', 'black', 'blue'],
    maxAttempts: 4,
    tolerance: 18,
    hint: 'Warm base with careful lightening.',
    hintIngredients: ['red', 'yellow', 'white'],
    hintProportions: { red: 'a lot', yellow: 'moderate', white: 'a little' },
  },
  {
    id: 9,
    target: { r: 154, g: 205, b: 50 },
    targetName: 'Yellow Green',
    available: ['yellow', 'blue', 'red', 'white', 'black', 'green'],
    maxAttempts: 3,
    tolerance: 16,
    hint: 'Green and yellow dance together here.',
    hintIngredients: ['green', 'yellow'],
    hintProportions: { green: 'a lot', yellow: 'moderate' },
  },
  {
    id: 10,
    target: { r: 199, g: 21, b: 133 },
    targetName: 'Medium Violet Red',
    available: ['red', 'blue', 'white', 'black', 'yellow', 'green', 'purple'],
    maxAttempts: 3,
    tolerance: 14,
    hint: 'A vivid mix of passion and mystery.',
    hintIngredients: ['red', 'blue', 'purple'],
    hintProportions: { red: 'a lot', blue: 'moderate', purple: 'a little' },
  },
];

// ---------- Utility Functions ----------

/** Calculate the mixed color from ingredient quantities */
export function mixColors(
  quantities: Record<string, number>,
): RGB {
  let totalR = 0;
  let totalG = 0;
  let totalB = 0;
  let totalWeight = 0;

  for (const [id, amount] of Object.entries(quantities)) {
    if (amount <= 0) continue;
    const ing = INGREDIENTS[id];
    if (!ing) continue;
    totalR += ing.rgb.r * amount;
    totalG += ing.rgb.g * amount;
    totalB += ing.rgb.b * amount;
    totalWeight += amount;
  }

  if (totalWeight === 0) return { r: 255, g: 255, b: 255 };

  return {
    r: Math.round(totalR / totalWeight),
    g: Math.round(totalG / totalWeight),
    b: Math.round(totalB / totalWeight),
  };
}

/** Euclidean distance between two RGB colors */
export function colorDistance(a: RGB, b: RGB): number {
  return Math.sqrt(
    (a.r - b.r) ** 2 +
    (a.g - b.g) ** 2 +
    (a.b - b.b) ** 2,
  );
}

/** Convert RGB to CSS color string */
export function rgbToCSS(color: RGB): string {
  return `rgb(${color.r}, ${color.g}, ${color.b})`;
}

/** Calculate accuracy (0-100) given a distance */
export function accuracyFromDistance(distance: number): number {
  const maxDist = Math.sqrt(255 ** 2 * 3); // ~441.67
  return Math.max(0, Math.round((1 - distance / maxDist) * 1000) / 10);
}

/** Calculate score for a level */
export function calculateScore(
  accuracy: number,
  attemptsUsed: number,
  maxAttempts: number,
  availableCount: number,
  usedCount: number,
): { score: number; stars: number } {
  // Accuracy component: up to 100 points
  const accuracyScore = Math.round(accuracy);

  // Efficiency bonus: fewer attempts = more points (up to 50)
  const attemptsBonus = Math.max(0, (maxAttempts - attemptsUsed)) * 10;

  // Simplicity bonus: fewer ingredients used = more points (up to 30)
  const simplicityBonus = Math.max(0, (availableCount - usedCount)) * 8;

  const total = accuracyScore + attemptsBonus + simplicityBonus;

  // Stars (aligned with 90% pass threshold)
  let stars = 0;
  if (accuracy >= 97) stars = 3;
  else if (accuracy >= 94) stars = 2;
  else if (accuracy >= 90) stars = 1;

  return { score: Math.min(total, 180), stars };
}

/**
 * Auto-solve: finds ingredient quantities that minimize distance to the target.
 * Uses a random-restart hill-climbing approach for robustness.
 */
export function autoSolve(
  target: RGB,
  available: string[],
): Record<string, number> {
  let bestQ: Record<string, number> = {};
  let bestDist = Infinity;

  for (let restart = 0; restart < 200; restart++) {
    // Random starting quantities (1–100 per ingredient)
    const q: Record<string, number> = {};
    for (const id of available) q[id] = Math.floor(Math.random() * 100) + 1;

    let curDist = colorDistance(mixColors(q), target);
    let improved = true;
    let iterations = 0;

    while (improved && iterations < 300) {
      improved = false;
      iterations++;

      // Try nudging each ingredient by ±5, ±2, ±1
      for (const id of available) {
        for (const delta of [-5, -2, -1, 1, 2, 5]) {
          const next = Math.max(0, Math.min(100, q[id] + delta));
          if (next === q[id] && next !== 0) continue;
          const candidate = { ...q, [id]: next };
          const d = colorDistance(mixColors(candidate), target);
          if (d < curDist) {
            q[id] = next;
            curDist = d;
            improved = true;
          }
        }
      }
    }

    if (curDist < bestDist) {
      bestDist = curDist;
      bestQ = { ...q };
    }

    // Early exit if essentially perfect
    if (bestDist < 1) break;
  }

  return bestQ;
}

/** Get a readable accuracy label */
export function getAccuracyLabel(accuracy: number): string {
  if (accuracy >= 95) return 'Perfect!';
  if (accuracy >= 85) return 'Excellent!';
  if (accuracy >= 70) return 'Good';
  if (accuracy >= 50) return 'Getting there';
  if (accuracy >= 30) return 'Keep trying';
  return 'Way off';
}
