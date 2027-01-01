# Results ledger

The running record of how the predictions have done. Only graded games count. Figures before 21 Oct 2026 come from the owner's earlier records in the Betting Analysis project and were not recomputed here.

## Record to 20 Oct 2026 (55 games graded)

- **Market favourite:** won 39 of 55 (71%).
- **Market 1X2 Brier:** 0.420. A know-nothing forecast scores 0.667; lower is better.
- **Model v2 (goal rates only):** lost clearly to the market, Brier 0.568 against 0.407 on the same 10 weekend games.
- **Model v3 (70% market-implied, 30% goal rates):** 0.447 in a back-test, which is not a forward test. Only 2 forward v3 predictions so far.
- The model has not beaten the market anywhere.
- The Champions League nights on 14 and 20 Oct averaged 4.8 goals per game. Not a trend.

## Bets (as reported by the owner)

- **Wed 14 Oct, 5-fold:** cashed out for £15 profit. The Over 2.5 leg then lost.
- **Thu 15 Oct, 6-fold at 20.52:** won, £140.
- **19-21 Oct, 7-fold suggested by Claude:** lost on Fenerbahçe and Porto.

## Wed 21 Oct, Champions League matchday 3 (graded 21 Oct)

Scores agree on two sources: BBC Sport scores page and UEFA match data.

| id | Fixture | Score | Market H/D/A | Favourite won? |
|---|---|---|---|---|
| uc10 | Como 1907 v Manchester United | 4-1 | 43/25/32 | yes |
| uc11 | Lille v Galatasaray | 2-4 | 43/26/31 | no |
| uc12 | Aston Villa v Viking | 3-1 | 78/14/8 | yes |
| uc13 | Bayern Munich v Arsenal | 2-2 | 45/25/30 | no (draw) |
| uc14 | Club Brugge v Racing Lens | 3-0 | 49/23/28 | yes |
| uc15 | Inter Milan v Shakhtar Donetsk | 1-0 | 79/14/7 | yes |
| uc16 | Real Madrid v RB Leipzig | 4-1 | 78/13/9 | yes |
| uc17 | Real Betis v Feyenoord | 1-0 | 60/21/19 | yes |
| uc18 | Sporting CP v LASK | 2-3 | 79/14/7 | no |

- **Market:** favourite won 6 of 9. 3-way Brier 0.492 on these 9 games. BTTS calls 6 of 9, Over 2.5 calls 7 of 9.
- **Model:** only 2 entries (uc10, uc13), both using the unverified team-profile estimates. Brier 0.693 against the market's 0.672 on the same two games, so the model lost narrowly. Two games mean nothing either way.
- **Goals:** 3.8 per game on the night.

## Record to 21 Oct 2026 (64 games graded)

- **Market favourite:** won 45 of 64 (70%).
- **Market 1X2 Brier:** about 0.430. This combines 0.420 on the first 55 games with 0.492 on these 9.
- The model has still not beaten the market anywhere. Forward v3 sample: 4 games.

## Model change, 22 Oct 2026

From the 2026-10-21-weekly round, "model" means the independent model v4 (`tools/model/`), which is built without bookmaker prices. Before that it meant ensemble v3, the 70/30 market blend. Log entries carry the model version, so the two are never mixed.

Backtest of v4 on seasons it never saw (2025/26 and 2026/27 to date, 2,313 matches; see `data/model/backtest.json`):

| | Brier (3-way) | Log-loss |
|---|---|---|
| Our model | 0.6073 | 1.014 |
| Bet365 pre-match | 0.5978 | 1.000 |
| Closing prices | 0.5974 | 0.998 |

- **Value bets:** flat stakes on every 1X2 edge above 5% placed 1,138 bets and returned -17.0% per unit (95% range -26% to -7%). The price shortened after the bet 46% of the time. Over 2.5 edges also lost.
- **Verdict:** the model is calibrated, but it is less accurate than the bookmaker. Its disagreements have not been bargains so far.

## Model update v4.1, 22 Oct 2026

**Changes:**
- Earlier seasons count for less (a squad-change discount).
- Elo regresses between seasons.
- The shots model uses 2026/27 xG.

**Test seasons:** Brier 0.6070, log-loss 1.0136 (v4: 0.6073 / 1.014). Bet365: 0.5978 / 0.9997.

**Value bets:** 1X2 edges above 5% still lost money, returning -18.9% per unit (95% range -29% to -9%).

**Lineups:** measured from 6,700 ESPN XIs, and not applied because they did not improve the test seasons (log-loss 1.0169 with them against 1.0152 without). Confirmed lineups are shown on the site from the lineup-time runs.

Log entries from this round are under `independent-v4.1-2026-10-22`.

## Thu 22 Oct 2026: Europa League and Conference League (cross-league model)

35 games graded; Kairat v Panathinaikos was already in play when the model went up and has no prediction. Predictions are the site version of 17:34 UK, before every kick-off (added to `data/ledger.json` with `tools/ledger-from-history.mjs`). Scores from match.uefa.com and ESPN, which agreed on all 35.

| Market | Our model | Know-nothing guess | Bet365, 10 priced games |
|---|---|---|---|
| Win/draw/loss | favourite won 16/35; Brier 0.620, log-loss 1.024 | 0.667 / 1.099 | Bet365 favourite 6/10 (ours 5/10); Brier 0.53 v ours 0.58 |
| BTTS | 18/35 calls right; log-loss 0.704 | 0.693 | level on log-loss (0.711) |
| Over 2.5 | 21/35 calls right; log-loss 0.676 | 0.693 | Bet365 better (0.543 v 0.586) |

Read: better than guessing on the result and Over 2.5, no better on BTTS (as the backtest said), and behind Bet365 on the few games with prices. One night is far too small to judge.

## Player model by position (test seasons 2025/26-2026/27, 46,000 player-matches)

Checked because most player-prop "value" flags against Unibet were 1+ shots on target for midfielders and full-backs. The model is calibrated within each position group, so those flags are not a position bias:

| Market | Defenders: predicted / actual | Midfielders | Forwards |
|---|---|---|---|
| 1+ shots on target | 13.6% / 13.9% | 28.6% / 29.3% | 49.2% / 49.8% |
| 2+ shots | 11.6% / 12.0% | 29.8% / 31.3% | 52.2% / 54.5% |
| 1+ fouls committed | 57.5% / 57.4% | 62.2% / 60.7% | 63.0% / 61.2% |
| Booked | 15.2% / 16.8% | 14.4% / 15.2% | 9.7% / 10.1% |

Unibet's player prices imply far higher chances on average (booked about 27%, 1+ fouls about 80%), so most of the gap is bookmaker margin. Whether the few flagged prices are real value is being tested: every price is logged (`data/props/log.jsonl`) and graded (`data/props/graded.json`).

## Model v4.2 (23 Oct 2026, overnight refinement)

Everything below was chosen on the validation seasons (2023/24, 2024/25) and only then scored on the test seasons (2025/26, 2026/27 to date). A change is kept only if validation chose it.

**Kept**
- **Log pooling of the three components** (weighted geometric mean, then calibrated) in place of a weighted average. Two-fold CV on validation: 0.9910 v 0.9912. Weights goals 0.55, shots 0.55, Elo 0. Test seasons, 2,313 matches: log-loss 1.0128 (v4.1: 1.0136), Brier 0.6065 (0.6070). Bet365: 0.9997 / 0.5978. Still behind the bookmaker; value bets on 1X2 edges above 5% still lose (-16.3% per unit, 1,121 bets).
- **Cross-league (European) model:** slower time decay and no extra between-season discount (xi 0.001, season discount 1; was 0.0015 and 0.7). Validation 0.9169 (0.9194); test 0.9484 (0.9519), against 1.0385 for base rates.

**Tried and not kept (no gain on validation)**
- Shrinkage of team ratings towards the league mean in the domestic model: flat across settings (validation 0.9956-0.9997); the leagues have enough data.
- Off-target shots in the shots model's chance-quality measure (SoT + w x off-target shots): worse at every weight (w 0.1: 0.9983 v 0.9982).
- A shots component for the European model from ESPN team stats (36,209 matches; 443 clubs linked between UEFA and ESPN). Shots alone were much weaker than goals (validation 0.96 v 0.917), so validation gave it zero weight: ESPN's stats are patchy for smaller leagues and qualifiers. Kept in the code for re-testing.
- Direct models for BTTS and Over 2.5 (logistic on expected goals and shots) instead of recalibrated Poisson: all within 0.0003 of each other. BTTS test log-loss: league base rate 0.6865, current 0.6858, best alternative 0.6855. BTTS is close to unpredictable beyond its base rate with this data.

- Player-quality lineups: each XI's share of the team's usual shots on target and assists (and, separately, share of regulars) as a multiplier on expected goals, on 5,719 matches with ESPN lineups. Validation improved slightly (0.9901 v 0.9927) but the test seasons got worse (1.0171 v 1.0145), the same pattern as the regulars-only test in v4, so lineups stay off the numbers.
- Referee effect on yellow cards (Premier League, where football-data records referees): a referee's past card rate did not predict cards beyond the two teams' own rates (Poisson log-loss, test: 2.0748 with the referee, 2.0737 without). Referees' raw rates (0.88-1.22 of average) mostly reflect which games they are given.

**Player model: longer, weighted history (kept).** Player rates now use the last 730 days, each match weighted 0.5^(age / 365 days), in place of a flat 365 days. Chosen on validation (also tried 545/270, 730 flat, 730/180). Test log-loss, 46,000 player-matches: 1+ fouls committed 0.6516 (was 0.6535), 1+ fouls won 0.6402 (0.6421), 1+ shots on target 0.5240 (0.5257), 2+ shots 0.4954 (0.4973), booked 0.4134 (0.4142); still calibrated by position. 48 of 3,144 current Unibet player prices show value by the model (53 before).

Pipeline check: the lineup-time update was run end to end from a fresh clone (fetch, results, lineups, prices, Unibet props, grading, build, verify) and passed. That run showed the scheduled updates fetched only 150 days of ESPN lineups while the player model rates players on 365 days; they now fetch 370 days.

Log entries from this version are under `independent-v4.2-2026-10-23`.

## Weekend 23-24 Oct 2026 (v4.2, 19 games, graded 24 Oct)

- **Win/draw/loss:** log-loss 1.035 v Bet365 1.029; Brier 0.623 v 0.619. Favourite won 9/19 (Bet365's 8/19).
- **Over 2.5 called right:** 10/19 (Bet365 8/19). **BTTS called right:** 11/19 (Bet365 13/19).
- **Value bets (edge 5%+ v Bet365):** 1X2 1 of 8 won, -4.40 units; goals/BTTS 5 of 10 won, +2.83 units. In the 2,300-game backtest, goals disagreements lost about 5%, so this is not evidence of an edge.
- **Lineups:** on the 16 games with confirmed sheets, applying the lineup adjustment would have been worse (log-loss 1.038 v 1.026 without). Lineups stay off the numbers.
- **Player props (Unibet, 1,708 prices, 18 games):**
  - The model expected 23.4% to land, and 25.2% did. Unibet's prices implied 37.5%.
  - Value picks (5%+): 30 bets, +1.27 units. By market: shots 5 of 10 won, +7.17; shots on target 5 of 20 won, -5.90 (about 6.5 expected).
  - Shots are under-predicted in every probability band (for example, 64% predicted, 78% landed). Shots on target, fouls and cards are calibrated. To be checked on past seasons before any change.
- **Grader fix:** unused substitutes are no longer graded as losses. Unibet voids those bets.
- **Source conflict:** ESPN records Mikel Merino (Arsenal v Everton) with 0 fouls, but the owner reports the bookmaker settled his 1+ foul as a winner. Bookmakers settle on Opta data, so some foul gradings may differ.

## Full weekend 23-26 Oct 2026 (v4.2, 32 games, graded 27 Oct)

- **Win/draw/loss:** log-loss 0.956 v Bet365 0.966; Brier 0.568 v 0.575. Favourite won 16/32 (Bet365's 15/32). Ahead of Bet365 this weekend. On 2,313 test games we are behind, so one weekend changes nothing.
- **Over 2.5 called right:** 17/32 (Bet365 15/32). **BTTS called right:** 16/32 (Bet365 19/32).
- **Value bets (edge 5%+ v Bet365):**
  - 1X2: 3 of 15 won, -5.57 units (-37%).
  - Goals/BTTS: 9 of 18 won, +5.43 units (+30%).
  - The backtest says both lose over time (1X2 -16%, goals about -5%). No change.
- **Lineups:** on 22 games with confirmed sheets, the lineup adjustment would have made predictions worse (log-loss 1.062 v 1.053). Lineups stay off the numbers.
- **Data confidence:** "high" (team sheets confirmed) games were no easier to call than "medium" ones (16 each). Confidence describes the data, not how predictable a game is.
- **Player props (Unibet, 3,336 prices graded):**
  - The model's average is close: 24.9% predicted, 24.8% landed. Unibet's prices implied 39.2%.
  - Value picks (5%+), all: 61 bets, +0.23 units. Shots: 26 bets, +8.33. Shots on target: 33 bets, -6.10, with 8 won against 10.0 expected.
  - The shots under-prediction seen on Saturday did not hold over the whole weekend (33.3% predicted, 35.0% landed).
  - **Prices logged before lineups were confirmed:**
    - value picks 17 bets, -9.26 units (-54%);
    - players who then came off the bench: 27.8% predicted, 19.1% landed.
  - **Prices logged on confirmed lineups:** value picks 44 bets, +9.49 units (+22%), 16 won against 15.0 expected.
- **PSG v Lyon** was moved from Sun 25 to Mon 26 Oct; BBC and ESPN agree it finished 2-0. The fixture keeps its original id so the prediction logged before it still grades.

**Changes made**
- **Player-price value flags (site):** a price goes green only once both team sheets are out and the player starts. Before that, a gap shows as "wait for lineups". Starters are listed first in the biggest-gaps board.
- **Prop grading:** `data/props/graded.json` also reports `confirmed` and `preLineups` separately.
- **Results:** `tools/results.mjs` finds rescheduled league games, up to 7 days either side of the listed date. It takes the result only when BBC and ESPN agree on the date and score.
- **Team-name matching:** ESPN's short "Lyon" now matches "Olympique Lyonnais".
- **Model numbers:** unchanged. Nothing this weekend is enough evidence against the backtests.

## Heavy rotation and model-v-market disagreements (27 Oct 2026)

**Heavy rotation (tested; not applied).** Asked after the owner's point about cup rotation: does a side that starts few of its regulars do worse than the model expects? Tested on 5,700 league matches with ESPN lineups. Shares of regulars: median 85%, 10th percentile 69%.
- **Validation (2023/24-2024/25):**
  - Rotated sides concede more: under 70% of regulars, conceded x1.05 and scored x0.96; under 60%, conceded x1.11 and scored x1.03.
  - Validation chose the 60% threshold: log-loss 0.9946 against 1.0001 without, on 171 games.
- **Test (2025/26-2026/27, 157 games):** 0.9863 with the adjustment and 0.9863 without, so no gain. Bet365 scored 0.9784 on the same games.
- **The extreme cases are too few and point different ways:** under 50% of regulars, 48 validation and 67 test team-matches.
- **Weekend check:** this weekend's two most rotated sides both won: Newcastle (60% of regulars) 2-0 at Palace, and Wolves (67%) 1-0 v Watford.
- **So the numbers still don't move for lineups.** The site keeps showing changes and missing regulars, and lowers data confidence for 5+ changes.
- **What this can't tell us:** our data has no domestic cup games, where rotation is bigger and usually on both sides.
- The test is in `tools/model/backtest.mjs` (`heavyRotation` in `data/model/backtest.json`; `rotation` in `context.json`, on only if it improves the test matches).

**Model more bullish than Bet365 on home favourites.** On the test seasons there were 170 games where our model made the home side favourite at least 3 points above Bet365's margin-free price (example: West Ham v Southampton, 60% v 56%). Model average 63%, Bet365 56%, home side won 49%. When we disagree with the market, the market has usually been closer. That matches the blend weight of 0 fitted on validation.

## League Cup ties added (27 Oct 2026)

League Cup (Carabao Cup) ties are now on the site, predicted by the cross-league model. It rates Premier League, Championship and League One sides together on league form.
- **Not tested on cup games.** The model doesn't see cup rotation, and data confidence starts LOW. The site doesn't list its gaps with Bet365 as value.
- **Fleetwood v Arsenal is left out:** Fleetwood have no recent league games in our data (League Two is not covered).
- **Results are graded on 90 minutes.** A tie that goes to extra time is left out, because ESPN's score then includes extra time. Ties settled on penalties straight after 90 minutes are fine.
- **Biggest gaps with Bet365 on the first ties:**
  - Liverpool v Chelsea: model 63% Liverpool, Bet365 44%.
  - Man City v Brighton: model 69%, Bet365 57%.
  - These are what you'd expect if Bet365 is pricing in rotation and our model isn't, so they aren't value.

## Weekly build 30 Oct 2026 (round 2026-10-30-weekly)

- **Live record:** 78 v4.2 games graded. Favourite won 48.7%; Brier 0.602.
  - On the 53 games with Bet365 prices logged, Bet365 was more accurate: Brier 0.575 v 0.585.
  - Over 2.5 called right: 60% for us, 57% for Bet365.
- **Player props (3,834 graded):**
  - Value picks on confirmed lineups: 58 bets, +19.4 units.
  - Value picks before lineups: 17 bets, -9.3 units.
  - Shots value: +13.2 units on 28 bets. Shots on target: -0.7 on 41.
  - Still too few to call an edge.
- **Source gap: BBC left out Saturday 31 Oct's Bundesliga and Championship games**, including Bayern v Dortmund. `make-round.mjs` now adds fixtures ESPN lists and BBC does not, labelled "ESPN (single source)". 14 such fixtures this week.
- **Price gaps:** no Bet365 price yet for the 12 Championship midweek games (3-4 Nov). The lineup-time runs refresh prices.
- **Make-round fix:** it no longer treats the League Cup as a league. Cup ties come from `cup-fixtures.mjs`.

## Weekly build and monthly backtests, 6 Nov 2026 (round 2026-11-06-weekly)

- **Live record:** 177 v4.2 and cross-league games graded.
  - Favourite won 55%; Brier 0.582.
  - On the 114 games with Bet365 prices logged, Bet365 was more accurate: Brier 0.545 v 0.564; favourite won 59.6% v 57.0%.
  - Over 2.5 called right: 60.5% for both.
- **Player props (10,003 Unibet prices graded, 157 fixtures):**
  - The model's average is right: 24.8% predicted, 24.8% landed. Unibet's prices implied 38.8%.
  - **Value picks lose:**
    - confirmed starters: 228 bets, -34.7 units (-15%);
    - all picks: 258 bets, -15%;
    - shots: -16%; shots on target: -19%.
  - The early profit (+19 units on 58 bets to 30 Oct) did not last. The site's note now says the green prices have lost money.
- **Monthly backtests (domestic test seasons, 2,435 games):**
  - Model log-loss 1.0113 v Bet365 0.9977.
  - Value bets at 5%: 1,183 bets, -16.6% (95% range -25.9% to -7.1%).
  - Heavy-rotation adjustment: still no gain (0.9879 with, 0.9875 without, 158 games). It stays off.
  - Cross-league and player models are refitted; the player model still beats position averages.
- **Elo weight:** the weights are chosen on the validation seasons (2023/24-2024/25), which do not change, so re-running the tuning would give the same zero weight for Elo. On today's test seasons, Elo alone scores 1.0137, against 1.0113 for the combined model.
- **Fix:** "Stade Rennais" (ESPN spelling) is now mapped to Rennes in `TEAM_ALIASES`.
- **Gaps:** no Bet365 price yet for Auxerre v PSG or Rennes v Lille.

## Weekly build 20 Nov 2026 (round 2026-11-20-weekly)

- **International break:** no games from 9 to 19 Nov. The 13 Nov build had no fixtures, so it was not published.
- **Live record:** unchanged at 209 graded games. Favourite won 56%.
  - On the 144 games with Bet365 prices logged, Bet365 was more accurate: Brier 0.543 v 0.554.
- **Player props (13,326 graded):** value picks on confirmed starters, 256 bets, -12% per bet. They still lose.
- **This round:** 101 fixtures, Fri 20 to Thu 26 Nov.
  - Domestic: Premier League 10, Championship 24, Bundesliga 5, Serie A 4, Ligue 1 4.
  - European: Champions League, Europa League and Conference League, 54 ties.
- **Gaps:** no Bet365 price yet for 12 Championship games, Bayern v Köln, Lille v Lyon or PSG v Angers.
- **Fix:** "FC Cologne" and "Borussia Mönchengladbach" (ESPN spellings) are now mapped in `TEAM_ALIASES`.

## Weekly build 27 Nov 2026 (round 2026-11-27-weekly)

- **Results graded:** 35, covering Thursday's Europa and Conference League games and the weekend's late games.
- **Live record:** 309 graded games. Favourite won 56%; Brier 0.570.
  - On the 204 games with Bet365 prices logged, Bet365 was more accurate: Brier 0.550 v 0.566.
- **Player props (19,644 graded):** value picks on confirmed starters, 355 bets, -79.8 units (-22.5%).
- **This round:** 42 fixtures (Premier League 20, Championship 12, Bundesliga 3, Serie A 4, Ligue 1 3). No European ties this week.
- **Gap:** no Bet365 price yet for Brest v Paris FC.
- **Fix:** "Hamburg SV" (ESPN spelling) is now mapped to Hamburg.

## Weekly build and monthly backtests, 4 Dec 2026 (round 2026-12-04-weekly)

- **Live record:** 351 graded games. Favourite won 55.6%; Brier 0.574.
  - On the 245 games with Bet365 prices logged, Bet365 was more accurate: Brier 0.560 v 0.572.
- **Player props (24,883 graded):** value picks on confirmed starters, 389 bets, -69.8 units (-17.9%). All value picks: 514 bets, -19.8%.
- **Monthly backtests (domestic test seasons, 2,606 games):**
  - Model log-loss 1.0089 v Bet365 0.9961.
  - Value bets at 5%: 1,268 bets, -15.1% (95% range -24.2% to -5.8%).
  - Lineup and rotation effects were refitted on validation with more lineup data:
    - validation chose a 70% rotation threshold;
    - on 524 test games the adjustment made predictions worse (1.0073 v 0.9987);
    - both stay off.
  - Cross-league and player models are refitted; the player model still beats position averages.
- **This round:** 99 fixtures.
  - Domestic: Premier League 10, Championship 24, Bundesliga 3, Serie A 4, Ligue 1 4.
  - European: Champions League, Europa League and Conference League, 54 ties.
- **Gaps:** no Bet365 price yet for 12 Championship games, PSG v Le Mans or Rennes v Brest.

## Weekly build 11 Dec 2026 (round 2026-12-11-weekly)

- **Results graded:** 70, covering the Champions League, Europa League and Conference League week and the midweek Championship games.
- **Live record:** 450 graded games. Favourite won 53.1%; Brier 0.591.
  - On the 304 games with Bet365 prices logged, Bet365 was more accurate: Brier 0.588 v 0.604.
  - A run of European upsets (Bayern 3-5 Slavia, Liverpool 1-2 Porto, Arsenal 2-4 Real Madrid) pulled the record down.
- **Player props (31,288 graded):** value picks on confirmed starters, 508 bets, -16.5%.
- **This round:** 52 fixtures.
  - Domestic: Premier League 10, Championship 12, Bundesliga 4, Serie A 3, Ligue 1 2.
  - European: 18 ties.
  - League Cup quarter-finals: Man City v Bradford, Palace v Sunderland, Liverpool v Bournemouth. Fleetwood v Everton is left out: Fleetwood have no league data.
- **Fix:** `make-round.mjs` matched ESPN's "Paris FC" to Paris Saint-Germain, because "FC" was ignored. It now keeps "FC" when matching names.
- **Gap:** no Bet365 price yet for Lyon v Marseille.

## Edge lab, 14 Dec 2026 (tools/model/edge-lab.mjs, edge-lab-model.mjs)

The owner asked for any route to an edge, unorthodox ones included. Each idea was written down before it was run, on a development period with a separate holdout looked at once. The holdout was re-run once more after a feed error was found: football-data's best-price column contains junk quotes such as 22.0 on Asian handicaps. Prices more than 25% above the sharp reference are now dropped. Results are in `data/model/edge-lab.json` and `data/model/edge-lab-model.json`.

- **21 market strategies** were tested on 2021/22–2023/24, with a holdout of 2024/25 onwards. The Bonferroni bar was t > 2.8.
  - **None made a proven profit.** The strategies were:
    - soft bookmaker v Pinnacle
    - best price, Betfair, over/under, Asian handicap
    - favourites, draws, longshots, home underdogs, away favourites
    - fading big clubs, following Pinnacle's steam
    - lower leagues
    - UK books v Betfair
  - **Systematic losers:** all draws (-5.7% development, -4.1% holdout), longshots over 7.0 (-16% / -33%), home underdogs, and backing opponents of big clubs (-12% / -21%).
  - **Positive closing-line value on the holdout:** Friday best prices more than 2% above Pinnacle's margin-free price had CLV +0.6 points (t 12), and over/under +1.4 points (t 5). Bet365 alone: +0.2 points (t 1.8). Profit stayed within noise.
  - **Not usable now:** Pinnacle prices stop partway through 2025/26, and the "best price" includes bookmakers a UK punter can't use.
  - **Betfair as the reference:** with Betfair Exchange in its place, the best of six UK books (Bet365, Betfred, BetVictor, bwin, Paddy Power, Sky Bet) showed no CLV. Development t was -1.3 (84 bets) and holdout t 0.2 (135 bets).
- **Model v market:** pooling our model with Pinnacle's Friday price was fitted on 2023/24–2024/25.
  - The best weight on our model was 0, overall, in top divisions and in the first six weeks of a season.
  - The Championship chose 0.34 but did worse on test.
  - Test log-loss: model 1.007, Pinnacle Friday 0.991.
  - **The model adds no information to a sharp price.** It is left unchanged.
- **Player props:** ESPN's player totals match football-data exactly: 28.3 shots, 9.4 on target and 22.7 fouls per game in 2026/27. So the grading is sound.
  - Unibet's one-sided props ("1+ shots on target", "to be booked") are priced at about 38% implied against 25% actual.
  - That margin is far larger than any gap the model finds, so prop value flags are not a betting signal.
- **Conclusion:** nothing tested gives an edge a UK punter can act on. The model stays as a forecast, not a betting tool.

- **Batch 2** (`tools/model/edge-lab-2.mjs`, `data/model/edge-lab-2.json`): 15 more ideas, all fixed before the run.
  - **Consensus reference:** a UK book's Friday price more than 2% above the margin-free market average. This can be computed live.
    - It beat the closing average on development (t 7.5–14) and on the holdout (t 3.5–8.6).
    - Profit was negative on the holdout: -12%, t -1.2, over 571 bets.
    - Next step: check whether proportional de-margining flatters longshots.
  - **Recency and luck:** backing teams after heavy defeats, on losing runs, "unlucky" on shots, promoted early, or bottom three in the run-in.
    - All lost: -5% to -24%, several with t below -2.
    - The reverses, judged on the holdout only, lost too (-3% to -8%).
    - The market does not overreact in a way a bettor can beat after margin.

- **Batch 3** (`tools/model/edge-lab-3.mjs`, `data/model/edge-lab-3.json`): the consensus strategy, re-tested with three ways of taking out the margin.
  - **Benchmark calibration:**
    - Proportional de-margining of the closing average is biased: favourites under 1.5 won 2.3–2.6 points more often than it says, and longshots less often.
    - The power method is the best calibrated (every band within about 1.5 points, none with |t| above 1.7). Shin is close behind.
    - So batch 2's "value" was partly a de-margining artefact.
  - **With power de-margining:**
    - Bets: 309 on development and 57 on the holdout.
    - CLV is positive: t 5.9 and t 4.4.
    - Profit: -14.5% on development, +23.6% on the holdout, so about -8% overall. Not proven.
  - **Odds under 3.0:** clean CLV (+3.5 to +4.9 points), but only 11–18 holdout bets. That is about 5 a season, too few ever to prove.
  - **Does CLV predict profit?** Only weakly. Pooled bets were split into quartiles by CLV:
    - the lowest quartile lost most in both periods (-8%, then -36%);
    - higher quartiles did not rank in order;
    - expected profit from the close (up to +20% in the top quartile) far exceeded realised profit (+4% and +9%).
    - Against a soft-book average close, "beat the close" is a weak proxy. A sharp close (Pinnacle) would be needed, and it is no longer in the data.

- **Batch 4** (`tools/model/edge-lab-4.mjs`, `data/model/edge-lab-4.json`): power de-margining throughout.
  - **Totals and Asian handicap consensus:** Bet365's Friday price is rarely 2%+ above the margin-free average.
    - Over/under: 5 development bets and 1 holdout bet.
    - Asian handicap: 14 and 46 bets, -35% and -13%.
    - When Bet365 does stand out on a handicap, the market moves against it. Holdout CLV was -2.2 points, t -4.8. These are stale lines, not value.
  - **Lag** (the average shortened 5%+ but Bet365's closing price had not followed): 53 and 12 bets, -17% and -42%.
  - **Fouls-committed props** (confirmed starters, 5%+ model edge): 10 development bets +39%, 13 holdout bets +6%. Far too few to judge.
    - Not declared an edge. A forward test now runs in `grade-props.mjs` as `summary.fcStarters`, counting games from 16 Dec 2026 only.
    - It is judged at t > 2 after 200+ bets.
- **Running total:** 42 pre-registered strategies, plus the model-v-market test. No proven edge.

## Weekly build 18 Dec 2026 (round 2026-12-18-weekly)

- **Missed runs:** the Thursday 17 Dec European-night updates (17:05 and 19:05) did not run. Their notifications reached the session only on Friday morning, so they were skipped as stale. This weekly run picked up their results.
- **Results graded:** 20, all confirmed by BBC/ESPN or UEFA/ESPN.
  - 18 Conference League ties (17 Dec). Notable: Atalanta 4-0 Mjällby, Monaco 6-0 Lincoln Red Imps, Panathinaikos 1-1 Brighton, Ajax 1-2 Getafe, Kauno Žalgiris 0-3 Freiburg.
  - League Cup quarter-finals (16 Dec, 90-minute scores): Palace 1-0 Sunderland, Liverpool 4-2 Bournemouth.
  - Man City 5-0 Bradford (15 Dec) was added on 16 Dec.
- **Live record:** 610 graded games. Our favourite won 52.3%; Brier 0.586.
  - On the 445 games with Bet365 prices logged, Bet365 was more accurate: 0.582 v 0.596.
  - The blend fitter's verdict: no clear hold-out gain, so the weight is kept.
- **Player props (34,859 graded):** value picks on confirmed starters, 520 bets, -16.9%.
  - The fouls-committed forward test (from 16 Dec) has no bets yet.
- **This round:** 30 fixtures.
  - Premier League 10, Championship 12, Bundesliga 4, Serie A 4.
  - Ligue 1 is on its winter break; there are no European games until February.
- **Gaps:** none. Every fixture has a Bet365 price.
- **Single source:** Inter 3-3 Torino (13 Dec) is still single source.
- **Source conflicts:** none.

## Weekly build 25 Dec 2026 (round 2026-12-25-weekly)

- **Results graded this run:** none new. The weekend's 32 results (19-21 Dec) were graded by the lineup-time and Tuesday runs, ending with Chelsea 0-2 Aston Villa. results.mjs: 0 added, 0 not found, 0 conflicts.
- **Live record:** 532 graded games. Our favourite won 53.4%; Brier 0.584.
  - On the 367 games with Bet365 prices logged, Bet365 was more accurate: 0.582 v 0.595.
  - Counting note: earlier entries (e.g. 610 on 18 Dec) counted ledger entries, and a game logged more than once counted twice. From now on the count is unique games, as the site shows. There are 640 graded entries.
  - fit-blend on 475 entries with a market price: market 0.578, current blend 0.580, goal model 0.590. Hold-out best market weight 1.00; no clear gain over 0.7, so the weight is kept.
- **Player props:** 4,044 Unibet prices loaded for 42 fixtures. No new grading (no games since 21 Dec). The fouls-committed forward test still has no bets.
- **This round:** 44 fixtures, 26-30 Dec.
  - Premier League 20, Championship 24.
  - Bundesliga, Serie A and Ligue 1 are on their winter breaks. There are no European or League Cup games in the window.
- **Gaps:** 12 Championship games on 29 Dec have no Bet365 price yet: Wrexham v Blackburn, Bristol City v Stoke, Burnley v Lincoln, Derby v Sheffield United, Middlesbrough v Bolton, Millwall v Portsmouth, Norwich v Charlton, Swansea v QPR, Watford v Wolves, West Brom v Preston, Birmingham v Cardiff, Southampton v West Ham. Two Championship fixtures have no Unibet player prices.
- **Biggest model-v-Bet365 gaps** (bets to check, not value: the edge lab found no proven edge, and the fitted model weight against the market is 1.00 market):
  - Coventry v Chelsea (27 Dec): Coventry 4.5, model 28% v market 21%.
  - Blackburn v Birmingham (26 Dec): Blackburn 3.6, model 32% v 26%.
  - Aston Villa v Leeds (26 Dec): Leeds 3.4, model 33% v 28%.
- **Source conflicts:** none.

## Draw lab, 29 Dec 2026 (tools/model/draw-lab.mjs, data/model/draw-lab.json)

The owner asked whether the model should lean towards draws. On the live record (554 games) the model gave draws 23.0% against 24.2% actual, which is too few games to decide. So this was a pre-registered test on the walk-forward backtest instead: fitted on 2023/24-2024/25 (3,848 games), scored on 2025/26 and 2026/27 to date (2,782 games).

- **Variants:** V0 is the current calibration (temperature 1.06, draw multiplier 1.12). V1 adds a draw shift by closeness and expected total goals. V2 adds a draw multiplier per league. V3 combines V1 and V2. The adoption rule was: test log-loss must beat V0 with a 95% bootstrap interval clear of zero.
- **Result: no variant passed, so V0 is kept.**
  - V1 came closest: -0.0005, with an interval from -0.0012 to +0.0003.
  - The per-league versions did better on validation and worse on test. That is overfitting.
- **What the test shows about draws:** over the test seasons the model already gives draws slightly *more* than they happen (26.1% predicted v 25.6% actual; Bet365 25.1%). It is too spread out rather than too low:
  - When the model rated a draw above 30%, 28.8% were draws.
  - When it rated a draw under 22%, 20.8% were draws.
  - The live shortfall comes from that low end: games with a clear favourite draw a little more often than the model says.
- **Betting check:** backing the draw at Bet365 whenever the model said it was value (model chance × odds > 1.05) lost 14.5% per bet over 590 bets (V0). Under V1 it still lost 5.8%. So "lean draw" is not an edge. Favourite-or-draw double chances remain fine as likely-to-land picks, but not as value.
- **Next (research queue):** squeezing the draw chance towards the average was not pre-registered, so it can't be adopted from this test. It goes into the queue as a forward test on 2027 games.

## Weekly build 1 Jan 2027 (round 2027-01-01-weekly)

- **Results graded this run:** none new. The 22 results from 29-30 Dec were graded by the Wednesday and Thursday runs (favourite won 6 of 15 on 29 Dec, 6 of 7 on 30 Dec). results.mjs: 0 added, 0 not found, 0 conflicts.
- **Live record:** 576 graded games. Our favourite won 52.8%; Brier 0.589.
  - On the 411 games with Bet365 prices logged, Bet365 was more accurate: 0.590 v 0.602.
  - fit-blend: hold-out best market weight 1.00; no clear gain over 0.7 (difference -0.002, 95% CI -0.006 to 0.003), so the weight is kept.
- **Monthly backtests (first Friday):**
  - Domestic, 2,804 test games (2025/26-2026/27): model Brier 0.607, log-loss 1.0135; Bet365 pre-match 0.5985 / 1.0007; closing 0.5977. Calibration made little difference (1.0137 uncalibrated). The fitted model weight against Bet365 is still 0. Betting its edges lost money.
  - Cross-league: refitted on 5,261 UEFA matches (calibration T 1.12, kd 1.02).
  - Lineups: 2,938 new matches with lineups fetched, 0 failed. Player props: the model beats position averages on shots, fouls and bookings. For red cards the position average is still better, so it is still used.
- **Player props:** 5,617 Unibet prices loaded for 42 of 43 fixtures. No new grading this run (Wednesday's prices were graded on Thursday).
- **This round:** 43 fixtures, 1-7 Jan.
  - Premier League 20, Championship 12, Serie A 7, Ligue 1 4.
  - The Bundesliga is still on its winter break. There are no European or League Cup games in the 30-day window.
- **Gaps:** Brest v Marseille (Ligue 1) has no Bet365 price yet. One fixture has no Unibet player prices.
- **Biggest model-v-Bet365 gaps** (bets to check, not value: the edge lab found no proven edge):
  - Lazio v Inter (6 Jan): Inter 2.4, model 50% v market 39%.
  - Lens v PSG (3 Jan): Lens 5.25, model 26% v 18%.
  - Brighton v Man Utd (2 Jan): Brighton 1.85, model 60% v 51%.
- **Source conflicts:** none.

## Research 1: draw compression, pre-registered 1 Jan 2027 (before running)

- **Idea:** the draw lab found the model's draw chances too spread out. Replace the draw chance d with d' = (1 - s)·d + s·D, where D is the league's average draw chance over the seasons used to fit. Home and away are rescaled to fill the rest, in the same ratio as before.
- **Fit:** one parameter s in [0, 1], chosen by log-loss on the walk-forward backtest for 2023/24 to 2026/27 up to 31 Dec 2026. Frozen after that.
- **Retrospective check (descriptive only, cannot adopt):** s fitted on 2023/24-2024/25 and scored on 2025/26-2026/27. The test seasons are the ones that suggested the idea, so a gain there proves nothing.
- **Forward test (the adoption rule):** every logged pre-match prediction with kick-off from 1 Jan 2027 is scored with and without compression (the latest pre-kick-off log per game, as the live record uses).
  - Adopt compression into the live model once 300 or more games are graded, if its log-loss is lower with a 95% game-level bootstrap interval below zero.
  - If the interval includes zero at 300 games, keep going to 600. If it still includes zero, drop the idea.
  - Tool: `tools/model/draw-compress.mjs`, reported at each weekly run.
- **Result, 1 Jan 2027 (fit run):**
  - Fitted on 6,652 walk-forward predictions: s = 0.27 (about a quarter of the way to the league average). League draw averages: Serie A 26.9%, Championship 26.4%, Premier League 25.2%, Bundesliga 24.9%, Ligue 1 23.4%. Frozen in `data/model/draw-compress.json`.
  - Retrospective check (descriptive only): s = 0.25 fitted on 2023/24-2024/25; test log-loss 1.0130 v 1.0135 on 2,804 games. That is the same tiny gain as V1 in the draw lab, well inside the noise.
  - Forward test: 0 of 300 games graded so far. The live model is unchanged.

## Research queue

The owner gave free rein to try changes (29 Dec 2026). Each item is pre-registered before it runs, fitted on validation seasons and adopted only on a clear test-season gain. Results go in this file.

1. ~~Draw compression~~: now running as Research 1 above (forward test from 1 Jan 2027).
2. **Home advantage drift:** is home advantage this season lower than the model's fixed Elo home bonus of 80 and the goals-model home factor? Test a season-to-date home factor fitted walk-forward.
3. **Referee cards:** add the referee's card rate to the player yellow-card model, if the referee is known at lineup time. Graded against Unibet card props.
4. **Fouls forward test** (running since 16 Dec): judge at t > 2 after 200 or more bets.

## Pending

- **Round 2026-10-21-weekly:** 36 fixtures, Thu 22 to Wed 28 Oct. Grade them at the next weekly run.
