import { ROLES, type RoleName, type Dataset, type TeamProfile, type ChampProfile } from './data'

export type Side = 'us' | 'them'
export type GameDraft = { picks: Record<Side, Partial<Record<RoleName, string>>>; bans: Record<Side, string[]> }
export type Series = { games: GameDraft[] }

export const emptyGame = (): GameDraft => ({
  picks: { us: {}, them: {} },
  bans: { us: [], them: [] },
})

export const newSeries = (): Series => ({ games: [emptyGame()] })

/** Champions picked in any game before `upto` are burned for both teams (Fearless Draft). */
export function burnedBefore(series: Series, upto: number): Map<string, { side: Side; game: number; role: RoleName }> {
  const burned = new Map<string, { side: Side; game: number; role: RoleName }>()
  series.games.slice(0, upto).forEach((g, gi) => {
    ;(['us', 'them'] as Side[]).forEach((side) => {
      ROLES.forEach((role) => {
        const ch = g.picks[side][role]
        if (ch && !burned.has(ch)) burned.set(ch, { side, game: gi + 1, role })
      })
    })
  })
  return burned
}

export function burnedIn(series: Series, gameIndex: number): Map<string, Side> {
  const m = new Map<string, Side>()
  ;(['us', 'them'] as Side[]).forEach((side) =>
    ROLES.forEach((role) => {
      const ch = series.games[gameIndex]?.picks[side][role]
      if (ch) m.set(ch, side)
    }),
  )
  return m
}

/** Every champion already used anywhere in the series (any game, either side). */
export function usedInSeries(series: Series): Set<string> {
  const s = new Set<string>()
  series.games.forEach((g) => (['us', 'them'] as Side[]).forEach((side) =>
    ROLES.forEach((role) => { const ch = g.picks[side][role]; if (ch) s.add(ch) })))
  return s
}

const norm = (v: number, max: number) => (max > 0 ? Math.min(1, v / max) : 0)

export type Recommendation = {
  champion: string
  role: RoleName
  score: number
  comfort: number
  meta: number
  oppWeak: number
  reasons: string[]
}

/**
 * Rank available champions for one role.
 * comfort: how often our team has picked it in that role (0-1)
 * meta:    champion's win-rate delta in the dataset
 * oppWeak: how badly the opponent has performed when facing that champion
 */
export function recommend(
  ds: Dataset,
  myTeam: string,
  oppTeam: string,
  role: RoleName,
  unavailable: Set<string>,
  limit = 6,
): Recommendation[] {
  const mine: TeamProfile | undefined = ds.teams[myTeam]
  const opp: TeamProfile | undefined = ds.teams[oppTeam]
  const myPool = mine?.roles?.[role] ?? []
  const maxN = myPool.reduce((a, b) => Math.max(a, b.n), 1)

  const candidates = new Map<string, { comfort: number; myWin: number; n: number }>()
  myPool.filter((p) => p.n >= 2).forEach((p) => candidates.set(p.champion, { comfort: norm(p.n, maxN), myWin: p.winRate, n: p.n }))

  // if our pool is thin, fall back to the meta champions that can play the role
  Object.entries(ds.champions).forEach(([ch, prof]: [string, ChampProfile]) => {
    const roleStat = prof.roles?.[role]
    if (!roleStat || roleStat.picks < 2) return
    if (!candidates.has(ch)) candidates.set(ch, { comfort: 0, myWin: roleStat.winRate, n: roleStat.picks })
  })

  const oppFaced = new Map((opp?.faced ?? []).map((f) => [f.champion, f]))

  const out: Recommendation[] = []
  candidates.forEach((c, champion) => {
    if (unavailable.has(champion)) return
    const prof = ds.champions[champion]
    if (!prof) return
    // shrink small samples toward 50% so a 1-0 champion does not look like a meta pick
    const shrink = c.n / (c.n + 6)
    const adjDelta = (prof.delta ?? 0) * shrink
    const meta = Math.max(-1, Math.min(1, adjDelta / 12))
    const faced = oppFaced.get(champion)
    const oppWeak = faced ? Math.max(0, Math.min(1, (60 - faced.winRate) / 40)) : 0
    const score = 0.5 * c.comfort + 0.25 * (meta + 1) / 2 + 0.25 * oppWeak
    const reasons: string[] = []
    const roleStat = mine?.roles?.[role]?.find((r) => r.champion === champion)
    if (roleStat) reasons.push(`${roleStat.n} picks, ${roleStat.winRate}% WR on ${myTeam}`)
    if (faced && faced.winRate < 50) reasons.push(`${oppTeam} ${faced.winRate}% vs it (${faced.n}g)`)
    if (prof.delta >= 3 && c.n >= 5) reasons.push(`meta ${prof.delta > 0 ? '+' : ''}${prof.delta}% WR`)
    if (!reasons.length) reasons.push(`${prof.picks} pro picks, ${prof.winRate}% WR`)
    out.push({ champion, role, score, comfort: c.comfort, meta: prof.delta, oppWeak, reasons })
  })

  return out.sort((a, b) => b.score - a.score).slice(0, limit)
}

export type BanSuggestion = { champion: string; score: number; reasons: string[] }

/**
 * Rank champions worth banning for `team` right now.
 * habit:    share of this team's games where they spend a ban on it (0-1)
 * metaBan:  how often the whole dataset bans it (0-1)
 * strength: positive win-rate delta
 */
export function banSuggestions(ds: Dataset, team: string, unavailable: Set<string>, limit = 7): BanSuggestion[] {
  const prof = ds.teams[team]
  const habit = new Map((prof?.banned ?? []).map((b) => [b.champion, b]))
  const maxShare = Math.max(1, ...(prof?.banned ?? []).map((b) => b.share))
  const maxBans = Math.max(1, ...Object.values(ds.champions).map((c) => c.bans ?? 0))
  const out: BanSuggestion[] = []
  Object.entries(ds.champions).forEach(([ch, c]) => {
    if (unavailable.has(ch)) return
    const tb = habit.get(ch)
    const h = tb ? tb.share / maxShare : 0
    const m = (c.bans ?? 0) / maxBans
    const s = Math.max(0, Math.min(1, (c.delta ?? 0) / 10))
    const score = 0.5 * h + 0.3 * m + 0.2 * s
    if (score <= 0.02) return
    const reasons: string[] = []
    if (tb && tb.share > 0) reasons.push(`${tb.share}% of ${team} bans`)
    if ((c.bans ?? 0) > 0) reasons.push(`${c.bans} bans in dataset`)
    if ((c.delta ?? 0) > 0) reasons.push(`+${c.delta}% WR`)
    out.push({ champion: ch, score, reasons: reasons.slice(0, 2) })
  })
  return out.sort((a, b) => b.score - a.score).slice(0, limit)
}

/** Draft-strength estimate from champion win-rate deltas. Honest about being a heuristic. */
export function winEstimate(ds: Dataset, series: Series, gameIndex: number, myTeam: string, oppTeam: string) {
  const g = series.games[gameIndex]
  const sum = (side: Side) =>
    ROLES.reduce((acc, role) => {
      const ch = g?.picks[side][role]
      const d = ch ? ds.champions[ch]?.delta ?? 0 : 0
      return acc + d
    }, 0)
  const us = sum('us')
  const them = sum('them')
  const p = 1 / (1 + Math.exp(-(us - them) / 12))
  const picks = (s: Side) => ROLES.filter((r) => g?.picks[s][r]).length
  const complete = picks('us') === 5 && picks('them') === 5
  return { us, them, probability: Math.round(p * 100), complete, myTeam, oppTeam }
}

export type PoolWarning = { role: RoleName; available: number; note: string }

/** How much of this team's own champion pool for a role is still available. */
export function poolDepth(ds: Dataset, team: string, role: RoleName, burned: Set<string>): number {
  const own = (ds.teams[team]?.roles?.[role] ?? []).map((p) => p.champion)
  const pool = new Set(own.length >= 4 ? own : [...own, ...Object.entries(ds.champions)
    .filter(([, prof]) => (prof.roles?.[role]?.picks ?? 0) >= 2).map(([ch]) => ch)])
  let n = 0
  pool.forEach((ch) => { if (!burned.has(ch)) n += 1 })
  return n
}

export function prepSheet(ds: Dataset, myTeam: string, oppTeam: string): string {
  const opp = ds.teams[oppTeam]
  const mine = ds.teams[myTeam]
  const lines: string[] = []
  lines.push(`# Prep sheet — ${myTeam || 'us'} vs ${oppTeam || 'them'}`)
  if (opp) {
    lines.push(`\n## Opponent form\n${oppTeam}: ${opp.wins}-${opp.games - opp.wins} (${opp.winRate}% WR) across ${opp.games} games, last seen ${opp.lastSeen}.`)
    lines.push(`\n## Their champion pool by role`)
    ROLES.forEach((role) => {
      const pool = opp.roles?.[role] ?? []
      if (!pool.length) return
      lines.push(`- **${role}**: ${pool.slice(0, 5).map((p) => `${p.champion} (${p.n}g, ${p.winRate}%)`).join(', ')}`)
    })
    const duos = (opp.combos ?? []).slice(0, 4)
    if (duos.length) lines.push(`\n## Pairs they like\n${duos.map((d) => `${d.pair.join(' + ')} (${d.n}x)`).join('; ')}`)
    const weak = (opp.faced ?? []).filter((f) => f.winRate <= 40 && f.n >= 2).slice(0, 6)
    if (weak.length) lines.push(`\n## Champions they lose to\n${weak.map((f) => `${f.champion} — ${f.winRate}% over ${f.n}g`).join('; ')}`)
    const bans = (opp.banned ?? []).slice(0, 6)
    if (bans.length) {
      lines.push(`\n## What they ban first\n${bans.map((b) => `${b.champion} — ${b.share}% of their games, average slot ${b.avgSlot}`).join('; ')}`)
      lines.push(`\n_Read: these are the champions ${oppTeam} removes before you can draft them, so treat them as unavailable and prepare a second answer in that role._`)
    }
  }
  if (mine) {
    lines.push(`\n## Our comfort picks`)
    ROLES.forEach((role) => {
      const pool = (mine.roles?.[role] ?? []).slice(0, 3)
      if (pool.length) lines.push(`- **${role}**: ${pool.map((p) => `${p.champion} (${p.n}g, ${p.winRate}%)`).join(', ')}`)
    })
  }
  lines.push(`\n## Fearless notes\nChampions picked in any earlier game of the series are gone for both teams. Plan game 2+ around the second and third comfort pick in every role, and hold one flex champion back for game 3.`)
  lines.push(`\n_Data: pro drafts from Leaguepedia, ${ds.meta.dateRange[0]} to ${ds.meta.dateRange[1]}, ${ds.meta.games} games. Generated ${ds.meta.generated}._`)
  return lines.join('\n')
}
