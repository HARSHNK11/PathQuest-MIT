import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { runAstar } from '../algorithms/astar'
import { runBfs } from '../algorithms/bfs'
import {
  LANDMARKS,
  DEFAULT_START_ID,
  DEFAULT_END_ID,
} from '../data/landmarks'
import { Node } from './Node'
import { ROWS, COLS, CELL_PX, cellKey } from '../utils/grid'

function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id)
}

function getDisplayType(row, col, wallKeys, start, end) {
  const k = cellKey(row, col)
  if (wallKeys.has(k)) return 'wall'
  if (row === start.row && col === start.col) return 'start'
  if (row === end.row && col === end.col) return 'end'
  return 'empty'
}

function formatMs(ms) {
  if (ms == null || Number.isNaN(ms)) return '—'
  if (ms < 0.01) return `${ms.toFixed(4)} ms`
  if (ms < 1) return `${ms.toFixed(3)} ms`
  if (ms < 100) return `${ms.toFixed(2)} ms`
  return `${ms.toFixed(1)} ms`
}

const emptyAlgoStats = {
  nodesVisited: null,
  shortestPathDistance: null,
  timeTakenMs: null,
}

/** Step delay (ms) — same formula as the old slider at 75 (~75% toward “fast”). */
const STEP_DELAY_MS = Math.round(120 - 75 * 1.15)

export function Visualizer() {
  const [wallKeys, setWallKeys] = useState(() => new Set())
  const [startId, setStartId] = useState(DEFAULT_START_ID)
  const [endId, setEndId] = useState(DEFAULT_END_ID)
  const [visitedBfs, setVisitedBfs] = useState(() => new Set())
  const [pathBfs, setPathBfs] = useState(() => new Set())
  const [visitedAstar, setVisitedAstar] = useState(() => new Set())
  const [pathAstar, setPathAstar] = useState(() => new Set())
  /** @type {Map<string, { g: number, h: number, f: number }>} */
  const [costByKey, setCostByKey] = useState(() => new Map())
  const [showCosts, setShowCosts] = useState(true)
  const [analytics, setAnalytics] = useState({
    bfs: { ...emptyAlgoStats },
    astar: { ...emptyAlgoStats },
  })
  const [status, setStatus] = useState('idle')
  const [lastAlgo, setLastAlgo] = useState(null)

  const dragRef = useRef({ active: false, erase: false })
  const runTokenRef = useRef(0)
  const timeoutRef = useRef(null)

  const start = useMemo(() => landmarkById(startId) ?? LANDMARKS[0], [startId])
  const end = useMemo(() => landmarkById(endId) ?? LANDMARKS[1], [endId])

  const wallsMatrix = useMemo(() => {
    const base = Array.from({ length: ROWS }, () =>
      Array.from({ length: COLS }, () => false),
    )
    wallKeys.forEach((k) => {
      const [r, c] = k.split(',').map(Number)
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS) base[r][c] = true
    })
    return base
  }, [wallKeys])

  const clearVisualization = useCallback(() => {
    setVisitedBfs(new Set())
    setPathBfs(new Set())
    setVisitedAstar(new Set())
    setPathAstar(new Set())
    setCostByKey(new Map())
  }, [])

  const cancelRun = useCallback(() => {
    runTokenRef.current += 1
    if (timeoutRef.current != null) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    setStatus('idle')
  }, [])

  useEffect(() => {
    return () => {
      runTokenRef.current += 1
      if (timeoutRef.current != null) clearTimeout(timeoutRef.current)
    }
  }, [])

  const paintWall = useCallback(
    (row, col, erase) => {
      const k = cellKey(row, col)
      if (
        (row === start.row && col === start.col) ||
        (row === end.row && col === end.col)
      ) {
        return
      }
      setWallKeys((prev) => {
        const has = prev.has(k)
        if (erase) {
          if (!has) return prev
          const next = new Set(prev)
          next.delete(k)
          return next
        }
        if (has) return prev
        const next = new Set(prev)
        next.add(k)
        return next
      })
    },
    [start.row, start.col, end.row, end.col],
  )

  const handleCellPointerDown = useCallback(
    (e, row, col) => {
      if (e.button !== 0) return
      e.preventDefault()
      dragRef.current = {
        active: true,
        erase: e.shiftKey,
      }
      paintWall(row, col, e.shiftKey)
    },
    [paintWall],
  )

  const handleCellPointerEnter = useCallback(
    (e, row, col) => {
      if (!dragRef.current.active) return
      paintWall(row, col, dragRef.current.erase)
    },
    [paintWall],
  )

  useEffect(() => {
    const stop = () => {
      dragRef.current.active = false
    }
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
  }, [])

  const playSteps = useCallback(
    (result, algoLabel, token, isAstar) => {
      const { steps, path, nodesVisited, shortestPathDistance } = result
      let i = 0
      const vizStartedAt = performance.now()

      const tick = () => {
        if (runTokenRef.current !== token) return
        if (i >= steps.length) {
          if (path) {
            const pk = new Set(path.map((p) => cellKey(p.row, p.col)))
            if (algoLabel === 'bfs') setPathBfs(pk)
            else setPathAstar(pk)
          }
          const timeTakenMs = performance.now() - vizStartedAt
          setAnalytics((prev) => ({
            ...prev,
            [algoLabel]: {
              ...prev[algoLabel],
              nodesVisited,
              shortestPathDistance,
              timeTakenMs,
            },
          }))
          setStatus('idle')
          setLastAlgo(algoLabel)
          return
        }

        const s = steps[i]
        i += 1
        const key = cellKey(s.row, s.col)
        if (algoLabel === 'bfs') {
          setVisitedBfs((prev) => {
            const next = new Set(prev)
            next.add(key)
            return next
          })
        } else {
          setVisitedAstar((prev) => {
            const next = new Set(prev)
            next.add(key)
            return next
          })
        }
        if (isAstar) {
          setCostByKey((prev) => {
            const next = new Map(prev)
            next.set(cellKey(s.row, s.col), {
              g: s.g,
              h: s.h,
              f: s.f,
            })
            return next
          })
        }

        timeoutRef.current = window.setTimeout(tick, STEP_DELAY_MS)
      }

      timeoutRef.current = window.setTimeout(tick, STEP_DELAY_MS)
    },
    [],
  )

  const runBfsAnim = useCallback(() => {
    cancelRun()
    clearVisualization()
    const token = ++runTokenRef.current
    setStatus('running-bfs')
    setLastAlgo(null)
    const walls = wallsMatrix.map((row) => [...row])
    const res = runBfs(walls, { row: start.row, col: start.col }, { row: end.row, col: end.col })
    setAnalytics((prev) => ({
      ...prev,
      bfs: { ...emptyAlgoStats },
    }))
    playSteps(res, 'bfs', token, false)
  }, [cancelRun, clearVisualization, wallsMatrix, start, end, playSteps])

  const runAstarAnim = useCallback(() => {
    cancelRun()
    clearVisualization()
    const token = ++runTokenRef.current
    setStatus('running-astar')
    setLastAlgo(null)
    const walls = wallsMatrix.map((row) => [...row])
    const res = runAstar(walls, { row: start.row, col: start.col }, { row: end.row, col: end.col })
    setAnalytics((prev) => ({
      ...prev,
      astar: { ...emptyAlgoStats },
    }))
    playSteps(res, 'astar', token, true)
  }, [cancelRun, clearVisualization, wallsMatrix, start, end, playSteps])

  const runCompare = useCallback(() => {
    cancelRun()
    clearVisualization()
    setAnalytics({
      bfs: { ...emptyAlgoStats },
      astar: { ...emptyAlgoStats },
    })
    const token = ++runTokenRef.current
    setStatus('running-bfs')
    setLastAlgo(null)

    const walls = wallsMatrix.map((row) => [...row])
    const bfsRes = runBfs(walls, { row: start.row, col: start.col }, { row: end.row, col: end.col })
    let i = 0
    let bfsVizStartedAt = null

    const afterBfs = () => {
      setCostByKey(new Map())
      setStatus('running-astar')
      const astarRes = runAstar(walls, { row: start.row, col: start.col }, { row: end.row, col: end.col })
      setAnalytics((prev) => ({
        ...prev,
        astar: { ...emptyAlgoStats },
      }))
      playSteps(astarRes, 'astar', token, true)
    }

    const tickBfs = () => {
      if (runTokenRef.current !== token) return
      if (bfsVizStartedAt == null) bfsVizStartedAt = performance.now()
      if (i >= bfsRes.steps.length) {
        if (bfsRes.path) {
          setPathBfs(new Set(bfsRes.path.map((p) => cellKey(p.row, p.col))))
        }
        const timeTakenMs = performance.now() - bfsVizStartedAt
        setAnalytics((prev) => ({
          ...prev,
          bfs: {
            nodesVisited: bfsRes.nodesVisited,
            shortestPathDistance: bfsRes.shortestPathDistance,
            timeTakenMs,
          },
        }))
        timeoutRef.current = window.setTimeout(() => {
          if (runTokenRef.current !== token) return
          afterBfs()
        }, STEP_DELAY_MS * 2)
        return
      }
      const s = bfsRes.steps[i]
      i += 1
      setVisitedBfs((prev) => {
        const next = new Set(prev)
        next.add(cellKey(s.row, s.col))
        return next
      })
      timeoutRef.current = window.setTimeout(tickBfs, STEP_DELAY_MS)
    }

    timeoutRef.current = window.setTimeout(tickBfs, STEP_DELAY_MS)
  }, [cancelRun, clearVisualization, wallsMatrix, start, end, playSteps])

  const handleStartChange = useCallback((e) => {
    const id = e.target.value
    setStartId(id)
    if (id === endId) {
      const other = LANDMARKS.find((l) => l.id !== id)
      if (other) setEndId(other.id)
    }
  }, [endId])

  const handleEndChange = useCallback((e) => {
    const id = e.target.value
    setEndId(id)
    if (id === startId) {
      const other = LANDMARKS.find((l) => l.id !== id)
      if (other) setStartId(other.id)
    }
  }, [startId])

  const clearWalls = useCallback(() => {
    cancelRun()
    clearVisualization()
    setWallKeys(new Set())
  }, [cancelRun, clearVisualization])

  const pointerHandlers = useMemo(
    () => ({
      onPointerDown: handleCellPointerDown,
      onPointerEnter: handleCellPointerEnter,
    }),
    [handleCellPointerDown, handleCellPointerEnter],
  )

  const gridCells = useMemo(() => {
    const cells = []
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const k = cellKey(r, c)
        const displayType = getDisplayType(r, c, wallKeys, start, end)
        const costs = costByKey.get(k)
        cells.push(
          <Node
            key={k}
            row={r}
            col={c}
            displayType={displayType}
            bfsVisited={visitedBfs.has(k)}
            bfsPath={pathBfs.has(k)}
            astarVisited={visitedAstar.has(k)}
            astarPath={pathAstar.has(k)}
            g={costs?.g ?? null}
            h={costs?.h ?? null}
            f={costs?.f ?? null}
            showCosts={
              showCosts &&
              (status === 'running-astar' || lastAlgo === 'astar')
            }
            {...pointerHandlers}
          />,
        )
      }
    }
    return cells
  }, [
    wallKeys,
    start,
    end,
    visitedBfs,
    pathBfs,
    visitedAstar,
    pathAstar,
    costByKey,
    showCosts,
    lastAlgo,
    pointerHandlers,
    status,
  ])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-sky-50/40 text-manipal-blue-dark">
      <header className="border-b border-white/10 bg-manipal-blue px-4 py-5 shadow-md sm:px-8">
        <div className="mx-auto max-w-[1600px]">
          <p className="text-xs font-medium uppercase tracking-widest text-white/80">
            Manipal Institute of Technology
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Campus Pathfinding Visualizer
          </h1>
        </div>
      </header>

      <section
        aria-label="How to use this visualizer"
        className="border-t border-b border-white/10 bg-manipal-blue px-4 py-4 sm:px-8"
      >
        <div className="mx-auto max-w-[1600px]">
          <ul className="max-w-4xl list-inside list-disc space-y-1.5 text-sm leading-relaxed text-white marker:text-white/70 sm:list-outside sm:pl-5 sm:text-[15px]">
            <li>
              Compare uninformed <strong className="font-semibold text-white">BFS</strong> (queue) vs
              informed <strong className="font-semibold text-white">A*</strong> with Manhattan
              heuristic on a <strong className="font-semibold text-white">25×50</strong> grid.
            </li>
            <li>
              Drag on the map to paint walls; hold <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-xs">Shift</kbd> while dragging to erase.
            </li>
            <li>
              <strong className="font-semibold text-white">Compare both</strong> keeps BFS on the map
              while A* runs. <span className="text-amber-200">Amber</span> path = BFS,{' '}
              <span className="text-fuchsia-200">fuchsia</span> = A*; diagonal gradient where they overlap.
            </li>
          </ul>
        </div>
      </section>

      <main className="mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row">
        <section className="min-w-0 flex-1 space-y-4">
          <div className="flex flex-wrap items-end gap-4 rounded-xl border border-manipal-blue/10 bg-white/80 p-4 shadow-sm backdrop-blur">
            <label className="flex flex-col gap-1 text-sm font-medium text-manipal-blue">
              Start
              <select
                value={startId}
                onChange={handleStartChange}
                className="min-w-[200px] rounded-lg border border-manipal-blue/20 bg-white px-3 py-2 text-manipal-blue-dark shadow-inner focus:border-manipal-orange focus:outline-none focus:ring-2 focus:ring-manipal-orange/30"
              >
                {LANDMARKS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium text-manipal-blue">
              End (goal)
              <select
                value={endId}
                onChange={handleEndChange}
                className="min-w-[200px] rounded-lg border border-manipal-blue/20 bg-white px-3 py-2 text-manipal-blue-dark shadow-inner focus:border-manipal-orange focus:outline-none focus:ring-2 focus:ring-manipal-orange/30"
              >
                {LANDMARKS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-1 flex-wrap gap-2">
              <button
                type="button"
                onClick={runBfsAnim}
                disabled={status.startsWith('running')}
                className="rounded-lg bg-manipal-blue px-4 py-2 text-sm font-semibold text-white shadow hover:bg-manipal-blue-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                Run BFS
              </button>
              <button
                type="button"
                onClick={runAstarAnim}
                disabled={status.startsWith('running')}
                className="rounded-lg bg-manipal-orange px-4 py-2 text-sm font-semibold text-white shadow hover:bg-manipal-orange-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                Run A*
              </button>
              <button
                type="button"
                onClick={runCompare}
                disabled={status.startsWith('running')}
                className="rounded-lg border-2 border-manipal-orange bg-white px-4 py-2 text-sm font-semibold text-manipal-orange hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Compare both
              </button>
              <button
                type="button"
                onClick={() => {
                  cancelRun()
                  clearVisualization()
                }}
                className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Clear path
              </button>
              <button
                type="button"
                onClick={clearWalls}
                className="rounded-lg border border-manipal-blue/20 px-4 py-2 text-sm font-medium text-manipal-blue hover:bg-sky-50"
              >
                Clear walls
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-manipal-blue/10 bg-white/90 px-4 py-3 shadow-sm">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-manipal-blue-dark">
              <input
                type="checkbox"
                checked={showCosts}
                onChange={(e) => setShowCosts(e.target.checked)}
                className="size-4 accent-manipal-orange"
              />
              Show g / h / f on A* run
            </label>
            {status !== 'idle' && (
              <span className="text-sm font-medium text-manipal-orange">
                {status === 'running-bfs' && 'Running BFS…'}
                {status === 'running-astar' && 'Running A*…'}
              </span>
            )}
          </div>

          <div className="w-full min-w-0 rounded-xl border-2 border-manipal-blue/35 bg-slate-200/90 p-2 shadow-inner touch-none">
            <p className="mb-2 text-center text-xs font-medium text-manipal-blue-dark/80">
              25 × 50 grid · scroll to pan · cells are {CELL_PX}px
            </p>
            <div
              className="max-h-[min(78vh,820px)] w-full min-w-0 overflow-auto rounded-lg border border-manipal-blue/25 bg-slate-100"
              style={{
                scrollbarGutter: 'stable',
              }}
            >
              <div className="flex w-full min-w-0 justify-center p-1">
                <div
                  className="inline-grid shrink-0 gap-0"
                  style={{
                    gridTemplateColumns: `repeat(${COLS}, ${CELL_PX}px)`,
                    gridTemplateRows: `repeat(${ROWS}, ${CELL_PX}px)`,
                    width: COLS * CELL_PX,
                    height: ROWS * CELL_PX,
                  }}
                >
                  {gridCells}
                </div>
              </div>
            </div>
          </div>
        </section>

        <aside className="w-full shrink-0 space-y-4 lg:w-80">
          <div className="rounded-xl border border-manipal-blue/15 bg-manipal-blue p-4 text-white shadow-lg">
            <h2 className="text-lg font-bold">Analytics</h2>
            <p className="mt-1 text-xs text-sky-100/90">
              Nodes visited counts expansions; path distance is edge count. Time taken is the animated
              replay duration.
            </p>
            <div className="mt-4 space-y-3">
              <div className="rounded-lg bg-white/10 p-3">
                <h3 className="text-sm font-semibold text-manipal-orange">BFS (uninformed)</h3>
                <dl className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-sky-100">Time taken</dt>
                    <dd className="font-mono font-semibold">
                      {formatMs(analytics.bfs.timeTakenMs)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-sky-100">Nodes visited</dt>
                    <dd className="font-mono font-semibold">
                      {analytics.bfs.nodesVisited ?? '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-sky-100">Shortest path distance</dt>
                    <dd className="font-mono font-semibold">
                      {analytics.bfs.shortestPathDistance ?? '—'}
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="rounded-lg bg-white/10 p-3">
                <h3 className="text-sm font-semibold text-manipal-orange">A* (Manhattan h)</h3>
                <dl className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-sky-100">Time taken</dt>
                    <dd className="font-mono font-semibold">
                      {formatMs(analytics.astar.timeTakenMs)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-sky-100">Nodes visited</dt>
                    <dd className="font-mono font-semibold">
                      {analytics.astar.nodesVisited ?? '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-sky-100">Shortest path distance</dt>
                    <dd className="font-mono font-semibold">
                      {analytics.astar.shortestPathDistance ?? '—'}
                    </dd>
                  </div>
                </dl>
              </div>
              {analytics.bfs.timeTakenMs != null &&
                analytics.astar.timeTakenMs != null && (
                  <div className="rounded-lg border border-white/20 bg-gradient-to-b from-white/[0.08] to-white/[0.03] p-3">
                    <h4 className="text-sm font-semibold text-manipal-orange">
                      Side-by-side comparison
                    </h4>
                    <p className="mt-1 text-[11px] leading-snug text-sky-200/85">
                      Same start, goal, and walls.
                    </p>
                    <div className="mt-3 overflow-hidden rounded-lg border border-white/10">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/15 bg-black/20">
                            <th
                              scope="col"
                              className="px-2 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-sky-200/90"
                            >
                              Metric
                            </th>
                            <th
                              scope="col"
                              className="px-2 py-2.5 text-center text-xs font-bold text-sky-200"
                            >
                              BFS
                            </th>
                            <th
                              scope="col"
                              className="px-2 py-2.5 text-center text-xs font-bold text-fuchsia-200"
                            >
                              A*
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          <tr className="bg-white/[0.03]">
                            <th
                              scope="row"
                              className="px-2 py-2 text-left font-normal text-sky-100"
                            >
                              Time taken
                            </th>
                            <td className="px-2 py-2 text-center font-mono text-[13px] font-semibold tabular-nums text-white">
                              {formatMs(analytics.bfs.timeTakenMs)}
                            </td>
                            <td className="px-2 py-2 text-center font-mono text-[13px] font-semibold tabular-nums text-white">
                              {formatMs(analytics.astar.timeTakenMs)}
                            </td>
                          </tr>
                          <tr className="bg-white/[0.03]">
                            <th
                              scope="row"
                              className="px-2 py-2 text-left font-normal text-sky-100"
                            >
                              Nodes visited
                            </th>
                            <td className="px-2 py-2 text-center font-mono text-[13px] font-semibold tabular-nums text-white">
                              {analytics.bfs.nodesVisited ?? '—'}
                            </td>
                            <td className="px-2 py-2 text-center font-mono text-[13px] font-semibold tabular-nums text-white">
                              {analytics.astar.nodesVisited ?? '—'}
                            </td>
                          </tr>
                          <tr className="bg-white/[0.03]">
                            <th
                              scope="row"
                              className="px-2 py-2 text-left font-normal text-sky-100"
                            >
                              Path distance
                            </th>
                            <td className="px-2 py-2 text-center font-mono text-[13px] font-semibold tabular-nums text-white">
                              {analytics.bfs.shortestPathDistance ?? '—'}
                            </td>
                            <td className="px-2 py-2 text-center font-mono text-[13px] font-semibold tabular-nums text-white">
                              {analytics.astar.shortestPathDistance ?? '—'}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    {typeof analytics.bfs.nodesVisited === 'number' &&
                      typeof analytics.astar.nodesVisited === 'number' &&
                      analytics.bfs.nodesVisited > analytics.astar.nodesVisited && (
                        <p className="mt-2 rounded-md bg-manipal-orange/15 px-2 py-1.5 text-[11px] leading-snug text-orange-100">
                          A* visited{' '}
                          <span className="font-mono font-semibold text-white">
                            {analytics.bfs.nodesVisited - analytics.astar.nodesVisited}
                          </span>{' '}
                          fewer cells ({Math.round((1 - analytics.astar.nodesVisited / analytics.bfs.nodesVisited) * 100)}%
                          less) — Manhattan heuristic guides search toward the goal.
                        </p>
                      )}
                  </div>
                )}
            </div>
          </div>
        </aside>
        </div>

        <div className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-3 text-slate-700 shadow-sm sm:px-5 sm:py-4">
          <h3 className="mb-3 text-sm font-semibold text-manipal-blue">Legend</h3>
          <ul className="flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-3 text-xs sm:gap-x-3 sm:text-sm">
            <li className="flex shrink-0 items-center gap-2">
              <span className="size-4 shrink-0 rounded bg-manipal-orange" />
              <span>Start (S)</span>
            </li>
            <li className="flex shrink-0 items-center gap-2">
              <span className="size-4 shrink-0 rounded bg-emerald-600" />
              <span>Goal (G)</span>
            </li>
            <li className="flex shrink-0 items-center gap-2">
              <span className="size-4 shrink-0 rounded bg-manipal-blue-dark" />
              <span>Wall / building</span>
            </li>
            <li className="flex shrink-0 items-center gap-2">
              <span className="size-4 shrink-0 rounded bg-sky-300" />
              <span>BFS visited</span>
            </li>
            <li className="flex shrink-0 items-center gap-2">
              <span className="size-4 shrink-0 rounded bg-violet-300" />
              <span>A* visited</span>
            </li>
            <li className="flex shrink-0 items-center gap-2">
              <span className="size-4 shrink-0 rounded bg-gradient-to-br from-sky-300 to-violet-300" />
              <span>Both visited</span>
            </li>
            <li className="flex shrink-0 items-center gap-2">
              <span className="size-4 shrink-0 rounded bg-amber-300" />
              <span>BFS shortest path</span>
            </li>
            <li className="flex shrink-0 items-center gap-2">
              <span className="size-4 shrink-0 rounded bg-fuchsia-400" />
              <span>A* shortest path</span>
            </li>
            <li className="flex shrink-0 items-center gap-2">
              <span className="size-4 shrink-0 rounded bg-gradient-to-br from-amber-300 to-fuchsia-400" />
              <span>Path overlap</span>
            </li>
          </ul>
        </div>
      </main>
    </div>
  )
}
