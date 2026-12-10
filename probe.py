import json,urllib.parse,urllib.request,time
API="https://lol.fandom.com/api.php"
def q(params,tries=4):
    p={"action":"cargoquery","format":"json","limit":"5"}
    p.update(dict(urllib.parse.parse_qsl(params)))
    url=API+"?"+urllib.parse.urlencode(p)
    for t in range(tries):
        try:
            r=urllib.request.Request(url,headers={"User-Agent":"C9DraftWarRoom/1.0 (research; contact vanshreads@gmail.com)"})
            with urllib.request.urlopen(r,timeout=30) as f:
                return json.loads(f.read().decode())
        except Exception as e:
            last=str(e); time.sleep(2*(t+1))
    return {"error":last}
combos={
 "games_basic":"tables=ScoreboardGames&fields=GameId,Team1,Team2,WinTeam,DateTime_UTC,Tournament,OverviewPage,Gamename",
 "games_bans":"tables=ScoreboardGames&fields=GameId,Team1Ban1,Team1Ban2,Team1Ban3,Team1Ban4,Team1Ban5,Team2Ban1",
 "games_picks":"tables=ScoreboardGames&fields=GameId,Team1Pick1,Team2Pick1",
 "games_patch":"tables=ScoreboardGames&fields=GameId,Patch",
 "players":"tables=ScoreboardPlayers&fields=GameId,Name,Team,Champion,Role,OverviewPage",
 "picks_table":"tables=ScoreboardPicks&fields=GameId,Team,Champion,Role",
 "bans_table":"tables=ScoreboardBans&fields=GameId,Team,Champion",
}
for k,v in combos.items():
    d=q(v)
    if "error" in d: print(k,"ERR",d["error"]); continue
    rows=d.get("cargoquery",[])
    print(k,"OK rows",len(rows))
    if rows: print("  keys",list(rows[0]["title"].keys())[:12]); print("  sample",json.dumps(rows[0]["title"])[:300])
    time.sleep(1)
