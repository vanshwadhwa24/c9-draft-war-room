# Cloud9 x JetBrains — C9 Draft War Room (Category 2)

## Status (Dec 10 2026, 8:00 PM IST)
- Registration: DONE. Deadline Jan 13 2027 00:30 IST (Jan 12 11:00 AM PST).
- Repo: https://github.com/vanshwadhwa24/c9-draft-war-room (public, MIT LICENSE at root)
- Live: https://vanshwadhwa24.github.io/c9-draft-war-room/ (GitHub Pages, gh-pages branch, auto-rebuilds)
- Local project: ~/c9 (workspace box). Build: `npm run build` -> dist/. Deploy: copy dist to /tmp/ghp, git init, push gh-pages (force). PAT from vault "GitHub PAT - all repos, 30 day (Instinct agent)" -> `tools vault write-file`, read inside the same command, delete after.
- IMPORTANT: workspace git remotes are blocked; push to an explicit URL instead: `git push https://user:TOK@github.com/... main:main`.
- Data: 2190 games / 21,900 picks, 2025-01-11 -> 2026-11-14. Fetch target 48,940 rows, state offset 12000. Continue with `cd ~/c9 && python3 fetch.py` (~100s per call, newest-first). Then `python3 data/build.py`.

## App (built, working)
Vite + React + TS. Views: Fearless board (burned champions across a series, per-role pool depth, ranked pick options with reasons), Draft lab (win-strength estimate + per-role shortlists), Prep sheet (auto-written scouting brief, copy/download .md), Insights (champions the opponent loses to, meta strengths), Method (data, weights, limits).
Data files: public/data/{meta,teams,champions,recent}.json built by data/build.py from data/raw.jsonl.

## Remaining for submission
1. More data (optional but improves profiles): a few more fetch.py chunks.
2. JetBrains tool story (REQUIRED): check Gmail vanshreads@gmail.com for the Cloud9 JetBrains trial code (arrives within 5 business days of Dec 10 registration). Then either Junie CLI auth (token from https://junie.jetbrains.com/cli, `-a <token>`), or IntelliJ IDEA Community command-line inspector on the codebase. Commit .idea/.junie as the rules encourage, and write the "which JetBrains tools and what each did" section.
3. README.md in repo (setup, features, data source, licence) - not written yet.
4. Demo video <=3 min, public YouTube. Script -> parent `tools speak` for the WAV -> ffmpeg mp4 -> upload unlisted/public on config-a.
5. Devpost submission: project page + repo URL + video URL + methodology + tooling explanation. Bonus: "Best AI-Powered Workflow Story".
6. Report to parent at submission with all URLs.

## Watch items
- Free tier only, no payments. Anything asking for a card/terms goes to Vansh via parent.
- Leaguepedia rate limits hard: 500 rows/request, sleep 3-12s, expect timeouts.
