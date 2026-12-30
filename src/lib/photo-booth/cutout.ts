// 배경 지우기 — 전부 이 기기 안에서(서버 전송 0, 비용 0). 2026-12-26
// MediaPipe selfie_multiclass(이미 메이크업·헤어에서 쓰는 모델) → 사람 상자만 잘라 두 번 더(멀리 선 사진의 손가락 보존) → guided filter 로 가장자리 다듬기.
// 시험: 1·4·8명 사진 모두 통과(tmp 샘플). 얼굴 개수 세기는 8명을 9로 세어 인원 판정에는 쓰지 않는다.
import { loadImg } from './image'

const VISION = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18'
const MODEL = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite'
const MAX = 1100

interface Mask { width: number; height: number; getAsFloat32Array(): Float32Array; close?(): void }
interface Segmenter { segment(src: HTMLCanvasElement): { confidenceMasks?: Mask[]; close?(): void } }

let loading: Promise<Segmenter> | null = null
export function loadSegmenter(): Promise<Segmenter> {
  if (!loading) {
    loading = (async () => {
      const v = await import(/* @vite-ignore */ VISION)
      const fs = await v.FilesetResolver.forVisionTasks(`${VISION}/wasm`)
      // CPU 고정(looksEngine 과 같음) — GPU 는 그래픽 가속이 없는 기기에서 한 장에 수십 초씩 멈춘다(12/26 실측)
      return v.ImageSegmenter.createFromOptions(fs, {
        baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false,
      }) as Promise<Segmenter>
    })()
    loading.catch(() => { loading = null }) // 다음에 다시 시도
  }
  return loading
}

/** 사람이 차지한 네모(사진 크기 대비 0~1) */
export interface Box { x0: number; y0: number; x1: number; y1: number }
/** sil = 테두리용 실루엣(가장자리를 매끈하게 다듬은 검은 그림자) */
export interface Cut { canvas: HTMLCanvasElement; sil: HTMLCanvasElement; box: Box }

function boxBlur(a: Float32Array, w: number, h: number, r: number): Float32Array {
  const o = new Float32Array(w * h), t = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    let s = 0, n = 0
    for (let x = 0; x < Math.min(r, w); x++) { s += a[y * w + x]; n++ }
    for (let x = 0; x < w; x++) {
      if (x + r < w) { s += a[y * w + x + r]; n++ }
      if (x - r - 1 >= 0) { s -= a[y * w + x - r - 1]; n-- }
      t[y * w + x] = s / n
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0, n = 0
    for (let y = 0; y < Math.min(r, h); y++) { s += t[y * w + x]; n++ }
    for (let y = 0; y < h; y++) {
      if (y + r < h) { s += t[(y + r) * w + x]; n++ }
      if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]; n-- }
      o[y * w + x] = s / n
    }
  }
  return o
}

/** 사람과 떨어진 작은 조각(배경 부스러기) 지우기 — 가장 큰 덩어리의 2% 보다 작으면 뺀다 */
function dropSpecks(al: Float32Array, w: number, h: number) {
  const N = w * h, id = new Int32Array(N), q = new Int32Array(N), size = [0]
  for (let s = 0; s < N; s++) {
    if (id[s] || al[s] < 0.2) continue
    const n = size.length
    let a = 0, b = 0
    q[b++] = s; id[s] = n
    while (a < b) {
      const i = q[a++], x = i % w
      if (x > 0 && !id[i - 1] && al[i - 1] >= 0.2) { id[i - 1] = n; q[b++] = i - 1 }
      if (x < w - 1 && !id[i + 1] && al[i + 1] >= 0.2) { id[i + 1] = n; q[b++] = i + 1 }
      if (i >= w && !id[i - w] && al[i - w] >= 0.2) { id[i - w] = n; q[b++] = i - w }
      if (i < N - w && !id[i + w] && al[i + w] >= 0.2) { id[i + w] = n; q[b++] = i + w }
    }
    size.push(b)
  }
  const lim = Math.max(...size) * 0.02
  for (let i = 0; i < N; i++) if (id[i] ? size[id[i]] < lim : true) al[i] = id[i] ? 0 : al[i] < 0.06 ? 0 : al[i]
}

/** 사람만 남긴 캔버스. 사람이 없으면 null. 모델을 못 받으면 throw */
export async function cutout(photo: string): Promise<Cut | null> {
  const [seg, img] = await Promise.all([loadSegmenter(), loadImg(photo)])
  const k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k), N = w * h
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, w, h)

  const bgOf = (src: HTMLCanvasElement) => {
    const r = seg.segment(src), m = r.confidenceMasks![0]
    const out = { a: m.getAsFloat32Array().slice(), w: m.width, h: m.height }
    r.close?.()
    return out
  }
  const first = bgOf(c), bg = first.a, mw = first.w, mh = first.h
  let x0 = mw, x1 = -1, y0 = mh, y1 = -1, n = 0
  for (let i = 0; i < mw * mh; i++) if (bg[i] < 0.5) {
    const X = i % mw, Y = (i / mw) | 0
    n++; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y)
  }
  if (n < mw * mh * 0.015) return null
  const sx = w / mw, sy = h / mh, mg = 0.08 * w
  const bx = Math.max(0, x0 * sx - mg), by = Math.max(0, y0 * sy - mg)
  const bw = Math.min(w, x1 * sx + mg) - bx, bh = Math.min(h, y1 * sy + mg) - by, half = bh * 0.62
  for (const hh of [bh, half]) {
    const q = document.createElement('canvas'); q.width = Math.max(1, Math.round(bw)); q.height = Math.max(1, Math.round(hh))
    q.getContext('2d')!.drawImage(c, bx, by, bw, hh, 0, 0, q.width, q.height)
    const g = bgOf(q), lim = hh === half ? 0.92 : 1
    for (let i = 0; i < mw * mh; i++) {
      const X = ((i % mw) * sx - bx) / bw, Y = (((i / mw) | 0) * sy - by) / hh
      if (X >= 0 && X < 1 && Y >= 0 && Y < lim) bg[i] = Math.min(bg[i], g.a[((Y * g.h) | 0) * g.w + ((X * g.w) | 0)])
    }
  }

  const d = ctx.getImageData(0, 0, w, h), px = d.data
  const I = new Float32Array(N), P = new Float32Array(N), IP = new Float32Array(N), II = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    I[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255
    // 마스크를 부드럽게 키워 읽는다(계단 방지)
    const fx = Math.min(mw - 1.001, Math.max(0, ((i % w) + 0.5) / sx - 0.5)), fy = Math.min(mh - 1.001, Math.max(0, (((i / w) | 0) + 0.5) / sy - 0.5))
    const X = fx | 0, Y = fy | 0, u = fx - X, v = fy - Y, p = Y * mw + X
    P[i] = 1 - ((bg[p] * (1 - u) + bg[p + 1] * u) * (1 - v) + (bg[p + mw] * (1 - u) + bg[p + mw + 1] * u) * v)
    IP[i] = I[i] * P[i]; II[i] = I[i] * I[i]
  }
  const R = 8, mI = boxBlur(I, w, h, R), mP = boxBlur(P, w, h, R), cIP = boxBlur(IP, w, h, R), cII = boxBlur(II, w, h, R)
  const A = new Float32Array(N), B = new Float32Array(N)
  for (let i = 0; i < N; i++) { A[i] = (cIP[i] - mI[i] * mP[i]) / (cII[i] - mI[i] * mI[i] + 1e-3); B[i] = mP[i] - A[i] * mI[i] }
  const mA = boxBlur(A, w, h, R), mB = boxBlur(B, w, h, R)
  const al = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const a = Math.max(0, Math.min(1, (mA[i] * I[i] + mB[i] - 0.25) / 0.45))
    al[i] = a * a * (3 - 2 * a)
  }
  // 옅은 얼룩 지우기 — 두께가 있는 몸 둘레(약 12px)에서 벗어난 흐린 점은 옛 배경의 그림자다
  const core = new Float32Array(N)
  for (let i = 0; i < N; i++) core[i] = al[i] > 0.6 ? 1 : 0
  const thick = boxBlur(core, w, h, 4)
  for (let i = 0; i < N; i++) core[i] = thick[i] > 0.97 ? 1 : 0
  const near = boxBlur(core, w, h, 12)
  for (let i = 0; i < N; i++) if (near[i] < 0.03) al[i] *= Math.max(0, near[i] / 0.03)
  dropSpecks(al, w, h)
  // 지운 조각의 흐린 테두리까지 — 남은 몸에서 10px 넘게 떨어진 점은 모두 뺀다
  for (let i = 0; i < N; i++) core[i] = al[i] > 0.5 ? 1 : 0
  const body = boxBlur(core, w, h, 10)
  for (let i = 0; i < N; i++) if (body[i] < 0.002) al[i] = 0
  // 가장자리에 남은 옛 배경색 빼기 — 반투명한 점의 색을 바로 안쪽 사람 색으로 바꾼다
  const S = new Float32Array(N), E = 7
  for (let i = 0; i < N; i++) S[i] = al[i] > 0.96 ? 1 : 0
  const bS = boxBlur(S, w, h, E), ch = new Float32Array(N)
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < N; i++) ch[i] = S[i] * px[i * 4 + k]
    const bC = boxBlur(ch, w, h, E)
    for (let i = 0; i < N; i++) if (al[i] > 0 && al[i] <= 0.96 && bS[i] > 0.02) {
      const m = Math.min(1, (1 - al[i]) * 1.6)
      px[i * 4 + k] = px[i * 4 + k] * (1 - m) + (bC[i] / bS[i]) * m
    }
  }
  for (let i = 0; i < N; i++) px[i * 4 + 3] = al[i] * 255
  ctx.putImageData(d, 0, 0)
  const sil = document.createElement('canvas'); sil.width = w; sil.height = h
  const sg = sil.getContext('2d')!, sd = sg.createImageData(w, h)
  for (let i = 0; i < N; i++) S[i] = al[i] > 0.5 ? 1 : 0
  const sm = boxBlur(boxBlur(S, w, h, 3), w, h, 3)
  for (let i = 0; i < N; i++) sd.data[i * 4 + 3] = Math.max(0, Math.min(1, (sm[i] - 0.3) / 0.3)) * 255
  sg.putImageData(sd, 0, 0)
  return { canvas: c, sil, box: { x0: x0 / mw, y0: y0 / mh, x1: (x1 + 1) / mw, y1: (y1 + 1) / mh } }
}
