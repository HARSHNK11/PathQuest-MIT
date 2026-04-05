import { cellKey } from '../utils/grid'

/**
 * Breadth-first search (uninformed) with a queue; unit edge cost → shortest path in unweighted grid.
 * @param {boolean[][]} walls
 * @param {{ row: number, col: number }} start
 * @param {{ row: number, col: number }} end
 * @returns {{
 *   steps: Array<{ phase: 'explore', row: number, col: number, g: null, h: null, f: null }>,
 *   path: Array<{ row: number, col: number }> | null,
 *   nodesVisited: number,
 *   shortestPathDistance: number | null
 * }}
 */
export function runBfs(walls, start, end) {
  const rows = walls.length
  const cols = walls[0].length
  const startK = cellKey(start.row, start.col)

  /** @type {Array<{ row: number, col: number }>} */
  const queue = [{ row: start.row, col: start.col }]
  const visited = new Set([startK])
  /** @type {Map<string, string | null>} */
  const cameFrom = new Map()
  cameFrom.set(startK, null)

  /** @type {Array<{ phase: 'explore', row: number, col: number, g: null, h: null, f: null }>} */
  const steps = []
  let nodesVisited = 0

  const dirs = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]

  while (queue.length > 0) {
    const current = queue.shift()
    const ck = cellKey(current.row, current.col)
    nodesVisited++
    steps.push({
      phase: 'explore',
      row: current.row,
      col: current.col,
      g: null,
      h: null,
      f: null,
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
      if (visited.has(nk)) continue
      visited.add(nk)
      cameFrom.set(nk, ck)
      queue.push({ row: nr, col: nc })
    }
  }

  return {
    steps,
    path: null,
    nodesVisited,
    shortestPathDistance: null,
  }
}
