'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  INGREDIENTS,
  LEVELS,
  SHOP_ITEMS,
  colorDistance,
  accuracyFromDistance,
  mixColors,
  rgbToCSS,
  getAccuracyLabel,
  type RGB,
} from '@/lib/game-data';
import { useGameStore } from '@/store/game-store';

/* ------------------------------------------------------------------
   Animation helpers
   ------------------------------------------------------------------ */

const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.4 },
};

/* ------------------------------------------------------------------
   Shared tiny components
   ------------------------------------------------------------------ */

function ColorSwatch({
  color,
  size = 80,
  label,
  ring = false,
}: {
  color: RGB;
  size?: number;
  label?: string;
  ring?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="rounded-2xl transition-all duration-300"
        style={{
          width: size,
          height: size,
          backgroundColor: rgbToCSS(color),
          boxShadow: ring
            ? `0 0 0 3px white, 0 0 0 6px ${rgbToCSS(color)}, 0 4px 20px rgba(0,0,0,0.2)`
            : '0 4px 20px rgba(0,0,0,0.15)',
        }}
      />
      {label && <span className="text-xs font-medium text-white/80">{label}</span>}
    </div>
  );
}

function Stars({ count, size = 28 }: { count: number; size?: number }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3].map((i) => (
        <motion.span
          key={i}
          initial={false}
          animate={{
            scale: i <= count ? 1 : 0.7,
            opacity: i <= count ? 1 : 0.25,
          }}
          transition={{ type: 'spring', stiffness: 400, damping: 15, delay: i * 0.15 }}
          style={{ fontSize: size }}
        >
          ⭐
        </motion.span>
      ))}
    </div>
  );
}

/* ==================================================================
   1. TITLE SCREEN
   ================================================================== */

function TitleScreen() {
  const startLevel = useGameStore((s) => s.startLevel);
  return (
    <motion.div
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* decorative blobs */}
      <div className="pointer-events-none absolute inset-0">
        <motion.div
          className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-red-400/20 blur-3xl"
          animate={{ x: [0, 30, 0], y: [0, 20, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-yellow-400/20 blur-3xl"
          animate={{ x: [0, -30, 0], y: [0, -20, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute left-1/2 top-1/3 h-60 w-60 -translate-x-1/2 rounded-full bg-blue-400/20 blur-3xl"
          animate={{ x: [0, 20, 0], y: [0, -30, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <motion.div
        className="relative z-10"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
      >
        <div className="mb-4 text-6xl">🎨</div>
        <h1 className="mb-2 bg-gradient-to-r from-red-400 via-yellow-300 via-green-400 via-blue-400 to-purple-400 bg-clip-text text-5xl font-extrabold tracking-tight text-transparent sm:text-6xl">
          Color Balance
        </h1>
        <p className="mb-8 text-lg text-white/60">
          Mix colors. Match targets. Think critically.
        </p>
      </motion.div>

      <motion.div
        className="relative z-10 flex flex-col items-center gap-3"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.5, type: 'spring', stiffness: 200 }}
      >
        <Button
          onClick={() => startLevel(0)}
          size="lg"
          className="rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-10 py-6 text-lg font-bold text-white shadow-lg shadow-violet-500/30 transition-all hover:scale-105 hover:shadow-xl hover:shadow-violet-500/40"
        >
          Start Game
        </Button>
        <p className="text-sm text-white/40">10 levels &bull; ~10 minutes</p>
      </motion.div>

      {/* floating dots */}
      <div className="pointer-events-none absolute inset-0 z-0">
        {['bg-red-500', 'bg-yellow-400', 'bg-green-400', 'bg-blue-500', 'bg-purple-500', 'bg-pink-400'].map(
          (c, i) => (
            <motion.div
              key={c}
              className={`absolute h-3 w-3 rounded-full ${c} opacity-30`}
              style={{ left: `${15 + i * 14}%`, top: `${20 + (i % 3) * 25}%` }}
              animate={{ y: [0, -20, 0], opacity: [0.2, 0.5, 0.2] }}
              transition={{ duration: 3 + i * 0.5, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
            />
          )
        )}
      </div>
    </motion.div>
  );
}

/* ==================================================================
   2. LEVEL INTRO
   ================================================================== */

function LevelIntro() {
  const currentLevel = useGameStore((s) => s.currentLevel);
  const attemptsLeft = useGameStore((s) => s.attemptsLeft);
  const setScreen = useGameStore((s) => s.setScreen);
  const level = LEVELS[currentLevel];

  useEffect(() => {
    const t = setTimeout(() => setScreen('playing'), 2200);
    return () => clearTimeout(t);
  }, [setScreen]);

  return (
    <motion.div
      className="flex min-h-screen flex-col items-center justify-center px-4 text-center"
      {...fadeIn}
    >
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}>
        <Badge className="mb-4 bg-white/10 text-white/70 backdrop-blur-sm">
          Level {level.id} of 10
        </Badge>
      </motion.div>

      <motion.h2
        className="mb-6 text-3xl font-bold text-white sm:text-4xl"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        Match this color
      </motion.h2>

      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 150, damping: 12, delay: 0.6 }}
      >
        <ColorSwatch color={level.target} size={140} ring />
      </motion.div>

      <motion.p
        className="mt-4 text-sm text-white/50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
      >
        {level.available.length} ingredient{level.available.length > 1 ? 's' : ''} available &bull;{' '}
        {attemptsLeft} attempt{attemptsLeft !== 1 ? 's' : ''} remaining
      </motion.p>
    </motion.div>
  );
}

/* ==================================================================
   3. MAIN GAME BOARD
   ================================================================== */

function ShopContent({
  onBuyHint,
  onBuyAnalyzer,
  onBuyAutoSolve,
  hintUsed,
  analyzerUsed,
  autoSolveUsed,
}: {
  onBuyHint: () => void;
  onBuyAnalyzer: () => void;
  onBuyAutoSolve: () => void;
  hintUsed: boolean;
  analyzerUsed: boolean;
  autoSolveUsed: boolean;
}) {
  const totalPoints = useGameStore((s) => s.totalPoints);

  return (
    <div className="flex flex-col gap-3 pt-2">
      {SHOP_ITEMS.map((item) => {
        const disabled =
          totalPoints < item.cost ||
          (item.id === 'hint' && hintUsed) ||
          (item.id === 'analyzer' && analyzerUsed) ||
          (item.id === 'auto_solve' && autoSolveUsed);

        const extra =
          item.id === 'hint' && hintUsed ? ' (used this level)' :
          item.id === 'analyzer' && analyzerUsed ? ' (used this level)' :
          item.id === 'auto_solve' && autoSolveUsed ? ' (used this level)' :
          '';

        return (
          <motion.div
            key={item.id}
            whileHover={{ scale: disabled ? 1 : 1.02 }}
            whileTap={{ scale: disabled ? 1 : 0.98 }}
          >
            <button
              disabled={disabled}
              onClick={() => {
                if (item.id === 'hint') onBuyHint();
                else if (item.id === 'analyzer') onBuyAnalyzer();
                else if (item.id === 'auto_solve') onBuyAutoSolve();
              }}
              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                disabled
                  ? 'cursor-not-allowed border-white/5 bg-white/[0.02] opacity-50'
                  : 'border-white/10 bg-white/5 hover:bg-white/10'
              }`}
            >
              <span className="text-2xl">{item.emoji}</span>
              <div className="flex-1">
                <div className="font-semibold text-white">
                  {item.name}
                  <span className="ml-1 text-xs text-white/40">{extra}</span>
                </div>
                <div className="text-xs text-white/50">{item.description}</div>
              </div>
              <Badge className="shrink-0 bg-amber-500/20 text-amber-300">
                🪙 {item.cost}
              </Badge>
            </button>
          </motion.div>
        );
      })}
    </div>
  );
}

function GameBoard() {
  // --- Selectors: only re-render when these specific values change ---
  const currentLevel = useGameStore((s) => s.currentLevel);
  const quantities = useGameStore((s) => s.quantities);
  const attemptsLeft = useGameStore((s) => s.attemptsLeft);
  const totalPoints = useGameStore((s) => s.totalPoints);
  const hintUsed = useGameStore((s) => s.hintUsed);
  const analyzerUsed = useGameStore((s) => s.analyzerUsed);
  const autoSolveUsed = useGameStore((s) => s.autoSolveUsed);
  const setQuantity = useGameStore((s) => s.setQuantity);
  const submitMix = useGameStore((s) => s.submitMix);
  const buyItem = useGameStore((s) => s.buyItem);

  const level = LEVELS[currentLevel];

  // Compute currentMix directly from quantities (no stale useEffect)
  const currentMix = useMemo(() => mixColors(quantities), [quantities]);
  const dist = colorDistance(currentMix, level.target);
  const accuracy = accuracyFromDistance(dist);
  const hasAny = Object.values(quantities).some((v) => v > 0);

  const [showShop, setShowShop] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showAnalyzer, setShowAnalyzer] = useState(false);

  const handleSubmit = () => submitMix();
  const handleBuyHint = () => { if (buyItem('hint')) setShowHint(true); };
  const handleBuyAnalyzer = () => { if (buyItem('analyzer')) setShowAnalyzer(true); };
  const handleBuyAutoSolve = () => buyItem('auto_solve');

  const accuracyColor =
    accuracy >= 85 ? '#22c55e' : accuracy >= 60 ? '#eab308' : accuracy >= 30 ? '#f97316' : '#ef4444';

  return (
    <motion.div className="min-h-screen px-4 py-4 sm:py-6" {...fadeIn}>
      {/* Top bar */}
      <div className="mx-auto mb-4 flex max-w-2xl items-center justify-between">
        <Badge variant="outline" className="border-white/20 bg-white/5 text-white/70">
          Level {level.id}/10
        </Badge>
        <div className="flex items-center gap-2">
          <Badge className="bg-amber-500/20 text-amber-300">🪙 {totalPoints}</Badge>
          <Dialog open={showShop} onOpenChange={setShowShop}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="border-white/20 bg-white/5 text-white hover:bg-white/10">
                🛍️ Shop
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85vh] overflow-y-auto border-white/10 bg-gray-900/95 text-white backdrop-blur-xl sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-xl">
                  🛍️ Point Shop
                  <Badge className="ml-auto bg-amber-500/20 text-amber-300">🪙 {totalPoints}</Badge>
                </DialogTitle>
              </DialogHeader>
              <ShopContent
                onBuyHint={handleBuyHint}
                onBuyAnalyzer={handleBuyAnalyzer}
                onBuyAutoSolve={handleBuyAutoSolve}
                hintUsed={hintUsed}
                analyzerUsed={analyzerUsed}
                autoSolveUsed={autoSolveUsed}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mx-auto mb-6 max-w-2xl">
        <Progress value={(currentLevel / LEVELS.length) * 100} className="h-2 bg-white/10" />
      </div>

      <div className="mx-auto max-w-2xl">
        {/* Target vs Mix */}
        <Card className="mb-4 border-white/10 bg-white/5 backdrop-blur-sm">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-around">
              <div className="flex flex-col items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/50">Target</span>
                <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}>
                  <ColorSwatch color={level.target} size={100} ring />
                </motion.div>
                <span className="text-sm font-medium text-white/60">{level.targetName}</span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <motion.div
                  className="flex h-20 w-20 items-center justify-center rounded-full border-2 text-center"
                  style={{ borderColor: accuracyColor }}
                  animate={{ scale: hasAny ? [1, 1.04, 1] : 1 }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <div>
                    <div className="text-2xl font-bold text-white">{hasAny ? Math.round(accuracy) : '--'}</div>
                    <div className="text-[10px] text-white/50">% match</div>
                  </div>
                </motion.div>
                <span className="text-xs font-medium text-white/50">
                  {hasAny ? getAccuracyLabel(accuracy) : 'Start mixing'}
                </span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/50">Your Mix</span>
                <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}>
                  <ColorSwatch color={currentMix} size={100} />
                </motion.div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Hint panel */}
        <AnimatePresence>
          {showHint && level.hint && (
            <motion.div key="hint" initial={{ opacity: 0, scaleY: 0.95 }} animate={{ opacity: 1, scaleY: 1 }} exit={{ opacity: 0, scaleY: 0.95 }} className="mb-4 origin-top">
              <Card className="border-amber-500/30 bg-amber-500/10">
                <CardContent className="p-3">
                  <p className="mb-1 text-sm font-semibold text-amber-300">💡 Hint</p>
                  <p className="text-sm text-white/80">{level.hint}</p>
                  {level.hintIngredients && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {level.hintIngredients.map((id) => (
                        <Badge key={id} variant="outline" className="border-amber-500/30 text-xs text-amber-200">
                          {INGREDIENTS[id].emoji} {INGREDIENTS[id].name}
                          {level.hintProportions?.[id] && ` (${level.hintProportions[id]})`}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <button onClick={() => setShowHint(false)} className="mt-2 text-xs text-white/40 hover:text-white/60">Dismiss</button>
                </CardContent>
              </Card>
            </motion.div>
          )}
          {showAnalyzer && (
            <motion.div key="analyzer" initial={{ opacity: 0, scaleY: 0.95 }} animate={{ opacity: 1, scaleY: 1 }} exit={{ opacity: 0, scaleY: 0.95 }} className="mb-4 origin-top">
              <Card className="border-cyan-500/30 bg-cyan-500/10">
                <CardContent className="p-3">
                  <p className="mb-2 text-sm font-semibold text-cyan-300">🔍 Color Analyzer</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['r', 'Red', 'bg-red-500/20', 'text-red-300'],
                        ['g', 'Green', 'bg-green-500/20', 'text-green-300'],
                        ['b', 'Blue', 'bg-blue-500/20', 'text-blue-300'],
                      ] as const
                    ).map(([ch, name, bg, tc]) => {
                      const target = level.target[ch as keyof RGB];
                      const current = currentMix[ch as keyof RGB];
                      const diff = target - current;
                      return (
                        <div key={ch} className={`rounded-lg ${bg} p-2 text-center`}>
                          <div className={`text-[10px] ${tc} opacity-60`}>{name}</div>
                          <div className={`text-base font-bold ${tc}`}>{current}</div>
                          <div className="text-[10px] text-white/40">→ {target}</div>
                          <div className={`text-[11px] font-semibold ${diff === 0 ? 'text-emerald-400' : Math.abs(diff) <= 15 ? 'text-amber-400' : 'text-red-400'}`}>
                            {diff === 0 ? '✓' : diff > 0 ? `↑+${diff}` : `↓${diff}`}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <button onClick={() => setShowAnalyzer(false)} className="mt-2 text-xs text-white/40 hover:text-white/60">Dismiss</button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Ingredient sliders */}
        <Card className="mb-4 border-white/10 bg-white/5 backdrop-blur-sm">
          <CardContent className="p-4 sm:p-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white/70">Ingredients</h3>
              <span className="text-xs text-white/40">Attempts left: {attemptsLeft}</span>
            </div>
            <div className="flex flex-col gap-4">
              {level.available.map((id, idx) => {
                const ing = INGREDIENTS[id];
                const val = quantities[id] ?? 0;
                return (
                  <motion.div
                    key={id}
                    className="flex items-center gap-3"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx === 0 ? 0.1 : 0.2 }}
                  >
                    <div
                      className="h-8 w-8 shrink-0 rounded-lg"
                      style={{ backgroundColor: rgbToCSS(ing.rgb) }}
                      title={ing.name}
                    />
                    <span className="w-16 shrink-0 text-sm font-medium text-white/80">{ing.emoji} {ing.name}</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={val}
                      onChange={(e) => setQuantity(id, Number(e.target.value))}
                      className="h-2 flex-1 cursor-pointer appearance-none rounded-full bg-white/10 accent-white"
                    />
                    <span className="w-8 text-right text-sm font-mono text-white/60">{val}</span>
                  </motion.div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Win zone indicator */}
        <AnimatePresence>
          {hasAny && accuracy >= 90 && (
            <motion.div
              key="winZone"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-center"
            >
              <p className="text-sm font-semibold text-emerald-300">
                🎯 You can pass! Submit now or keep mixing for a higher score.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            onClick={handleSubmit}
            disabled={!hasAny}
            className={`rounded-full px-8 py-5 font-bold text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl disabled:opacity-40 disabled:hover:scale-100 ${
              accuracy >= 90
                ? 'bg-gradient-to-r from-emerald-400 to-green-400 shadow-emerald-500/40 animate-pulse'
                : 'bg-gradient-to-r from-emerald-500 to-teal-500 shadow-emerald-500/20'
            }`}
          >
            {accuracy >= 90 ? '✅ Submit to Pass!' : '✅ Submit Mix'}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

/* ==================================================================
   4. LEVEL RESULT
   ================================================================== */

function LevelResult() {
  const results = useGameStore((s) => s.results);
  const currentLevel = useGameStore((s) => s.currentLevel);
  const attemptsLeft = useGameStore((s) => s.attemptsLeft);
  const setScreen = useGameStore((s) => s.setScreen);
  const nextLevel = useGameStore((s) => s.nextLevel);
  const retryLevel = useGameStore((s) => s.retryLevel);
  const restartGame = useGameStore((s) => s.restartGame);

  // Generate confetti values once (before early return — hooks must be unconditional)
  const confettiParticles = useMemo(
    () =>
      Array.from({ length: 20 }, () => ({
        color: ['#f43f5e', '#a855f7', '#3b82f6', '#22c55e', '#eab308', '#f97316'][Math.floor(Math.random() * 6)],
        left: Math.random() * 100,
        duration: 2 + Math.random() * 2,
        repeatDelay: Math.random() * 3,
        delay: Math.random() * 2,
        rotate: Math.random() * 360,
        fallDistance: typeof window !== 'undefined' ? window.innerHeight + 50 : 800,
      })),
    [],
  );

  const result = results[results.length - 1];
  if (!result) return null;
  const level = LEVELS[currentLevel];
  const isLast = currentLevel >= LEVELS.length - 1;

  return (
    <motion.div
      className="flex min-h-screen flex-col items-center justify-center px-4 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* confetti */}
      {result.passed && (
        <div className="pointer-events-none absolute inset-0">
          {confettiParticles.map((p, i) => (
            <motion.div
              key={i}
              className="absolute h-2 w-2 rounded-full"
              style={{ backgroundColor: p.color, left: `${p.left}%`, top: '-5%' }}
              initial={{ y: 0, opacity: 1, scale: 1 }}
              animate={{ y: p.fallDistance, opacity: 0, scale: 0, rotate: p.rotate }}
              transition={{ duration: p.duration, repeat: Infinity, repeatDelay: p.repeatDelay, delay: p.delay }}
            />
          ))}
        </div>
      )}

      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className="relative z-10"
      >
        <div className="mb-4 text-5xl">{result.passed ? '🎉' : '😅'}</div>
        <h2 className="mb-2 text-3xl font-bold text-white">
          {result.passed ? 'Color Matched!' : 'Not Quite...'}
        </h2>
        <p className="mb-6 text-white/50">
          {result.passed
            ? `${result.stars === 3 ? 'Perfect' : 'Good'} match on ${level.targetName}!`
            : `The target was ${level.targetName}. Keep practicing!`}
        </p>
      </motion.div>

      <motion.div
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="relative z-10 mb-6"
      >
        <Stars count={result.stars} size={40} />
      </motion.div>

      <motion.div
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="relative z-10 mb-8 grid grid-cols-2 gap-4"
      >
        <Card className="border-white/10 bg-white/5">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-white">{Math.round(result.accuracy)}%</div>
            <div className="text-xs text-white/50">Accuracy</div>
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-white/5">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-amber-300">+{result.score}</div>
            <div className="text-xs text-white/50">Points</div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.7 }}
        className="relative z-10 flex flex-col items-center gap-3"
      >
        {result.passed && (
          <Button
            onClick={() => {
              if (isLast) {
                setScreen('gameOver');
              } else {
                nextLevel();
              }
            }}
            size="lg"
            className="rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-10 py-5 font-bold text-white shadow-lg shadow-violet-500/30 hover:scale-105"
          >
            {isLast ? '🏆 See Results' : '➡️ Next Level'}
          </Button>
        )}

        {!result.passed && attemptsLeft > 0 && (
          <>
            <Button
              onClick={() => {
                if (isLast) {
                  setScreen('gameOver');
                } else {
                  nextLevel();
                }
              }}
              size="lg"
              className="rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-10 py-5 font-bold text-white shadow-lg shadow-violet-500/30 hover:scale-105"
            >
              {isLast ? '🏆 See Results' : '➡️ Next Level'}
            </Button>
            <Button
              variant="outline"
              className="border-white/20 bg-white/5 text-white hover:bg-white/10"
              onClick={() => retryLevel()}
            >
              🔄 Try Again ({attemptsLeft} left)
            </Button>
          </>
        )}

        {!result.passed && attemptsLeft <= 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}
            className="w-full max-w-sm overflow-hidden rounded-2xl border border-red-500/40 bg-gradient-to-r from-red-600/20 to-orange-600/20 backdrop-blur-md"
          >
            <div className="px-4 py-3 text-center text-sm font-semibold text-red-300">
              No attempts remaining!
            </div>
            <Button
              className="w-full rounded-none border-0 bg-gradient-to-r from-red-600 to-orange-600 py-4 text-lg font-bold text-white shadow-lg hover:from-red-500 hover:to-orange-500"
              onClick={() => restartGame()}
            >
              🔄 Restart from Beginning
            </Button>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}

/* ==================================================================
   5. GAME OVER / FINAL RESULTS
   ================================================================== */

function GameOver() {
  const results = useGameStore((s) => s.results);
  const totalPoints = useGameStore((s) => s.totalPoints);
  const restartGame = useGameStore((s) => s.restartGame);

  const totalStars = results.reduce((s, r) => s + r.stars, 0);
  const passedCount = results.filter((r) => r.passed).length;
  const avgAccuracy =
    results.length > 0
      ? Math.round(results.reduce((s, r) => s + r.accuracy, 0) / results.length)
      : 0;

  const grade =
    totalStars >= 25 ? 'S' :
    totalStars >= 20 ? 'A' :
    totalStars >= 15 ? 'B' :
    totalStars >= 10 ? 'C' :
    totalStars >= 5 ? 'D' : 'F';

  const gradeColors: Record<string, string> = {
    S: 'from-yellow-400 to-amber-500',
    A: 'from-emerald-400 to-green-500',
    B: 'from-blue-400 to-cyan-500',
    C: 'from-purple-400 to-violet-500',
    D: 'from-orange-400 to-red-500',
    F: 'from-gray-400 to-gray-500',
  };

  return (
    <motion.div
      className="flex min-h-screen flex-col items-center justify-center px-4 py-8 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 150, damping: 12 }}
        className="mb-6 text-6xl"
      >
        🏆
      </motion.div>

      <motion.h1
        className="mb-2 text-4xl font-extrabold text-white"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        Game Complete!
      </motion.h1>

      <motion.p
        className="mb-8 text-white/50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        Here&apos;s how you did across all {results.length} levels
      </motion.p>

      {/* Grade badge */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.4 }}
        className="mb-8"
      >
        <div
          className={`flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br ${gradeColors[grade]} text-4xl font-black text-white shadow-lg`}
        >
          {grade}
        </div>
      </motion.div>

      {/* Stats grid */}
      <motion.div
        className="mb-8 grid w-full max-w-sm grid-cols-2 gap-3"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card className="border-white/10 bg-white/5">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-amber-300">{totalPoints}</div>
            <div className="text-xs text-white/50">Total Points</div>
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-white/5">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-white">{totalStars}/30</div>
            <div className="text-xs text-white/50">Stars Earned</div>
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-white/5">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-emerald-300">{passedCount}/{results.length}</div>
            <div className="text-xs text-white/50">Levels Passed</div>
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-white/5">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-300">{avgAccuracy}%</div>
            <div className="text-xs text-white/50">Avg. Accuracy</div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Per-level breakdown */}
      <motion.div
        className="mb-8 w-full max-w-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
      >
        <h3 className="mb-3 text-sm font-semibold text-white/60">Level Breakdown</h3>
        <div className="flex flex-col gap-2">
          {LEVELS.map((lv) => {
            const r = results.find((res) => res.levelId === lv.id);
            return (
              <div
                key={lv.id}
                className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2"
              >
                <div
                  className="h-5 w-5 rounded-md"
                  style={{ backgroundColor: rgbToCSS(lv.target) }}
                />
                <span className="flex-1 text-xs text-white/60">Lv.{lv.id} {lv.targetName}</span>
                {r ? (
                  <>
                    <Stars count={r.stars} size={14} />
                    <span className={`text-xs font-medium ${r.passed ? 'text-emerald-400' : 'text-red-400'}`}>
                      {r.passed ? `+${r.score}` : '✗'}
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-white/30">—</span>
                )}
              </div>
            );
          })}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9 }}
      >
        <Button
          onClick={restartGame}
          size="lg"
          className="rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-10 py-5 font-bold text-white shadow-lg shadow-violet-500/30 hover:scale-105"
        >
          🔄 Play Again
        </Button>
      </motion.div>
    </motion.div>
  );
}

/* ==================================================================
   MAIN EXPORT — Screen Router
   ================================================================== */

export default function Game() {
  const screen = useGameStore((s) => s.screen);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950">
      <AnimatePresence mode="wait">
        {screen === 'title' && <TitleScreen key="title" />}
        {screen === 'levelIntro' && <LevelIntro key="levelIntro" />}
        {screen === 'playing' && <GameBoard key="playing" />}
        {screen === 'levelResult' && <LevelResult key="levelResult" />}
        {screen === 'gameOver' && <GameOver key="gameOver" />}
      </AnimatePresence>
    </div>
  );
}
