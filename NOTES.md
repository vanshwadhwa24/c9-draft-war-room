# Cloud9 x JetBrains — C9 Draft War Room (Category 2)

## Status
- Registration: DONE (Dec 10 2026, 6:59 PM IST). Devpost: https://devpost.com/submit-to/31571-cloud9-x-jetbrains-sky-s-the-limit-hackathon-2026/manage/submissions
- Deadline: Jan 13 2027 00:30 IST (Jan 12 2027 11:00 AM PST). 33 days.
- JetBrains tool: Junie CLI 26.12.1 (4289.3) installed at ~/.local/bin/junie. Needs auth: `-a <token>` from https://junie.jetbrains.com/cli (JetBrains account) or BYOK (--openai-api-key etc). No API keys available. Hackathon trial codes emailed to vanshreads@gmail.com within 5 business days of registering -> CHECK GMAIL.
- Data: Leaguepedia Cargo API. ScoreboardPlayers + ScoreboardGames join works.
  - `python3 ~/c9/fetch.py` = resumable fetch (state in data/state.json, rows appended to data/raw.jsonl, ~100s per call, 500 rows/request, 3-12s rate limit).
  - Filter: 2025-06-01+, tier-1 tournaments by Tournament LIKE. ~93k rows total for 2025+ tier1; 2025-06-01 subset unknown, ~2 chunks per run.
  - Bans/picks columns in ScoreboardGames throw MWException (not queryable). Picks come from ScoreboardPlayers (Champion per player per game) — sufficient for Fearless logic.
- No repo yet. GitHub PAT cannot create repos -> create in browser (github.com/new, public, LICENSE).

## App plan (Category 2)
Vite + React + TS, static build, deploy Cloudflare Pages (wrangler already used for edge-desk).
1. Fearless Draft board: series-level champion pool that burns picks across games 1..5, per team; bans reset each game.
2. Opponent tendency profiles from pro data: champion pool by role, pick rate, first-pick patterns, comfort vs meta.
3. Prep sheet generator: auto-written scouting brief per opponent.
4. Live draft recommendations: given current pick state + fearless burned pool, rank available champions per role.
5. Win-probability / "how to win" insights from draft composition vs historical outcomes.

## Next actions
1. Finish data fetch (a few more 100s chunks), build data/build_dataset.py -> public/data/*.json
2. Scaffold app, implement features, deploy
3. JetBrains tool story: try junie auth (needs JetBrains account); fallback = IntelliJ IDEA Community command-line inspector on the codebase; commit .junie/.idea as encouraged
4. Demo video via parent tools speak + ffmpeg, upload unlisted YouTube
5. Devpost submission + report to parent
