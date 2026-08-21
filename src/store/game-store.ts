import { create } from 'zustand';
import {
  type LevelResult,
  type RGB,
  LEVELS,
  SHOP_ITEMS,
  mixColors,
  colorDistance,
  accuracyFromDistance,
  calculateScore,
} from '@/lib/game-data';

// ---------- Types ----------

export type GameScreen =
  | 'title'
  | 'levelIntro'
  | 'playing'
  | 'levelResult'
  | 'shop'
  | 'gameOver';

interface GameState {
  // Navigation
  screen: GameScreen;
  setScreen: (s: GameScreen) => void;

  // Level progress
  currentLevel: number;       // 0-indexed into LEVELS
  setCurrentLevel: (l: number) => void;

  // Points & inventory
  totalPoints: number;
  addPoints: (n: number) => void;
  spendPoints: (n: number) => boolean;

  inventory: Record<string, number>;
  addToInventory: (itemId: string) => void;
  consumeFromInventory: (itemId: string) => boolean;

  // Level results history
  results: LevelResult[];
  addResult: (r: LevelResult) => void;

  // Playing state (per level)
  quantities: Record<string, number>;
  setQuantity: (ingId: string, amount: number) => void;
  resetQuantities: () => void;

  attemptsLeft: number;
  setAttemptsLeft: (n: number) => void;
  useAttempt: () => void;

  extraAttemptsAdded: number;

  // Hint / analyzer used this level
  hintUsed: boolean;
  analyzerUsed: boolean;
  setHintUsed: (v: boolean) => void;
  setAnalyzerUsed: (v: boolean) => void;

  // Undo
  previousQuantities: Record<string, number> | null;
  savedPrevious: boolean;
  savePreviousQuantities: () => void;
  undoQuantities: () => void;

  // Current mix result
  currentMix: RGB;
  refreshMix: () => void;

  // Computed helpers
  getAccuracy: () => number;
  getDistance: () => number;

  // Level lifecycle
  startLevel: (levelIndex: number) => void;
  submitMix: () => { passed: boolean; accuracy: number; score: number; stars: number };
  nextLevel: () => void;
  restartGame: () => void;

  // Shop actions
  buyItem: (itemId: string) => boolean;
}

// ---------- Helpers ----------

function buildEmptyQuantities(available: string[]): Record<string, number> {
  const q: Record<string, number> = {};
  for (const id of available) q[id] = 0;
  return q;
}

// ---------- Store ----------

export const useGameStore = create<GameState>((set, get) => ({
  // Navigation
  screen: 'title',
  setScreen: (s) => set({ screen: s }),

  // Level progress
  currentLevel: 0,
  setCurrentLevel: (l) => set({ currentLevel: l }),

  // Points
  totalPoints: 0,
  addPoints: (n) => set((s) => ({ totalPoints: s.totalPoints + n })),
  spendPoints: (n) => {
    const state = get();
    if (state.totalPoints < n) return false;
    set((s) => ({ totalPoints: s.totalPoints - n }));
    return true;
  },

  // Inventory
  inventory: {},
  addToInventory: (itemId) =>
    set((s) => ({
      inventory: { ...s.inventory, [itemId]: (s.inventory[itemId] ?? 0) + 1 },
    })),
  consumeFromInventory: (itemId) => {
    const state = get();
    const count = state.inventory[itemId] ?? 0;
    if (count <= 0) return false;
    set((s) => {
      const newInv = { ...s.inventory };
      newInv[itemId] = count - 1;
      if (newInv[itemId] <= 0) delete newInv[itemId];
      return { inventory: newInv };
    });
    return true;
  },

  // Level results
  results: [],
  addResult: (r) => set((s) => ({ results: [...s.results, r] })),

  // Playing state
  quantities: {},
  setQuantity: (ingId, amount) =>
    set((s) => ({
      quantities: { ...s.quantities, [ingId]: Math.max(0, Math.min(100, amount)) },
    })),
  resetQuantities: () => {
    const level = LEVELS[get().currentLevel];
    set({ quantities: buildEmptyQuantities(level.available) });
  },

  attemptsLeft: 5,
  setAttemptsLeft: (n) => set({ attemptsLeft: n }),
  useAttempt: () => set((s) => ({ attemptsLeft: Math.max(0, s.attemptsLeft - 1) })),

  extraAttemptsAdded: 0,

  hintUsed: false,
  analyzerUsed: false,
  setHintUsed: (v) => set({ hintUsed: v }),
  setAnalyzerUsed: (v) => set({ analyzerUsed: v }),

  // Undo
  previousQuantities: null,
  savedPrevious: false,
  savePreviousQuantities: () => {
    const state = get();
    if (state.savedPrevious) return; // only save once per submit
    set({ previousQuantities: { ...state.quantities }, savedPrevious: true });
  },
  undoQuantities: () => {
    const state = get();
    if (!state.previousQuantities) return;
    set({ quantities: { ...state.previousQuantities }, previousQuantities: null });
  },

  // Current mix
  currentMix: { r: 255, g: 255, b: 255 },
  refreshMix: () => {
    const { quantities } = get();
    set({ currentMix: mixColors(quantities) });
  },

  // Computed
  getAccuracy: () => {
    const state = get();
    const level = LEVELS[state.currentLevel];
    const dist = colorDistance(state.currentMix, level.target);
    return accuracyFromDistance(dist);
  },
  getDistance: () => {
    const state = get();
    const level = LEVELS[state.currentLevel];
    return colorDistance(state.currentMix, level.target);
  },

  // Level lifecycle
  startLevel: (levelIndex) => {
    const level = LEVELS[levelIndex];
    // Remove previous results for this level (retry scenario)
    const existing = get().results;
    const filtered = existing.filter((r) => r.levelId !== level.id);
    set({
      currentLevel: levelIndex,
      results: filtered,
      quantities: buildEmptyQuantities(level.available),
      currentMix: { r: 255, g: 255, b: 255 },
      attemptsLeft: level.maxAttempts,
      extraAttemptsAdded: 0,
      hintUsed: false,
      analyzerUsed: false,
      previousQuantities: null,
      savedPrevious: false,
      screen: 'levelIntro',
    });
  },

  submitMix: () => {
    const state = get();
    const level = LEVELS[state.currentLevel];

    // Save for undo (only first time)
    state.savePreviousQuantities();

    // Compute mix directly from quantities (don't rely on stored currentMix
    // which may be stale if the component computes it locally)
    const actualMix = mixColors(state.quantities);
    const dist = colorDistance(actualMix, level.target);
    const accuracy = accuracyFromDistance(dist);
    const usedIngredients = Object.values(state.quantities).filter((v) => v > 0).length;

    const { score, stars } = calculateScore(
      accuracy,
      level.maxAttempts - state.attemptsLeft + 1, // attempts used this round
      level.maxAttempts + state.extraAttemptsAdded,
      level.available.length,
      usedIngredients,
    );

    const passed = dist <= level.tolerance;

    state.useAttempt();

    const result: LevelResult = {
      levelId: level.id,
      accuracy,
      score: passed ? score : Math.round(score * 0.3),
      stars: passed ? stars : 0,
      attemptsUsed: level.maxAttempts - state.attemptsLeft + 1,
      passed,
    };

    state.addResult(result);
    if (passed) state.addPoints(result.score);

    // Keep stored currentMix in sync for undo display
    set({ screen: 'levelResult', currentMix: actualMix });

    return { passed, accuracy, score: result.score, stars: result.stars };
  },

  nextLevel: () => {
    const state = get();
    const next = state.currentLevel + 1;
    if (next >= LEVELS.length) {
      set({ screen: 'gameOver' });
    } else {
      state.startLevel(next);
    }
  },

  restartGame: () => {
    set({
      screen: 'title',
      currentLevel: 0,
      totalPoints: 0,
      inventory: {},
      results: [],
      quantities: {},
      currentMix: { r: 255, g: 255, b: 255 },
      attemptsLeft: 5,
      hintUsed: false,
      analyzerUsed: false,
      previousQuantities: null,
      savedPrevious: false,
      extraAttemptsAdded: 0,
    });
  },

  // Shop actions
  buyItem: (itemId) => {
    const state = get();
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return false;

    // Extra attempt is used immediately
    if (itemId === 'extra_attempt') {
      if (!state.spendPoints(item.cost)) return false;
      set((s) => ({
        attemptsLeft: s.attemptsLeft + 1,
        extraAttemptsAdded: s.extraAttemptsAdded + 1,
      }));
      return true;
    }

    // Hint and analyzer are used immediately during gameplay
    if (itemId === 'hint') {
      if (state.hintUsed) return false; // already used this level
      if (!state.spendPoints(item.cost)) return false;
      set({ hintUsed: true });
      return true;
    }

    if (itemId === 'analyzer') {
      if (state.analyzerUsed) return false;
      if (!state.spendPoints(item.cost)) return false;
      set({ analyzerUsed: true });
      return true;
    }

    // Undo goes to inventory
    if (itemId === 'undo') {
      if (!state.spendPoints(item.cost)) return false;
      state.addToInventory('undo');
      return true;
    }

    return false;
  },
}));
