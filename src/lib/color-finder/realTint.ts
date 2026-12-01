// 색으로 찾기 — 자연스러운 무료 미리보기(2026-12-01)
// 운영자 12/1: "입술 색이 너무 인위적" → 단색을 multiply 로 덮던 방식(테두리 딱딱·광택 사라짐·평평한 색) 대신
// 원래 입술·볼의 명암·결·광택은 그대로 두고 '색(Lab a·b)과 평균 밝기'만 목표색으로 옮긴다(립 리컬러 앱의 표준 방식).
//   - 입술: 바깥 선 − 안쪽 선(치아·입 안 제외), 부드러운 테두리, 하이라이트는 덜 물들여 광택 유지
//   - 볼: 광대 중심 방사형으로 아주 옅게 — 피부결 유지
import type { LM } from '../makeup/looksEngine'

const LIP_OUTER = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146]
const LIP_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95]
const CHEEK_L = 50, CHEEK_R = 280
const FACE_L = 234, FACE_R = 454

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
  return { x0, y0, bw, bh, m: ctx.getImageData(0, 0, bw, bh).data }
}

/**
 * 입술 색 바꾸기 — 원래 명암·결·광택 보존.
 * strength 0~1: 1 이면 평균 색이 목표색과 거의 같아진다.
 */
export function tintLips(ctx: CanvasRenderingContext2D, lm: LM[], w: number, h: number, hex: string, strength = 0.7) {
  const fw = Math.abs(lm[FACE_R].x - lm[FACE_L].x) * w
  const { x0, y0, bw, bh, m } = lipMask(lm, w, h, Math.max(2, fw * 0.016))
  if (bw <= 0 || bh <= 0) return
  const im = ctx.getImageData(x0, y0, bw, bh); const d = im.data
  // 입술 안쪽 평균(L·a·b)
  let sL = 0, sa = 0, sb = 0, n = 0, ka = 0, kn = 0
  for (let i = 0; i < d.length; i += 4) {
    if (m[i] > 230) { const [L, a, b] = toLab(d[i], d[i + 1], d[i + 2]); sL += L; sa += a; sb += b; n++ }
    else if (m[i] > 10 && m[i] < 100) { ka += toLab(d[i], d[i + 1], d[i + 2])[1]; kn++ } // 선 바로 바깥 = 피부
  }
  if (n < 30) return
  const mL = sL / n, ma = sa / n, mb = sb / n
  // 인식된 선이 실제 입술보다 조금 넓을 때 — 피부처럼 덜 붉은 픽셀은 덜 칠한다(테두리 색 띠 방지)
  const skinA = kn ? ka / kn : ma - 10
  const span = ma - skinA
  const lipness = (a: number) => (span < 3 ? 1 : Math.max(0, Math.min(1, ((a - skinA) / span - 0.2) / 0.55)))
  const [tL, ta0, tb0] = hexLab(hex)
  const ta = ta0 * 0.85, tb = tb0 * 0.85 // 실제 입술 위 발색은 색 칸보다 채도가 낮다
  for (let i = 0; i < d.length; i += 4) {
    // 흐림을 선 안쪽에만: 0.5 이하(선 바깥 번짐)는 0 → 피부에 색 띠가 생기지 않게
    const k0 = Math.max(0, (m[i] / 255 - 0.5) * 2); if (k0 <= 0.01) continue
    const [L, a, b] = toLab(d[i], d[i + 1], d[i + 2])
    const k = k0 * lipness(a); if (k <= 0.01) continue
    // 광택(평균보다 밝은 곳)은 색을 덜 입혀 하이라이트가 살아 있게
    const hl = Math.max(0, Math.min(1, (L - mL - 6) / 18))
    const s = strength * (1 - hl * 0.5)
    // 분포의 '평균'만 옮긴다 — 원래 입술의 명암·주름·색 변화는 100% 유지(통째로 칠한 느낌 방지)
    const L2 = L + (tL - mL) * s * 0.6
    const a2 = a + (ta - ma) * s
    const b2 = b + (tb - mb) * s
    const [r, g, bl] = toRgb(L2, a2, b2)
    d[i] += (r - d[i]) * k; d[i + 1] += (g - d[i + 1]) * k; d[i + 2] += (bl - d[i + 2]) * k
  }
  ctx.putImageData(im, x0, y0)
}

/** 볼 — 광대 위 옅은 혈색. 밝기는 거의 그대로, 색만 살짝 */
export function tintCheeks(ctx: CanvasRenderingContext2D, lm: LM[], w: number, h: number, hex: string, strength = 0.32) {
  const fw = Math.abs(lm[FACE_R].x - lm[FACE_L].x) * w
  const rad = fw * 0.2
  const [tL, ta, tb] = hexLab(hex)
  for (const ci of [CHEEK_L, CHEEK_R]) {
    const cx = lm[ci].x * w, cy = lm[ci].y * h - fw * 0.02
    const x0 = Math.max(0, Math.floor(cx - rad)), y0 = Math.max(0, Math.floor(cy - rad))
    const x1 = Math.min(w, Math.ceil(cx + rad)), y1 = Math.min(h, Math.ceil(cy + rad))
    const bw = x1 - x0, bh = y1 - y0; if (bw <= 0 || bh <= 0) continue
    const im = ctx.getImageData(x0, y0, bw, bh); const d = im.data
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      // 가로로 조금 긴 타원, 가장자리로 갈수록 0 (smoothstep)
      const dx = (x0 + x - cx) / (rad * 1.1), dy = (y0 + y - cy) / (rad * 0.8)
      const r2 = dx * dx + dy * dy; if (r2 >= 1) continue
      const t = 1 - Math.sqrt(r2); const k = t * t * (3 - 2 * t) * strength
      const i = (y * bw + x) * 4
      const [L, a, b] = toLab(d[i], d[i + 1], d[i + 2])
      const [r, g, bl] = toRgb(L + (Math.min(tL, L) - L) * k * 0.25, a + (ta - a) * k, b + (tb - b) * k)
      d[i] = r; d[i + 1] = g; d[i + 2] = bl
    }
    ctx.putImageData(im, x0, y0)
  }
}
