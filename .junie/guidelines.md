# Project guidelines — Draft War Room

Read this before changing anything in this repo.

## What this is

A static, no-backend scouting tool for competitive League of Legends. It is built around a
fearless series rather than a single draft: champions picked in an earlier game are gone for the
rest of the series, so the app tracks pool depth, ban order and what is left per role.

Built for the Cloud9 x JetBrains Sky's The Limit Hackathon 2026, Category 2.

## Stack and commands

- Vite + React + TypeScript. No UI framework, no chart library, no state library.
- `npm install`, `npm run dev`, `npm run build`, `npm run preview`.
- The build must stay fully static. Nothing may call a server at runtime.

## Where things live

- `src/draft.ts` — fearless rules, pick ranking, ban suggestions, draft-strength estimate,
  prep sheet text. Pure functions, no React.
- `src/grid.ts` — GRID CSV parsing, role inference, profile building. Runs in the browser.
- `src/data.ts` — dataset types and loading.
- `src/App.tsx` — views: Fearless board, Draft lab, Prep sheet, Insights, Method.
- `data/build.py` — Leaguepedia raw pull to the public dataset.
- `fetch.py`, `fetch_bans.py` — resumable Leaguepedia Cargo pulls.
- `scripts/grid_ingest.py` — offline GRID to dataset conversion.

## Hard rules

1. **Never commit GRID data or anything derived from it.** The licence allows hackathon use
   only, with no redistribution. `public/data-grid/`, `*.zst` and `*.jsonl` are gitignored.
   The deployed site must never serve GRID-derived data.
2. **No new dependency without a reason.** The app is deliberately small; keep it that way.
3. **Every number a coach sees must be traceable** to the data that produced it.
4. **Honest limits belong in the product.** The Method tab and the README both state what the
   model does not know. Do not quietly widen a claim.
5. **Free services only.** No paid plans, no card holds, no paid APIs.

## Conventions

- TypeScript strict mode is on. Prefer explicit types on exported functions.
- Keep analysis functions pure and side-effect free so they stay testable.
- Copy in the UI is lowercase-sentence style, plain words, no exclamation marks.
- Bans are tracked per game and keyed by side (`us` / `them`). Only picks carry across games.
- Champion names come from the dataset; never hardcode a champion list.

## Data shape

`Dataset` = `meta`, `teams`, `champions`, `recent`. Team profiles carry `roles`, `faced`,
`banned`. Champion profiles carry `picks`, `bans`, `delta`. Recent series carry per-game
`comps` and `bans`. Keep both data paths (Leaguepedia demo and in-browser GRID) producing the
same shape.
