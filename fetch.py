import json,urllib.parse,urllib.request,time,os
API="https://lol.fandom.com/api.php"
UA={"User-Agent":"C9DraftWarRoom/1.0 (research; vanshreads@gmail.com)"}
STATE="data/state.json"; OUT="data/raw.jsonl"
def call(url,tries=3):
    for t in range(tries):
        try:
            r=urllib.request.Request(url,headers=UA)
            with urllib.request.urlopen(r,timeout=40) as f:
                d=json.loads(f.read().decode())
            if "error" in d:
                if d["error"].get("code")=="ratelimited":
                    time.sleep(12); continue
                return None,d["error"].get("info","")[:150]
            return d,None
        except Exception as e:
            time.sleep(5); last=str(e)
    return None,"timeout"
fields=("SG.GameId=GameId,SG.Team1=Team1,SG.Team2=Team2,SG.WinTeam=WinTeam,SG.DateTime_UTC=DateTime_UTC,"
        "SG.Tournament=Tournament,SG.OverviewPage=OverviewPage,SG.Gamename=Gamename,SG.MatchId=MatchId,"
        "SP.Team=PlayerTeam,SP.Champion=Champion,SP.Role=Role,SP.Name=PlayerName,SP.Link=PlayerLink")
WHERE="SG.DateTime_UTC >= '2025-06-01' AND (SG.Tournament LIKE '%LCK%' OR SG.Tournament LIKE '%LPL%' OR SG.Tournament LIKE '%LEC%' OR SG.Tournament LIKE '%LCS%' OR SG.Tournament LIKE '%LTA%' OR SG.Tournament LIKE '%CBLOL%' OR SG.Tournament LIKE '%VCS%' OR SG.Tournament LIKE '%PCS%' OR SG.Tournament LIKE '%LJL%' OR SG.Tournament LIKE '%LLA%' OR SG.Tournament LIKE '%LCP%' OR SG.Tournament LIKE '%Worlds%' OR SG.Tournament LIKE '%MSI%' OR SG.Tournament LIKE '%First Stand%')"
base=("tables=ScoreboardGames=SG,ScoreboardPlayers=SP&join_on=SG.GameId=SP.GameId&fields="+fields+
      "&where="+urllib.parse.quote(WHERE)+"&order_by=SG.DateTime_UTC&limit=500")
st=json.load(open(STATE)) if os.path.exists(STATE) else {"offset":0,"done":False}
deadline=time.time()+100
while not st["done"] and time.time()<deadline:
    d,err=call(API+"?action=cargoquery&format=json&"+base+f"&offset={st['offset']}")
    if err: print("ERR",err,flush=True); break
    got=[g["title"] for g in d.get("cargoquery",[])]
    with open(OUT,"a") as f:
        for g in got: f.write(json.dumps(g)+"\n")
    st["offset"]+=len(got)
    if len(got)<500: st["done"]=True
    json.dump(st,open(STATE,"w"))
    print("offset",st["offset"],"done",st["done"],flush=True)
    time.sleep(3)
print("STATE",st,flush=True)
