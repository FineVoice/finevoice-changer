import { useRef, useState, type PointerEvent } from 'react'

const MIN_W = 900
const MIN_H = 600
const EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const
type Edge = (typeof EDGES)[number]

// 无边框透明窗口：自绘最小化/最大化/关闭，并用不可见手柄实现拖边缩放
export function WindowFrame({ onMax }: { onMax: (maxed: boolean) => void }): React.JSX.Element {
  const [maxed, setMaxed] = useState(false)
  const drag = useRef<{
    edge: Edge
    sx: number
    sy: number
    b: { x: number; y: number; width: number; height: number }
  } | null>(null)

  const toggle = (): void =>
    void window.api.windowToggleMax().then((m) => {
      setMaxed(m)
      onMax(m)
    })

  const down = async (e: PointerEvent<HTMLDivElement>, edge: Edge): Promise<void> => {
    const el = e.currentTarget
    const { pointerId, screenX, screenY } = e
    el.setPointerCapture(pointerId)
    drag.current = { edge, sx: screenX, sy: screenY, b: await window.api.windowBounds() }
  }

  const move = (e: PointerEvent<HTMLDivElement>): void => {
    const d = drag.current
    if (!d) return
    const dx = e.screenX - d.sx
    const dy = e.screenY - d.sy
    let { x, y, width, height } = d.b
    if (d.edge.includes('e')) width = Math.max(MIN_W, d.b.width + dx)
    if (d.edge.includes('s')) height = Math.max(MIN_H, d.b.height + dy)
    if (d.edge.includes('w')) {
      width = Math.max(MIN_W, d.b.width - dx)
      x = d.b.x + d.b.width - width
    }
    if (d.edge.includes('n')) {
      height = Math.max(MIN_H, d.b.height - dy)
      y = d.b.y + d.b.height - height
    }
    void window.api.windowSetBounds({ x, y, width, height })
  }

  return (
    <>
      <div className="win-ctl">
        <button title="Minimize" onClick={() => void window.api.windowMin()}>
          <svg viewBox="0 0 12 12">
            <path d="M2 6h8" />
          </svg>
        </button>
        <button title={maxed ? 'Restore' : 'Maximize'} onClick={toggle}>
          <svg viewBox="0 0 12 12">
            {maxed ? (
              <path d="M4 2.5h5.5V8M2.5 4H8v5.5H2.5z" />
            ) : (
              <rect x="2.5" y="2.5" width="7" height="7" />
            )}
          </svg>
        </button>
        <button className="close" title="Close" onClick={() => void window.api.windowClose()}>
          <svg viewBox="0 0 12 12">
            <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
          </svg>
        </button>
      </div>
      {!maxed &&
        EDGES.map((edge) => (
          <div
            key={edge}
            className={`win-rs ${edge}`}
            onPointerDown={(e) => void down(e, edge)}
            onPointerMove={move}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          />
        ))}
    </>
  )
}
