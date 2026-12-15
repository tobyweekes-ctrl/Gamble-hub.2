#!/usr/bin/env node
// Edge lab, batch 3 (pre-registered 15 Dec 2026 01:30 UTC, before any of it was run).
// Development 2021/22-2023/24, holdout 2024/25 onwards (printed only with --holdout).
//
// Batch 2's consensus strategy (best UK book's Friday price 2%+ above the
// margin-free market average) beat the closing average but lost money on the
// holdout. Suspect: proportional de-margining gives longshots too much probability,
// so "value" on longshots, and CLV measured the same way, are flattered.
//
// 1. Redo the strategy with three de-margining methods, used both for the Friday
//    reference and for the closing-average CLV: proportional, power, Shin.
// 2. Each also restricted to prices under 3.0 (6 strategies in all).
// 3. Validity of the benchmark: is the margin-free closing average calibrated?
//    For each method, by odds band, average (outcome - closing fair probability)
//    over every 1X2 selection. A method whose bands sit near 0 is a fair benchmark;
//    expected profit of a bet is then (closing fair prob x odds - 1).
//    Then, pooled over the strategy bets: expected profit from the close v realised
//    profit, and realised profit by CLV quartile (does CLV predict profit?).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const raw = path.join(root, 'data/raw');
const SHOW = process.argv.includes('--holdout');
const HOLD = '2425';
const num = v => (v === undefined || v === '' ? null : Number(v));
const rows = [];
for (const f of readdirSync(raw).filter(f => /^[A-Z]\d-\d{4}\.csv$/.test(f)).sort()) {
  const [div, season] = f.replace('.csv', '').split('-');
  const lines = readFileSync(path.join(raw, f), 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
  const head = lines[0].split(',');
  for (const l of lines.slice(1)) {
    const c = l.split(','); const r = Object.fromEntries(head.map((h, i) => [h, c[i]]));
    if (r.FTHG === undefined || r.FTHG === '') continue;
    Object.assign(r, { div, season, hg: num(r.FTHG), ag: num(r.FTAG) });
    rows.push(r);
  }
}
const get = (r, cols) => { const v = cols.map(k => num(r[k])); return v.every(x => x > 1) ? v : null; };
const res3 = r => (r.hg > r.ag ? 0 : r.hg === r.ag ? 1 : 2);
const bisect = (f, lo, hi) => { for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; (f(m) > 0) ? (lo = m) : (hi = m); } return (lo + hi) / 2; };
const METHODS = {
  proportional: o => { const q = o.map(x => 1 / x), s = q.reduce((a, b) => a + b, 0); return q.map(x => x / s); },
  power: o => { const q = o.map(x => 1 / x); const k = bisect(k => q.reduce((a, b) => a + b ** k, 0) - 1, 1, 3); return q.map(x => x ** k); },
  shin: o => {
    const q = o.map(x => 1 / x), S = q.reduce((a, b) => a + b, 0);
    const p = z => q.map(x => (Math.sqrt(z * z + 4 * (1 - z) * x * x / S) - z) / (2 * (1 - z)));
    const z = bisect(z => p(z).reduce((a, b) => a + b, 0) - 1, 0, 0.4);
    return p(z);
  },
};
const UK = ['B365', 'BW', 'WH', 'VC', 'BV', 'BFD', 'PP', 'SKB'];
const S = {};
for (const [mname, fair] of Object.entries(METHODS)) for (const cap of [Infinity, 3]) {
  S[`best UK Fri > avg fair +2%, ${mname}${cap < 99 ? ', odds < 3' : ''}`] = r => {
    const avg = get(r, ['AvgH', 'AvgD', 'AvgA']), avgc = get(r, ['AvgCH', 'AvgCD', 'AvgCA']); if (!avg) return [];
    const p = fair(avg), pc = avgc ? fair(avgc) : null, out = [];
    for (let k = 0; k < 3; k++) {
      const o = Math.max(...UK.map(b => num(r[b + 'HDA'[k]]) || 0)); if (o <= 1 || o > avg[k] * 1.25 || o >= cap) continue;
      if (p[k] * o - 1 < 0.02) continue;
      const won = res3(r) === k;
      out.push({ o, pnl: won ? o - 1 : -1, clv: pc ? pc[k] - 1 / o : null, exp: pc ? pc[k] * o - 1 : null });
    }
    return out;
  };
}
const stats = a => { const n = a.length; if (n < 2) return { n }; const m = a.reduce((x, y) => x + y, 0) / n, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (n - 1)); return { n, mean: +m.toFixed(4), t: +(m / (sd / Math.sqrt(n))).toFixed(2) }; };
const out = { generatedAt: new Date().toISOString(), note: 'batch 3; Bonferroni over 32 + 6 = 38 strategies, bar t > 3.0', strategies: {}, calibration: {}, clvCheck: {} };
const parts = SHOW ? ['dev', 'holdout'] : ['dev'];
const inPart = (r, part) => (part === 'dev') === (r.season < HOLD);
// 3a. Calibration of the margin-free closing average, per method and odds band.
const BANDS = [[1, 1.5], [1.5, 2], [2, 3], [3, 4.5], [4.5, 7], [7, 1e9]];
for (const part of parts) {
  out.calibration[part] = {};
  for (const [mname, fair] of Object.entries(METHODS)) {
    const acc = BANDS.map(() => []);
    for (const r of rows) { if (!inPart(r, part)) continue; const c = get(r, ['AvgCH', 'AvgCD', 'AvgCA']); if (!c) continue; const p = fair(c), y = res3(r);
      for (let k = 0; k < 3; k++) { const b = BANDS.findIndex(([lo, hi]) => c[k] >= lo && c[k] < hi); acc[b].push((y === k ? 1 : 0) - p[k]); } }
    out.calibration[part][mname] = Object.fromEntries(BANDS.map(([lo, hi], i) => [`${lo}-${hi > 99 ? '+' : hi}`, stats(acc[i])]));
  }
}
// Strategies, and 3b. pooled CLV check.
for (const part of parts) {
  const pooled = [];
  for (const [name, f] of Object.entries(S)) {
    const b = rows.filter(r => inPart(r, part)).flatMap(f);
    out.strategies[name] = out.strategies[name] || {};
    out.strategies[name][part] = { profit: stats(b.map(x => x.pnl)), clv: stats(b.filter(x => x.clv != null).map(x => x.clv)), expectedFromClose: stats(b.filter(x => x.exp != null).map(x => x.exp)) };
    if (/proportional$/.test(name)) pooled.push(...b.filter(x => x.clv != null));
  }
  pooled.sort((a, b) => a.clv - b.clv);
  const q = 4, n = pooled.length;
  out.clvCheck[part] = { bets: n, byClvQuartile: Array.from({ length: q }, (_, i) => { const s = pooled.slice(Math.floor(i * n / q), Math.floor((i + 1) * n / q)); return { clvFrom: +s[0].clv.toFixed(4), clvTo: +s[s.length - 1].clv.toFixed(4), profit: stats(s.map(x => x.pnl)), expected: stats(s.map(x => x.exp)) }; }) };
}
if (SHOW) writeFileSync(path.join(root, 'data/model/edge-lab-3.json'), JSON.stringify(out, null, 1) + '\n');
for (const [name, v] of Object.entries(out.strategies)) console.log(name.padEnd(55), parts.map(p => `${p} n ${v[p].profit.n} roi ${v[p].profit.mean} t ${v[p].profit.t} | clv ${v[p].clv.mean} t ${v[p].clv.t} | exp ${v[p].expectedFromClose.mean}`).join('  ||  '));
for (const p of parts) { console.log('calibration', p); for (const [m, b] of Object.entries(out.calibration[p])) console.log(' ', m.padEnd(13), Object.entries(b).map(([k, s]) => `${k}: ${(s.mean * 100).toFixed(2)} (t ${s.t})`).join('  ')); }
for (const p of parts) { console.log('CLV quartiles', p); for (const x of out.clvCheck[p].byClvQuartile) console.log(`  clv ${x.clvFrom}..${x.clvTo}: profit ${x.profit.mean} (t ${x.profit.t}, n ${x.profit.n}), expected ${x.expected.mean}`); }
