import { memo } from 'react'
import { cellKey } from '../utils/grid'

function NodeComponent({
  row,
  col,
  displayType,
  bfsVisited,
  bfsPath,
  astarVisited,
  astarPath,
  g,
  h,
  f,
  showCosts,
  onPointerDown,
  onPointerEnter,
}) {
  const k = cellKey(row, col)
  let bg = 'bg-slate-100'
  let borderCls = 'border border-slate-500/70'
  let label = null

  if (displayType === 'wall') {
    bg = 'bg-manipal-blue-dark'
    borderCls = 'border border-manipal-blue-muted'
  } else if (displayType === 'start') {
    bg = 'bg-manipal-orange'
    borderCls = 'border border-manipal-orange-dark'
    label = 'S'
  } else if (displayType === 'end') {
    bg = 'bg-emerald-600'
    borderCls = 'border border-emerald-900'
    label = 'G'
  } else if (bfsPath && astarPath) {
    bg = 'bg-gradient-to-br from-amber-300 to-fuchsia-400'
    borderCls = 'border border-amber-800/60'
  } else if (astarPath) {
    bg = 'bg-fuchsia-400'
    borderCls = 'border border-fuchsia-800'
  } else if (bfsPath) {
    bg = 'bg-amber-300'
    borderCls = 'border border-amber-700'
  } else if (bfsVisited && astarVisited) {
    bg = 'bg-gradient-to-br from-sky-300 to-violet-300'
    borderCls = 'border border-sky-700/70'
  } else if (astarVisited) {
    bg = 'bg-violet-300'
    borderCls = 'border border-violet-700'
  } else if (bfsVisited) {
    bg = 'bg-sky-300'
    borderCls = 'border border-sky-700'
  }

  return (
    <div
      data-cell={k}
      className={`relative box-border flex size-full min-h-0 min-w-0 cursor-crosshair select-none items-center justify-center text-[7px] font-semibold leading-none text-manipal-blue-dark shadow-[inset_0_0_0_1px_rgba(255,255,255,0.25)] transition-colors duration-75 ${borderCls} ${bg}`}
      onPointerDown={(e) => onPointerDown?.(e, row, col)}
      onPointerEnter={(e) => onPointerEnter?.(e, row, col)}
    >
      {label && (
        <span className="drop-shadow-sm text-white">{label}</span>
      )}
      {showCosts && g != null && displayType !== 'wall' && (
        <span className="absolute bottom-px left-px font-mono text-[5px] text-manipal-blue-dark/90">
          g{g}
        </span>
      )}
      {showCosts && h != null && displayType !== 'wall' && (
        <span className="absolute right-px top-px font-mono text-[5px] text-manipal-orange-dark">
          h{h}
        </span>
      )}
      {showCosts && f != null && displayType !== 'wall' && (
        <span className="pointer-events-none font-mono text-[6px] text-manipal-blue">
          f{f}
        </span>
      )}
    </div>
  )
}

function propsEqual(prev, next) {
  return (
    prev.row === next.row &&
    prev.col === next.col &&
    prev.displayType === next.displayType &&
    prev.bfsVisited === next.bfsVisited &&
    prev.bfsPath === next.bfsPath &&
    prev.astarVisited === next.astarVisited &&
    prev.astarPath === next.astarPath &&
    prev.g === next.g &&
    prev.h === next.h &&
    prev.f === next.f &&
    prev.showCosts === next.showCosts &&
    prev.onPointerDown === next.onPointerDown &&
    prev.onPointerEnter === next.onPointerEnter
  )
}

export const Node = memo(NodeComponent, propsEqual)
