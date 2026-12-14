#!/usr/bin/env node
// Edge lab, part 2: does our model add information to the market?
// Uses the walk-forward predictions saved by backtest.mjs (data/raw/cache/records.json)
// and Pinnacle's Friday and closing prices from data/raw. The pooling weight is
// fitted on 2023/24-2024/25 (validation) and tested on 2025/26 onwards.
//   hybrid = normalise( model^w * pinnacleFriday^(1-w) )
// Tests: log-loss of hybrid v Pinnacle Friday and Pinnacle close; value bets at the
// best Friday price (sanity filtered) and at Bet365's Friday price where the hybrid
// sees 2%+ value, with profit, t and CLV against Pinnacle's closing price.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const raw = path.join(root, 'data/raw');
const recs = JSON.parse(readFileSync(path.join(raw, 'cache/records.json'), 'utf8'));
const num = v => (v === undefined || v === '' ? null : Number(v));
const byKey = new Map();
for (const f of readdirSync(raw).filter(f => /^[A-Z]\d-\d{4}\.csv$/.test(f))) {
  const [div, season] = f.replace('.csv', '').split('-');
  const lines = readFileSync(path.join(raw, f), 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
  const head = lines[0].split(',');
  for (const l of lines.slice(1)) { const c = l.split(','); const r = Object.fromEntries(head.map((h, i) => [h, c[i]])); byKey.set(`${div}|${season}|${r.HomeTeam}|${r.AwayTeam}`, r); }
}
const get = (r, cols) => { const v = cols.map(k => num(r[k])); return v.every(x => x > 1) ? v : null; };
const fair = p => { if (!p) return null; const i = p.map(x => 1 / x), s = i.reduce((a, b) => a + b, 0); return i.map(x => x / s); };
const rows = [];
for (const m of recs) {
  const r = byKey.get(`${m.div}|${m.season}|${m.home}|${m.away}`); if (!r) continue;
  const pf = fair(get(r, ['PSH', 'PSD', 'PSA'])), pc = fair(get(r, ['PSCH', 'PSCD', 'PSCA'])); if (!pf || !pc) continue;
  rows.push({ m, r, model: [m.base.h, m.base.d, m.base.a], pf, pc, y: m.hg > m.ag ? 0 : m.hg === m.ag ? 1 : 2,
    mo: [m.base.o25, 1 - m.base.o25], of: fair(get(r, ['P>2.5', 'P<2.5'])), oc: fair(get(r, ['PC>2.5', 'PC<2.5'])), yo: m.hg + m.ag > 2.5 ? 0 : 1 });
}
const pool = (a, b, w) => { const x = a.map((p, i) => Math.pow(Math.max(p, 1e-9), w) * Math.pow(b[i], 1 - w)); const s = x.reduce((u, v) => u + v, 0); return x.map(v => v / s); };
const ll = (rs, f, y = 'y') => rs.reduce((s, r) => s - Math.log(f(r)[r[y]]), 0) / rs.length;
const valid = rows.filter(r => r.m.season < '2526'), test = rows.filter(r => r.m.season >= '2526');
let best = { w: 0, l: Infinity };
for (let w = 0; w <= 1.0001; w += 0.02) { const l = ll(valid, r => pool(r.model, r.pf, w)); if (l < best.l) best = { w: +w.toFixed(2), l }; }
const ow = (() => { let b = { w: 0, l: Infinity }; const v = valid.filter(r => r.of); for (let w = 0; w <= 1.0001; w += 0.02) { const l = ll(v, r => pool(r.mo, r.of, w), 'yo'); if (l < b.l) b = { w: +w.toFixed(2), l }; } return b.w; })();
const stats = a => { const n = a.length; if (n < 2) return { n }; const m = a.reduce((x, y) => x + y, 0) / n, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (n - 1)); return { n, mean: +m.toFixed(4), t: +(m / (sd / Math.sqrt(n))).toFixed(2) }; };
const report = { generatedAt: new Date().toISOString(), validation: valid.length, test: test.length, weight1x2: best.w, weightOU: ow, logloss: {}, bets: {} };
for (const [name, rs] of [['validation', valid], ['test', test]]) report.logloss[name] = {
  model: +ll(rs, r => r.model).toFixed(4), pinnacleFriday: +ll(rs, r => r.pf).toFixed(4), hybrid: +ll(rs, r => pool(r.model, r.pf, best.w)).toFixed(4), pinnacleClose: +ll(rs, r => r.pc).toFixed(4) };
// Paired t of hybrid v Pinnacle Friday on test (positive = hybrid better).
if (best.w > 0) report.logloss.testHybridVsFridayT = stats(test.map(r => Math.log(pool(r.model, r.pf, best.w)[r.y]) - Math.log(r.pf[r.y]))).t;
function bets(rs, priceCols, refCols, th, which) {
  const out = [];
  for (const x of rs) {
    const o = get(x.r, priceCols), pin = get(x.r, refCols); if (!o || !pin) continue;
    const p = which === 'ou' ? pool(x.mo, x.of, ow) : pool(x.model, x.pf, best.w);
    const close = which === 'ou' ? x.oc : x.pc, y = which === 'ou' ? x.yo : x.y;
    for (let k = 0; k < o.length; k++) {
      if (o[k] > pin[k] * 1.25 || p[k] * o[k] - 1 < th) continue;
      out.push({ pnl: y === k ? o[k] - 1 : -1, clv: close ? close[k] - 1 / o[k] : null });
    }
  }
  return { profit: stats(out.map(b => b.pnl)), clv: stats(out.filter(b => b.clv != null).map(b => b.clv)) };
}
for (const [name, rs] of [['validation', valid], ['test', test]]) report.bets[name] = {
  'hybrid, B365 Fri +2%': bets(rs, ['B365H', 'B365D', 'B365A'], ['PSH', 'PSD', 'PSA'], 0.02),
  'hybrid, best Fri +2%': bets(rs, ['MaxH', 'MaxD', 'MaxA'], ['PSH', 'PSD', 'PSA'], 0.02),
  'hybrid O/U, best Fri +2%': bets(rs.filter(r => r.of), ['Max>2.5', 'Max<2.5'], ['P>2.5', 'P<2.5'], 0.02, 'ou'),
  'market only (w=0), best Fri +2%': (() => { const w = best.w; best.w = 0; const b = bets(rs, ['MaxH', 'MaxD', 'MaxA'], ['PSH', 'PSD', 'PSA'], 0.02); best.w = w; return b; })(),
};
writeFileSync(path.join(root, 'data/model/edge-lab-model.json'), JSON.stringify(report, null, 1) + '\n');
console.log(JSON.stringify(report, null, 1));
