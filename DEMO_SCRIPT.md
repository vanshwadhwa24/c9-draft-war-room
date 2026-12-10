# Demo video — Draft War Room (target 2:40, hard limit 3:00)

Public on YouTube, unlisted is not allowed by the rules, so it goes up as Public.
Resolution 1920x1080. Voiceover from the narration below, one continuous read.

## Narration (read this exactly; ~330 words, about 2:30 at a calm pace)

Fearless Draft changed how a League series is planned. A champion you pick in game one is
gone for the rest of the series, for both teams. Coaches have to think three games ahead.
Most draft tools still show one draft. Draft War Room is built around the series.

This is the Worlds 2026 final, loaded straight from pro data. Four games, both teams, forty
champions burned. Every ban sits in the order it was spent, and every pick is in its role.
The board shows what is gone and which team took it.

Under each team, five counters show how much of that team's own pool is left, role by role.
When a role is about to run dry you see it before the draft, not after.

Click a slot and the app ranks what is still available, with the reasons. Comfort on our
team, champion strength across the dataset, and how badly the opponent has performed against
it. The numbers sit on the row, so a coach can disagree with the ranking.

Bans are the other half of the job. Click a ban slot and it ranks who is worth removing, from
how often this team actually bans the champion and in which slot. The insights tab turns that
into a read on the opponent: what they ban first, and which champions they lose to.

The prep sheet is one click. Form, pool by role, the pairs they like, the champions they lose
to, what they ban first, and a note on how to spend comfort picks across three games. Copy it,
or download it as Markdown.

For data there are two options. The demo set is public Leaguepedia scoreboards, twenty-four
hundred pro games. Or drop the official GRID exports into the browser: thirty-eight hundred
games, parsed locally, nothing uploaded.

It runs as a static site. No login, no server, no build step for a judge. Pick your team, pick
the opponent, and start game one.

## Storyboard (what is on screen for each paragraph)

| # | Screen | Beat |
|---|---|---|
| 1 | Fearless board, empty game 1 | the problem: one draft vs a series |
| 2 | "Load a real series" clicked, game 1 full of picks and bans | series loads, 40 burned |
| 3 | Game 3 tab | burned champions, pool depth counters |
| 4 | Pick slot open, ranked options with reasons | ranked picks |
| 5 | Ban slot open, ban suggestions | ban intelligence |
| 6 | Insights tab | what they ban first, what they lose to |
| 7 | Prep sheet tab, scrolled to the ban section | prep sheet |
| 8 | GRID files dropped, header shows 3,817 games | official data, in the browser |
| 9 | Method tab | honest limits |
| 10 | Title card: live URL + repo URL | close |

## End card text

```
Draft War Room
vanshwadhwa24.github.io/c9-draft-war-room
github.com/vanshwadhwa24/c9-draft-war-room
```

## Notes

- No claim about which tools built it in the narration; the Devpost write-up carries the
  tooling explanation, so the audio does not need re-recording if that changes.
- Music: none. Silence under a voice reads as confidence; a stock loop reads as filler.
