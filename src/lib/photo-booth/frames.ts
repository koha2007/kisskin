// 프레임 — 단색 8 + 무늬 10. 무늬는 모두 코드로 그린다(그림 파일 0, AI 0).
import { VEC, type VecId } from './stickers'

export interface Frame { id: string; ko: string; en: string; bg: string; ink: string; pattern?: boolean; title?: 'year' | 'birthday' }
export const FRAMES: Frame[] = [
  { id: 'white', ko: '화이트', en: 'White', bg: '#ffffff', ink: '#18141a' },
  { id: 'pink', ko: '핑크', en: 'Pink', bg: '#ef4da0', ink: '#18141a' },
  { id: 'art', ko: '미술 포스터', en: 'Art poster', bg: '#ffd23f', ink: '#18141a' },
  { id: 'red', ko: '새해', en: 'New Year', bg: '#b80f28', ink: '#ffe3a1', pattern: true, title: 'year' },
  { id: 'gingham', ko: '핑크 체크', en: 'Gingham', bg: '#fff3f8', ink: '#a8145f', pattern: true },
  { id: 'ribbon', ko: '리본', en: 'Ribbon', bg: '#fff6ec', ink: '#a8145f', pattern: true },
  { id: 'hearts', ko: '하트', en: 'Hearts', bg: '#ffd9ea', ink: '#a8145f', pattern: true },
  { id: 'film', ko: '필름', en: 'Film', bg: '#18141a', ink: '#ffffff', pattern: true },
  { id: 'checker', ko: '체커보드', en: 'Checker', bg: '#ffffff', ink: '#18141a', pattern: true },
  { id: 'dots', ko: '땡땡이', en: 'Polka dot', bg: '#9fd0f0', ink: '#18141a', pattern: true },
  { id: 'daisy', ko: '꽃밭', en: 'Daisy', bg: '#bfe3b4', ink: '#1d4a2c', pattern: true },
  { id: 'night', ko: '별밤', en: 'Starry', bg: '#1e2150', ink: '#ffffff', pattern: true },
  { id: 'party', ko: '생일', en: 'Birthday', bg: '#fff1b8', ink: '#a8145f', pattern: true, title: 'birthday' },
  { id: 'sky', ko: '하늘', en: 'Sky', bg: '#a9d5f2', ink: '#18141a' },
  { id: 'lilac', ko: '라일락', en: 'Lilac', bg: '#d9c6fb', ink: '#18141a' },
  { id: 'mint', ko: '민트', en: 'Mint', bg: '#bfe8d4', ink: '#18141a' },
  { id: 'cream', ko: '크림', en: 'Cream', bg: '#f6ecdc', ink: '#18141a' },
  { id: 'black', ko: '블랙', en: 'Black', bg: '#18141a', ink: '#ffffff' },
]

type G = CanvasRenderingContext2D
export function drawVec(g: G, id: VecId, x: number, y: number, size: number, deg = 0, edge?: string, tint?: string) {
  g.save()
  g.translate(x, y); g.rotate((deg * Math.PI) / 180); g.scale(size / 100, size / 100); g.translate(-50, -50)
  if (edge) { g.lineJoin = 'round'; g.strokeStyle = edge; g.lineWidth = 11; for (const p of VEC[id].paths) g.stroke(new Path2D(p.d)) }
  for (const p of VEC[id].paths) { g.fillStyle = tint ?? p.fill; g.fill(new Path2D(p.d)) }
  g.restore()
}

/** 종이 전체에 바탕색과 무늬를 깐다. 사진 칸은 그 위에 올라간다 */
export function drawFrame(g: G, f: Frame, W: number, H: number) {
  g.fillStyle = f.bg; g.fillRect(0, 0, W, H)
  const grid = (step: number, fn: (x: number, y: number, odd: boolean, n: number) => void) => {
    let n = 0
    for (let r = 0; r * step < H + step; r++) for (let c = 0; c * step < W + step; c++) fn(c * step, r * step, (r + c) % 2 === 1, n++)
  }
  if (f.id === 'white') { g.strokeStyle = '#ebe4e8'; g.lineWidth = 2; g.strokeRect(1, 1, W - 2, H - 2) }
  else if (f.id === 'gingham') {
    g.fillStyle = 'rgba(239,77,160,0.36)'
    const s = W / 30
    for (let x = 0; x < W; x += s * 2) g.fillRect(x, 0, s, H)
    for (let y = 0; y < H; y += s * 2) g.fillRect(0, y, W, s)
  } else if (f.id === 'checker') { const s = W / 24; g.fillStyle = '#18141a'; grid(s, (x, y, odd) => { if (odd) g.fillRect(x, y, s, s) }) }
  else if (f.id === 'dots') { g.fillStyle = '#ffffff'; grid(34, (x, y, odd) => { if (odd) { g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill() } }) }
  else if (f.id === 'hearts') grid(38, (x, y, odd, n) => { if (odd) drawVec(g, 'heart', x, y, 34, n % 3 ? -12 : 14, undefined, n % 4 ? '#ef4da0' : '#ffffff') })
  else if (f.id === 'daisy') grid(46, (x, y, odd, n) => { if (odd) drawVec(g, 'daisy', x, y, 50, n * 17) })
  else if (f.id === 'night') {
    let s = 11
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 420; i++) { g.fillStyle = i % 5 ? '#ffffff' : '#ffd23f'; g.globalAlpha = 0.35 + rnd() * 0.65; g.beginPath(); g.arc(rnd() * W, rnd() * H, 1.5 + rnd() * 3, 0, 7); g.fill() }
    g.globalAlpha = 1
    for (let i = 0; i < 90; i++) drawVec(g, 'star', rnd() * W, rnd() * H, 16 + rnd() * 22, rnd() * 70)
  } else if (f.id === 'party') {
    let s = 5
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, col = ['#ef4da0', '#4a9be0', '#36b37e', '#ff8a3d', '#8f6be8']
    for (let i = 0; i < 520; i++) { g.save(); g.translate(rnd() * W, rnd() * H); g.rotate(rnd() * 6); g.fillStyle = col[i % 5]; if (i % 3) g.fillRect(-9, -4, 18, 8); else { g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill() } g.restore() }
  } else if (f.id === 'red') {
    // 전통 물결(청해파) — 금색 얇은 선
    g.strokeStyle = 'rgba(255,214,130,0.5)'; g.lineWidth = 2.5
    const r = 36
    for (let j = 0; j * (r / 2) < H + r; j++) for (let x = (j % 2) * r; x < W + r; x += r * 2) for (const k of [1, 0.66, 0.33]) {
      g.beginPath(); g.arc(x, j * (r / 2) + r, r * k, Math.PI, Math.PI * 2); if (k === 1) { g.fillStyle = f.bg; g.fill() } g.stroke()
    }
  } else if (f.id === 'film') {
    g.fillStyle = '#f4eff2'
    for (let y = 22; y < H - 20; y += 52) for (const x of [16, W - 46]) { g.beginPath(); g.roundRect(x, y, 30, 24, 6); g.fill() }
  }
}

/** 사진 위로 살짝 올라오는 장식(리본·폭죽) — 얼굴을 가리지 않게 모서리에만 */
export function drawFrameTop(g: G, f: Frame, W: number, H: number, foot: number) {
  if (f.id === 'ribbon') {
    g.strokeStyle = '#ef4da0'; g.lineWidth = 5; g.setLineDash([16, 12]); g.beginPath(); g.roundRect(22, 22, W - 44, H - 44, 30); g.stroke(); g.setLineDash([])
    for (const [x, y, r] of [[78, 74, -20], [W - 78, 74, 20], [W - 78, H - foot - 26, -16], [78, H - foot - 26, 16]]) drawVec(g, 'ribbon', x, y, 128, r, '#fff6ec')
  }
}
