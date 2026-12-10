export type RoleName = 'Top' | 'Jungle' | 'Mid' | 'Bot' | 'Support'
export const ROLES: RoleName[] = ['Top', 'Jungle', 'Mid', 'Bot', 'Support']

export type RoleStat = { champion: string; n: number; winRate: number }
export type BanStat = { champion: string; n: number; avgSlot: number; share: number }
export type TeamProfile = {
  games: number; wins: number; winRate: number; lastSeen: string
  roles: Partial<Record<RoleName, RoleStat[]>>
  combos: { pair: string[]; n: number }[]
  topChampions: { champion: string; n: number }[]
  faced: { champion: string; n: number; winRate: number }[]
  banGames: number
  banned: BanStat[]
}
export type ChampProfile = {
  picks: number; wins: number; winRate: number; delta: number
  bans: number
  roles: Partial<Record<RoleName, { picks: number; winRate: number }>>
  teams: { team: string; n: number }[]
}
export type Meta = {
  generated: string; games: number; picks: number; teams: number; champions: number
  gamesWithBans?: number; dateRange: string[]
}
export type SeriesGame = {
  gameId: string; winner: string; comps: Record<string, Record<string, string>>
  bans?: Record<string, string[]>
}
export type RecentSeries = { matchId: string; date: string; tournament: string; teams: string[]; games: SeriesGame[] }

export type Dataset = {
  meta: Meta
  teams: Record<string, TeamProfile>
  champions: Record<string, ChampProfile>
  recent: RecentSeries[]
}

let cache: Dataset | null = null

export async function loadDataset(): Promise<Dataset> {
  if (cache) return cache
  const base = import.meta.env.BASE_URL || './'
  const v = typeof __BUILD_STAMP__ === 'string' ? __BUILD_STAMP__ : '0'
  const get = async (f: string) => (await fetch(`${base}data/${f}?v=${v}`)).json()
  const [meta, teams, champions, recent] = await Promise.all([
    get('meta.json'), get('teams.json'), get('champions.json'), get('recent.json'),
  ])
  cache = { meta, teams, champions, recent }
  return cache
}
