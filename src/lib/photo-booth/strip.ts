// 네 컷 한 장 그리기 — 화면 미리보기와 저장본이 같은 함수를 쓴다(보이는 그대로 저장).
import { BG_BY_ID, ORIG, bgSrc } from './backgrounds'
import type { Cut } from './cutout'
import { loadImg } from './image'
import { drawFrame, drawFrameTop, drawVec, type Frame } from './frames'
import { applyTone } from './tone'
import type { VecId } from './stickers'

export type Layout = 'quad' | 'duo' | 'one' | 'import'
export const LAYOUT: Record<Exclude<Layout, 'import'>, { cells: number; shots: number; aspect: number }> = {
  quad: { cells: 4, shots: 6, aspect: 4 / 5 },
  duo: { cells: 2, shots: 4, aspect: 992 / 700 },
  one: { cells: 1, shots: 3, aspect: 992 / 744 },
}
export interface Shot { id: number; src: string; cut?: Cut | null }
/** x·y = 종이 크기 대비 가운데 위치, s = 종이 너비 대비 크기, r = 기울기(도) */
export interface Item { id: number; kind: 'vec' | 'img' | 'text'; ref: string; x: number; y: number; s: number; r: number; c?: string; st?: TextStyle }
export type TextStyle = 'pill' | 'line' | 'tape' | 'glow'
/** 펜 한 획. pts = x,y 를 번갈아(종이 대비 0~1), w = 종이 너비 대비 굵기 */
export interface Stroke { c: string; w: number; glow: boolean; pts: number[] }
export type Edge = 'none' | 'white' | 'black' | 'pink' | 'double' | 'neon' | 'shadow'
export const EDGES: { id: Edge; ko: string; en: string }[] = [
  { id: 'none', ko: '없음', en: 'None' }, { id: 'white', ko: '흰색', en: 'White' }, { id: 'black', ko: '검정', en: 'Black' }, { id: 'pink', ko: '핑크', en: 'Pink' },
  { id: 'double', ko: '두 겹', en: 'Double' }, { id: 'neon', ko: '네온', en: 'Neon' }, { id: 'shadow', ko: '그림자', en: 'Shadow' },
]
export type EdgeSize = 's' | 'm' | 'l'

export const W = 1080
const FOOT = 112
const FONT = 'Paperlogy, "Pretendard Variable", Pretendard, system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'

const bgCache = new Map<string, Promise<HTMLImageElement>>()
const bgImg = (id: string) => {
  let p = bgCache.get(id)
  if (!p) { p = loadImg(bgSrc(id)); p.catch(() => bgCache.delete(id)); bgCache.set(id, p) }
  return p
}
const imgCache = new Map<string, Promise<HTMLImageElement>>()
const cached = (src: string) => {
  let p = imgCache.get(src)
  if (!p) { p = loadImg(src); imgCache.set(src, p) }
  return p
}

/** 칸을 꽉 채우되 사람이 가운데 오고 머리 위가 잘리지 않게 자른다 */
function fit(iw: number, ih: number, w: number, h: number, box?: { x0: number; y0: number; x1: number; y1: number }) {
  const k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k
  const cx = box ? ((box.x0 + box.x1) / 2) * iw : iw / 2
  const sx = Math.max(0, Math.min(iw - sw, cx - sw / 2))
  const sy = box ? Math.max(0, Math.min(ih - sh, box.y0 * ih - sh * 0.06)) : Math.max(0, (ih - sh) * 0.35)
  return { sx, sy, sw, sh }
}

export interface StripOpts { layout: Layout; shots: Shot[]; bgs: string[]; frame: Frame; date: string; isEn: boolean; imported?: string; aiSticker?: boolean; tone: string; edge: Edge; edgeSize: EdgeSize; zoom: number; round: boolean; showDate: boolean }

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const EDGE_W: Record<EdgeSize, number> = { s: 0.009, m: 0.016, l: 0.026 }

/** 사람 둘레 테두리 — 실루엣을 사방으로 조금씩 밀어 찍는다. 칸 너비에 비례 */
function drawEdge(g: CanvasRenderingContext2D, sil: HTMLCanvasElement, at: number[], w: number, h: number, edge: Edge, size: EdgeSize) {
  if (edge === 'none') return
  const base = canvas(w, h), b = base.getContext('2d')!
  b.drawImage(sil, at[0], at[1], at[2], at[3])
  const r = EDGE_W[size] * Math.min(w, h * 1.1)
  const paint = (color: string) => { const c = canvas(w, h), x = c.getContext('2d')!; x.drawImage(base, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, w, h); return c }
  const ring = (color: string, rad: number) => { const c = paint(color), n = Math.max(24, Math.ceil(rad * 4)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; g.drawImage(c, Math.cos(a) * rad, Math.sin(a) * rad) } }
  if (edge === 'shadow') {
    const c = paint('#18141a'), n = 28
    g.save(); g.globalAlpha = 0.045
    for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * 1.3 * Math.sqrt(i / n); g.drawImage(c, r * 0.9 + Math.cos(a) * q, r * 0.9 + Math.sin(a) * q) }
    g.restore()
  } else if (edge === 'neon') {
    const c = paint('#ff3fa4')
    g.save(); g.globalAlpha = 0.05
    for (let k = 1; k <= 4; k++) for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, q = r * (0.7 + k * 0.6); g.drawImage(c, Math.cos(a) * q, Math.sin(a) * q) }
    g.restore(); ring('#ff3fa4', r * 0.8); ring('#fff0f8', r * 0.5)
  } else if (edge === 'double') { ring('#ef4da0', r * 1.75); ring('#ffffff', r) }
  else ring(edge === 'white' ? '#ffffff' : edge === 'black' ? '#18141a' : '#ef4da0', r)
}

/** 스티커를 뺀 바탕(사진·배경·프레임·글자). 배경·사진이 바뀔 때만 다시 그린다 */
export async function renderBase(o: StripOpts): Promise<HTMLCanvasElement> {
  await fontReady()
  const F = o.frame, PAD = F.id === 'film' ? 64 : F.pattern ? 60 : 44, GAP = F.pattern ? 34 : 24, TOP = F.title ? 150 : PAD
  const inner = W - PAD * 2
  const rects: { x: number; y: number; w: number; h: number }[] = []
  let H: number
  const imp = o.layout === 'import' && o.imported ? await loadImg(o.imported) : null
  if (imp) {
    const h = Math.round(inner * imp.naturalHeight / imp.naturalWidth)
    rects.push({ x: PAD, y: TOP, w: inner, h }); H = TOP + h + FOOT
  } else if (o.layout === 'quad') {
    const w = Math.round((inner - GAP) / 2), h = Math.round(w / LAYOUT.quad.aspect)
    for (let i = 0; i < 4; i++) rects.push({ x: PAD + (i % 2) * (w + GAP), y: TOP + Math.floor(i / 2) * (h + GAP), w, h })
    H = TOP + h * 2 + GAP + FOOT
  } else {
    const l = o.layout === 'duo' ? LAYOUT.duo : LAYOUT.one, h = Math.round(inner / l.aspect)
    for (let i = 0; i < l.cells; i++) rects.push({ x: PAD, y: TOP + i * (h + GAP), w: inner, h })
    H = TOP + h * l.cells + GAP * (l.cells - 1) + FOOT
  }
  const c = canvas(W, H), g = c.getContext('2d')!
  drawFrame(g, F, W, H)
  let ai = !!o.aiSticker || !!imp
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i], q = canvas(r.w, r.h), x = q.getContext('2d', { willReadFrequently: true })!
    const s = o.shots[i], id = o.bgs[i] ?? ORIG
    if (imp) x.drawImage(imp, 0, 0, r.w, r.h)
    else if (!s) { x.fillStyle = '#f2dbe8'; x.fillRect(0, 0, r.w, r.h) }
    else {
      if (id === ORIG || !s.cut) {
        const im = await cached(s.src), f = fit(im.naturalWidth, im.naturalHeight, r.w, r.h, s.cut?.box)
        x.drawImage(im, f.sx, f.sy, f.sw, f.sh, 0, 0, r.w, r.h)
      } else {
        const b = await bgImg(id), k = Math.max(r.w / b.naturalWidth, r.h / b.naturalHeight)
        const bw = r.w / k, bh = r.h / k
        x.drawImage(b, (b.naturalWidth - bw) / 2, (b.naturalHeight - bh) * 0.3, bw, bh, 0, 0, r.w, r.h)
        if (BG_BY_ID[id]?.ai) ai = true
      }
      if (s.cut && (id !== ORIG || o.edge !== 'none')) {
        const f = fit(s.cut.canvas.width, s.cut.canvas.height, r.w, r.h, s.cut.box)
        // 사람 크기 — 아래쪽 가운데를 붙잡고 줄인다(몸이 허공에 뜨지 않게). 원래 배경일 때는 제자리
        const cw = s.cut.canvas.width, ch = s.cut.canvas.height, full = r.w / f.sw
        // 사진 끝에서 잘린 몸은 칸 끝에 붙인다 — 어깨가 직선으로 잘려 보이지 않게. 양쪽 다 잘렸으면 칸 너비까지만 줄인다
        const L = s.cut.box.x0 < 0.015, R = s.cut.box.x1 > 0.985
        const k = id === ORIG ? full : Math.min(full, Math.max(full * o.zoom, L && R ? r.w / cw : 0))
        let x0 = r.w / 2 - (f.sx + f.sw / 2) * k
        if (L) x0 = Math.min(x0, 0)
        if (R) x0 = Math.max(x0, r.w - cw * k)
        const at = [x0, r.h - (f.sy + f.sh) * k, cw * k, ch * k]
        drawEdge(x, s.cut.sil, at, r.w, r.h, o.edge, o.edgeSize)
        x.drawImage(s.cut.canvas, at[0], at[1], at[2], at[3])
      }
    }
    applyTone(q, o.tone)
    g.save(); g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, o.round ? 36 : 0); g.clip(); g.drawImage(q, r.x, r.y); g.restore()
  }
  drawFrameTop(g, F, W, H, FOOT)
  const plate = (x: number, y: number, w: number, h: number) => { if (F.pattern) { g.fillStyle = F.bg; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill() } }
  g.textBaseline = 'middle'
  if (F.title) {
    const d = new Date(), year = d.getFullYear() + (d.getMonth() === 11 ? 1 : 0)
    const text = F.title === 'year' ? `HAPPY NEW YEAR ${year}` : 'HAPPY BIRTHDAY'
    g.font = `800 62px ${FONT}`; g.textAlign = 'center'
    const tw = g.measureText(text).width
    plate(W / 2 - tw / 2 - 40, 30, tw + 80, 92)
    g.fillStyle = F.ink; g.fillText(text, W / 2, 79)
  }
  const y = H - FOOT / 2 + 4, side = PAD + (F.pattern ? 22 : 0)
  const word = (text: string, font: string, align: 'left' | 'center' | 'right', at: number) => {
    g.font = font; g.textAlign = align
    const w = g.measureText(text).width, x0 = align === 'left' ? at : align === 'right' ? at - w : at - w / 2
    plate(x0 - 22, y - 31, w + 44, 60)
    g.fillStyle = F.ink; g.fillText(text, at, y)
  }
  word('kissinskin', `800 38px ${FONT}`, 'left', side)
  if (o.showDate) word(o.date, `700 32px ${FONT}`, 'right', W - side)
  if (ai) word(imp ? (o.isEn ? 'AI-generated' : 'AI 생성') : (o.isEn ? 'AI artwork used' : 'AI 그림 사용'), `600 28px ${FONT}`, 'center', W / 2)
  return c
}

let fonts: Promise<unknown> | null = null
/** 글꼴이 늦게 오면 저장본 글씨가 달라진다 → 그리기 전에 기다린다(최대 2초) */
const fontReady = () => (fonts ??= Promise.race([Promise.all([600, 800].map((w) => document.fonts.load(`${w} 40px Paperlogy`, '가A'))), new Promise((r) => setTimeout(r, 2000))]).catch(() => {}))

const dark = (c: string) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 150 }

export function drawStroke(g: CanvasRenderingContext2D, s: Stroke, w: number, h: number) {
  const p = s.pts, lw = s.w * w
  if (p.length < 2) return
  const path = new Path2D()
  path.moveTo(p[0] * w, p[1] * h)
  if (p.length < 4) path.lineTo(p[0] * w + 0.1, p[1] * h)
  for (let i = 2; i < p.length; i += 2) {
    const mx = ((p[i - 2] + p[i]) / 2) * w, my = ((p[i - 1] + p[i + 1]) / 2) * h
    path.quadraticCurveTo(p[i - 2] * w, p[i - 1] * h, mx, my)
    if (i === p.length - 2) path.lineTo(p[i] * w, p[i + 1] * h)
  }
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'
  if (s.glow) {
    g.strokeStyle = s.c
    for (const [k, a] of [[3.4, 0.14], [2.5, 0.22], [1.8, 0.5]]) { g.globalAlpha = a; g.lineWidth = lw * k; g.stroke(path) }
    g.globalAlpha = 1; g.strokeStyle = '#ffffff'; g.lineWidth = lw * 0.8; g.stroke(path)
  } else { g.strokeStyle = s.c; g.lineWidth = lw; g.stroke(path) }
  g.restore()
}

/** 고른 스티커 상자(반너비·반높이, 1080 기준) — 손잡이 위치와 누르는 범위가 같은 값을 쓴다 */
export const half = (it: Item) => (it.kind === 'text' ? { w: it.s * W * 0.54, h: it.s * W * 0.23 } : { w: it.s * W * 0.54, h: it.s * W * 0.54 })

/** 바탕 위에 스티커를 얹는다. sel = 고른 스티커(미리보기에서만 점선) */
export async function drawStrip(out: HTMLCanvasElement, base: HTMLCanvasElement, items: Item[], pens: Stroke[], sel?: number | null): Promise<void> {
  const imgs = new Map<string, HTMLImageElement>()
  for (const it of items) if (it.kind === 'img') { try { imgs.set(it.ref, await cached(it.ref)) } catch { /* 빼고 그린다 */ } }
  if (out.width !== base.width || out.height !== base.height) { out.width = base.width; out.height = base.height }
  const g = out.getContext('2d')!
  g.drawImage(base, 0, 0)
  for (const p of pens) drawStroke(g, p, base.width, base.height)
  for (const it of items) {
    const size = it.s * W
    g.save()
    g.translate(it.x * base.width, it.y * base.height); g.rotate((it.r * Math.PI) / 180)
    if (it.kind === 'vec') {
      drawVec(g, it.ref as VecId, 0, 0, size, 0, '#ffffff')
    } else if (it.kind === 'img') {
      const im = imgs.get(it.ref)
      if (im) g.drawImage(im, -size / 2, -size / 2, size, size)
    } else {
      const f = size * 0.2
      g.font = `800 ${f}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'
      const tw = g.measureText(it.ref).width + f * 1.3, th = f * 1.75, col = it.c ?? '#c4177c', st = it.st ?? 'pill', on = dark(col) ? '#ffffff' : '#18141a'
      if (st === 'pill') {
        g.fillStyle = col === '#ffffff' ? '#18141a' : '#ffffff'; g.beginPath(); g.roundRect(-tw / 2, -th / 2, tw, th, th / 2); g.fill()
        g.fillStyle = col; g.fillText(it.ref, 0, f * 0.04)
      } else if (st === 'tape') {
        g.fillStyle = col; g.fillRect(-tw / 2, -th * 0.42, tw, th * 0.84)
        g.fillStyle = on; g.fillText(it.ref, 0, f * 0.04)
      } else if (st === 'line') {
        g.lineJoin = 'round'; g.lineWidth = f * 0.3; g.strokeStyle = on; g.strokeText(it.ref, 0, f * 0.04)
        g.fillStyle = col; g.fillText(it.ref, 0, f * 0.04)
      } else {
        g.lineJoin = 'round'; g.strokeStyle = col
        for (const [k, a] of [[0.75, 0.16], [0.5, 0.3], [0.24, 0.9]]) { g.globalAlpha = a; g.lineWidth = f * k; g.strokeText(it.ref, 0, f * 0.04) }
        g.globalAlpha = 1; g.fillStyle = col === '#ffffff' ? '#18141a' : '#ffffff'; g.fillText(it.ref, 0, f * 0.04)
      }
    }
    if (sel === it.id) {
      const b = half(it)
      g.setLineDash([14, 10]); g.lineWidth = 5; g.strokeStyle = '#18141a'; g.strokeRect(-b.w, -b.h, b.w * 2, b.h * 2)
      g.setLineDash([]); g.beginPath(); g.arc(b.w, b.h, 32, 0, 7); g.fillStyle = '#ef4da0'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.stroke()
    }
    g.restore()
  }
}
