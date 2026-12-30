// 꾸미기 판 — 스티커를 끌어 옮기고, 분홍 손잡이로 크기·기울기를 바꾸고, 펜으로 그린다. 저장본과 같은 함수(drawStrip)로 그린다.
import { useEffect, useRef, type PointerEvent } from 'react'
import { W, drawStrip, drawStroke, half, type Item, type Stroke } from '../../lib/photo-booth/strip'

interface Props {
  base: HTMLCanvasElement | null; items: Item[]; pens: Stroke[]; sel: number | null; label: string; className?: string
  /** 있으면 펜 모드 */
  pen?: Omit<Stroke, 'pts'> | null
  onSel?: (id: number | null) => void
  /** 끌기·손잡이를 잡는 순간(되돌리기 기록용) */
  onGrab?: () => void
  onEdit?: (id: number, p: Partial<Item>) => void
  onStroke?: (s: Stroke) => void
}
type Drag = { id: number; mode: 'move'; dx: number; dy: number } | { id: number; mode: 'turn'; d0: number; a0: number; s: number; r: number; x: number; y: number }

export default function DecoCanvas({ base, items, pens, sel, pen, onSel, onGrab, onEdit, onStroke, label, className = '' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drag = useRef<Drag | null>(null)
  const moved = useRef(false)
  const line = useRef<Stroke | null>(null)
  const turn = useRef(0)
  useEffect(() => {
    const c = ref.current
    if (!c || !base) return
    const my = ++turn.current
    // 늦게 끝난 옛 그림이 새 그림을 덮지 않게 따로 그려 옮긴다
    const tmp = document.createElement('canvas')
    void drawStrip(tmp, base, items, pens, sel).then(() => {
      if (my !== turn.current) return
      if (c.width !== tmp.width || c.height !== tmp.height) { c.width = tmp.width; c.height = tmp.height }
      c.getContext('2d')!.drawImage(tmp, 0, 0)
    })
  }, [base, items, pens, sel])

  const at = (e: PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height } }
  /** 스티커 중심에서 본 위치(1080 기준, 기울기를 푼 값) */
  const local = (it: Item, p: { x: number; y: number }, H: number) => {
    const a = (-it.r * Math.PI) / 180, x = (p.x - it.x) * W, y = (p.y - it.y) * H
    return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) }
  }
  const down = (e: PointerEvent) => {
    if (!onEdit || !base || !e.isPrimary) return
    const p = at(e), H = base.height
    if (pen) { line.current = { ...pen, pts: [p.x, p.y] }; e.currentTarget.setPointerCapture(e.pointerId); preview(); return }
    // 손가락 크기만큼은 늘 눌리게 — 화면 22px 을 1080 기준으로
    const tip = (22 / ref.current!.getBoundingClientRect().width) * W
    const cur = items.find((i) => i.id === sel)
    if (cur) {
      const q = local(cur, p, H), b = half(cur)
      if (Math.hypot(q.x - b.w, q.y - b.h) < Math.max(tip, 40)) {
        const x = (p.x - cur.x) * W, y = (p.y - cur.y) * H
        drag.current = { id: cur.id, mode: 'turn', d0: Math.hypot(x, y), a0: Math.atan2(y, x), s: cur.s, r: cur.r, x: cur.x, y: cur.y }
        moved.current = false; e.currentTarget.setPointerCapture(e.pointerId); return
      }
    }
    const hit = [...items].reverse().find((it) => { const q = local(it, p, H), b = half(it); return Math.abs(q.x) < Math.max(b.w, tip) && Math.abs(q.y) < Math.max(b.h, tip) })
    onSel?.(hit?.id ?? null)
    if (!hit) return
    drag.current = { id: hit.id, mode: 'move', dx: p.x - hit.x, dy: p.y - hit.y }
    moved.current = false; e.currentTarget.setPointerCapture(e.pointerId)
  }
  const preview = () => { const c = ref.current, s = line.current; if (c && s) drawStroke(c.getContext('2d')!, { ...s, glow: false, pts: s.pts.slice(-6) }, c.width, c.height) }
  const move = (e: PointerEvent) => {
    if (!e.isPrimary) return
    const p = at(e)
    if (line.current) {
      const l = line.current.pts, dx = p.x - l[l.length - 2], dy = p.y - l[l.length - 1]
      if (Math.hypot(dx, dy) > 0.003) { l.push(p.x, p.y); preview() }
      return
    }
    const d = drag.current
    if (!d || !base) return
    if (!moved.current) { moved.current = true; onGrab?.() }
    if (d.mode === 'move') { onEdit?.(d.id, { x: Math.max(0, Math.min(1, p.x - d.dx)), y: Math.max(0, Math.min(1, p.y - d.dy)) }); return }
    const x = (p.x - d.x) * W, y = (p.y - d.y) * base.height
    onEdit?.(d.id, { s: Math.max(0.07, Math.min(0.95, (d.s * Math.hypot(x, y)) / d.d0)), r: d.r + ((Math.atan2(y, x) - d.a0) * 180) / Math.PI })
  }
  const up = () => { drag.current = null; const l = line.current; line.current = null; if (l) onStroke?.(l) }
  return <canvas ref={ref} width={W} height={base?.height ?? 1500} role="img" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
    className={`block max-w-full bg-white shadow-[0_10px_28px_rgba(24,20,26,0.16)] ${pen ? 'cursor-crosshair' : ''} ${className}`} style={{ touchAction: onEdit && (items.length || pen) ? 'none' : 'pan-y' }} />
}
