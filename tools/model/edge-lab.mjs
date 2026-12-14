#!/usr/bin/env node
// Edge lab: pre-registered betting strategies tested honestly.
//
// Every strategy is listed below BEFORE looking at results. Each is run on a
// development period (2021/22 to 2023/24) and on a holdout (2024/25 onwards).
// A strategy only counts if it is positive on development with t above the
// Bonferroni bar for the number of strategies tried, AND positive on the holdout.
// One unit is staked per bet at the stated price. Reported per strategy:
//   n, profit per unit, t statistic of profit, average outcome-minus-price,
//   and closing-line value against Pinnacle's margin-free closing price
//   (how much more likely the outcome was at the close than our price implied).
// Prices come from football-data.co.uk: "opening" columns are collected on the
// Friday (weekend games) or Tuesday (midweek), "closing" just before kick-off.
// Second, pre-registered before the holdout was run: a strategy that bets Friday
// prices is a CLV candidate if its development CLV t is above the same bar. CLV is
// blank for strategies that bet the closing price (it would only restate the entry rule).
// Data hygiene (added after the first holdout run exposed it): a "best" price more
// than 25% above Pinnacle's for the same selection is treated as a feed error
// (football-data's 2025/26 max Asian-handicap column holds dozens of 22.0 quotes).
// Usage: node tools/model/edge-lab.mjs [--holdout]   (holdout is printed only with the flag)
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const raw = path.join(root, 'data/raw');
const SHOW_HOLDOUT = process.argv.includes('--holdout');
const HOLDOUT_FROM = '2425';

const num = v => (v === undefined || v === '' ? null : Number(v));
const rows = [];
for (const f of readdirSync(raw).filter(f => /^[A-Z]\d-\d{4}\.csv$/.test(f)).sort()) {
  const [div, season] = f.replace('.csv', '').split('-');
  const lines = readFileSync(path.join(raw, f), 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
  const head = lines[0].split(',');
  for (const l of lines.slice(1)) {
    const c = l.split(','); const r = Object.fromEntries(head.map((h, i) => [h, c[i]]));
    if (r.FTHG === undefined || r.FTHG === '') continue;
    r.div = div; r.season = season; r.hg = num(r.FTHG); r.ag = num(r.FTAG);
    rows.push(r);
  }
}
const get = (r, cols) => { const v = cols.map(k => num(r[k])); return v.every(x => x > 1) ? v : null; };
const fair = p => { if (!p) return null; const i = p.map(x => 1 / x), s = i.reduce((a, b) => a + b, 0); return i.map(x => x / s); };
const res3 = r => (r.hg > r.ag ? 0 : r.hg === r.ag ? 1 : 2);
const over = r => (r.hg + r.ag > 2.5 ? 0 : 1);
// Asian handicap settlement for the home side at line h (quarter lines split in two).
function ahHome(r, h) {
  const one = line => { const d = r.hg - r.ag + line; return d > 0 ? 1 : d < 0 ? -1 : 0; };
  if (Math.abs((h * 4) % 2) === 1) return [one(h - 0.25), one(h + 0.25)];
  return [one(h)];
}
// Profit of one unit at decimal odds o for AH results list (half stakes on split lines).
const ahProfit = (res, o) => res.reduce((s, x) => s + (x > 0 ? o - 1 : x < 0 ? -1 : 0), 0) / res.length;

const BIG = new Set(['Man City', 'Man United', 'Liverpool', 'Arsenal', 'Chelsea', 'Tottenham', 'Bayern Munich', 'Dortmund', 'Juventus', 'Inter', 'Milan', 'Paris SG']);

// ---- Strategies (pre-registered) -------------------------------------------------
// Each returns a list of bets {pnl, edge (outcome - 1/odds), clv} for a match.
const S = {};
const clv3 = (r, k, odds) => { const pc = fair(get(r, ['PSCH', 'PSCD', 'PSCA'])); return pc ? pc[k] - 1 / odds : null; };
const bet3 = (r, k, odds, comm = 0) => { const won = res3(r) === k; return { pnl: won ? (odds - 1) * (1 - comm) : -1, edge: (won ? 1 : 0) - 1 / odds, clv: clv3(r, k, odds) }; };
function soft1x2(book, ref, th, comm = 0) {
  return r => {
    const o = get(r, book), p = fair(get(r, ref)); if (!o || !p) return [];
    const pin = get(r, ref);
    const out = []; for (let k = 0; k < 3; k++) { if (o[k] > pin[k] * 1.25) continue; const eff = 1 + (o[k] - 1) * (1 - comm); if (p[k] * eff - 1 >= th) out.push(bet3(r, k, o[k], comm)); }
    return out;
  };
}
const B365O = ['B365H', 'B365D', 'B365A'], PSO = ['PSH', 'PSD', 'PSA'], MAXO = ['MaxH', 'MaxD', 'MaxA'], BFEO = ['BFEH', 'BFED', 'BFEA'];
const B365C = ['B365CH', 'B365CD', 'B365CA'], PSC = ['PSCH', 'PSCD', 'PSCA'], MAXC = ['MaxCH', 'MaxCD', 'MaxCA'], BFEC = ['BFECH', 'BFECD', 'BFECA'];
// 1. Sharp v soft: a bookmaker's Friday price beats Pinnacle's margin-free Friday price.
S['B365 Fri > Pinnacle fair +2%'] = soft1x2(B365O, PSO, 0.02);
S['B365 Fri > Pinnacle fair +4%'] = soft1x2(B365O, PSO, 0.04);
S['Best price Fri > Pinnacle fair +2%'] = soft1x2(MAXO, PSO, 0.02);
S['Best price Fri > Pinnacle fair +4%'] = soft1x2(MAXO, PSO, 0.04);
S['Betfair Fri (2% comm) > Pinnacle fair +1%'] = soft1x2(BFEO, PSO, 0.01, 0.02);
// 2. Same at kick-off.
const noClv = f => r => f(r).map(b => ({ ...b, clv: null }));
S['B365 close > Pinnacle close fair +2%'] = noClv(soft1x2(B365C, PSC, 0.02));
S['Best price close > Pinnacle close fair +2%'] = noClv(soft1x2(MAXC, PSC, 0.02));
// 3. Totals and Asian handicap, best price v Pinnacle.
S['O/U 2.5 best Fri > Pinnacle fair +2%'] = r => {
  const o = get(r, ['Max>2.5', 'Max<2.5']), p = fair(get(r, ['P>2.5', 'P<2.5'])); if (!o || !p) return [];
  const pc = fair(get(r, ['PC>2.5', 'PC<2.5'])); const out = [];
  const pin = get(r, ['P>2.5', 'P<2.5']);
  for (let k = 0; k < 2; k++) if (o[k] <= pin[k] * 1.25 && p[k] * o[k] - 1 >= 0.02) { const won = over(r) === k; out.push({ pnl: won ? o[k] - 1 : -1, edge: (won ? 1 : 0) - 1 / o[k], clv: pc ? pc[k] - 1 / o[k] : null }); }
  return out;
};
S['Asian handicap best Fri > Pinnacle fair +2%'] = r => {
  const h = num(r.AHh), o = get(r, ['MaxAHH', 'MaxAHA']), p = fair(get(r, ['PAHH', 'PAHA'])); if (h == null || !o || !p) return [];
  const pin = get(r, ['PAHH', 'PAHA']); if (o[0] > pin[0] * 1.25 || o[1] > pin[1] * 1.25) return [];
  const out = []; const resH = ahHome(r, h), resA = resH.map(x => -x);
  if (p[0] * o[0] - 1 >= 0.02) out.push({ pnl: ahProfit(resH, o[0]), edge: null, clv: null });
  if (p[1] * o[1] - 1 >= 0.02) out.push({ pnl: ahProfit(resA, o[1]), edge: null, clv: null });
  return out;
};
// 4. Biases at Bet365's closing price.
const band = (lo, hi, sel) => r => { const o = get(r, B365C); if (!o) return []; return [0, 1, 2].filter(k => sel(k, o) && o[k] >= lo && o[k] < hi).map(k => bet3(r, k, o[k])); };
S['Heavy favourites < 1.40'] = band(1, 1.4, (k, o) => k !== 1);
S['Draws, all'] = band(1, 99, k => k === 1);
S['Longshots > 7.0'] = band(7, 999, k => k !== 1);
S['Home underdogs 3.0-6.0'] = band(3, 6, k => k === 0);
S['Away favourites < 2.0'] = band(1, 2, k => k === 2);
// 5. Brand fade: back whoever plays a big club, at Bet365's closing price.
S['Back opponents of big clubs'] = r => { const o = get(r, B365C); if (!o) return []; const out = []; if (BIG.has(r.HomeTeam) && !BIG.has(r.AwayTeam)) out.push(bet3(r, 2, o[2])); if (BIG.has(r.AwayTeam) && !BIG.has(r.HomeTeam)) out.push(bet3(r, 0, o[0])); return out; };
// 6. Follow the sharp move: Pinnacle shortened a side by 5%+ between Friday and kick-off,
//    and Bet365's closing price on it is still above Pinnacle's closing fair price.
S['Follow Pinnacle steam, B365 close'] = r => {
  const po = get(r, PSO), pc = get(r, PSC), b = get(r, B365C), f = fair(pc); if (!po || !pc || !b) return [];
  return [0, 1, 2].filter(k => pc[k] <= po[k] * 0.95 && b[k] * f[k] > 1).map(k => bet3(r, k, b[k]));
};
// 7. Fade the drift: back the side Pinnacle drifted on 5%+ at Bet365's Friday price
//    (contrarian: tests if the late move overreacts). Uses the Friday price, so it
//    is not bettable with hindsight; kept as a control that should lose.
S['CONTROL: back sides that later drift (hindsight)'] = r => {
  const po = get(r, PSO), pc = get(r, PSC), b = get(r, B365O); if (!po || !pc || !b) return [];
  return [0, 1, 2].filter(k => pc[k] >= po[k] * 1.05).map(k => bet3(r, k, b[k]));
};
// 8. Lower leagues: the soft-v-sharp test restricted to second/third tiers.
S['Lower leagues: best Fri > Pinnacle fair +2%'] = r => (['E1', 'E2', 'D2', 'I2', 'F2'].includes(r.div) ? soft1x2(MAXO, PSO, 0.02)(r) : []);

// 9. Betfair Exchange as the sharp reference (Pinnacle left the data during 2025/26).
//    Bet the best of six UK bookmakers' Friday prices where it beats Betfair's
//    margin-free Friday price; CLV against Betfair's margin-free closing price.
//    Betfair prices start in 2024/25, so these use their own split: development
//    2024/25, holdout 2025/26 onwards (pre-registered before the run).
const UK = ['B365', 'BFD', 'BV', 'BW', 'PP', 'SKB'];
const bestUK = (r, suf) => { const o = suf.map(x => Math.max(...UK.map(b => num(r[b + x]) || 0))); return o.every(x => x > 1) ? o : null; };
function ukVsBetfair(th) {
  return r => {
    const o = bestUK(r, ['H', 'D', 'A']), bf = get(r, BFEO), p = fair(bf), pc = fair(get(r, BFEC)); if (!o || !p) return [];
    const out = []; for (let k = 0; k < 3; k++) { if (o[k] > bf[k] * 1.25 || p[k] * o[k] - 1 < th) continue; const won = res3(r) === k; out.push({ pnl: won ? o[k] - 1 : -1, edge: (won ? 1 : 0) - 1 / o[k], clv: pc ? pc[k] - 1 / o[k] : null }); }
    return out;
  };
}
S['UK best Fri > Betfair fair +2%'] = ukVsBetfair(0.02); S['UK best Fri > Betfair fair +2%'].split = '2526';
S['UK best Fri > Betfair fair +4%'] = ukVsBetfair(0.04); S['UK best Fri > Betfair fair +4%'].split = '2526';
S['O/U 2.5 B365 Fri > Betfair fair +2%'] = r => {
  const o = get(r, ['B365>2.5', 'B365<2.5']), bf = get(r, ['BFE>2.5', 'BFE<2.5']), p = fair(bf), pc = fair(get(r, ['BFEC>2.5', 'BFEC<2.5'])); if (!o || !p) return [];
  const out = []; for (let k = 0; k < 2; k++) { if (o[k] > bf[k] * 1.25 || p[k] * o[k] - 1 < 0.02) continue; const won = over(r) === k; out.push({ pnl: won ? o[k] - 1 : -1, edge: (won ? 1 : 0) - 1 / o[k], clv: pc ? pc[k] - 1 / o[k] : null }); }
  return out;
};
S['O/U 2.5 B365 Fri > Betfair fair +2%'].split = '2526';

// ---- Run --------------------------------------------------------------------------
const stats = a => {
  const n = a.length; if (n < 2) return { n };
  const m = a.reduce((x, y) => x + y, 0) / n, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (n - 1));
  return { n, mean: m, t: m / (sd / Math.sqrt(n)) };
};
const names = Object.keys(S);
const tBar = (() => { // one-sided p < 0.05 / M  ->  z
  const p = 0.05 / names.length; let lo = 0, hi = 10;
  const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
  const cdf = z => 0.5 * (1 + erf(z / Math.SQRT2));
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; (1 - cdf(mid) > p) ? (lo = mid) : (hi = mid); }
  return (lo + hi) / 2;
})();
const out = { generatedAt: new Date().toISOString(), strategies: names.length, tBar: +tBar.toFixed(2), results: {} };
const fmt = (s, k) => s.n > 1 ? `${String(s.n).padStart(6)} ${(s.mean * 100).toFixed(1).padStart(6)}% t=${s.t.toFixed(2).padStart(6)}` : `${String(s.n || 0).padStart(6)}      -`;
console.log(`${names.length} strategies; Bonferroni bar t > ${tBar.toFixed(2)} on development`);
console.log('strategy'.padEnd(50) + 'DEV n   profit/unit  t        CLV pts' + (SHOW_HOLDOUT ? '      | HOLDOUT n profit t      CLV' : ''));
for (const name of names) {
  const res = {};
  for (const part of ['dev', 'holdout']) {
    const from = S[name].split || HOLDOUT_FROM;
    const bets = rows.filter(r => (part === 'dev') === (r.season < from)).flatMap(S[name]);
    const p = stats(bets.map(b => b.pnl)), c = stats(bets.filter(b => b.clv != null).map(b => b.clv));
    res[part] = { n: p.n, roi: p.mean != null ? +p.mean.toFixed(4) : null, t: p.t != null ? +p.t.toFixed(2) : null, clv: c.mean != null ? +c.mean.toFixed(4) : null, clvT: c.t != null ? +c.t.toFixed(2) : null };
  }
  res.passesDev = res.dev.t != null && res.dev.t > tBar;
  res.clvCandidate = res.dev.clvT != null && res.dev.clvT > tBar && !/close|CONTROL|steam|Heavy|Draws|Longshots|underdogs|favourites|big clubs/.test(name);
  out.results[name] = SHOW_HOLDOUT ? res : { dev: res.dev, passesDev: res.passesDev, clvCandidate: res.clvCandidate };
  const d = res.dev, h = res.holdout;
  const line = name.padEnd(50) + `${String(d.n).padStart(6)} ${d.roi != null ? (d.roi * 100).toFixed(1).padStart(6) + '%' : '     -'} t=${d.t != null ? String(d.t).padStart(6) : '     -'}  ${d.clv != null ? (d.clv * 100).toFixed(2).padStart(6) + ' (t ' + d.clvT + ')' : ''}`;
  console.log(line + (SHOW_HOLDOUT ? `  | ${String(h.n).padStart(6)} ${h.roi != null ? (h.roi * 100).toFixed(1).padStart(6) + '%' : '-'} t=${h.t} ${h.clv != null ? (h.clv * 100).toFixed(2) : ''}` : '') + (res.passesDev ? '  <- passes dev' : '') + (res.clvCandidate ? '  <- CLV candidate' : ''));
}
if (SHOW_HOLDOUT) { mkdirSync(path.join(root, 'data/model'), { recursive: true }); writeFileSync(path.join(root, 'data/model/edge-lab.json'), JSON.stringify(out, null, 1) + '\n'); }
