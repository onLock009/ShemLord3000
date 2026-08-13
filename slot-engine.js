/* Shem Lord 3000 — engine + math as a single classic script.
   Exposes window.SlotEngine so the page works standalone (bundled) and served. */
(function () {
/* ============================================================================
   Shem Lord 3000 — Math Config (own IP, own symbols, own numbers).
   Pay-anywhere cluster slot: 6 cols x 5 rows, 8-of-a-kind minimum win.
   All weight tables are RELATIVE weights — weightedPick() normalizes by the
   sum, so they don't need to be hand-forced to add up to 100.
   ========================================================================= */

const COLS = 6;
const ROWS = 5;
const GRID_SIZE = COLS * ROWS;
const PAY_SYMBOLS = ['low4', 'low5', 'A', 'K', 'Q', 'J', 'p1', 'p2', 'p3', 'p4'];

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

function makeMath(overrides = {}) {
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

const DEMO_MATH = makeMath({ id: 'demo', label: 'DEMO MATH' });
const TARGET_MATH = makeMath({ id: 'target', label: 'TARGET MATH' });

/* ============================================================================
   Shem Lord 3000 — Math Engine. Deterministic, seeded, weight-driven.
   No outcome is ever picked from a canned win list — every result comes from
   per-cell weighted RNG rolls resolved through evaluateWins()/paytable.
   ========================================================================= */

class RNG {
  constructor(seed) { this.seed = (seed >>> 0) || ((Date.now() ^ (Math.random() * 0xffffffff)) >>> 0); }
  next() {
    let t = (this.seed += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(maxExclusive) { return Math.floor(this.next() * maxExclusive); }
  weighted(keysOrTable, weightsMaybe) {
    let keys, weights;
    if (Array.isArray(keysOrTable)) { keys = keysOrTable; weights = weightsMaybe; }
    else { keys = Object.keys(keysOrTable); weights = keys.map(k => keysOrTable[k]); }
    const total = weights.reduce((a, b) => a + b, 0);
    let r = this.next() * total;
    for (let i = 0; i < keys.length; i++) { r -= weights[i]; if (r <= 0) return keys[i]; }
    return keys[keys.length - 1];
  }
}

class GameEngine {
  constructor(math, rng) { this.math = math; this.rng = rng; }

  rollCell(weights) {
    const w = weights || this.math.symbolWeights;
    const key = this.rng.weighted(w);
    if (key === 'mult') return { t: 'mult', v: Number(this.rng.weighted(this.math.multiplierTable)) };
    if (key === 'scatter') return { t: 'scatter' };
    if (key === 'wild') return { t: 'wild' };
    return { t: 'pay', s: key };
  }

  idleGrid() { return Array.from({ length: GRID_SIZE }, () => this.rollCell()); }

  buildWeights(anteFactor, pictureBoost, multiplierWeightBoost) {
    const w = Object.assign({}, this.math.symbolWeights);
    if (anteFactor && anteFactor !== 1) w.scatter = w.scatter * anteFactor;
    if (pictureBoost && pictureBoost !== 1) ['p1', 'p2', 'p3', 'p4'].forEach(k => { w[k] = w[k] * pictureBoost; });
    if (multiplierWeightBoost && multiplierWeightBoost !== 1) w.mult = w.mult * multiplierWeightBoost;
    return w;
  }

  evaluateWins(grid, useWild) {
    const wildIdx = useWild ? grid.reduce((a, c, i) => { if (c.t === 'wild') a.push(i); return a; }, []) : [];
    const wins = [];
    PAY_SYMBOLS.forEach(s => {
      const cells = [];
      grid.forEach((c, i) => { if (c.t === 'pay' && c.s === s) cells.push(i); });
      const all = cells.concat(wildIdx);
      const n = all.length;
      if (n >= 8) {
        const tiers = this.math.paytable[s];
        let mult = 0;
        for (const [min, m] of tiers) if (n >= min) mult = m;
        wins.push({ symbol: s, count: n, cells: all, mult });
      }
    });
    return wins;
  }

  forcePlace(grid, type, count, weights, minValue) {
    const idxs = [];
    while (idxs.length < count && idxs.length < grid.length) {
      const i = this.rng.int(grid.length);
      if (!idxs.includes(i)) idxs.push(i);
    }
    idxs.forEach(i => {
      if (type === 'scatter') grid[i] = { t: 'scatter' };
      else {
        let v = Number(this.rng.weighted(this.math.multiplierTable));
        if (minValue && v < minValue) v = minValue;
        grid[i] = { t: 'mult', v };
      }
    });
  }

  cascade(grid, removeSet, weights) {
    const newGrid = new Array(GRID_SIZE).fill(null);
    const freshCells = [];
    for (let col = 0; col < COLS; col++) {
      const kept = [];
      for (let row = 0; row < ROWS; row++) { const i = row * COLS + col; if (!removeSet.has(i)) kept.push(grid[i]); }
      const missing = ROWS - kept.length;
      const fresh = Array.from({ length: missing }, () => this.rollCell(weights));
      freshCells.push(...fresh);
      const colCells = fresh.concat(kept);
      for (let row = 0; row < ROWS; row++) newGrid[row * COLS + col] = colCells[row];
    }
    return { grid: newGrid, freshCells };
  }

  spin(opts = {}) {
    const {
      bet = 1, mode = 'base', anteFactor = 1, multiplierFloor = 0,
      guaranteedMultipliers = 0, minGuaranteedMultiplier = 0, pictureBoost = 1,
      forcedScatters = null, multiplierWeightBoost = 1
    } = opts;

    const weights = this.buildWeights(anteFactor, pictureBoost, multiplierWeightBoost);
    const steps = [];
    let grid = Array.from({ length: GRID_SIZE }, () => this.rollCell(weights));
    if (forcedScatters != null) this.forcePlace(grid, 'scatter', forcedScatters, weights);
    for (let i = 0; i < guaranteedMultipliers; i++) this.forcePlace(grid, 'mult', 1, weights, minGuaranteedMultiplier);

    steps.push({ type: 'grid', grid: grid.slice() });

    let scatterTotal = 0, orbSum = 0, tumbles = 0, preMultiplierWin = 0, wildPreMultiplier = 0;
    const tally = (cells) => cells.forEach(c => { if (c.t === 'scatter') scatterTotal++; if (c.t === 'mult') orbSum += c.v; });
    tally(grid);

    let active = true;
    while (active) {
      const winsWild = this.evaluateWins(grid, true);
      if (!winsWild.length) { active = false; break; }
      const winsNoWild = this.evaluateWins(grid, false);
      const seqWin = winsWild.reduce((a, w) => a + w.mult, 0) * bet;
      const seqWinNoWild = winsNoWild.reduce((a, w) => a + w.mult, 0) * bet;
      preMultiplierWin += seqWin;
      wildPreMultiplier += Math.max(0, seqWin - seqWinNoWild);
      tumbles++;
      steps.push({ type: 'clusters', clusters: winsWild.map(w => ({ cells: w.cells })), sequenceWin: preMultiplierWin });
      const removeSet = new Set(); winsWild.forEach(w => w.cells.forEach(i => removeSet.add(i)));
      steps.push({ type: 'remove', cells: [...removeSet] });
      const { grid: newGrid, freshCells } = this.cascade(grid, removeSet, weights);
      tally(freshCells);
      grid = newGrid;
      steps.push({ type: 'cascade', grid: grid.slice() });
    }

    let effectiveOrbSum = orbSum;
    if (mode === 'base' && multiplierFloor > 0 && effectiveOrbSum > 0 && effectiveOrbSum < multiplierFloor) effectiveOrbSum = multiplierFloor;
    const scatterDirectWin = scatterTotal >= 4 ? (this.math.scatterDirectPay[Math.min(scatterTotal, 6)] || 0) * bet : 0;

    let totalWin, appliedMultiplier = 0, factor = 1, capped = false;
    if (mode === 'base') {
      factor = effectiveOrbSum > 0 ? effectiveOrbSum : 1;
      totalWin = preMultiplierWin * factor + scatterDirectWin;
      appliedMultiplier = effectiveOrbSum;
      const maxWinAmt = this.math.maxWin * bet;
      if (totalWin > maxWinAmt) { totalWin = maxWinAmt; capped = true; }
    } else {
      totalWin = preMultiplierWin + scatterDirectWin; // caller applies its own persistent multiplier + cap
    }

    if (orbSum > 0 && mode === 'base') steps.push({ type: 'collect', cells: [] });

    return { steps, finalGrid: grid, totalWin, preMultiplierWin, wildPreMultiplier, scatterDirectWin, scatters: scatterTotal, orbSum, appliedMultiplier, factor, tumbles, capped };
  }
}

function freeSpinsForScatters(math, scatterCount) {
  if (scatterCount < 4) return 0;
  return math.scatterTrigger[Math.min(scatterCount, 6)] || 0;
}

class FreeSpinsRound {
  constructor(engine, { bet, spins, superMode = false }) {
    this.engine = engine; this.bet = bet; this.remaining = spins; this.finished = false;
    this.globalMultiplier = 0; this.superMode = superMode;
    this.boost = superMode ? engine.math.superFreeSpins.multiplierWeightBoost : 1;
    this.floor = superMode ? engine.math.superFreeSpins.multiplierFloor : 0;
  }
  nextSpin() {
    if (this.finished || this.remaining <= 0) {
      this.finished = true;
      return { steps: [], finalGrid: this.engine.idleGrid(), totalWin: 0, remaining: 0, globalMultiplier: this.globalMultiplier, scatters: 0 };
    }
    const res = this.engine.spin({ bet: this.bet, mode: 'free', multiplierWeightBoost: this.boost });
    this.globalMultiplier += res.orbSum;
    if (this.floor > 0 && this.globalMultiplier > 0 && this.globalMultiplier < this.floor) this.globalMultiplier = this.floor;
    const factor = this.globalMultiplier > 0 ? this.globalMultiplier : 1;
    let win = res.preMultiplierWin * factor + res.scatterDirectWin;
    const maxWinAmt = this.engine.math.maxWin * this.bet;
    if (win > maxWinAmt) win = maxWinAmt;
    this.remaining--;
    if (res.scatters >= 3) {
      const award = this.engine.math.retrigger[Math.min(res.scatters, 6)] || 0;
      if (award > 0) this.remaining = Math.min(this.remaining + award, this.engine.math.maxFreeSpins);
    }
    if (this.remaining <= 0) this.finished = true;
    return { steps: res.steps, finalGrid: res.finalGrid, totalWin: win, remaining: this.remaining, globalMultiplier: this.globalMultiplier, scatters: res.scatters };
  }
}

class SimulationEngine {
  constructor(engine) { this.engine = engine; this.cancelled = false; }
  cancel() { this.cancelled = true; }
  async run(n, { bet = 1, ante = 'none' } = {}, onProgress) {
    const math = this.engine.math;
    const anteCfg = math.anteBetParameters[ante] || math.anteBetParameters.none;
    let totalBet = 0, totalWin = 0, hits = 0, bonusTriggers = 0, bonusWinTotal = 0, bonusSpinsTotal = 0, bonusMultTotal = 0;
    let baseWin = 0, wildWin = 0, multWin = 0, scatterWin = 0, fsWin = 0, retriggerWin = 0;
    const buckets = { b100: 0, b250: 0, b500: 0, b1000: 0, b2500: 0, b5000: 0 };
    const xs = [];
    for (let i = 0; i < n; i++) {
      if (this.cancelled) break;
      const cost = bet * anteCfg.costMultiplier; totalBet += cost;
      const res = this.engine.spin({ bet, mode: 'base', anteFactor: anteCfg.scatterFactor, multiplierFloor: anteCfg.multiplierFloor });
      let spinWin = res.totalWin;
      baseWin += (res.preMultiplierWin - res.wildPreMultiplier);
      wildWin += res.wildPreMultiplier;
      multWin += res.preMultiplierWin * (res.factor - 1);
      scatterWin += res.scatterDirectWin;
      const award = freeSpinsForScatters(math, res.scatters);
      if (award > 0) {
        bonusTriggers++;
        const round = new FreeSpinsRound(this.engine, { bet, spins: award });
        let bonusWin = 0, spinsUsed = 0;
        while (!round.finished) { const r = round.nextSpin(); bonusWin += r.totalWin; spinsUsed++; if (spinsUsed > award) retriggerWin += r.totalWin; else fsWin += r.totalWin; }
        bonusWinTotal += bonusWin; bonusSpinsTotal += spinsUsed; bonusMultTotal += round.globalMultiplier;
        spinWin += bonusWin;
      }
      totalWin += spinWin;
      if (spinWin > 0) hits++;
      const x = spinWin / bet; xs.push(x);
      if (x >= 100) buckets.b100++; if (x >= 250) buckets.b250++; if (x >= 500) buckets.b500++;
      if (x >= 1000) buckets.b1000++; if (x >= 2500) buckets.b2500++; if (x >= 5000) buckets.b5000++;
      if (onProgress && i % 5000 === 0) { onProgress(i / n); await new Promise(r => setTimeout(r, 0)); }
    }
    xs.sort((a, b) => a - b);
    const median = xs.length ? xs[Math.floor(xs.length / 2)] : 0;
    if (onProgress) onProgress(1);
    return {
      spins: n, totalBet, totalWin, rtp: totalWin / totalBet,
      hitRate: hits / n, triggerFrequency: bonusTriggers ? n / bonusTriggers : Infinity,
      avgWin: totalWin / n, medianWinX: median,
      avgBonusWin: bonusTriggers ? bonusWinTotal / bonusTriggers / bet : 0,
      avgFreeSpins: bonusTriggers ? bonusSpinsTotal / bonusTriggers : 0,
      avgMultiplier: bonusTriggers ? bonusMultTotal / bonusTriggers : 0,
      maxWinX: xs.length ? xs[xs.length - 1] : 0,
      rtpBase: baseWin / totalBet, rtpWild: wildWin / totalBet, rtpMultiplier: multWin / totalBet,
      rtpScatter: scatterWin / totalBet, rtpFreeSpins: fsWin / totalBet, rtpRetrigger: retriggerWin / totalBet,
      buckets
    };
  }
}

async function simulateMath(n = 100000, opts = {}) {
  const math = opts.math || DEMO_MATH;
  const engine = new GameEngine(math, new RNG(opts.seed));
  const sim = new SimulationEngine(engine);
  const r = await sim.run(n, { bet: opts.bet || 1, ante: opts.ante || 'none' });
  console.log(`Spins ${r.spins} | RTP ${(r.rtp * 100).toFixed(2)}% | Hit ${(r.hitRate * 100).toFixed(2)}% | BonusFreq 1/${r.triggerFrequency.toFixed(0)} | MaxWinX ${r.maxWinX.toFixed(0)}`);
  console.log(`Base ${(r.rtpBase * 100).toFixed(2)}% Wild ${(r.rtpWild * 100).toFixed(2)}% Mult ${(r.rtpMultiplier * 100).toFixed(2)}% Scatter ${(r.rtpScatter * 100).toFixed(2)}% FreeSpins ${(r.rtpFreeSpins * 100).toFixed(2)}% Retrigger ${(r.rtpRetrigger * 100).toFixed(2)}%`);
  console.log('Buckets', r.buckets);
  return r;
}

function runMathTests() {
  const fails = [];
  const math = DEMO_MATH;
  Object.entries(math.symbolWeights).forEach(([k, w]) => { if (!(w > 0)) fails.push('weight<=0: ' + k); });
  Object.entries(math.multiplierTable).forEach(([k, w]) => { if (!(w > 0)) fails.push('multiplier weight<=0: ' + k); });
  if (freeSpinsForScatters(math, 3) !== 0) fails.push('3 scatters must not trigger free spins');
  if (freeSpinsForScatters(math, 4) <= 0) fails.push('4 scatters must trigger free spins');

  const engine = new GameEngine(math, new RNG(12345));
  const grid = Array.from({ length: GRID_SIZE }, () => ({ t: 'pay', s: 'A' }));
  grid[0] = { t: 'wild' }; grid[1] = { t: 'wild' };
  const wins = engine.evaluateWins(grid, true);
  if (!wins.find(w => w.symbol === 'A')) fails.push('wild substitution failed to complete an A cluster');
  if (engine.evaluateWins(grid, true).find(w => w.symbol === 'A').count !== GRID_SIZE) fails.push('wild count mismatch');

  for (let i = 0; i < 500; i++) {
    const res = engine.spin({ bet: 1, mode: 'base' });
    if (res.totalWin > math.maxWin + 1e-6) fails.push('max win exceeded in spin ' + i);
  }

  const round = new FreeSpinsRound(engine, { bet: 1, spins: 5 });
  let guard = 0;
  while (!round.finished && guard < 500) { round.nextSpin(); guard++; }
  if (guard >= 500) fails.push('free spins round did not terminate (possible runaway retrigger loop)');
  if (round.remaining > math.maxFreeSpins) fails.push('free spins exceeded configured cap');

  const forced = new GameEngine(math, new RNG(999));
  const bought = forced.spin({ bet: 1, mode: 'base', forcedScatters: 5 });
  if (bought.scatters < 5) fails.push('forced bonus-buy scatter count not honored');

  const anteCfg = math.anteBetParameters.ante1;
  if (!(anteCfg.scatterFactor > 1)) fails.push('ante1 does not raise scatter chance');

  return { pass: fails.length === 0, fails };
}

  window.SlotEngine = { RNG, GameEngine, FreeSpinsRound, SimulationEngine, freeSpinsForScatters, makeMath, DEMO_MATH, TARGET_MATH, COLS, ROWS, GRID_SIZE, PAY_SYMBOLS };
})();
