/* ============================================================================
   Shem Lord 3000 — Math Config (own IP, own symbols, own numbers).
   Pay-anywhere cluster slot: 6 cols x 5 rows, 8-of-a-kind minimum win.
   All weight tables are RELATIVE weights — weightedPick() normalizes by the
   sum, so they don't need to be hand-forced to add up to 100.
   ========================================================================= */

export const COLS = 6;
export const ROWS = 5;
export const GRID_SIZE = COLS * ROWS;
export const PAY_SYMBOLS = ['low4', 'low5', 'A', 'K', 'Q', 'J', 'p1', 'p2', 'p3', 'p4'];

// [minCount, betMultiplier] tiers, ascending. Highest tier with minCount<=count applies.
// Calibrated via engine.js simulateMath(): F=2.3x the initial design draft lands ~96% RTP at 300k spins.
const PAYTABLE = {
  low4: [[8, .28], [10, .41], [12, .64], [15, 1.04], [20, 1.84], [25, 3.45], [30, 11.5]],
  low5: [[8, .35], [10, .51], [12, .81], [15, 1.27], [20, 2.3], [25, 4.6], [30, 13.8]],
  A:    [[8, .46], [10, .69], [12, 1.15], [15, 1.84], [20, 3.45], [25, 6.9], [30, 18.4]],
  K:    [[8, .58], [10, .92], [12, 1.38], [15, 2.3], [20, 4.6], [25, 9.2], [30, 23]],
  Q:    [[8, .69], [10, 1.04], [12, 1.73], [15, 2.76], [20, 5.75], [25, 11.5], [30, 27.6]],
  J:    [[8, .81], [10, 1.15], [12, 1.84], [15, 3.45], [20, 6.9], [25, 13.8], [30, 34.5]],
  p1:   [[8, 1.15], [10, 1.84], [12, 2.76], [15, 4.6], [20, 9.2], [25, 18.4], [30, 46]],
  p2:   [[8, 1.84], [10, 2.76], [12, 4.6], [15, 8.05], [20, 13.8], [25, 27.6], [30, 80.5]],
  p3:   [[8, 3.45], [10, 5.75], [12, 9.2], [15, 16.1], [20, 27.6], [25, 57.5], [30, 138]],
  p4:   [[8, 6.9], [10, 11.5], [12, 18.4], [15, 34.5], [20, 57.5], [25, 115], [30, 230]]
};

// Every grid cell is drawn independently from this one weighted table.
const SYMBOL_WEIGHTS = {
  low4: 130, low5: 120, A: 100, K: 90, Q: 80, J: 75,
  p1: 60, p2: 45, p3: 30, p4: 20,
  wild: 5, scatter: 16, mult: 10
};

// Relative weights per multiplier-orb face value. 500x is intentionally ~2500x rarer than 2x.
const MULTIPLIER_TABLE = { 2: 2500, 3: 2000, 4: 1500, 5: 1000, 6: 800, 8: 600, 10: 500, 12: 300, 15: 200, 20: 100, 25: 50, 50: 30, 100: 15, 250: 4, 500: 1 };

export function makeMath(overrides = {}) {
  return Object.assign({
    id: 'default', label: 'DEFAULT MATH', rtpTarget: 0.965,
    betLevels: [0.2, 0.5, 1, 2, 3, 5, 10, 20, 50, 100, 200],
    maxWin: 5000,
    symbolWeights: SYMBOL_WEIGHTS,
    paytable: PAYTABLE,
    multiplierTable: MULTIPLIER_TABLE,
    scatterTrigger: { 4: 15, 5: 15, 6: 15 },
    scatterDirectPay: { 4: 3, 5: 5, 6: 10 },
    retrigger: { 3: 5, 4: 5, 5: 5, 6: 10 },
    maxFreeSpins: 100,
    wildBehavior: 'normal',
    anteBetParameters: {
      none: { label: 'AUS', costMultiplier: 1, scatterFactor: 1, multiplierFloor: 0 },
      // Calibrated via engine.js SimulationEngine: ~2x bonus-trigger frequency, RTP held close to neutral.
      ante1: { label: 'ANTE 1', costMultiplier: 1.25, scatterFactor: 1.22, multiplierFloor: 0 },
      ante2: { label: 'ANTE 2', costMultiplier: 2.5, scatterFactor: 1.65, multiplierFloor: 5 }
    },
    specialSpinParameters: {
      superSpin1: { costMultiplier: 8, guaranteedMultipliers: 1, minMultiplier: 0, pictureBoost: 1 },
      superSpin2: { costMultiplier: 15, guaranteedMultipliers: 2, minMultiplier: 10, pictureBoost: 1.4 }
    },
    bonusBuyParameters: {
      normal: { costMultiplier: 100, scatterDistribution: { 4: 75, 5: 20, 6: 5 }, superMode: false },
      super: { costMultiplier: 500, scatterDistribution: { 4: 40, 5: 35, 6: 25 }, superMode: true }
    },
    superFreeSpins: { multiplierFloor: 10, multiplierWeightBoost: 3 }
  }, overrides);
}

export const DEMO_MATH = makeMath({ id: 'demo', label: 'DEMO MATH' });
export const TARGET_MATH = makeMath({ id: 'target', label: 'TARGET MATH' });
