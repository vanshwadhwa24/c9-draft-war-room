"""Convert the official GRID Sky's The Limit 2026 LoL CSVs into Draft War Room datasets.

Usage:
  python3 scripts/grid_ingest.py /path/to/stl-hackathon-2026-grid-starter public/data-grid

Reads meta/games.csv, meta/rosters.csv, meta/teams.csv and (optionally) lol/series.csv.
Roles are not in the GRID feed, so each champion is mapped to the role it is most
often played in public pro data (public/data/champions.json from Leaguepedia).
"""
import csv, json, os, sys, collections

ROLES = ["Top", "Jungle", "Mid", "Bot", "Support"]

def pct(a, b): return round(100 * a / b, 1) if b else 0.0

def role_prior(champ_index):
    prior = {}
    for champ, prof in champ_index.items():
        roles = prof.get("roles") or {}
        if not roles: continue
        best = max(roles.items(), key=lambda kv: kv[1]["picks"])
        prior[champ] = (best[0], [r for r, _ in sorted(roles.items(), key=lambda kv: -kv[1]["picks"])])
    return prior

def main(src, out):
    meta = os.path.join(src, "meta")
    games = list(csv.DictReader(open(os.path.join(meta, "games.csv"), encoding="utf-8")))
    rosters = list(csv.DictReader(open(os.path.join(meta, "rosters.csv"), encoding="utf-8")))
    os.makedirs(out, exist_ok=True)
    champ_index = json.load(open("public/data/champions.json", encoding="utf-8")) if os.path.exists("public/data/champions.json") else {}
    prior = role_prior(champ_index)

    game_info = {g["game_id"]: g for g in games}
    comps = collections.defaultdict(lambda: collections.defaultdict(list))
    for r in rosters:
        if r.get("participation_status") not in ("active", "", None): continue
        comps[r["game_id"]][r["team_id"]].append((r["character_name"], r["player_name"], r["side"]))

    teams = collections.defaultdict(lambda: {"games": 0, "wins": 0, "roles": collections.defaultdict(collections.Counter),
                                             "roleWins": collections.defaultdict(collections.Counter), "combos": collections.Counter(),
                                             "faced": collections.defaultdict(lambda: {"n": 0, "wins": 0}), "lastSeen": "", "champs": collections.Counter()})
    champs = collections.defaultdict(lambda: {"picks": 0, "wins": 0, "roles": collections.defaultdict(lambda: {"picks": 0, "wins": 0}),
                                              "teams": collections.Counter()})
    series = collections.defaultdict(list)
    unresolved = 0

    for gid, info in game_info.items():
        winner = info["winner_team_id"]
        date = (info.get("started_at") or "")[:10]
        tmap = {info["team1_id"]: info["team1_name"], info["team2_id"]: info["team2_name"]}
        side = {info["team1_id"]: info["team1_side"], info["team2_id"]: info["team2_side"]}
        draft = {}
        for tid, players in comps.get(gid, {}).items():
            if len(players) < 5: continue
            roles, used = {}, set()
            # first pass: champions with a confident prior
            for champ, player, _ in players:
                p = prior.get(champ)
                if p and p[0] not in roles:
                    roles[p[0]] = champ; used.add(champ)
            # second pass: remaining champions fill remaining roles by prior ordering
            rest = [c for c, _, _ in players if c not in used]
            for champ in rest:
                order = (prior.get(champ) or ("", ROLES))[1]
                for role in list(order) + ROLES:
                    if role in ROLES and role not in roles:
                        roles[role] = champ; break
                else:
                    unresolved += 1
            draft[tid] = roles
        if len(draft) < 2: continue
        for tid, roles in draft.items():
            if len(roles) < 4: continue
            name = tmap.get(tid, tid); won = tid == winner
            t = teams[name]; t["games"] += 1
            if won: t["wins"] += 1
            t["lastSeen"] = max(t["lastSeen"], date)
            cl = []
            for role, champ in roles.items():
                t["roles"][role][champ] += 1; t["champs"][champ] += 1; cl.append(champ)
                if won: t["roleWins"][role][champ] += 1
                c = champs[champ]; c["picks"] += 1; c["teams"][name] += 1
                if won: c["wins"] += 1
                rr = c["roles"][role]; rr["picks"] += 1
                if won: rr["wins"] += 1
            for opp, oroles in draft.items():
                if opp == tid: continue
                for champ in set(oroles.values()):
                    f = t["faced"][champ]; f["n"] += 1
                    if won: f["wins"] += 1
            cl = sorted(set(cl))
            for i in range(len(cl)):
                for j in range(i + 1, len(cl)):
                    t["combos"][f"{cl[i]}|{cl[j]}"] += 1
        series[info["series_id"]].append({
            "gameId": gid, "winner": tmap.get(winner, ""), "date": date,
            "patch": info.get("patch", ""), "comps": {tmap.get(t, t): d for t, d in draft.items()},
            "teams": [info["team1_name"], info["team2_name"]], "gameNumber": info.get("game_number", ""),
        })

    team_out = {}
    for name, t in teams.items():
        team_out[name] = {
            "games": t["games"], "wins": t["wins"], "winRate": pct(t["wins"], t["games"]), "lastSeen": t["lastSeen"],
            "roles": {role: [{"champion": c, "n": n, "winRate": pct(t["roleWins"][role][c], n)} for c, n in cnt.most_common(12)]
                      for role, cnt in t["roles"].items()},
            "combos": [{"pair": p.split("|"), "n": n} for p, n in t["combos"].most_common(10) if n >= 2],
            "topChampions": [{"champion": c, "n": n} for c, n in t["champs"].most_common(15)],
            "faced": sorted([{"champion": c, "n": v["n"], "winRate": pct(v["wins"], v["n"])} for c, v in t["faced"].items() if v["n"] >= 2],
                            key=lambda x: -x["n"])[:25],
        }
    champ_out = {}
    for c, v in champs.items():
        if v["picks"] < 3: continue
        wr = pct(v["wins"], v["picks"])
        champ_out[c] = {"picks": v["picks"], "wins": v["wins"], "winRate": wr, "delta": round(wr - 50, 1),
                        "roles": {r: {"picks": s["picks"], "winRate": pct(s["wins"], s["picks"])} for r, s in v["roles"].items()},
                        "teams": [{"team": t, "n": n} for t, n in v["teams"].most_common(5)]}
    recent = []
    for sid, gs in sorted(series.items(), key=lambda kv: max(x["date"] for x in kv[1]), reverse=True)[:400]:
        gs = sorted(gs, key=lambda x: x["date"])
        recent.append({"matchId": sid, "date": gs[-1]["date"], "tournament": "", "teams": gs[-1]["teams"],
                       "games": [{"gameId": g["gameId"], "winner": g["winner"], "comps": g["comps"]} for g in gs]})
    total_games = sum(len(v) for v in series.values())
    dates = [(g.get("started_at") or "")[:10] for g in game_info.values() if g.get("started_at")]
    json.dump({"generated": "grid", "games": total_games, "picks": sum(c["picks"] for c in champs.values()),
               "teams": len(team_out), "champions": len(champ_out),
               "dateRange": [min(dates), max(dates)] if dates else ["", ""]}, open(f"{out}/meta.json", "w"), indent=1)
    json.dump(team_out, open(f"{out}/teams.json", "w"), separators=(",", ":"))
    json.dump(champ_out, open(f"{out}/champions.json", "w"), separators=(",", ":"))
    json.dump(recent, open(f"{out}/recent.json", "w"), separators=(",", ":"))
    print(json.dumps({"games": total_games, "teams": len(team_out), "champions": len(champ_out),
                      "unresolved_roles": unresolved, "dates": [min(dates), max(dates)]}, indent=1))

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "public/data-grid")
