import { cellKey } from '../utils/grid'

/**
 * Manhattan distance heuristic h(n) = |x1 - x2| + |y1 - y2| on grid indices.
 */
export function manhattan(a, b) {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col)
}

/**
 * A* on a 4-connected grid with uniform cost 1.
 * @param {boolean[][]} walls walls[r][c] === true → blocked
 * @param {{ row: number, col: number }} start
 * @param {{ row: number, col: number }} end
 * @returns {{
 *   steps: Array<{ phase: 'explore', row: number, col: number, g: number, h: number, f: number }>,
 *   path: Array<{ row: number, col: number }> | null,
 *   nodesVisited: number,
 *   shortestPathDistance: number | null
 * }}
 */
export function runAstar(walls, start, end) {
  const rows = walls.length
  const cols = walls[0].length
  const startK = cellKey(start.row, start.col)
  const h0 = manhattan(start, end)
  const openSet = new Map()
  openSet.set(startK, { row: start.row, col: start.col, g: 0, h: h0, f: h0 })

  /** @type {Array<{ row: number, col: number, g: number, h: number, f: number }>} */
  const openList = [{ row: start.row, col: start.col, g: 0, h: h0, f: h0 }]
  const closedSet = new Set()
  /** @type {Map<string, string | null>} */
  const cameFrom = new Map()
  cameFrom.set(startK, null)

  /** @type {Array<{ phase: 'explore', row: number, col: number, g: number, h: number, f: number }>} */
  const steps = []
  let nodesVisited = 0

  const dirs = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]

  while (openList.length > 0) {
    openList.sort((a, b) => a.f - b.f || a.h - b.h)
    const current = openList.shift()
    const ck = cellKey(current.row, current.col)
    const best = openSet.get(ck)
    if (!best || current.g !== best.g) continue
    if (closedSet.has(ck)) continue

    closedSet.add(ck)
    nodesVisited++
    steps.push({
      phase: 'explore',
      row: current.row,
      col: current.col,
      g: current.g,
      h: current.h,
      f: current.f,
    })

    if (current.row === end.row && current.col === end.col) {
      const path = []
      let k = ck
      while (k != null) {
        const [r, c] = k.split(',').map(Number)
        path.unshift({ row: r, col: c })
        k = cameFrom.get(k) ?? null
      }
      const shortestPathDistance = path.length > 0 ? path.length - 1 : null
      return { steps, path, nodesVisited, shortestPathDistance }
    }

    for (const [dr, dc] of dirs) {
      const nr = current.row + dr
      const nc = current.col + dc
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue
      if (walls[nr][nc]) continue
      const nk = cellKey(nr, nc)
      if (closedSet.has(nk)) continue

      const g = current.g + 1
      const h = manhattan({ row: nr, col: nc }, end)
      const f = g + h
      const existing = openSet.get(nk)
      if (existing == null || g < existing.g) {
        cameFrom.set(nk, ck)
        const node = { row: nr, col: nc, g, h, f }
        openSet.set(nk, node)
        openList.push(node)
      }
    }
  }

  return {
    steps,
    path: null,
    nodesVisited,
    shortestPathDistance: null,
  }
}
