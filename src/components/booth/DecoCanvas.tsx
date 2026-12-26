// 꾸미기 판 — 스티커를 끌어 옮긴다. 저장본과 같은 함수(drawStrip)로 그린다.
import { useEffect, useRef, type PointerEvent } from 'react'
import { W, drawStrip, type Item } from '../../lib/photo-booth/strip'

interface Props { base: HTMLCanvasElement | null; items: Item[]; sel: number | null; onSel?: (id: number | null) => void; onMove?: (id: number, x: number, y: number) => void; label: string; className?: string }

export default function DecoCanvas({ base, items, sel, onSel, onMove, label, className = '' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null)
  const turn = useRef(0)
  useEffect(() => {
    const c = ref.current
    if (!c || !base) return
    const my = ++turn.current
    // 늦게 끝난 옛 그림이 새 그림을 덮지 않게 따로 그려 옮긴다
    const tmp = document.createElement('canvas')
    void drawStrip(tmp, base, items, sel).then(() => {
      if (my !== turn.current) return
      if (c.width !== tmp.width || c.height !== tmp.height) { c.width = tmp.width; c.height = tmp.height }
      c.getContext('2d')!.drawImage(tmp, 0, 0)
    })
  }, [base, items, sel])

  const at = (e: PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height } }
  const down = (e: PointerEvent) => {
    if (!onMove || !base) return
    const p = at(e), ratio = base.height / base.width
    const hit = [...items].reverse().find((it) => {
      const rx = Math.max(it.s / 2, 0.045), ry = Math.max((it.kind === 'text' ? it.s * 0.23 : it.s / 2) / ratio, 0.045 / ratio)
      return Math.abs(p.x - it.x) < rx && Math.abs(p.y - it.y) < ry
    })
    onSel?.(hit?.id ?? null)
    if (!hit) return
    drag.current = { id: hit.id, dx: p.x - hit.x, dy: p.y - hit.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const p = at(e)
    onMove?.(d.id, Math.max(0, Math.min(1, p.x - d.dx)), Math.max(0, Math.min(1, p.y - d.dy)))
  }
  const up = () => { drag.current = null }
  return <canvas ref={ref} width={W} height={base?.height ?? 1500} role="img" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
    className={`block max-w-full bg-white shadow-[0_10px_28px_rgba(24,20,26,0.16)] ${className}`} style={{ touchAction: onMove && items.length ? 'none' : 'pan-y' }} />
}
