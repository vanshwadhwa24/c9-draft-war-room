import json,os,collections,datetime
RAW="data/raw.jsonl"; OUT="public/data"
os.makedirs(OUT,exist_ok=True)
seen=set(); games={}; picks=[]
# bans: data/bans.jsonl from fetch_bans.py (Leaguepedia ScoreboardGames.Team1Bans/Team2Bans,
# comma separated in draft order). Games without a row simply have no ban data.
bans_by_game={}
ban_count=collections.Counter()
team_ban_games=collections.Counter()
team_bans=collections.defaultdict(lambda: collections.defaultdict(list))
if os.path.exists("data/bans.jsonl"):
    for line in open("data/bans.jsonl"):
        r=json.loads(line)
        gid=r.get("GameId","")
        if not gid: continue
        t1,t2=r.get("Team1",""),r.get("Team2","")
        b1=[c.strip() for c in (r.get("Team1Bans") or "").split(",") if c.strip()]
        b2=[c.strip() for c in (r.get("Team2Bans") or "").split(",") if c.strip()]
        if not b1 and not b2: continue
        bans_by_game[gid]={t1:b1,t2:b2}
        for team,lst in ((t1,b1),(t2,b2)):
            team_ban_games[team]+=1
            for i,ch in enumerate(lst):
                ban_count[ch]+=1
                team_bans[team][ch].append(i+1)

ROLEMAP={"top":"Top","jungle":"Jungle","mid":"Mid","bot":"Bot","support":"Support","":"?"}
for line in open(RAW):
    r=json.loads(line)
    gid=r.get("GameId","")
    if not gid: continue
    key=(gid,r.get("PlayerName",""))
    if key in seen: continue
    seen.add(key)
    if gid not in games:
        games[gid]={"gameId":gid,"matchId":r.get("MatchId") or gid.rsplit("_",1)[0],
                    "date":(r.get("DateTime UTC") or r.get("DateTime_UTC") or "")[:10],
                    "tournament":r.get("Tournament",""),"overviewPage":r.get("OverviewPage",""),
                    "gameName":r.get("Gamename",""),"team1":r.get("Team1",""),"team2":r.get("Team2",""),
                    "winner":r.get("WinTeam","")}
    role=ROLEMAP.get((r.get("Role") or "").strip().lower(),r.get("Role") or "?")
    if r.get("Champion"):
        picks.append({"gameId":gid,"team":r.get("PlayerTeam",""),"champion":r["Champion"],
                      "role":role,"player":r.get("PlayerName","")})
print("games",len(games),"picks",len(picks),"games with bans",len(bans_by_game))
# per game team comps
comp=collections.defaultdict(lambda: collections.defaultdict(dict))
for p in picks:
    comp[p["gameId"]][p["team"]][p["role"]]=p["champion"]
# team profiles
teams=collections.defaultdict(lambda:{"games":0,"wins":0,"faced":collections.defaultdict(lambda:{"n":0,"wins":0}),"roles":collections.defaultdict(collections.Counter),
    "roleWins":collections.defaultdict(collections.Counter),"combos":collections.Counter(),"lastSeen":"","champs":collections.Counter()})
champs=collections.defaultdict(lambda:{"picks":0,"wins":0,"roles":collections.defaultdict(lambda:{"picks":0,"wins":0}),"teams":collections.Counter()})
for gid,g in games.items():
    if not g["winner"]: continue
    for team,roles in comp.get(gid,{}).items():
        if len(roles)<4: continue
        t=teams[team]; t["games"]+=1
        won = team==g["winner"]
        if won: t["wins"]+=1
        t["lastSeen"]=max(t["lastSeen"],g["date"])
        cl=list(roles.values())
        for role,ch in roles.items():
            t["roles"][role][ch]+=1; t["champs"][ch]+=1
            if won: t["roleWins"][role][ch]+=1
            c=champs[ch]; c["picks"]+=1; c["teams"][team]+=1
            if won: c["wins"]+=1
            rr=c["roles"][role]; rr["picks"]+=1
            if won: rr["wins"]+=1
        for opp,oroles in comp.get(gid,{}).items():
            if opp==team or len(oroles)<4: continue
            for ch in set(oroles.values()):
                f=t["faced"][ch]; f["n"]+=1
                if won: f["wins"]+=1
        cl=sorted(set(cl))
        for i in range(len(cl)):
            for j in range(i+1,len(cl)):
                t["combos"][f"{cl[i]}|{cl[j]}"]+=1
def pct(a,b): return round(100*a/b,1) if b else 0
team_out={}
for name,t in teams.items():
    team_out[name]={"games":t["games"],"wins":t["wins"],"winRate":pct(t["wins"],t["games"]),"lastSeen":t["lastSeen"],
      "roles":{role:[{"champion":ch,"n":n,"winRate":pct(t["roleWins"][role][ch],n)} for ch,n in cnt.most_common(12)] for role,cnt in t["roles"].items()},
      "combos":[{"pair":p.split("|"),"n":n} for p,n in t["combos"].most_common(10) if n>=2],
      "topChampions":[{"champion":c,"n":n} for c,n in t["champs"].most_common(15)],
      "banGames":team_ban_games.get(name,0),
      "banned":[{"champion":ch,"n":len(slots),"avgSlot":round(sum(slots)/len(slots),1),
                  "share":pct(len(slots),team_ban_games.get(name,0))}
                 for ch,slots in sorted(team_bans.get(name,{}).items(),key=lambda kv:(-len(kv[1]),sum(kv[1])/len(kv[1])))[:15]],
      "faced":sorted([{"champion":c,"n":v["n"],"winRate":pct(v["wins"],v["n"])} for c,v in t["faced"].items() if v["n"]>=2],key=lambda x:-x["n"])[:25]}
champ_out={}
for ch,c in champs.items():
    if c["picks"]<3: continue
    wr=pct(c["wins"],c["picks"])
    champ_out[ch]={"bans":ban_count.get(ch,0),"picks":c["picks"],"wins":c["wins"],"winRate":wr,"delta":round(wr-50,1),
      "roles":{r:{"picks":v["picks"],"winRate":pct(v["wins"],v["picks"])} for r,v in c["roles"].items()},
      "teams":[{"team":t,"n":n} for t,n in c["teams"].most_common(5)]}
series=collections.defaultdict(list)
for gid,g in games.items(): series[g["matchId"]].append(g)
recent=[]
for mid,gs in sorted(series.items(),key=lambda kv:max(x["date"] for x in kv[1]),reverse=True)[:300]:
    gs=sorted(gs,key=lambda x:x["date"])
    recent.append({"matchId":mid,"date":gs[-1]["date"],"tournament":gs[-1]["tournament"],
      "teams":[gs[-1]["team1"],gs[-1]["team2"]],
      "games":[{"gameId":g["gameId"],"winner":g["winner"],"comps":comp.get(g["gameId"],{}),
                 "bans":bans_by_game.get(g["gameId"],{})} for g in gs]})
json.dump({"generated":datetime.date.today().isoformat(),"games":len(games),"picks":len(picks),
  "teams":len(team_out),"champions":len(champ_out),"gamesWithBans":sum(1 for gid in games if gid in bans_by_game),
  "dateRange":[min(g["date"] for g in games.values()),max(g["date"] for g in games.values())]},open(f"{OUT}/meta.json","w"),indent=1)
json.dump(team_out,open(f"{OUT}/teams.json","w"),separators=(",",":"))
json.dump(champ_out,open(f"{OUT}/champions.json","w"),separators=(",",":"))
json.dump(recent,open(f"{OUT}/recent.json","w"),separators=(",",":"))
print(open(f"{OUT}/meta.json").read())
print("sizes",{f:os.path.getsize(f"{OUT}/{f}") for f in os.listdir(OUT)})
