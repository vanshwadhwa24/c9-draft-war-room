import { readFileSync } from 'node:fs'

function readData(name) {
  try {
    return JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), 'utf8'))
  } catch (error) {
    throw new Error(`${name}: ${error.message}`)
  }
}

function requireFields(value, fields, location) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${location}: expected an object`)
  }
  for (const field of fields) {
    if (!Object.hasOwn(value, field)) {
      throw new Error(`${location}: missing required field "${field}"`)
    }
  }
}

function requireArray(value, location) {
  if (!Array.isArray(value)) throw new Error(`${location}: expected an array`)
}

try {
  const meta = readData('meta.json')
  const teams = readData('teams.json')
  const champions = readData('champions.json')
  const recent = readData('recent.json')

  requireFields(meta, ['games', 'picks', 'dateRange'], 'meta.json')
  requireFields(teams, [], 'teams.json')
  for (const [name, team] of Object.entries(teams)) {
    requireFields(team, ['games', 'roles', 'faced', 'banned'], `teams.json: team "${name}"`)
  }
  requireFields(champions, [], 'champions.json')
  for (const [name, champion] of Object.entries(champions)) {
    requireFields(champion, ['picks', 'bans', 'delta'], `champions.json: champion "${name}"`)
  }
  requireArray(recent, 'recent.json')
  for (const [seriesIndex, series] of recent.entries()) {
    const location = `recent.json: series ${seriesIndex}`
    requireFields(series, ['games'], location)
    requireArray(series.games, `${location}: games`)
    for (const [gameIndex, game] of series.games.entries()) {
      requireFields(game, ['comps'], `${location}: game ${gameIndex}`)
    }
  }
  console.log('Data check passed.')
} catch (error) {
  console.error(`Data check failed: ${error.message}`)
  process.exitCode = 1
}