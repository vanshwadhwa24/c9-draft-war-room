/**
 * In-browser ingest of the official GRID Sky's The Limit 2026 dataset.
 * Reads meta/games.csv + meta/rosters.csv (+ teams.csv) from the starter repo,
 * builds the same dataset shape the app uses elsewhere. Nothing leaves the browser.
 *
 * Roles are not in the GRID feed, so each champion is mapped to the role it is most
 * often played in public pro data (the bundled champions.json from Leaguepedia).
 */
import type { Dataset, RoleName, TeamProfile, ChampProfile } from './data'
import { ROLES } from './data'

export function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ } else quoted = false
      } else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = '' }
    else if (c !== '\r') field += c
  }
  if (field.length || row.length) { row.push(field); rows.push(row) }
  return rows
}

function toObjects(text: string): Record<string, string>[] {
  const rows = parseCSV(text)
  if (!rows.length) return []
  const head = rows[0].map((h) => h.trim())
  return rows.slice(1).filter((r) => r.length > 1).map((r) => {
    const o: Record<string, string> = {}
    head.forEach((h, i) => { o[h] = (r[i] ?? '').trim() })
    return o
  })
}

const pct = (a: number, b: number) => (b ? Math.round((1000 * a) / b) / 10 : 0)

type RolePrior = Map<string, RoleName[]>

function buildPriors(champions: Record<string, ChampProfile>): RolePrior {
  const prior: RolePrior = new Map()
  Object.entries(champions).forEach(([champ, prof]) => {
    const roles = Object.entries(prof.roles ?? {}) as [RoleName, { picks: number }][]
    if (!roles.length) return
    prior.set(champ, roles.sort((a, b) => b[1].picks - a[1].picks).map(([r]) => r))
  })
  return prior
}

export type GridFiles = { games: string; rosters: string; teams?: string }

export function ingestGrid(files: GridFiles, priorChampions: Record<string, ChampProfile>): Dataset {
  const games = toObjects(files.games)
  const rosters = toObjects(files.rosters)
  const priors = buildPriors(priorChampions)

  const comps = new Map<string, Map<string, { champ: string; player: string }[]>>()
  rosters.forEach((r) => {
    if (r.participation_status && r.participation_status !== 'active') return
    if (!r.game_id || !r.team_id || !r.character_name) return
    if (!comps.has(r.game_id)) comps.set(r.game_id, new Map())
    const byTeam = comps.get(r.game_id)!
    if (!byTeam.has(r.team_id)) byTeam.set(r.team_id, [])
    byTeam.get(r.team_id)!.push({ champ: r.character_name, player: r.player_name })
  })

  type TeamAcc = TeamProfile & {
    roleCounts: Record<string, Record<string, number>>
    roleWins: Record<string, Record<string, number>>
    faced: Record<string, { n: number; wins: number }>
    combos: Record<string, number>
    champs: Record<string, number>
  }
  const teams = new Map<string, TeamAcc>()
  const champs = new Map<string, { picks: number; wins: number; roles: Record<string, { picks: number; wins: number }>; teams: Record<string, number> }>()
  const seriesMap = new Map<string, { date: string; teams: string[]; games: { gameId: string; winner: string; comps: Record<string, Record<string, string>>; bans: Record<string, string[]> }[] }>()

  const blank = (): TeamAcc => ({
    games: 0, wins: 0, winRate: 0, lastSeen: '', roles: {}, combos: [], topChampions: [], faced: [],
    roleCounts: {}, roleWins: {}, champs: {},
  } as unknown as TeamAcc)

  let used = 0
  games.forEach((g) => {
    const gid = g.game_id
    const byTeam = comps.get(gid)
    if (!byTeam || byTeam.size < 2) return
    const names: Record<string, string> = { [g.team1_id]: g.team1_name, [g.team2_id]: g.team2_name }
    const winner = g.winner_team_id
    const date = (g.started_at ?? '').slice(0, 10)
    const drafts: Record<string, Record<RoleName, string>> = {}
    byTeam.forEach((players, tid) => {
      if (players.length < 5) return
      const roles: Partial<Record<RoleName, string>> = {}
      const seen = new Set<string>()
      players.forEach((p) => {
        const order = priors.get(p.champ)
        const first = order?.[0]
        if (first && !roles[first]) { roles[first] = p.champ; seen.add(p.champ) }
      })
      players.filter((p) => !seen.has(p.champ)).forEach((p) => {
        const order = priors.get(p.champ) ?? ROLES
        for (const role of order) {
          if (!roles[role]) { roles[role] = p.champ; break }
        }
      })
      if (Object.keys(roles).length >= 4) drafts[tid] = roles as Record<RoleName, string>
    })
    if (Object.keys(drafts).length < 2) return
    used += 1

    Object.entries(drafts).forEach(([tid, roles]) => {
      const name = names[tid] ?? tid
      const won = tid === winner
      if (!teams.has(name)) teams.set(name, blank())
      const t = teams.get(name)!
      t.games += 1
      if (won) t.wins += 1
      if (date > t.lastSeen) t.lastSeen = date
      const picked: string[] = []
      ;(Object.entries(roles) as [RoleName, string][]).forEach(([role, champ]) => {
        t.roleCounts[role] = t.roleCounts[role] ?? {}
        t.roleCounts[role][champ] = (t.roleCounts[role][champ] ?? 0) + 1
        t.champs[champ] = (t.champs[champ] ?? 0) + 1
        picked.push(champ)
        if (won) {
          t.roleWins[role] = t.roleWins[role] ?? {}
          t.roleWins[role][champ] = (t.roleWins[role][champ] ?? 0) + 1
        }
        if (!champs.has(champ)) champs.set(champ, { picks: 0, wins: 0, roles: {}, teams: {} })
        const c = champs.get(champ)!
        c.picks += 1
        if (won) c.wins += 1
        c.roles[role] = c.roles[role] ?? { picks: 0, wins: 0 }
        c.roles[role].picks += 1
        if (won) c.roles[role].wins += 1
        c.teams[name] = (c.teams[name] ?? 0) + 1
      })
      Object.entries(drafts).forEach(([other, otherRoles]) => {
        if (other === tid) return
        new Set(Object.values(otherRoles)).forEach((champ) => {
          t.faced[champ] = t.faced[champ] ?? { n: 0, wins: 0 }
          t.faced[champ].n += 1
          if (won) t.faced[champ].wins += 1
        })
      })
      const uniq = [...new Set(picked)].sort()
      for (let i = 0; i < uniq.length; i++)
        for (let j = i + 1; j < uniq.length; j++) {
          const key = `${uniq[i]}|${uniq[j]}`
          t.combos[key] = (t.combos[key] ?? 0) + 1
        }
    })

    const sid = g.series_id || gid
    if (!seriesMap.has(sid)) seriesMap.set(sid, { date, teams: [g.team1_name, g.team2_name], games: [] })
    const s = seriesMap.get(sid)!
    if (date > s.date) s.date = date
    const compsOut: Record<string, Record<string, string>> = {}
    Object.entries(drafts).forEach(([tid, roles]) => { compsOut[names[tid] ?? tid] = roles })
    s.games.push({ gameId: gid, winner: names[winner] ?? winner, comps: compsOut, bans: {} })
  })

  const teamOut: Record<string, TeamProfile> = {}
  teams.forEach((t, name) => {
    const roles: TeamProfile['roles'] = {}
    ;(Object.keys(t.roleCounts) as RoleName[]).forEach((role) => {
      roles[role] = Object.entries(t.roleCounts[role])
        .sort((a, b) => b[1] - a[1]).slice(0, 12)
        .map(([champion, n]) => ({ champion, n, winRate: pct(t.roleWins[role]?.[champion] ?? 0, n) }))
    })
    teamOut[name] = {
      games: t.games, wins: t.wins, winRate: pct(t.wins, t.games), lastSeen: t.lastSeen,
      banGames: 0, banned: [],
      roles,
      combos: Object.entries(t.combos).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 10)
        .map(([k, n]) => ({ pair: k.split('|'), n })),
      topChampions: Object.entries(t.champs).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([champion, n]) => ({ champion, n })),
      faced: Object.entries(t.faced).filter(([, v]) => v.n >= 2).sort((a, b) => b[1].n - a[1].n).slice(0, 25)
        .map(([champion, v]) => ({ champion, n: v.n, winRate: pct(v.wins, v.n) })),
    }
  })

  const champOut: Record<string, ChampProfile> = {}
  champs.forEach((c, champion) => {
    if (c.picks < 3) return
    const wr = pct(c.wins, c.picks)
    const roles: ChampProfile['roles'] = {}
    ;(Object.entries(c.roles) as [RoleName, { picks: number; wins: number }][]).forEach(([role, s]) => {
      roles[role] = { picks: s.picks, winRate: pct(s.wins, s.picks) }
    })
    champOut[champion] = {
      picks: c.picks, wins: c.wins, winRate: wr, delta: Math.round((wr - 50) * 10) / 10, roles,
      bans: 0,
      teams: Object.entries(c.teams).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([team, n]) => ({ team, n })),
    }
  })

  const recent = [...seriesMap.entries()]
    .sort((a, b) => (a[1].date < b[1].date ? 1 : -1))
    .slice(0, 400)
    .map(([matchId, s]) => ({ matchId, date: s.date, tournament: '', teams: s.teams, games: s.games }))

  const dates = games.map((g) => (g.started_at ?? '').slice(0, 10)).filter(Boolean).sort()
  return {
    meta: {
      generated: 'grid', games: used, picks: [...champs.values()].reduce((a, c) => a + c.picks, 0),
      teams: Object.keys(teamOut).length, champions: Object.keys(champOut).length,
      gamesWithBans: 0,
      dateRange: [dates[0] ?? '', dates[dates.length - 1] ?? ''],
    },
    teams: teamOut, champions: champOut, recent,
  }
}
