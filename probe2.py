import json,urllib.parse,urllib.request,time
API="https://lol.fandom.com/api.php"
def q(params,tries=6):
    p={"action":"cargoquery","format":"json","limit":"2"}
    p.update(dict(urllib.parse.parse_qsl(params)))
    url=API+"?"+urllib.parse.urlencode(p)
    last=""
    for t in range(tries):
        try:
            r=urllib.request.Request(url,headers={"User-Agent":"C9DraftWarRoom/1.0 (research; vanshreads@gmail.com)"})
            with urllib.request.urlopen(r,timeout=30) as f:
                d=json.loads(f.read().decode())
            if "error" in d:
                last=d["error"].get("code","")+":"+d["error"].get("info","")[:60]
                if d["error"].get("code")=="ratelimited":
                    time.sleep(6*(t+1)); continue
                return {"error":last}
            return d
        except Exception as e:
            last=str(e); time.sleep(3*(t+1))
    return {"error":last}
tests=[("ScoreboardPlayers","DateTime_UTC"),("ScoreboardPlayers","Patch"),("ScoreboardPlayers","Team1"),
       ("ScoreboardPlayers","Win"),("ScoreboardPlayers","OverviewPage"),("ScoreboardPlayers","Tournament"),
       ("ScoreboardPlayers","Link"),("ScoreboardPlayers","MatchId"),("ScoreboardPlayers","IngameRole"),
       ("ScoreboardBans","GameId,Team,Champion"),("ScoreboardPicks","GameId,Team,Champion"),
       ("ScoreboardGames","Team1Bans"),("ScoreboardGames","Team1Picks"),("ScoreboardGames","MatchId"),("ScoreboardGames","Winner")]
for tbl,f in tests:
    d=q(f"tables={tbl}&fields=GameId,{f}")
    if "error" in d: print(f"{tbl}.{f}: ERR {d['error']}")
    else:
        rows=d.get("cargoquery",[])
        print(f"{tbl}.{f}: OK", json.dumps(rows[0]['title'])[:160] if rows else "(no rows)")
    time.sleep(1.2)
