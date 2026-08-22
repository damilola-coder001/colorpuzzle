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
  autoSolve,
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

  // Points
  totalPoints: number;
  addPoints: (n: number) => void;
  spendPoints: (n: number) => boolean;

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

  // Hint / auto-solve used this level
  hintUsed: boolean;
  autoSolveUsed: boolean;
  setHintUsed: (v: boolean) => void;

  // Current mix result
  currentMix: RGB;
  refreshMix: () => void;

  // Computed helpers
  getAccuracy: () => number;
  getDistance: () => number;

  // Timer
  gameStartTime: number | null;
  gameEndTime: number | null;
  getElapsedTime: () => string;

  // Level lifecycle
  startLevel: (levelIndex: number) => void;
  retryLevel: () => void;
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

function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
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
  autoSolveUsed: false,
  setHintUsed: (v) => set({ hintUsed: v }),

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

  // Timer
  gameStartTime: null,
  gameEndTime: null,
  getElapsedTime: () => {
    const { gameStartTime, gameEndTime } = get();
    const end = gameEndTime ?? Date.now();
    if (!gameStartTime) return '0:00';
    return formatElapsed(end - gameStartTime);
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
      // Only reset attempts & start timer when starting a fresh game from level 0
      ...(levelIndex === 0 ? { attemptsLeft: 5, gameStartTime: Date.now(), gameEndTime: null } : {}),
      extraAttemptsAdded: 0,
      hintUsed: false,
      autoSolveUsed: false,
      screen: 'levelIntro',
    });
  },

  submitMix: () => {
    const state = get();
    const level = LEVELS[state.currentLevel];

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

    const passed = Math.round(accuracy) >= 90;

    if (!passed) state.useAttempt();

    const result: LevelResult = {
      levelId: level.id,
      accuracy,
      score: passed ? score : 0,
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
      set({ screen: 'gameOver', gameEndTime: Date.now() });
    } else {
      state.startLevel(next);
    }
  },

  restartGame: () => {
    set({
      screen: 'title',
      currentLevel: 0,
      totalPoints: 0,
      results: [],
      quantities: {},
      currentMix: { r: 255, g: 255, b: 255 },
      attemptsLeft: 5,
      hintUsed: false,
      autoSolveUsed: false,
      extraAttemptsAdded: 0,
      gameStartTime: null,
      gameEndTime: null,
    });
  },

  // Retry: go back to playing with remaining attempts
  retryLevel: () => {
    const level = LEVELS[get().currentLevel];
    set({
      quantities: buildEmptyQuantities(level.available),
      hintUsed: false,
      autoSolveUsed: false,
      screen: 'playing',
    });
  },

  // Shop actions
  buyItem: (itemId) => {
    const state = get();
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return false;

    if (itemId === 'hint') {
      if (state.hintUsed) return false;
      if (!state.spendPoints(item.cost)) return false;
      set({ hintUsed: true });
      return true;
    }

    if (itemId === 'auto_solve') {
      if (state.autoSolveUsed) return false;
      if (!state.spendPoints(item.cost)) return false;
      set({ autoSolveUsed: true });
      // Run the solver
      const level = LEVELS[state.currentLevel];
      const solved = autoSolve(level.target, level.available);
      const newQ: Record<string, number> = {};
      for (const id of level.available) newQ[id] = solved[id] ?? 0;
      set((s) => ({ ...s, quantities: newQ }));
      return true;
    }

    return false;
  },
}));
