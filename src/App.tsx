import { useEffect, useMemo, useState } from 'react'
import { ROLES, loadDataset, type Dataset, type RoleName } from './data'
import { ingestGrid } from './grid'
import {
  emptyGame, newSeries, burnedBefore, usedInSeries, recommend, winEstimate, poolDepth, prepSheet,
  type Series, type Side, type GameDraft,
} from './draft'

type Tab = 'board' | 'lab' | 'prep' | 'insights' | 'method'

const fmt = (n: number) => n.toLocaleString('en-US')

export default function App() {
  const [ds, setDs] = useState<Dataset | null>(null)
  const [tab, setTab] = useState<Tab>('board')
  const [myTeam, setMyTeam] = useState('')
  const [oppTeam, setOppTeam] = useState('')
  const [series, setSeries] = useState<Series>(newSeries())
  const [game, setGame] = useState(0)
  const [slot, setSlot] = useState<{ side: Side; role: RoleName } | null>(null)
  const [source, setSource] = useState('Public pro data (Leaguepedia)')
  const [busy, setBusy] = useState('')
  const [ingestError, setIngestError] = useState('')
  const [pending, setPending] = useState<Record<string, File>>({})

  useEffect(() => { loadDataset().then((d) => {
    setDs(d)
    const top = Object.entries(d.teams).filter(([, t]) => t.games >= 10).sort((a, b) => b[1].games - a[1].games).map(([k]) => k)
    setMyTeam(top[0] ?? ''); setOppTeam(top[1] ?? top[0] ?? '')
  }) }, [])

  const loadGrid = async (fileList: FileList | null) => {
    if (!fileList || !fileList.length || !ds) return
    const merged: Record<string, File> = { ...pending }
    Array.from(fileList).forEach((f) => { merged[f.name.toLowerCase()] = f })
    setPending(merged)
    const pick = (re: RegExp) => Object.entries(merged).find(([n]) => re.test(n))?.[1]
    const games = pick(/games\.csv$/), rosters = pick(/rosters\.csv$/), teamsF = pick(/teams\.csv$/)
    if (!games || !rosters) {
      setIngestError(`Got ${Object.keys(merged).join(', ')}. Still need meta/games.csv and meta/rosters.csv.`)
      return
    }
    setBusy('Reading GRID files…'); setIngestError('')
    try {
      const [g, r, t] = await Promise.all([
        games.text(), rosters.text(), teamsF ? teamsF.text() : Promise.resolve(undefined),
      ])
      setBusy('Building profiles…')
      const next = ingestGrid({ games: g, rosters: r, teams: t }, ds.champions)
      const names = Object.entries(next.teams).filter(([, v]) => v.games >= 10).sort((x, y) => y[1].games - x[1].games).map(([k]) => k)
      setDs(next); setSource(`GRID official data (${next.meta.games} games)`)
      setMyTeam(names[0] ?? ''); setOppTeam(names[1] ?? names[0] ?? '')
      setSeries(newSeries()); setGame(0)
      setBusy(''); setPending({})
    } catch (err) {
      setIngestError(`Could not read those files: ${String(err).slice(0, 120)}`)
      setBusy('')
    }
  }

  if (!ds) return <div className="loading">Loading pro draft data…</div>

  const teamNames = Object.entries(ds.teams).filter(([, t]) => t.games >= 10).sort((a, b) => b[1].games - a[1].games).map(([k]) => k)
  const burned = burnedBefore(series, game)
  const used = usedInSeries(series)
  const g = series.games[game] ?? emptyGame()

  const setPick = (side: Side, role: RoleName, champion: string) => {
    setSeries((s) => {
      const games = s.games.map((x, i) => (i === game ? { ...x, picks: { ...x.picks, [side]: { ...x.picks[side], [role]: champion || undefined } } } : x))
      return { games }
    })
  }

  const loadDemo = () => {
    const pick = ds.recent.find((r) => r.games.length >= 2 && r.teams.length === 2) ?? ds.recent[0]
    if (!pick) return
    const games: GameDraft[] = pick.games.slice(0, 5).map((rg) => {
      const draft = emptyGame()
      const [t1, t2] = pick.teams
      ROLES.forEach((role) => {
        const c1 = rg.comps?.[t1]?.[role]; const c2 = rg.comps?.[t2]?.[role]
        if (c1) draft.picks.us[role] = c1
        if (c2) draft.picks.them[role] = c2
      })
      return draft
    })
    setMyTeam(pick.teams[0]); setOppTeam(pick.teams[1])
    setSeries({ games }); setGame(0); setTab('board')
  }

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <div className="mark">W<span>R</span></div>
          <div>
            <h1>Draft War Room</h1>
            <p className="sub">Fearless draft organizer and opponent scouting for competitive League</p>
          </div>
        </div>
        <div className="sourcebar">
          <div className="dataset">
            <span className="dot" />
            {fmt(ds.meta.games)} pro games · {ds.meta.dateRange[0]} → {ds.meta.dateRange[1]}
            <em>{source}</em>
          </div>
          <input className="fileinput" type="file" multiple accept=".csv,text/csv"
            aria-label="Load GRID data (games.csv, rosters.csv)" onChange={(e) => loadGrid(e.target.files)} />
          {busy && <span className="busy">{busy}</span>}
          {ingestError && <span className="err">{ingestError}</span>}
        </div>
      </header>

      <nav className="tabs">
        {([['board', 'Fearless board'], ['lab', 'Draft lab'], ['prep', 'Prep sheet'], ['insights', 'Insights'], ['method', 'Method']] as [Tab, string][]).map(([id, label]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
        <button className="ghost" onClick={loadDemo}>Load a real series</button>
      </nav>

      <section className="teams">
        <label>Our team
          <select value={myTeam} onChange={(e) => setMyTeam(e.target.value)}>
            {teamNames.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <span className="vs">vs</span>
        <label>Opponent
          <select value={oppTeam} onChange={(e) => setOppTeam(e.target.value)}>
            {teamNames.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <div className="series-meta">
          Series: {series.games.length} game{series.games.length > 1 ? 's' : ''} · {used.size} champions burned
        </div>
      </section>

      {tab === 'board' && (
        <Board
          ds={ds} series={series} game={game} setGame={setGame} setSeries={setSeries}
          burned={burned} slot={slot} setSlot={setSlot} setPick={setPick} myTeam={myTeam} oppTeam={oppTeam}
        />
      )}
      {tab === 'lab' && <Lab ds={ds} series={series} game={game} myTeam={myTeam} oppTeam={oppTeam} used={used} />}
      {tab === 'prep' && <Prep ds={ds} myTeam={myTeam} oppTeam={oppTeam} />}
      {tab === 'insights' && <Insights ds={ds} myTeam={myTeam} oppTeam={oppTeam} />}
      {tab === 'method' && <Method ds={ds} />}
      <footer className="foot">
        {source.startsWith('GRID')
          ? 'Draft data from the official GRID feed for the Cloud9 x JetBrains hackathon (processed locally in your browser, never uploaded).'
          : 'Draft data from Leaguepedia (CC BY-SA).'} This is a scouting aid, not a betting or prediction service.
      </footer>
    </div>
  )
}

function Board(props: {
  ds: Dataset; series: Series; game: number; setGame: (n: number) => void
  setSeries: (fn: (s: Series) => Series) => void
  burned: Map<string, { side: Side; game: number; role: RoleName }>
  slot: { side: Side; role: RoleName } | null
  setSlot: (s: { side: Side; role: RoleName } | null) => void
  setPick: (side: Side, role: RoleName, champion: string) => void
  myTeam: string; oppTeam: string
}) {
  const { ds, series, game, setGame, setSeries, burned, slot, setSlot, setPick, myTeam, oppTeam } = props
  const g = series.games[game]
  const unavailable = new Set<string>()
  burned.forEach((_, ch) => unavailable.add(ch))
  ;(['us', 'them'] as Side[]).forEach((side) => ROLES.forEach((role) => {
    const ch = g.picks[side][role]; if (ch) unavailable.add(ch)
  }))

  const recs = slot ? recommend(ds, slot.side === 'us' ? myTeam : oppTeam, slot.side === 'us' ? oppTeam : myTeam, slot.role, unavailable, 7) : []

  return (
    <div className="board-wrap">
      <div className="gamebar">
        {series.games.map((_, i) => (
          <button key={i} className={i === game ? 'on' : ''} onClick={() => setGame(i)}>Game {i + 1}</button>
        ))}
        <button className="ghost" onClick={() => { setSeries((s) => ({ games: [...s.games, emptyGame()] })); setGame(series.games.length) }}>+ Add game</button>
      </div>

      <div className="board">
        {(['us', 'them'] as Side[]).map((side) => (
          <div key={side} className={`column ${side}`}>
            <h3>{side === 'us' ? (myTeam || 'Our team') : (oppTeam || 'Opponent')}</h3>
            {ROLES.map((role) => {
              const ch = g.picks[side][role]
              const active = slot?.side === side && slot?.role === role
              return (
                <button key={role} className={`slot ${ch ? 'filled' : ''} ${active ? 'active' : ''}`}
                  onClick={() => setSlot(active ? null : { side, role })}>
                  <span className="role">{role}</span>
                  <span className="champ">{ch ?? 'pick…'}</span>
                  {ch && <span className="clear" onClick={(e) => { e.stopPropagation(); setPick(side, role, '') }}>×</span>}
                </button>
              )
            })}
            <div className="depth">
              {ROLES.map((role) => {
                const n = poolDepth(ds, side === 'us' ? myTeam : oppTeam, role, unavailable)
                return <span key={role} className={n <= 3 ? 'thin' : ''}>{role.slice(0, 3)} {n}</span>
              })}
            </div>
          </div>
        ))}

        <div className="picker">
          {!slot && <p className="hint">Pick a slot to see ranked options. Champions used earlier in the series are already gone.</p>}
          {slot && (
            <>
              <h4>{slot.role} for {slot.side === 'us' ? myTeam : oppTeam}</h4>
              {recs.length === 0 && <p className="hint">No data-backed option left for this role. Pick from the full list below.</p>}
              {recs.map((r, i) => (
                <button key={r.champion} className="rec" onClick={() => { setPick(slot.side, slot.role, r.champion); setSlot(null) }}>
                  <span className="rank">{i + 1}</span>
                  <span className="name">{r.champion}</span>
                  <span className="score">{Math.round(r.score * 100)}</span>
                  <span className="why">{r.reasons.join(' · ')}</span>
                </button>
              ))}
              <FallbackList ds={ds} role={slot.role} unavailable={unavailable} onPick={(c) => { setPick(slot.side, slot.role, c); setSlot(null) }} />
            </>
          )}
        </div>
      </div>

      {burned.size > 0 && (
        <div className="burned">
          <h4>Burned this series</h4>
          <div className="chips">
            {[...burned.entries()].map(([ch, info]) => (
              <span key={ch} className="chip">{ch}<em>g{info.game} {info.side === 'us' ? 'us' : 'them'}</em></span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function FallbackList({ ds, role, unavailable, onPick }: { ds: Dataset; role: RoleName; unavailable: Set<string>; onPick: (c: string) => void }) {
  const all = Object.entries(ds.champions)
    .filter(([ch, p]) => (p.roles?.[role]?.picks ?? 0) >= 2 && !unavailable.has(ch))
    .sort((a, b) => b[1].picks - a[1].picks)
    .map(([ch]) => ch)
  return (
    <div className="fallback">
      <label>Full {role} pool
        <select defaultValue="" onChange={(e) => { if (e.target.value) onPick(e.target.value) }}>
          <option value="">{all.length} champions available…</option>
          {all.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
    </div>
  )
}

function Lab({ ds, series, game, myTeam, oppTeam, used }: { ds: Dataset; series: Series; game: number; myTeam: string; oppTeam: string; used: Set<string> }) {
  const est = winEstimate(ds, series, game, myTeam, oppTeam)
  const g = series.games[game]
  const openRoles = ROLES.filter((r) => !g.picks.us[r])
  return (
    <div className="lab">
      <div className="estimate">
        <div className="bar"><div className="fill" style={{ width: `${est.probability}%` }} /></div>
        <div className="labels">
          <strong>{myTeam || 'Us'} {est.probability}%</strong>
          <span>{est.complete ? 'draft complete' : `${5 - openRoles.length}/5 picks in`}</span>
          <strong>{100 - est.probability}% {oppTeam || 'Them'}</strong>
        </div>
        <p className="fine">Draft-strength estimate from champion win-rate deltas across {fmt(ds.meta.games)} pro games. Not a match prediction.</p>
      </div>
      {openRoles.map((role) => {
        const recs = recommend(ds, myTeam, oppTeam, role, new Set([...used, ...Object.values(g.picks.us).filter(Boolean) as string[]]), 4)
        return (
          <div key={role} className="lab-row">
            <h4>{role}</h4>
            {recs.length === 0 && <span className="hint">Pool exhausted — no data-backed option.</span>}
            {recs.map((r) => (
              <div key={r.champion} className="lab-item">
                <span className="name">{r.champion}</span>
                <span className="meter"><span style={{ width: `${Math.round(r.score * 100)}%` }} /></span>
                <span className="why">{r.reasons.join(' · ')}</span>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function Prep({ ds, myTeam, oppTeam }: { ds: Dataset; myTeam: string; oppTeam: string }) {
  const text = useMemo(() => prepSheet(ds, myTeam, oppTeam), [ds, myTeam, oppTeam])
  return (
    <div className="prep">
      <div className="prep-head">
        <h3>Auto-generated prep sheet</h3>
        <button className="ghost" onClick={() => navigator.clipboard?.writeText(text)}>Copy</button>
        <button className="ghost" onClick={() => {
          const blob = new Blob([text], { type: 'text/markdown' })
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
          a.download = `prep-${myTeam}-vs-${oppTeam}.md`.replace(/\s+/g, '-'); a.click()
        }}>Download .md</button>
      </div>
      <pre>{text}</pre>
    </div>
  )
}

function Insights({ ds, myTeam, oppTeam }: { ds: Dataset; myTeam: string; oppTeam: string }) {
  const opp = ds.teams[oppTeam]
  const weak = (opp?.faced ?? []).filter((f) => f.n >= 2).sort((a, b) => a.winRate - b.winRate).slice(0, 8)
  const meta = Object.entries(ds.champions).filter(([, p]) => p.picks >= 15).sort((a, b) => b[1].delta - a[1].delta)
  return (
    <div className="insights">
      <div className="card">
        <h4>{oppTeam} loses to these</h4>
        {weak.map((f) => (
          <div key={f.champion} className="ins-row">
            <span>{f.champion}</span>
            <span className="meter"><span style={{ width: `${f.winRate}%` }} /></span>
            <span className="num">{f.winRate}%</span><span className="num dim">{f.n}g</span>
          </div>
        ))}
        {!weak.length && <p className="hint">Not enough games on this team yet.</p>}
      </div>
      <div className="card">
        <h4>Strongest champions in the dataset</h4>
        {meta.slice(0, 8).map(([ch, p]) => (
          <div key={ch} className="ins-row">
            <span>{ch}</span>
            <span className="meter"><span style={{ width: `${Math.min(100, p.winRate)}%` }} /></span>
            <span className="num">{p.winRate}%</span><span className="num dim">{p.picks}p</span>
          </div>
        ))}
      </div>
      <div className="card">
        <h4>Pool depth after {oppTeam}&apos;s comfort picks</h4>
        {ROLES.map((role) => {
          const pool = opp?.roles?.[role] ?? []
          const top = pool.slice(0, 3).map((p) => p.champion)
          return <div key={role} className="ins-row"><span>{role}</span><span className="dim">{top.join(', ') || 'no data'}</span></div>
        })}
      </div>
    </div>
  )
}

function Method({ ds }: { ds: Dataset }) {
  return (
    <div className="method">
      <h3>How this works</h3>
      <p><strong>Fearless Draft rules.</strong> In a fearless series a champion picked in any earlier game is unavailable for the rest of the series, for both teams. The board tracks every pick per game, burns used champions automatically, and shows how much of each role&apos;s pool is left before game 2, 3 and beyond.</p>
      <p><strong>Where the data comes from.</strong> Two sources, same shape. The demo set is {fmt(ds.meta.picks)} player-level picks across {fmt(ds.meta.games)} pro games from Leaguepedia&apos;s community scoreboards. Loading the official GRID feed (meta/games.csv + meta/rosters.csv from the hackathon starter repo) replaces it with event-grade LCK, LEC, LTA and LCS games. GRID files are parsed in the browser and never uploaded.</p>
      <p><strong>Current source:</strong> {ds.meta.generated === 'grid' ? 'official GRID data' : 'Leaguepedia demo data'}, {fmt(ds.meta.games)} games, {ds.meta.dateRange[0]} to {ds.meta.dateRange[1]}.</p>
      <p><strong>How options are ranked.</strong> Each champion for a role scores on three signals: how often our team actually picks it in that role (comfort), its win-rate delta across the dataset (meta strength), and how badly the opponent has performed when facing it. Weights are 50 / 25 / 25.</p>
      <p><strong>What the win estimate is.</strong> Champion win-rate deltas for both drafts, summed and passed through a logistic curve. It measures draft strength, not match outcome, and it does not know about players, form or execution.</p>
      <p><strong>Limits.</strong> Pro drafts are not your league&apos;s meta. Pick order, bans and player-level form are not modelled. Teams with fewer than 10 games are hidden from the selectors.</p>
    </div>
  )
}
