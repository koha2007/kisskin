// 색으로 찾기 — 자연스러운 무료 미리보기(2026-12-01)
// 운영자 12/1: "입술 색이 너무 인위적" → 단색을 multiply 로 덮던 방식(테두리 딱딱·광택 사라짐·평평한 색) 대신
// 원래 입술·볼의 명암·결·광택은 그대로 두고 '색(Lab a·b)과 평균 밝기'만 목표색으로 옮긴다(립 리컬러 앱의 표준 방식).
//   - 입술: 바깥 선 − 안쪽 선(치아·입 안 제외), 부드러운 테두리, 하이라이트는 덜 물들여 광택 유지
//   - 볼(12/29 다시): 고정 크기 동그라미 → 뺨 기준점으로 만든 비스듬한 타원. 고개를 돌리거나 기울여도 뺨을 따라가고,
//     얼굴 윤곽 밖(배경·머리카락)으로는 번지지 않는다. 색은 '피부색에서 조금 옮긴 만큼'만 — 살결·명암은 그대로
import type { LM } from '../makeup/looksEngine'

const LIP_OUTER = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146]
const LIP_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95]
// 볼: [사과존 아래, 앞볼, 광대 위, 광대 옆, 관자놀이 쪽] · 얼굴 옆선
const CHEEKS = [{ low: 205, mid: 50, top: 117, side: 123, out: 116, edge: 234 }, { low: 425, mid: 280, top: 346, side: 352, out: 345, edge: 454 }]
const NOSE = 1
const FACE_L = 234, FACE_R = 454, TOP = 10, CHIN = 152
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
/** 얼굴 크기 — 고개를 돌리면 좌우 폭이 줄어들므로 세로 길이로도 잰다 */
const faceSize = (lm: LM[], w: number, h: number) => {
  const d = (i: number, j: number) => Math.hypot((lm[i].x - lm[j].x) * w, (lm[i].y - lm[j].y) * h)
  return Math.max(d(FACE_L, FACE_R), d(TOP, CHIN) * 0.72)
}
/** 색 이동량(a·b)의 길이를 묶는다 — 진한 색을 골라도 물감처럼 뜨지 않게 */
const cap = (x: number, y: number, max: number): [number, number] => { const l = Math.hypot(x, y); return l > max ? [x * max / l, y * max / l] : [x, y] }

// ── sRGB ↔ Lab (D65) ──
const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
const gam = (c: number) => { const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))) }
const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
const fi = (t: number) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787)
function toLab(r: number, g: number, b: number): [number, number, number] {
  const R = lin(r), G = lin(g), B = lin(b)
  const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047)
  const y = f(R * 0.2126 + G * 0.7152 + B * 0.0722)
  const z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
function toRgb(L: number, a: number, b: number): [number, number, number] {
  const y = (L + 16) / 116, x = a / 500 + y, z = y - b / 200
  const X = fi(x) * 0.95047, Y = fi(y), Z = fi(z) * 1.08883
  return [gam(X * 3.2406 + Y * -1.5372 + Z * -0.4986), gam(X * -0.9689 + Y * 1.8758 + Z * 0.0415), gam(X * 0.0557 + Y * -0.204 + Z * 1.057)]
}
const hexLab = (h: string) => { const n = parseInt(h.replace('#', ''), 16); return toLab(n >> 16 & 255, n >> 8 & 255, n & 255) }

/** 영역 마스크(0~255)와 그 사각형 */
function lipMask(lm: LM[], w: number, h: number, feather: number) {
  const pts = (idx: number[]) => idx.map((i) => [lm[i].x * w, lm[i].y * h])
  const all = pts(LIP_OUTER)
  const pad = Math.ceil(feather * 3)
  const x0 = Math.max(0, Math.floor(Math.min(...all.map((p) => p[0])) - pad)), y0 = Math.max(0, Math.floor(Math.min(...all.map((p) => p[1])) - pad))
  const x1 = Math.min(w, Math.ceil(Math.max(...all.map((p) => p[0])) + pad)), y1 = Math.min(h, Math.ceil(Math.max(...all.map((p) => p[1])) + pad))
  const bw = x1 - x0, bh = y1 - y0
  const c = document.createElement('canvas'); c.width = bw; c.height = bh
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.filter = `blur(${feather}px)`
  ctx.fillStyle = '#fff'; ctx.beginPath()
  for (const ring of [pts(LIP_OUTER), pts(LIP_INNER)]) { ring.forEach(([x, y], i) => (i ? ctx.lineTo(x - x0, y - y0) : ctx.moveTo(x - x0, y - y0))); ctx.closePath() }
  ctx.fill('evenodd')
  // 투명도 칸을 읽는다 — 색 칸은 번진 곳도 전부 255 라 입술 둘레에 딱딱한 색 띠가 생겼다(12/29)
  const px = ctx.getImageData(0, 0, bw, bh).data
  const m = new Uint8ClampedArray(bw * bh)
  for (let i = 0; i < m.length; i++) m[i] = px[i * 4 + 3]
  return { x0, y0, bw, bh, m }
}

/**
 * 입술 색 바꾸기 — 원래 명암·결·광택 보존.
 * strength 0~1: 1 이면 평균 색이 목표색과 거의 같아진다.
 */
export function tintLips(ctx: CanvasRenderingContext2D, lm: LM[], w: number, h: number, hex: string, strength = 0.76) {
  const fw = faceSize(lm, w, h)
  const { x0, y0, bw, bh, m } = lipMask(lm, w, h, Math.max(1, fw * 0.009))
  if (bw <= 0 || bh <= 0) return
  const im = ctx.getImageData(x0, y0, bw, bh); const d = im.data
  // 입술 안쪽 평균(L·a·b)
  let sL = 0, sa = 0, sb = 0, n = 0, ka = 0, kn = 0
  for (let i = 0; i < d.length; i += 4) {
    if (m[i >> 2] > 215) { const [L, a, b] = toLab(d[i], d[i + 1], d[i + 2]); sL += L; sa += a; sb += b; n++ }
    else if (m[i >> 2] > 10 && m[i >> 2] < 100) { ka += toLab(d[i], d[i + 1], d[i + 2])[1]; kn++ } // 선 바로 바깥 = 피부
  }
  if (n < 30) return
  const mL = sL / n, ma = sa / n, mb = sb / n
  // 인식된 선이 실제 입술보다 조금 넓을 때 — 피부처럼 덜 붉은 픽셀은 덜 칠한다(테두리 색 띠 방지)
  const skinA = kn ? ka / kn : ma - 10
  const span = ma - skinA
  const lipness = (a: number) => (span < 3 ? 1 : 0.6 + 0.4 * Math.max(0, Math.min(1, ((a - skinA) / span - 0.2) / 0.55)))
  const [tL, ta0, tb0] = hexLab(hex)
  // 실제 입술 위 발색은 색 칸보다 채도가 낮다
  const [da, db] = cap(ta0 * 0.8 - ma, tb0 * 0.8 - mb, 34)
  for (let i = 0; i < d.length; i += 4) {
    // 선에서 바깥으로는 거의 번지지 않고, 안쪽으로 부드럽게 진해진다
    const e = Math.max(0, Math.min(1, (m[i >> 2] / 255 - 0.28) / 0.55)); const k0 = e * e * (3 - 2 * e); if (k0 <= 0.01) continue
    const [L, a, b] = toLab(d[i], d[i + 1], d[i + 2])
    const k = k0 * lipness(a); if (k <= 0.01) continue
    // 광택(평균보다 밝은 곳)은 색을 덜 입혀 하이라이트가 살아 있게
    const hl = Math.max(0, Math.min(1, (L - mL - 6) / 18))
    const s = strength * (1 - hl * 0.5)
    // 분포의 '평균'만 옮긴다 — 원래 입술의 명암·주름·색 변화는 100% 유지(통째로 칠한 느낌 방지)
    const L2 = L + (tL - mL) * s * 0.5
    const a2 = a + da * s
    const b2 = b + db * s
    const [r, g, bl] = toRgb(L2, a2, b2)
    d[i] += (r - d[i]) * k; d[i + 1] += (g - d[i + 1]) * k; d[i + 2] += (bl - d[i + 2]) * k
  }
  ctx.putImageData(im, x0, y0)
}

/** 볼 — 뺨을 따라 비스듬히 번지는 옅은 혈색 */
export function tintCheeks(ctx: CanvasRenderingContext2D, lm: LM[], w: number, h: number, hex: string, strength = 0.34) {
  const fw = faceSize(lm, w, h)
  const [tL, ta, tb] = hexLab(hex)
  const pt = (i: number) => ({ x: lm[i].x * w, y: lm[i].y * h })
  const len = (i: number, j: number) => { const p = pt(i), q = pt(j); return Math.hypot(p.x - q.x, p.y - q.y) }
  for (const c of CHEEKS) {
    // 돌린 얼굴의 먼 쪽 볼은 거의 안 보인다 → 보이는 만큼만 칠한다
    const other = c === CHEEKS[0] ? CHEEKS[1] : CHEEKS[0]
    const vis = Math.min(1, Math.max(0, (len(NOSE, c.edge) / Math.max(1, len(NOSE, other.edge)) - 0.12) / 0.4))
    if (vis < 0.05) continue
    const [mid, top, side, low, out] = [pt(c.mid), pt(c.top), pt(c.side), pt(c.low), pt(c.out)]
    const cx = (mid.x + top.x + side.x) / 3, cy = (mid.y + top.y + side.y) / 3
    const dx = out.x - low.x, dy = out.y - low.y, axis = Math.hypot(dx, dy) || 1
    const ux = dx / axis, uy = dy / axis
    const rl = Math.max(axis * 0.8, fw * 0.1), rs = Math.min(rl, fw * 0.2) * 0.72 // 긴 쪽(관자놀이 방향) · 짧은 쪽
    const R = rl * 1.9
    const x0 = Math.max(0, Math.floor(cx - R)), y0 = Math.max(0, Math.floor(cy - R))
    const bw = Math.min(w, Math.ceil(cx + R)) - x0, bh = Math.min(h, Math.ceil(cy + R)) - y0
    if (bw <= 0 || bh <= 0) continue
    // 얼굴 안쪽만(가장자리로 갈수록 옅게)
    const mc = document.createElement('canvas'); mc.width = bw; mc.height = bh
    const mx = mc.getContext('2d', { willReadFrequently: true })!
    mx.filter = `blur(${Math.max(2, fw * 0.03)}px)`; mx.fillStyle = '#fff'; mx.beginPath()
    OVAL.forEach((i, n) => { const p = pt(i); if (n) mx.lineTo(p.x - x0, p.y - y0); else mx.moveTo(p.x - x0, p.y - y0) }); mx.closePath(); mx.fill()
    const face = mx.getImageData(0, 0, bw, bh).data
    const im = ctx.getImageData(x0, y0, bw, bh); const d = im.data
    const wt = new Float32Array(bw * bh)
    let sL = 0, sa = 0, sb = 0, sw = 0
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const n = y * bw + x, inside = Math.max(0, (face[n * 4 + 3] / 255 - 0.5) * 2); if (!inside) continue
      const px = x0 + x - cx, py = y0 + y - cy
      const u = (px * ux + py * uy) / rl, v = (px * uy - py * ux) / rs
      const k = Math.exp(-1.5 * (u * u + v * v)) * inside; if (k < 0.012) continue
      wt[n] = k
      if (k > 0.35) { const [L, a, b] = toLab(d[n * 4], d[n * 4 + 1], d[n * 4 + 2]); sL += L * k; sa += a * k; sb += b * k; sw += k }
    }
    if (!sw) continue
    const mL = sL / sw
    const [da, db] = cap(ta - sa / sw, tb - sb / sw, 26)
    for (let n = 0; n < wt.length; n++) {
      if (!wt[n]) continue
      const i = n * 4
      const [L, a, b] = toLab(d[i], d[i + 1], d[i + 2])
      const dark = Math.min(1, Math.max(0, (L - (mL - 32)) / 18)) // 머리카락·안경테·수염은 물들이지 않는다
      const shine = 1 - 0.45 * Math.min(1, Math.max(0, (L - mL - 8) / 20)) // 광은 남긴다
      const k = wt[n] * strength * vis * dark * shine
      const [r, g, bl] = toRgb(L + Math.min(0, tL - mL) * k * 0.16, a + da * k, b + db * k)
      d[i] = r; d[i + 1] = g; d[i + 2] = bl
    }
    ctx.putImageData(im, x0, y0)
  }
}
