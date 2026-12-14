#!/usr/bin/env node
// Edge lab, batch 2 (pre-registered 14 Dec 2026, before any of it was run).
// Development 2021/22-2023/24, holdout 2024/25 onwards (printed only with --holdout).
//
// A. Consensus as the reference (works live, unlike Pinnacle): bet a UK bookmaker's
//    Friday price where it is 2%+ above the margin-free market average; CLV is
//    measured against the margin-free closing average.
// B. Recency bias, all at Bet365's closing price (bettable just before kick-off):
//    back teams after a 3+ goal defeat; fade (back the opponent of) teams after a
//    3+ goal win; back teams on a 3+ match losing run; fade teams on a 5+ match
//    winning run.
// C. Luck regression: over a team's last 6 league games, goal difference minus
//    shots-on-target difference x 0.3 (goals per shot on target). Back teams whose
//    luck is below -3 ("unlucky"), fade teams above +3.
// D. Promoted (new to the division) teams in the first six weeks: back them.
// E. Run-in: last 6 weeks of the season, back teams in the bottom three.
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
    const [d, m, y] = r.Date.split('/').map(Number);
    Object.assign(r, { div, season, hg: num(r.FTHG), ag: num(r.FTAG), hst: num(r.HST), ast: num(r.AST), t: Date.UTC(y < 100 ? 2000 + y : y, m - 1, d) });
    rows.push(r);
  }
}
rows.sort((a, b) => a.t - b.t);
const get = (r, cols) => { const v = cols.map(k => num(r[k])); return v.every(x => x > 1) ? v : null; };
const fair = p => { if (!p) return null; const i = p.map(x => 1 / x), s = i.reduce((a, b) => a + b, 0); return i.map(x => x / s); };
const res3 = r => (r.hg > r.ag ? 0 : r.hg === r.ag ? 1 : 2);

// Team histories (league games, in order), season start/end, division membership.
const hist = new Map(), feat = new Map();
const span = {}, members = {};
for (const r of rows) {
  const k = r.div + r.season; span[k] = span[k] || { a: r.t, b: r.t }; span[k].b = r.t;
  (members[k] = members[k] || new Set()).add(r.HomeTeam).add(r.AwayTeam);
}
const prevS = s => String(Number(s.slice(0, 2)) - 1).padStart(2, '0') + s.slice(0, 2);
const table = new Map(); // div+season -> Map team -> pts
for (const r of rows) {
  const f = {};
  for (const [side, team, gf, ga, sf, sa] of [['h', r.HomeTeam, r.hg, r.ag, r.hst, r.ast], ['a', r.AwayTeam, r.ag, r.hg, r.ast, r.hst]]) {
    const h = (hist.get(team) || []).filter(x => x.season === r.season);
    const last = h[h.length - 1];
    let lose = 0; for (let i = h.length - 1; i >= 0 && h[i].gf < h[i].ga; i--) lose++;
    let win = 0; for (let i = h.length - 1; i >= 0 && h[i].gf > h[i].ga; i--) win++;
    const l6 = h.slice(-6);
    const luck = l6.length === 6 && l6.every(x => x.sf != null) ? l6.reduce((s, x) => s + (x.gf - x.ga) - 0.3 * (x.sf - x.sa), 0) : null;
    const prev = members[r.div + prevS(r.season)];
    const tb = table.get(r.div + r.season) || new Map();
    const ranked = [...tb.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]);
    f[side] = { bigLoss: last && last.ga - last.gf >= 3, bigWin: last && last.gf - last.ga >= 3, lose, win, luck,
      promoted: !!prev && !prev.has(team) && r.t - span[r.div + r.season].a < 42 * 864e5,
      bottom3: ranked.length >= 16 && ranked.slice(-3).includes(team) && span[r.div + r.season].b - r.t < 42 * 864e5 && r.season !== '2627' };
    hist.set(team, [...(hist.get(team) || []), { season: r.season, gf, ga, sf, sa }]);
  }
  const tb = table.get(r.div + r.season) || new Map(); table.set(r.div + r.season, tb);
  tb.set(r.HomeTeam, (tb.get(r.HomeTeam) || 0) + (r.hg > r.ag ? 3 : r.hg === r.ag ? 1 : 0));
  tb.set(r.AwayTeam, (tb.get(r.AwayTeam) || 0) + (r.ag > r.hg ? 3 : r.hg === r.ag ? 1 : 0));
  feat.set(r, f);
}

const S = {};
const bet = (r, k, o, clvP) => { const won = res3(r) === k; return { pnl: won ? o - 1 : -1, clv: clvP ? clvP[k] - 1 / o : null }; };
const UK = ['B365', 'BW', 'WH', 'VC', 'BV', 'BFD', 'PP', 'SKB'];
function consensus(books, th) {
  return r => {
    const avg = get(r, ['AvgH', 'AvgD', 'AvgA']), p = fair(avg), pc = fair(get(r, ['AvgCH', 'AvgCD', 'AvgCA'])); if (!p) return [];
    const out = [];
    for (let k = 0; k < 3; k++) {
      const o = Math.max(...books.map(b => num(r[b + 'HDA'[k]]) || 0)); if (o <= 1 || o > avg[k] * 1.25) continue;
      if (p[k] * o - 1 >= th) out.push(bet(r, k, o, pc));
    }
    return out;
  };
}
S['A1 B365 Fri > market average fair +2%'] = consensus(['B365'], 0.02);
S['A2 best UK book Fri > market average fair +2%'] = consensus(UK, 0.02);
S['A3 best UK book Fri > market average fair +4%'] = consensus(UK, 0.04);
const pick = cond => r => { const o = get(r, ['B365CH', 'B365CD', 'B365CA']); if (!o) return []; const f = feat.get(r), out = [];
  if (cond(f.h)) out.push(bet(r, 0, o[0])); if (cond(f.a)) out.push(bet(r, 2, o[2])); return out; };
const fade = cond => r => { const o = get(r, ['B365CH', 'B365CD', 'B365CA']); if (!o) return []; const f = feat.get(r), out = [];
  if (cond(f.h) && !cond(f.a)) out.push(bet(r, 2, o[2])); if (cond(f.a) && !cond(f.h)) out.push(bet(r, 0, o[0])); return out; };
S['B1 back after 3+ goal defeat'] = pick(f => f.bigLoss);
S['B2 fade after 3+ goal win'] = fade(f => f.bigWin);
S['B3 back on 3+ losing run'] = pick(f => f.lose >= 3);
S['B4 fade on 5+ winning run'] = fade(f => f.win >= 5);
S['C1 back unlucky (luck < -3)'] = pick(f => f.luck != null && f.luck < -3);
S['C2 fade lucky (luck > +3)'] = fade(f => f.luck != null && f.luck > 3);
S['D1 back promoted teams, first 6 weeks'] = pick(f => f.promoted);
S['E1 back bottom three, last 6 weeks'] = pick(f => f.bottom3);
// F. Added after seeing development only (so judged on the holdout alone, Bonferroni
//    over these 4): the reverse of the four strongest development losers.
S['F1 back opponents after 3+ goal defeat'] = fade(f => f.bigLoss);
S['F2 back opponents of teams on 3+ losing run'] = fade(f => f.lose >= 3);
S['F3 back opponents of promoted teams, first 6 weeks'] = fade(f => f.promoted);
S['F4 back opponents of unlucky teams'] = fade(f => f.luck != null && f.luck < -3);

const stats = a => { const n = a.length; if (n < 2) return { n }; const m = a.reduce((x, y) => x + y, 0) / n, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (n - 1)); return { n, mean: +m.toFixed(4), t: +(m / (sd / Math.sqrt(n))).toFixed(2) }; };
const out = { generatedAt: new Date().toISOString(), note: 'batch 2, pre-registered; Bonferroni over 21 + 11 = 32 strategies, bar t > 2.95', results: {} };
for (const [name, f] of Object.entries(S)) {
  const res = {};
  for (const part of ['dev', 'holdout']) {
    const b = rows.filter(r => (part === 'dev') === (r.season < HOLD)).flatMap(f);
    res[part] = { profit: stats(b.map(x => x.pnl)), clv: stats(b.filter(x => x.clv != null).map(x => x.clv)) };
  }
  out.results[name] = SHOW ? res : { dev: res.dev };
  const d = res.dev, h = res.holdout;
  console.log(name.padEnd(46), 'dev', d.profit.n, d.profit.mean, 't', d.profit.t, d.clv.n > 1 ? `clv ${d.clv.mean} t ${d.clv.t}` : '', SHOW ? `| hold ${h.profit.n} ${h.profit.mean} t ${h.profit.t} ${h.clv.n > 1 ? `clv ${h.clv.mean} t ${h.clv.t}` : ''}` : '');
}
if (SHOW) writeFileSync(path.join(root, 'data/model/edge-lab-2.json'), JSON.stringify(out, null, 1) + '\n');
