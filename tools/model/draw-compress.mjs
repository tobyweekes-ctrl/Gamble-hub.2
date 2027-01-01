// Research 1 (pre-registered in LEDGER.md, 1 Jan 2027): draw compression.
//   d' = (1 - s) * d + s * D_league, home/away rescaled in proportion.
//
//   node tools/model/draw-compress.mjs fit      fit s on the walk-forward backtest
//        (2023/24 to 31 Dec 2026), plus the descriptive retrospective check; writes
//        data/model/draw-compress.json. Run once; s is then frozen.
//   node tools/model/draw-compress.mjs forward  score the live ledger from 1 Jan 2027
//        with and without compression against the frozen s (the adoption test).

import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const OUT = path.join(root, 'data/model/draw-compress.json');
const FORWARD_FROM = '2027-01-01';
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

export function compress(p, s, D) {
  const d = (1 - s) * p[1] + s * D;
  const rest = p[0] + p[2];
  return rest > 0 ? [p[0] / rest * (1 - d), d, p[2] / rest * (1 - d)] : [(1 - d) / 2, d, (1 - d) / 2];
}

async function fit() {
  const { loadMatches, DIV_LEAGUE } = await import('./data.mjs');
  const { weeks, rateComponent, eloComponent, rhoBySeason, outcome } = await import('./walkforward.mjs');
  const { scoreGrid, marketsFromGrid } = await import('./models.mjs');
  const { calibrate1x2, fitCalibration } = await import('./calibration.mjs');
  const { pool3 } = await import('./ensemble.mjs');
  const cfg = JSON.parse(readFileSync(path.join(here, 'config.json'), 'utf8'));
  const cutoff = Date.UTC(2027, 0, 1);
  const matches = loadMatches(path.join(root, 'data/raw')).filter(m => m.date < cutoff);
  const wks = weeks(matches, '2324');
  const G = rateComponent(matches, wks, { ...cfg.goals, hKey: 'hg', aKey: 'ag' });
  const S = rateComponent(matches, wks, { ...cfg.shots, hKey: 'qh', aKey: 'qa', toGoals: true });
  const E = eloComponent(matches, wks, cfg.elo);
  const rhos = rhoBySeason(matches, G, ['2324', '2425', '2526', '2627']);
  const recs = [];
  for (const { matches: wk } of wks) for (const m of wk) {
    if (!G.has(m) || !S.has(m) || !E.has(m)) continue;
    const g = G.get(m), sh = S.get(m), rho = rhos[`${m.group}|${m.season}`];
    const base = pool3(marketsFromGrid(scoreGrid(g.lh, g.la, rho)), marketsFromGrid(scoreGrid(sh.lh, sh.la, rho)), E.get(m), cfg);
    recs.push({ m, o: outcome(m), lg: DIV_LEAGUE[m.div] || m.div, base });
  }
  const ll = (rs, f) => mean(rs.map(r => -Math.log(Math.max(f(r)[r.o], 1e-12))));
  const calOn = rs => fitCalibration(rs.map(r => ({ p: { h: r.base[0], d: r.base[1], a: r.base[2], btts: 0.5, o25: 0.5 }, m: r.m }))).x12;
  const leagueD = rs => { const by = {}; for (const r of rs) (by[r.lg] ||= []).push(r.o === 1 ? 1 : 0); return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, mean(v)])); };
  const bestS = (rs, cal, D) => {
    let best = null;
    for (let s = 0; s <= 1.0001; s += 0.01) {
      const v = ll(rs, r => compress(calibrate1x2(r.base, cal), s, D[r.lg]));
      if (!best || v < best.ll) best = { s: +s.toFixed(2), ll: v };
    }
    return best.s;
  };
  // Retrospective (descriptive only).
  const val = recs.filter(r => r.m.season < '2526'), tst = recs.filter(r => r.m.season >= '2526');
  const calV = calOn(val), Dv = leagueD(val), sV = bestS(val, calV, Dv);
  const retro = {
    s: sV, n: tst.length,
    v0: +ll(tst, r => calibrate1x2(r.base, calV)).toFixed(4),
    compressed: +ll(tst, r => compress(calibrate1x2(r.base, calV), sV, Dv[r.lg])).toFixed(4),
  };
  // The frozen fit on everything to 31 Dec 2026.
  const calA = calOn(recs), Da = leagueD(recs), sA = bestS(recs, calA, Da);
  const out = {
    preregistered: 'LEDGER.md, Research 1 (1 Jan 2027)',
    fittedAt: new Date().toISOString(), fittedOn: `${recs.length} walk-forward predictions, 2023/24 to 31 Dec 2026`,
    s: sA, leagueDraw: Object.fromEntries(Object.entries(Da).map(([k, v]) => [k, +v.toFixed(4)])),
    retrospectiveDescriptiveOnly: retro,
    forwardFrom: FORWARD_FROM,
  };
  writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
}

function forward() {
  if (!existsSync(OUT)) throw new Error('Run "fit" first.');
  const F = JSON.parse(readFileSync(OUT, 'utf8'));
  const L = JSON.parse(readFileSync(path.join(root, 'data/ledger.json'), 'utf8'));
  const A = Array.isArray(L) ? L : (L.entries || Object.values(L).find(Array.isArray));
  const by = new Map();
  for (const e of A) {
    if (!e.result || !e.goalModel || e.kickoff < FORWARD_FROM) continue;
    const lg = e.league;
    if (!(lg in F.leagueDraw)) continue; // league-model games only
    const p = by.get(e.id);
    if (!p || p.loggedAt < e.loggedAt) by.set(e.id, e);
  }
  const rows = [...by.values()].map(e => {
    const g = e.goalModel, t = g.h + g.d + g.a;
    const p = [g.h / t, g.d / t, g.a / t];
    const o = e.result.home > e.result.away ? 0 : e.result.home === e.result.away ? 1 : 2;
    const q = compress(p, F.s, F.leagueDraw[e.league]);
    return { d: -Math.log(Math.max(q[o], 1e-12)) + Math.log(Math.max(p[o], 1e-12)), l0: -Math.log(Math.max(p[o], 1e-12)) };
  });
  const n = rows.length;
  const res = { s: F.s, games: n, needed: 300 };
  if (n) {
    res.v0 = +mean(rows.map(r => r.l0)).toFixed(4);
    res.diff = +mean(rows.map(r => r.d)).toFixed(4);
    let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const ds = [];
    for (let b = 0; b < 2000; b++) { let s = 0; for (let i = 0; i < n; i++) s += rows[Math.floor(rnd() * n)].d; ds.push(s / n); }
    ds.sort((a, b) => a - b);
    res.ci95 = [+ds[50].toFixed(4), +ds[1949].toFixed(4)];
    res.verdict = n < 300 ? `Too early: ${n} of 300 games.`
      : res.ci95[1] < 0 ? 'Passes: adopt compression into the live model.'
      : n < 600 ? 'Interval includes zero: continue to 600 games.' : 'Interval includes zero at 600 games: drop.';
  } else res.verdict = 'No graded games from 1 Jan 2027 yet.';
  console.log(JSON.stringify(res));
  return res;
}

const cmd = process.argv[2];
if (cmd === 'fit') await fit();
else if (cmd === 'forward') forward();
else console.log('usage: node tools/model/draw-compress.mjs fit|forward');
