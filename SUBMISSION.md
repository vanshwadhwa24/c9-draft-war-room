# Devpost submission package — Draft War Room

Everything needed to fill the Devpost form, in the order the form asks for it. Two fields are
still open and marked OPEN below: the video URL and the JetBrains tool line.

## Form fields

**Project name**
Draft War Room

**Tagline**
A fearless-draft cockpit for League of Legends coaches.

**Category**
Category 2 — League of Legends draft management / macro scouting

**Live project URL**
https://vanshwadhwa24.github.io/c9-draft-war-room/

**Public repo (MIT)**
https://github.com/vanshwadhwa24/c9-draft-war-room

**Demo video (3 min or less, public on YouTube)**
OPEN — video is built (2:02, 1920x1080), upload waiting on the channel question.

**Built with**
react, typescript, vite, node-js, python, github-pages, league-of-legends, esports, grid,
jetbrains

## Description (paste as the Devpost story)

### Inspiration

Fearless Draft changed how a League series is planned. A champion picked in game one is gone
for the rest of the series, for both teams. Coaches have to think three games ahead: which
comfort picks to spend, which role runs out of pool first, what the opponent has left after
their own game one. Almost every draft tool still shows a single draft, so the planning happens
on a whiteboard and in someone's head.

### What it does

Draft War Room is built around the series, not the game.

- **Fearless board.** Fill both teams game by game. Every champion used in an earlier game is
  burned automatically and tagged with the game and side that used it. Five counters under each
  team show how much of that team's own pool is left per role, so a role that is about to run
  dry is visible before the draft, not after.
- **Bans, in order.** Each game keeps both teams' five bans in the order they were spent. Click
  a ban slot and the app ranks who is worth removing, from how often this team actually bans the
  champion and in which slot, plus its win-rate delta. Anything banned in the current game drops
  out of the picker.
- **Ranked picks with reasons.** Click any slot and the app ranks what is still available for
  that role. Comfort on our team (50%), champion strength across the dataset (25%), and how
  badly the opponent has performed when facing it (25%). Every row carries the numbers that
  produced the score, so a coach can disagree with it.
- **Draft lab.** A draft-strength estimate for the current game from both comps, plus a
  per-role shortlist for whatever is unpicked.
- **Prep sheet.** One click turns the opponent into a written brief: form, pool by role, the
  pairs they like, the champions they lose to, what they ban first, and a note on how to spend
  comfort picks across three games. Copy it or download it as Markdown.
- **Insights.** The opponent's ban priorities with average slot, the champions they lose to, and
  the strongest champions in the dataset with pick and ban counts.

### How we built it

The app is Vite, React and TypeScript with no UI framework and no chart library. All the
analysis is plain TypeScript: fearless rules and pool tracking, the ranking model, the ban
model, the draft-strength estimate and the prep sheet text. The app itself is about 900 lines of TypeScript; the data pipelines add a few hundred lines of Python.

Two data paths, one shape:

1. **Public demo data.** A Python pipeline pulls Leaguepedia's community scoreboards through the
   Cargo API: 2,490 pro games and 24,900 player-level picks from January 2025 to November 2026,
   plus ban lists for 1,800 of those games (`Team1Bans` / `Team2Bans`, comma separated in draft
   order). A second script builds team profiles, champion profiles, per-game ban order and the
   recent-series index.
2. **Official GRID feed.** `meta/games.csv` plus `meta/rosters.csv` are parsed in the browser.
   Nothing is uploaded and there is no server; 3,819 games build the same profiles in a couple of seconds. GRID's CSVs carry picks and winners but not bans, so that mode shows picks and
   fearless burn only.

Roles are not in the GRID feed, so each champion is mapped to the role it is most often played
in public pro data.

**Methodology.** Fearless burn is exact: a champion picked in any earlier game of the series is
removed for both teams. Comfort is the team's own pick frequency for that champion in that role.
Meta strength is the champion's win-rate delta across the dataset, shrunk toward zero for small
samples so a 1-0 champion does not look like a priority. Opponent weakness is how far below 50%
the opponent's win rate is when facing that champion. Ban priority is the share of that team's
games where they spend a ban on the champion, weighted with the dataset-wide ban rate. The
draft-strength bar sums champion deltas for both comps and passes them through a logistic curve;
it measures draft strength, not match outcome.

**JetBrains tooling.** Junie, JetBrains' AI coding agent, run from the Junie CLI against a
JetBrains account, did real work on this repo:

- **Junie CLI** wrote `scripts/check-data.mjs` and wired `npm run check:data`. It validates the
  published dataset and fails with a named field and file when anything the app depends on goes
  missing, so a bad data build cannot ship quietly. It read `.junie/guidelines.md` for the
  project rules: never commit GRID data, keep the build static, keep analysis pure.
- **JetBrains All Products Pack** and **JetBrains AI Ultimate** are the licences from the
  hackathon's own promo codes. The account they sit on was created for this hackathon; no payment
  method was added and automatic renewal is off, so both orders are $0.00 and both licences end
  on February 17, 2027 unless renewed by hand. Licence IDs 4QVCIUVIL9 and L9TO7H83Q6, orders
  R36375091 and R36375097. The only terms accepted were JetBrains' standard Toolbox Subscription
  Agreement, which activates any JetBrains licence.

The rest of the toolchain: Node and Vite for the build, Python 3 for the data pipelines, ffmpeg
for the demo video.

### Challenges we ran into

- Leaguepedia rate limits hard and paginates at 500 rows, so both pulls are resumable and the
  second one is optional once GRID data exists.
- GRID's licence forbids redistribution. Everything derived from it is gitignored, the deployed
  site serves public data only, and GRID files are read in the browser by whoever loads them.
- Bans are not in GRID's CSVs. They live in the compressed per-series event streams, which is
  why the demo dataset is the one with full ban order today.
- Fearless changes what "available" means mid-series, so the picker has to recompute the pool
  from the whole series on every change rather than from a single draft.

### Accomplishments

The series view. Most tools answer "what should we pick now"; this one answers "what do we have
left in game four". Bans in real order, pool depth per role, and a prep sheet a coach can hand to
a player.

### What we learned

Ban order is the cheapest signal in the whole dataset and almost nobody surfaces it. A team's
first ban says more about their read on a matchup than their picks do.

### What's next

- Ban order from GRID's compressed event streams, so GRID mode matches the demo dataset.
- Pick order inside a phase, for a real draft clock.
- Player-level form, which the current model deliberately ignores.

### Honest limits

Pro drafts are not your league's meta. Pick order inside a phase and player-level form are not
modelled. Roles are inferred from champion history in GRID mode. The draft-strength bar is a
heuristic and is not a betting or prediction tool. Teams with fewer than 10 games are hidden
from the selectors.

### Data and attribution

Demo dataset from Leaguepedia community scoreboards, CC BY-SA, credited in the app footer. GRID
data is proprietary, licensed for this hackathon only, and is not included in the repository.

## Repo checklist

- [x] Public repo with a licence (MIT, LICENSE at root)
- [x] README with setup, features, data sources, GRID instructions, limits
- [x] Live app with no login
- [x] Methodology in the app (Method tab) and in this write-up
- [ ] Demo video public on YouTube
- [x] Tooling explanation naming the JetBrains tool(s) used
- [x] `.junie/` committed (encouraged)
