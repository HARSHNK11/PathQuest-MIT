export const ROWS = 25
export const COLS = 50

/** Fixed pixel size so 25×50 stays square and visible inside scroll areas */
export const CELL_PX = 15

/**
 * @typedef {'empty' | 'start' | 'end' | 'wall'} CellType
 * @typedef {{ row: number, col: number, type: CellType, g: number | null, h: number | null, f: number | null }} GridCell
 */

/**
 * @param {number} row
 * @param {number} col
 * @param {Partial<GridCell>} [overrides]
 * @returns {GridCell}
 */
export function createCell(row, col, overrides = {}) {
  return {
    row,
    col,
    type: 'empty',
    g: null,
    h: null,
    f: null,
    ...overrides,
  }
}

/**
 * Fresh grid: all empty cells with null costs.
 * @returns {GridCell[][]}
 */
export function buildInitialGrid() {
  const grid = []
  for (let r = 0; r < ROWS; r++) {
    const row = []
    for (let c = 0; c < COLS; c++) {
      row.push(createCell(r, c))
    }
    grid.push(row)
  }
  return grid
}

export function cellKey(row, col) {
  return `${row},${col}`
}

/**
 * Deep clone grid for algorithm input (types only; costs cleared).
 * @param {GridCell[][]} grid
 * @returns {GridCell[][]}
 */
export function cloneGridStructure(grid) {
  return grid.map((row) =>
    row.map((cell) => ({
      ...cell,
      g: null,
      h: null,
      f: null,
    })),
  )
}

/**
 * Apply start/end/wall semantics for pathfinding (wall = blocked).
 * @param {GridCell[][]} grid
 */
export function gridToWallMatrix(grid) {
  return grid.map((row) =>
    row.map((cell) => cell.type === 'wall'),
  )
}
