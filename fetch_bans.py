import json, urllib.parse, urllib.request, time, os

API = "https://lol.fandom.com/api.php"
UA = {"User-Agent": "C9DraftWarRoom/1.0 (research; vanshreads@gmail.com)"}
STATE = "data/bans_state.json"
OUT = "data/bans.jsonl"

WHERE = ("SG.DateTime_UTC >= '2025-06-01' AND (SG.Tournament LIKE '%LCK%' OR SG.Tournament LIKE '%LPL%' "
         "OR SG.Tournament LIKE '%LEC%' OR SG.Tournament LIKE '%LCS%' OR SG.Tournament LIKE '%LTA%' "
         "OR SG.Tournament LIKE '%Worlds%' OR SG.Tournament LIKE '%MSI%' OR SG.Tournament LIKE '%First Stand%') "
         "AND SG.Tournament NOT LIKE '%Academy%' AND SG.Tournament NOT LIKE '%Challengers%' "
         "AND SG.Tournament NOT LIKE '%Youth%'")

FIELDS = ("SG.GameId=GameId,SG.MatchId=MatchId,SG.Team1=Team1,SG.Team2=Team2,SG.WinTeam=WinTeam,"
          "SG.Team1Bans=Team1Bans,SG.Team2Bans=Team2Bans,SG.Team1Picks=Team1Picks,SG.Team2Picks=Team2Picks,"
          "SG.DateTime_UTC=DateTime_UTC,SG.Tournament=Tournament")


def call(url, tries=6):
    last = ""
    for _ in range(tries):
        try:
            r = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(r, timeout=40) as f:
                d = json.loads(f.read().decode())
            if "error" in d:
                if d["error"].get("code") == "ratelimited":
                    time.sleep(12)
                    continue
                return None, d["error"].get("info", "")[:150]
            return d, None
        except Exception as e:
            last = str(e)
            time.sleep(5)
    return None, "timeout " + last


def main():
    st = json.load(open(STATE)) if os.path.exists(STATE) else {"offset": 0, "done": False}
    base = ("tables=ScoreboardGames=SG&fields=" + urllib.parse.quote(FIELDS) +
            "&where=" + urllib.parse.quote(WHERE) + "&order_by=SG.DateTime_UTC+DESC&limit=500")
    deadline = time.time() + 100
    while not st["done"] and time.time() < deadline:
        d, err = call(API + "?action=cargoquery&format=json&" + base + f"&offset={st['offset']}")
        if err:
            print("ERR", err, flush=True)
            break
        got = [g["title"] for g in d.get("cargoquery", [])]
        with open(OUT, "a") as f:
            for g in got:
                f.write(json.dumps(g) + "\n")
        st["offset"] += len(got)
        if len(got) < 500:
            st["done"] = True
        json.dump(st, open(STATE, "w"))
        print("offset", st["offset"], "done", st["done"], flush=True)
        time.sleep(3)
    print("STATE", st, flush=True)


if __name__ == "__main__":
    main()
