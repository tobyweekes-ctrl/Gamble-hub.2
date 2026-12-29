// Draw lab (29 Dec 2026). Does the model under-rate draws, and can a draw-specific
// adjustment fitted on the validation seasons improve the test seasons?
//
// Pre-registered before running:
//   V0  current calibration (temperature T and one draw multiplier kd), as live.
//   V1  V0, then the draw's log-odds shifted by c0 + c1*closeness + c2*total goals,
//       where closeness = |p_home - p_away| and total = expected home + away goals
//       (both centred on their validation means).
//   V2  V0 with a separate draw multiplier per league.
//   V3  V1 plus per-league draw offsets.
// Every parameter is fitted on 2023/24-2024/25 only; 2025/26 and 2026/27 only score.
// Adoption rule: a variant replaces V0 only if its test log-loss beats V0 with a
// 95% bootstrap interval that excludes zero. Betting check (reported, not a rule):
// back the draw at Bet365 pre-match when model draw x odds > 1.05.
//
// Run: node tools/model/draw-lab.mjs   (writes data/model/draw-lab.json)

import { writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadMatches, fair, DIV_LEAGUE } from './data.mjs';
import { weeks, rateComponent, eloComponent, rhoBySeason, outcome } from './walkforward.mjs';
import { scoreGrid, marketsFromGrid } from './models.mjs';
import { calibrate1x2, fitCalibration } from './calibration.mjs';
import { pool3 } from './ensemble.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const cfg = JSON.parse(readFileSync(path.join(here, 'config.json'), 'utf8'));
const matches = loadMatches(path.join(root, 'data/raw'));
const TEST_FROM = '2526';

const wks = weeks(matches, '2324');
console.log(`Walk-forward over ${wks.length} weeks...`);
const G = rateComponent(matches, wks, { ...cfg.goals, hKey: 'hg', aKey: 'ag' });
const S = rateComponent(matches, wks, { ...cfg.shots, hKey: 'qh', aKey: 'qa', toGoals: true });
const E = eloComponent(matches, wks, cfg.elo);
const rhos = rhoBySeason(matches, G, ['2324', '2425', '2526', '2627']);
const w = cfg.weights;
const wg = w.goals / ((w.goals + w.shots) || 1), ws = 1 - wg;

const recs = [];
for (const { matches: wk } of wks) for (const m of wk) {
  if (!G.has(m) || !S.has(m) || !E.has(m)) continue;
  const g = G.get(m), s = S.get(m), e = E.get(m);
  const rho = rhos[`${m.group}|${m.season}`];
  const gm = marketsFromGrid(scoreGrid(g.lh, g.la, rho)), sm = marketsFromGrid(scoreGrid(s.lh, s.la, rho));
  const [h, d, a] = pool3(gm, sm, e, cfg);
  recs.push({ m, o: outcome(m), lg: DIV_LEAGUE[m.div] || m.div, base: [h, d, a], tot: wg * (g.lh + g.la) + ws * (s.lh + s.la) });
}
const valid = recs.filter(r => r.m.season < TEST_FROM), test = recs.filter(r => r.m.season >= TEST_FROM);
console.log(`${valid.length} validation and ${test.length} test predictions`);

const cal = fitCalibration(valid.map(r => ({ p: { h: r.base[0], d: r.base[1], a: r.base[2], btts: 0.5, o25: 0.5 }, m: r.m }))).x12;
for (const r of recs) r.p0 = calibrate1x2(r.base, cal);
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const muClose = mean(valid.map(r => Math.abs(r.p0[0] - r.p0[2]))), muTot = mean(valid.map(r => r.tot));
const leagues = [...new Set(recs.map(r => r.lg))];

function shiftDraw(p, z) {
  const q = [p[0], p[1] * Math.exp(z), p[2]];
  const s = q[0] + q[1] + q[2];
  return q.map(x => x / s);
}
const feat = r => [Math.abs(r.p0[0] - r.p0[2]) - muClose, r.tot - muTot];
const ll = (rs, f) => mean(rs.map(r => -Math.log(Math.max(f(r)[r.o], 1e-12))));
const br = (rs, f) => mean(rs.map(r => { const p = f(r); return p.reduce((s, x, i) => s + (x - (i === r.o ? 1 : 0)) ** 2, 0); }));

// Coordinate descent on the validation log-loss.
function fit(nParams, make, rs) {
  const th = new Array(nParams).fill(0);
  let best = ll(rs, make(th));
  for (let step = 0.5; step > 0.002; step /= 2) {
    let improved = true;
    while (improved) {
      improved = false;
      for (let i = 0; i < nParams; i++) for (const dlt of [step, -step]) {
        const t = th.slice(); t[i] += dlt;
        const v = ll(rs, make(t));
        if (v < best - 1e-9) { best = v; th.splice(0, nParams, ...t); improved = true; }
      }
    }
  }
  return th;
}
const L = Object.fromEntries(leagues.map((l, i) => [l, i]));
const mk = {
  V0: () => r => r.p0,
  V1: th => r => { const [c, t] = feat(r); return shiftDraw(r.p0, th[0] + th[1] * c + th[2] * t); },
  V2: th => r => shiftDraw(r.p0, th[L[r.lg]]),
  V3: th => r => { const [c, t] = feat(r); return shiftDraw(r.p0, th[0] + th[1] * c + th[2] * t + th[3 + L[r.lg]]); },
};
const nPar = { V0: 0, V1: 3, V2: leagues.length, V3: 3 + leagues.length };
const fitted = {};
for (const k of Object.keys(mk)) fitted[k] = nPar[k] ? fit(nPar[k], mk[k], valid) : [];
const F = Object.fromEntries(Object.keys(mk).map(k => [k, mk[k](fitted[k])]));

// Bootstrap the test log-loss difference against V0, resampling whole weeks.
const byWeek = new Map();
for (const r of test) { const k = Math.floor(r.m.date / 6048e5); if (!byWeek.has(k)) byWeek.set(k, []); byWeek.get(k).push(r); }
const blocks = [...byWeek.values()];
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
function ci(f) {
  const diffs = [];
  for (let b = 0; b < 2000; b++) {
    let s = 0, n = 0;
    for (let i = 0; i < blocks.length; i++) for (const r of blocks[Math.floor(rnd() * blocks.length)]) {
      s += -Math.log(f(r)[r.o]) + Math.log(F.V0(r)[r.o]); n++;
    }
    diffs.push(s / n);
  }
  diffs.sort((a, b) => a - b);
  return [diffs[50], diffs[1949]];
}
function drawBins(rs, f) {
  const edges = [0, 0.22, 0.26, 0.30, 1];
  return edges.slice(0, -1).map((lo, i) => {
    const b = rs.filter(r => f(r)[1] >= lo && f(r)[1] < edges[i + 1]);
    return { bin: `${Math.round(lo * 100)}-${Math.round(edges[i + 1] * 100)}%`, n: b.length, predicted: +mean(b.map(r => f(r)[1])).toFixed(3), actual: +mean(b.map(r => (r.o === 1 ? 1 : 0))).toFixed(3) };
  });
}
function drawBets(rs, f, thr = 1.05) {
  const bets = rs.filter(r => r.m.odds.b365 && f(r)[1] * r.m.odds.b365[1] > thr);
  const profit = bets.reduce((s, r) => s + (r.o === 1 ? r.m.odds.b365[1] - 1 : -1), 0);
  return { bets: bets.length, profit: +profit.toFixed(2), roi: bets.length ? +(profit / bets.length).toFixed(3) : null };
}
const priced = test.filter(r => r.m.odds.b365);
const out = {
  generatedAt: new Date().toISOString(),
  design: 'Fitted on 2023/24-2024/25; scored on 2025/26 and 2026/27 to date. Adopt only if test log-loss beats V0 with a 95% week-block bootstrap interval excluding zero.',
  n: { validation: valid.length, test: test.length, testPriced: priced.length },
  calibration: cal,
  drawRate: { validation: +mean(valid.map(r => (r.o === 1 ? 1 : 0))).toFixed(3), test: +mean(test.map(r => (r.o === 1 ? 1 : 0))).toFixed(3), modelV0Test: +mean(test.map(r => r.p0[1])).toFixed(3), bet365Test: +mean(priced.map(r => fair(r.m.odds.b365)[1])).toFixed(3) },
  variants: {},
  bet365: { logloss: +ll(priced, r => fair(r.m.odds.b365)).toFixed(4), brier: +br(priced, r => fair(r.m.odds.b365)).toFixed(4), drawBins: drawBins(priced, r => fair(r.m.odds.b365)) },
};
for (const k of Object.keys(mk)) {
  const f = F[k];
  out.variants[k] = {
    params: fitted[k].map(x => +x.toFixed(3)),
    validationLogloss: +ll(valid, f).toFixed(4),
    testLogloss: +ll(test, f).toFixed(4), testBrier: +br(test, f).toFixed(4),
    vsV0: k === 'V0' ? null : (() => { const d = ll(test, f) - ll(test, F.V0); const [lo, hi] = ci(f); return { diff: +d.toFixed(4), ci95: [+lo.toFixed(4), +hi.toFixed(4)] }; })(),
    testDrawBins: drawBins(test, f),
    drawBets: drawBets(priced, f),
  };
}
out.leagues = leagues;
const winners = Object.entries(out.variants).filter(([k, v]) => v.vsV0 && v.vsV0.ci95[1] < 0);
out.verdict = winners.length
  ? `Adopt ${winners.sort((a, b) => a[1].testLogloss - b[1].testLogloss)[0][0]}: test log-loss beats V0 with the interval below zero.`
  : 'No variant beat the current calibration on the test seasons with an interval clear of zero. Keep V0.';
writeFileSync(path.join(root, 'data/model/draw-lab.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
