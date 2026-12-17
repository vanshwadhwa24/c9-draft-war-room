# Draft War Room

A fearless-draft cockpit for competitive League of Legends. It tracks the champion pool a
series burns, scouts the opponent from real pro drafts, writes the prep sheet, and ranks the
next pick with the reasons behind it.

Built for the **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026**, Category 2
(League of Legends draft management / macro scouting).

Live app: https://vanshwadhwa24.github.io/c9-draft-war-room/

## The problem

Fearless Draft changes how a series is planned. A champion picked in game 1 is gone for the
rest of the series, for both teams. Coaches and players now have to think three games ahead:
which comfort picks to spend, which role runs out of pool first, and what the opponent has
left after their own game 1. Most tools still show a single draft, not a series.

Draft War Room is built around the series, not the game.

## What it does

**Fearless board.** Pick both teams, then fill each game of the series. Every champion used in
an earlier game is burned automatically and marked with the game and side that used it. Under
each team, five counters show how much of that team's own pool is left per role, so a role
that is about to run dry is visible before you are in the draft.

**Ban intelligence.** Each game keeps both teams' five bans in the order they were spent. Click a
ban slot and the app ranks who is worth banning: how often this team actually spends a ban on
the champion, how often the whole dataset bans it, and its win-rate delta. Anything banned in
the current game drops out of the picker, so the board always reflects what is really gone.

**Ranked options with reasons.** Click any slot and the app ranks the champions still
available for that role. The score mixes three signals:

| Signal | Weight | What it means |
|---|---|---|
| Comfort | 50% | how often our team actually picks that champion in that role |
| Meta strength | 25% | the champion's win-rate delta across the dataset, shrunk for small samples |
| Opponent weakness | 25% | how badly the opponent has performed when facing that champion |

Every option carries the numbers that produced it ("4 picks, 100% WR on Dplus Kia",
"Karmine Corp 20% vs it (5g)"), so a coach can disagree with the ranking.

**Draft lab.** A draft-strength estimate for the current game from both comps, plus a
per-role shortlist for whatever is still unpicked.

**Prep sheet.** One click turns the opponent's profile into a written brief: form, pool by
role, the pairs they like, the champions they lose to, what they ban first, and a fearless
note for games 2 and 3. Copy it or download it as Markdown.

**Insights.** The champions the opponent loses to, what they ban first and in which slot, the
strongest champions in the dataset with pick and ban counts, and their comfort picks per role.

## Data

The app takes two sources, same shape, switchable at runtime.

**1. Official GRID data (recommended).** The hackathon starter repo ships event-grade LoL data
for LCK, LEC, LTA North/South and LCS: 745 series, 3,822 games, 2025 and 2026 seasons.

Clone it next to this project (the data is licensed for the hackathon only and must not be
committed here):

```bash
git clone --filter=blob:none --sparse https://github.com/cloud9esports/stl-hackathon-2026-grid-starter
cd stl-hackathon-2026-grid-starter && git sparse-checkout set meta lol
```

Then in the app, choose `meta/games.csv` and `meta/rosters.csv` (teams.csv optional) with the
**Load GRID data** control. Both files are parsed in the browser and never uploaded; there is
no server. Loading both builds team and champion profiles from the full 2025-2026 season in
about a second.

Bans are not in the CSVs. They live in `lol/events_<series>_grid.jsonl.zst` as
`team-banned-character` events, in draft order.

**2. Leaguepedia demo data.** The deployed app starts on a public dataset built from
Leaguepedia's community scoreboards (CC BY-SA): 2,490 games and 24,900 player-level picks from
January 2025 to November 2026, and ban lists for 1,800 of those games. That is what loads with
no setup, so the app is never empty for a judge.

Bans come from the same scoreboards (`Team1Bans` / `Team2Bans`, comma separated in draft
order), pulled by `fetch_bans.py`. GRID's CSV exports do not carry bans, so the demo set is the
one with full ban order today; in the GRID feed they live in the per-series event streams.

Roles are not in the GRID feed, so each champion is mapped to the role it is most often played
in the public data (`src/grid.ts`).

## Running it

```bash
npm install
npm run dev      # local dev server
npm run build    # static build in dist/
```

The build is fully static. `dist/` can be served from any host; this repo deploys it to GitHub
Pages from the `gh-pages` branch.

Optional: rebuild the demo dataset from the raw Leaguepedia pull.

```bash
python3 fetch_bans.py                                    # -> data/bans.jsonl (ban lists)
python3 data/build.py                                    # -> public/data/*.json
python3 scripts/grid_ingest.py ../stl-hackathon-2026-grid-starter public/data-grid
```

`scripts/grid_ingest.py` produces the same dataset shape offline, for anyone who prefers a
prebuilt file to the in-browser import.

## Tooling

The data checker (`scripts/check-data.mjs`, `npm run check:data`) was written by Junie, JetBrains'
AI coding agent, running from the Junie CLI against a JetBrains account, using the project rules in
`.junie/guidelines.md`. It fails the check when the published dataset loses a field the app reads.

## How it is built

Vite, React and TypeScript, no UI framework and no chart library. All the analysis is plain
TypeScript in `src/draft.ts` (fearless rules, recommendations, draft strength, prep sheet) and
`src/grid.ts` (CSV parsing and profile building). The app itself is about 900 lines of TypeScript; the data pipelines add a few hundred lines of Python.

```
src/
  App.tsx      views: board, lab, prep sheet, insights, method
  draft.ts     fearless rules, ranking, ban suggestions, win-strength estimate, prep sheet text
  grid.ts      GRID CSV ingest, role inference, profile building
  data.ts      dataset loading and types
scripts/
  grid_ingest.py   offline GRID -> dataset conversion
fetch_bans.py      Leaguepedia ban lists -> data/bans.jsonl
data/
  build.py         Leaguepedia raw -> dataset
```

## Limits, stated plainly

- Roles are inferred from champion history, not from the GRID feed. Flex picks can land in the
  wrong slot.
- The draft-strength bar is a heuristic over champion win-rate deltas. It does not model
  players, form, side selection or execution, and it is not a betting tool.
- Pro drafts are not your league's meta. The tool is most useful for the shape of a series
  (pool depth, priority, what the opponent loses to), not for copying picks.
- Ban order is shown for the demo dataset. GRID mode reads picks only, because GRID ships bans
  inside the compressed per-series event streams rather than the CSVs.
- Pick order inside a phase is not modelled. Bans are tracked per game, and only picks carry
  across games, which is what fearless does.
- Teams with fewer than 10 games are hidden from the selectors.

## Licence

MIT for the code (see LICENSE). The GRID dataset is proprietary, licensed for this hackathon
only, and is not included in this repository. Leaguepedia data is CC BY-SA; the demo dataset
is derived from it and attributed in the app.
