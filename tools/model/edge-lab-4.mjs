#!/usr/bin/env node
// Edge lab, batch 4 (pre-registered 15 Dec 2026 03:30 UTC, before any of it was run).
// Development 2021/22-2023/24, holdout 2024/25 onwards (printed only with --holdout).
// De-margining: power method (best calibrated in batch 3).
//
// 1. Totals and Asian handicap consensus. Bet365 is the only UK book in these
//    columns for every season. Bet when Bet365's Friday price is 2%+ above the
//    margin-free market average (Friday); CLV against the margin-free closing
//    average (AH only when the closing line equals the Friday line).
// 2. Lag: the market average shortened 5%+ on a 1X2 selection between Friday and
//    kick-off, yet Bet365's closing price is still above the closing average's
//    fair price: bet Bet365 at the close.
// 3. Player props, fouls committed only (the one market with positive value at 5%,
//    42 bets): logged Unibet prices on confirmed lineups, starters only, last price
//    before kick-off, value at 5%. 2026/27 only, so split by date: development
//    before 20 Nov 2026, holdout from 20 Nov. Whatever the result it is NOT declared
//    an edge: the rule is tracked forward in grade-props ("fcStarters") and judged
//    only on bets logged after 15 Dec 2026.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLineups } from './lineups.mjs';
import { norm } from './cross.mjs';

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
const bisect = (f, lo, hi) => { for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; (f(m) > 0) ? (lo = m) : (hi = m); } return (lo + hi) / 2; };
const power = o => { if (!o) return null; const q = o.map(x => 1 / x); const k = bisect(k => q.reduce((a, b) => a + b ** k, 0) - 1, 1, 3); return q.map(x => x ** k); };
const res3 = r => (r.hg > r.ag ? 0 : r.hg === r.ag ? 1 : 2);
function ahHome(r, h) {
  const one = line => { const d = r.hg - r.ag + line; return d > 0 ? 1 : d < 0 ? -1 : 0; };
  return Math.abs((h * 4) % 2) === 1 ? [one(h - 0.25), one(h + 0.25)] : [one(h)];
}
const ahProfit = (res, o) => res.reduce((s, x) => s + (x > 0 ? o - 1 : x < 0 ? -1 : 0), 0) / res.length;

const S = {};
S['1a O/U 2.5: B365 Fri > avg fair +2%'] = r => {
  const o = get(r, ['B365>2.5', 'B365<2.5']), avg = get(r, ['Avg>2.5', 'Avg<2.5']); if (!o || !avg) return [];
  const p = power(avg), pc = power(get(r, ['AvgC>2.5', 'AvgC<2.5'])), y = r.hg + r.ag > 2.5 ? 0 : 1, out = [];
  for (let k = 0; k < 2; k++) if (o[k] <= avg[k] * 1.25 && p[k] * o[k] - 1 >= 0.02) out.push({ pnl: y === k ? o[k] - 1 : -1, clv: pc ? pc[k] - 1 / o[k] : null });
  return out;
};
S['1b Asian handicap: B365 Fri > avg fair +2%'] = r => {
  const h = num(r.AHh), o = get(r, ['B365AHH', 'B365AHA']), avg = get(r, ['AvgAHH', 'AvgAHA']); if (h == null || !o || !avg) return [];
  const p = power(avg), same = num(r.AHCh) === h, pc = same ? power(get(r, ['AvgCAHH', 'AvgCAHA'])) : null;
  const resH = ahHome(r, h), resA = resH.map(x => -x), out = [];
  for (let k = 0; k < 2; k++) if (o[k] <= avg[k] * 1.25 && p[k] * o[k] - 1 >= 0.02) out.push({ pnl: ahProfit(k ? resA : resH, o[k]), clv: pc ? pc[k] - 1 / o[k] : null });
  return out;
};
S['2 lag: avg shortened 5%+, B365 close > avg close fair'] = r => {
  const a = get(r, ['AvgH', 'AvgD', 'AvgA']), ac = get(r, ['AvgCH', 'AvgCD', 'AvgCA']), b = get(r, ['B365CH', 'B365CD', 'B365CA']); if (!a || !ac || !b) return [];
  const pc = power(ac), out = [];
  for (let k = 0; k < 3; k++) if (ac[k] <= a[k] * 0.95 && b[k] * pc[k] > 1 && b[k] <= ac[k] * 1.25) out.push({ pnl: res3(r) === k ? b[k] - 1 : -1, clv: null });
  return out;
};

const stats = a => { const n = a.length; if (n < 2) return { n }; const m = a.reduce((x, y) => x + y, 0) / n, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (n - 1)); return { n, mean: +m.toFixed(4), t: +(m / (sd / Math.sqrt(n))).toFixed(2) }; };
const parts = SHOW ? ['dev', 'holdout'] : ['dev'];
const out = { generatedAt: new Date().toISOString(), note: 'batch 4; Bonferroni over 38 + 4 = 42 strategies, bar t > 3.0', strategies: {}, foulsProps: {} };
for (const [name, f] of Object.entries(S)) {
  out.strategies[name] = {};
  for (const part of parts) {
    const b = rows.filter(r => (part === 'dev') === (r.season < HOLD)).flatMap(f);
    out.strategies[name][part] = { profit: stats(b.map(x => x.pnl)), clv: stats(b.filter(x => x.clv != null).map(x => x.clv)) };
  }
}

// 3. Fouls-committed props (same matching as tools/grade-props.mjs).
{
  const latest = new Map();
  for (const line of readFileSync(path.join(root, 'data/props/log.jsonl'), 'utf8').split('\n').filter(Boolean)) {
    const e = JSON.parse(line); if (Date.parse(e.at) < Date.parse(e.kickoff)) latest.set(e.id, e);
  }
  const games = loadLineups(raw).filter(g => g.home && g.away);
  const words = s => new Set(norm(s).split(/[^a-z0-9]+/).filter(w => w.length > 2 && !['fc', 'afc', 'city', 'united', 'town', 'the'].includes(w)));
  const overlap = (a, b) => { const B = words(b); return [...words(a)].some(w => B.has(w)); };
  const bets = { dev: [], holdout: [] };
  for (const e of latest.values()) {
    if (e.lineups !== 'confirmed') continue;
    const t = Date.parse(e.kickoff);
    const g = games.find(x => Math.abs(x.t - t) < 6 * 3600e3 && overlap(x.homeName, e.home) && overlap(x.awayName, e.away)); if (!g) continue;
    const players = [...g.home.players, ...g.away.players];
    for (const r of e.rows) {
      if (r.mk !== 'fc' || r.prob * r.odds - 1 < 0.05) continue;
      const n = norm(r.name);
      const p = players.find(x => norm(x.name) === n) || players.find(x => norm(x.name).split(' ').pop() === n.split(' ').pop() && norm(x.name)[0] === n[0]);
      if (!p || !p.start) continue;
      const won = (p.fc || 0) >= r.k;
      bets[t < Date.parse('2026-11-20') ? 'dev' : 'holdout'].push({ pnl: won ? r.odds - 1 : -1, odds: r.odds, prob: r.prob });
    }
  }
  for (const part of parts) out.foulsProps[part] = { profit: stats(bets[part].map(b => b.pnl)), avgOdds: bets[part].length ? +(bets[part].reduce((s, b) => s + b.odds, 0) / bets[part].length).toFixed(2) : null };
  out.foulsProps.forwardRule = 'fouls committed, confirmed starters, model edge >= 5% at the last Unibet price before kick-off; tracked in data/props/graded.json summary.fcStarters; judged only on bets logged after 2026-12-15, at t > 2 after 200+ bets';
}
if (SHOW) writeFileSync(path.join(root, 'data/model/edge-lab-4.json'), JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify({ strategies: out.strategies, foulsProps: out.foulsProps }, null, 1));
