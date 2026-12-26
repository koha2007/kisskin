// 네 컷 한 장 그리기 — 화면 미리보기와 저장본이 같은 함수를 쓴다(보이는 그대로 저장).
import { BG_BY_ID, ORIG, bgSrc } from './backgrounds'
import type { Cut } from './cutout'
import { loadImg } from './image'
import { VEC, type VecId } from './stickers'

export type Layout = 'quad' | 'duo' | 'one' | 'import'
export const LAYOUT: Record<Exclude<Layout, 'import'>, { cells: number; shots: number; aspect: number }> = {
  quad: { cells: 4, shots: 6, aspect: 4 / 5 },
  duo: { cells: 2, shots: 4, aspect: 992 / 700 },
  one: { cells: 1, shots: 3, aspect: 992 / 744 },
}
export interface Shot { id: number; src: string; cut?: Cut | null }
export interface Frame { id: string; ko: string; en: string; bg: string; ink: string }
export const FRAMES: Frame[] = [
  { id: 'white', ko: '화이트', en: 'White', bg: '#ffffff', ink: '#18141a' },
  { id: 'pink', ko: '핑크', en: 'Pink', bg: '#ef4da0', ink: '#18141a' },
  { id: 'art', ko: '미술 포스터', en: 'Art poster', bg: '#ffd23f', ink: '#18141a' },
  { id: 'red', ko: '새해', en: 'New Year', bg: '#c8102e', ink: '#ffffff' },
  { id: 'sky', ko: '하늘', en: 'Sky', bg: '#a9d5f2', ink: '#18141a' },
  { id: 'lilac', ko: '라일락', en: 'Lilac', bg: '#d9c6fb', ink: '#18141a' },
  { id: 'mint', ko: '민트', en: 'Mint', bg: '#bfe8d4', ink: '#18141a' },
  { id: 'black', ko: '블랙', en: 'Black', bg: '#18141a', ink: '#ffffff' },
]

/** x·y = 종이 크기 대비 가운데 위치, s = 종이 너비 대비 크기, r = 기울기(도) */
export interface Item { id: number; kind: 'vec' | 'img' | 'text'; ref: string; x: number; y: number; s: number; r: number }

export const W = 1080
const PAD = 44, GAP = 24, FOOT = 112
const FONT = '"Pretendard Variable", Pretendard, system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'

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

export interface StripOpts { layout: Layout; shots: Shot[]; bgs: string[]; frame: Frame; date: string; isEn: boolean; imported?: string; aiSticker?: boolean }

/** 스티커를 뺀 바탕(사진·배경·프레임·글자). 배경·사진이 바뀔 때만 다시 그린다 */
export async function renderBase(o: StripOpts): Promise<HTMLCanvasElement> {
  const inner = W - PAD * 2
  const rects: { x: number; y: number; w: number; h: number }[] = []
  let H: number
  const imp = o.layout === 'import' && o.imported ? await loadImg(o.imported) : null
  if (imp) {
    const h = Math.round(inner * imp.naturalHeight / imp.naturalWidth)
    rects.push({ x: PAD, y: PAD, w: inner, h }); H = PAD + h + FOOT
  } else if (o.layout === 'quad') {
    const w = (inner - GAP) / 2, h = Math.round(w / LAYOUT.quad.aspect)
    for (let i = 0; i < 4; i++) rects.push({ x: PAD + (i % 2) * (w + GAP), y: PAD + Math.floor(i / 2) * (h + GAP), w, h })
    H = PAD + h * 2 + GAP + FOOT
  } else {
    const l = o.layout === 'duo' ? LAYOUT.duo : LAYOUT.one, h = Math.round(inner / l.aspect)
    for (let i = 0; i < l.cells; i++) rects.push({ x: PAD, y: PAD + i * (h + GAP), w: inner, h })
    H = PAD + h * l.cells + GAP * (l.cells - 1) + FOOT
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!
  g.fillStyle = o.frame.bg; g.fillRect(0, 0, W, H)
  if (o.frame.id === 'white') { g.strokeStyle = '#ebe4e8'; g.lineWidth = 2; g.strokeRect(1, 1, W - 2, H - 2) }
  let ai = !!o.aiSticker || !!imp
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i]
    if (imp) { g.drawImage(imp, r.x, r.y, r.w, r.h); continue }
    const s = o.shots[i]
    if (!s) { g.fillStyle = '#f2dbe8'; g.fillRect(r.x, r.y, r.w, r.h); continue }
    const id = o.bgs[i] ?? ORIG
    if (id === ORIG || !s.cut) {
      const im = await cached(s.src), f = fit(im.naturalWidth, im.naturalHeight, r.w, r.h, s.cut?.box)
      g.drawImage(im, f.sx, f.sy, f.sw, f.sh, r.x, r.y, r.w, r.h)
      continue
    }
    const b = await bgImg(id), k = Math.max(r.w / b.naturalWidth, r.h / b.naturalHeight)
    const bw = r.w / k, bh = r.h / k
    g.drawImage(b, (b.naturalWidth - bw) / 2, (b.naturalHeight - bh) * 0.3, bw, bh, r.x, r.y, r.w, r.h)
    const f = fit(s.cut.canvas.width, s.cut.canvas.height, r.w, r.h, s.cut.box)
    g.drawImage(s.cut.canvas, f.sx, f.sy, f.sw, f.sh, r.x, r.y, r.w, r.h)
    if (BG_BY_ID[id]?.ai) ai = true
  }
  const y = H - FOOT / 2 + 4
  g.fillStyle = o.frame.ink; g.textBaseline = 'middle'
  g.font = `800 38px ${FONT}`; g.textAlign = 'left'; g.fillText('kissinskin', PAD, y)
  g.font = `700 32px ${FONT}`; g.textAlign = 'right'; g.fillText(o.date, W - PAD, y)
  if (ai) {
    g.font = `600 28px ${FONT}`; g.textAlign = 'center'
    g.fillText(imp ? (o.isEn ? 'AI-generated' : 'AI 생성') : (o.isEn ? 'AI artwork used' : 'AI 그림 사용'), W / 2, y)
  }
  return c
}

/** 바탕 위에 스티커를 얹는다. sel = 고른 스티커(미리보기에서만 점선) */
export async function drawStrip(out: HTMLCanvasElement, base: HTMLCanvasElement, items: Item[], sel?: number | null): Promise<void> {
  const imgs = new Map<string, HTMLImageElement>()
  for (const it of items) if (it.kind === 'img') { try { imgs.set(it.ref, await cached(it.ref)) } catch { /* 빼고 그린다 */ } }
  if (out.width !== base.width || out.height !== base.height) { out.width = base.width; out.height = base.height }
  const g = out.getContext('2d')!
  g.drawImage(base, 0, 0)
  for (const it of items) {
    const size = it.s * W
    g.save()
    g.translate(it.x * base.width, it.y * base.height); g.rotate((it.r * Math.PI) / 180)
    if (it.kind === 'vec') {
      const v = VEC[it.ref as VecId]
      g.save(); g.scale(size / 100, size / 100); g.translate(-50, -50)
      g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.lineWidth = 11
      for (const p of v.paths) g.stroke(new Path2D(p.d))
      for (const p of v.paths) { g.fillStyle = p.fill; g.fill(new Path2D(p.d)) }
      g.restore()
    } else if (it.kind === 'img') {
      const im = imgs.get(it.ref)
      if (im) g.drawImage(im, -size / 2, -size / 2, size, size)
    } else {
      const f = size * 0.2
      g.font = `800 ${f}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'
      const tw = g.measureText(it.ref).width + f * 1.3, th = f * 1.75
      g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(-tw / 2, -th / 2, tw, th, th / 2); g.fill()
      g.fillStyle = '#c4177c'; g.fillText(it.ref, 0, f * 0.04)
    }
    if (sel === it.id) {
      const b = it.kind === 'text' ? { w: size * 1.05, h: size * 0.46 } : { w: size * 1.08, h: size * 1.08 }
      g.setLineDash([14, 10]); g.lineWidth = 5; g.strokeStyle = '#18141a'; g.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h)
    }
    g.restore()
  }
}
