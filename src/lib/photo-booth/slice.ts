// 표정 시트(2×4, 연보라 바탕) → 투명 스티커 8장. 느낌표(하트·Zzz·김)까지 한 칸으로 묶는다. (시험 6장 모두 8개로 잘림)
import { tagAi } from './aiMeta'
import { loadImg } from './image'

export async function sliceEmotions(sheet: string, size = 512): Promise<string[]> {
  const img = await loadImg(sheet), W = img.naturalWidth, H = img.naturalHeight
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#d3bcf8'; ctx.fillRect(0, 0, W, H) // 투명으로 온 시트도 같은 방식으로 자른다
  ctx.drawImage(img, 0, 0)
  const id = ctx.getImageData(0, 0, W, H), d = id.data
  const isBg = (i: number) => { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; return b > 200 && b - g > 14 && r - g > 4 && g > 140 }
  const bg = new Uint8Array(W * H)
  const flood = (seeds: number[], min: number) => {
    const all: number[] = [], st = seeds.filter((i) => !bg[i] && isBg(i))
    for (const i of st) { bg[i] = 1; all.push(i) }
    while (st.length) {
      const i = st.pop()!, x = i % W
      for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && !bg[j] && isBg(j)) { bg[j] = 1; st.push(j); all.push(j) }
    }
    if (all.length < min) for (const i of all) bg[i] = 2 // 너무 작은 조각은 그림의 일부로 본다
  }
  const edge: number[] = []
  for (let x = 0; x < W; x++) edge.push(x, (H - 1) * W + x)
  for (let y = 0; y < H; y++) edge.push(y * W, y * W + W - 1)
  flood(edge, 0)
  for (let i = 0; i < W * H; i++) if (!bg[i] && isBg(i)) flood([i], 150)
  const on = (i: number) => bg[i] !== 1

  // 칸 경계 = 기대 위치 근처에서 그림이 가장 적은 줄
  const cut = (len: number, at: number, r: number, f: (p: number) => number) => {
    let best = at, bv = Infinity
    for (let p = Math.max(1, at - r); p < Math.min(len - 1, at + r); p++) { const v = f(p) + Math.abs(p - at) * 0.02; if (v < bv) { bv = v; best = p } }
    return best
  }
  const vx = cut(W, W >> 1, Math.round(W * 0.09), (x) => { let n = 0; for (let y = 0; y < H; y += 2) if (on(y * W + x)) n++; return n })
  const out: string[] = new Array(8)
  ;[[0, vx], [vx, W]].forEach(([xa, xb], col) => {
    const ys = [0, ...[1, 2, 3].map((q) => cut(H, Math.round((H * q) / 4), Math.round(H * 0.05), (y) => { let n = 0; for (let x = xa; x < xb; x++) if (on(y * W + x)) n++; return n })), H]
    for (let row = 0; row < 4; row++) {
      const y0 = ys[row], w = xb - xa, h = ys[row + 1] - y0, lab = new Int32Array(w * h)
      const parts: { id: number; a: number; b: number; t: number; e: number; m: number }[] = []
      for (let s0 = 0; s0 < w * h; s0++) {
        const at = (i: number) => ((((i / w) | 0) + y0) * W + xa + (i % w))
        if (lab[s0] || !on(at(s0))) continue
        const p = { id: parts.length + 1, a: w, b: 0, t: h, e: 0, m: 0 }, st = [s0]
        lab[s0] = p.id
        while (st.length) {
          const i = st.pop()!, x = i % w, y = (i / w) | 0
          p.m++; p.a = Math.min(p.a, x); p.b = Math.max(p.b, x); p.t = Math.min(p.t, y); p.e = Math.max(p.e, y)
          for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !lab[j] && on(at(j))) { lab[j] = p.id; st.push(j) }
        }
        parts.push(p)
      }
      const big = Math.max(0, ...parts.map((p) => p.m))
      // 옆 칸에서 넘어온 자투리(위·아래 경계에 닿은 작은 조각)는 버린다
      const keep = parts.filter((p) => p.m === big || p.m > 20000 || (p.m > 90 && p.t > 0 && p.e < h - 1))
      if (!keep.length) { out[row * 2 + col] = ''; continue }
      const ids = new Set(keep.map((p) => p.id))
      const a = Math.min(...keep.map((p) => p.a)), b = Math.max(...keep.map((p) => p.b)), t = Math.min(...keep.map((p) => p.t)), e = Math.max(...keep.map((p) => p.e))
      const pw = b - a + 1, ph = e - t + 1, piece = new ImageData(pw, ph)
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) if (ids.has(lab[(y + t) * w + x + a])) {
        const s = ((y + t + y0) * W + x + a + xa) * 4, o = (y * pw + x) * 4
        piece.data[o] = d[s]; piece.data[o + 1] = d[s + 1]; piece.data[o + 2] = d[s + 2]; piece.data[o + 3] = 255
      }
      const tmp = document.createElement('canvas'); tmp.width = pw; tmp.height = ph; tmp.getContext('2d')!.putImageData(piece, 0, 0)
      const f = document.createElement('canvas'); f.width = size; f.height = size
      const k = (size - 12) / Math.max(pw, ph), g = f.getContext('2d')!
      g.imageSmoothingQuality = 'high'
      g.drawImage(tmp, (size - pw * k) / 2, (size - ph * k) / 2, pw * k, ph * k)
      out[row * 2 + col] = f.toDataURL('image/png')
    }
  })
  if (out.some((s) => !s)) throw new Error('slice')
  return out
}

// 글씨 (2026-12-31) — 상자 없이 통통한 색 글씨 + 흰 외곽선(카카오·라인 인기 이모티콘 방식). 글꼴 = 배민 주아(OFL), 쓰는 글자만 담은 조각
let font: Promise<void> | null = null
/** 못 받으면 Pretendard 로 그린다 */
export function stickerFont(): Promise<void> {
  return (font ??= new FontFace('Sticker Jua', 'url(/fonts/sticker-jua.woff2)').load().then((f) => { document.fonts.add(f) }).catch(() => { font = null }))
}
const FAMILY = '"Sticker Jua", "Pretendard Variable", Pretendard, system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
// EMOTIONS 와 같은 순서 — 표정마다 어울리는 색
const COLOR = ['#ff7a00', '#ff5a2b', '#f0459a', '#8a4df0', '#1a73e8', '#ff7a00', '#ff4381', '#f03a2e', '#2b6fe0', '#1c8fea', '#5b6ee1', '#6b6472', '#e0344f', '#0f9a4c', '#ff6a1a', '#5a48d6']

/** 글씨(선택)와 "AI 생성" 표시. mark = 실사 그림체(사람이 알아볼 표시가 있어야 한다). 만화는 파일 안 표시(aiMeta)와 저장 안내로 대신한다. ⚠ stickerFont() 를 먼저 기다릴 것 */
export function drawCaption(g: CanvasRenderingContext2D, caption: string | null, i: number, isEn: boolean, mark: boolean) {
  const S = g.canvas.width, f = S * 0.042, label = isEn ? 'AI-generated' : 'AI 생성'
  g.save()
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  g.font = `400 ${f}px ${FAMILY}`
  const lw = g.measureText(label).width
  /** 작은 글씨 + 흰 외곽선. (x, y) = 오른쪽 끝, 가운데 */
  const tag = (x: number, y: number) => {
    g.font = `400 ${f}px ${FAMILY}`; g.textAlign = 'right'
    g.lineWidth = f * 0.42; g.strokeStyle = '#ffffff'; g.strokeText(label, x, y)
    g.fillStyle = '#18141a'; g.fillText(label, x, y)
  }
  if (caption) {
    // 긴 글씨(Good morning!)는 외곽선까지 폭 94% 안에 들어올 때까지 줄인다
    let c = S * 0.19
    const set = () => { g.font = `400 ${c}px ${FAMILY}` }
    set()
    const chars = [...caption.replace('…', '...')], // 주아체에는 … 글자가 없다
      wide = () => chars.reduce((n, ch) => n + g.measureText(ch).width, 0)
    c *= Math.min(1, (S * 0.94) / (wide() + c * 0.3)); set()
    const w = wide(), y = S - c * 0.72
    let x = S / 2 - w / 2
    // 글자마다 살짝 기울이고 위아래로 어긋나게, 가운데가 조금 높은 활 모양
    const spots = chars.map((ch, n) => {
      const cw = g.measureText(ch).width, at = x + cw / 2, u = w ? (at - S / 2) / (w / 2) : 0
      x += cw
      return { ch, x: at, y: y + c * (0.1 * u * u + (n % 2 ? 0.035 : -0.035)), r: 0.07 * u + (n % 2 ? 0.05 : -0.05) }
    })
    const each = (paint: (ch: string) => void) => { for (const p of spots) { g.save(); g.translate(p.x, p.y); g.rotate(p.r); paint(p.ch); g.restore() } }
    // 외곽선을 모두 깐 뒤 색을 올린다(옆 글자의 외곽선이 덮지 않게)
    g.lineWidth = c * 0.25; g.strokeStyle = '#ffffff'; each((ch) => g.strokeText(ch, 0, 0))
    g.fillStyle = COLOR[i % COLOR.length]; each((ch) => g.fillText(ch, 0, 0))
    if (mark) tag(Math.min(S - f * 0.4, Math.max(S / 2 + w / 2 + f, S / 2 + lw / 2)), y - c * 0.72)
  } else if (mark) tag(S - f * 0.4, S - f * 0.8)
  g.restore()
}

/** 저장용 — bg 가 없으면 투명 PNG, 있으면 그 색을 깐 JPG */
export async function finishEmotion(png: string, i: number, caption: string | null, isEn: boolean, mark: boolean, bg?: string): Promise<string> {
  const [img] = await Promise.all([loadImg(png), stickerFont()]), S = img.naturalWidth
  const c = document.createElement('canvas'); c.width = S; c.height = S
  const g = c.getContext('2d')!
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, S, S) }
  g.drawImage(img, 0, 0)
  drawCaption(g, caption, i, isEn, mark)
  return tagAi(bg ? c.toDataURL('image/jpeg', 0.93) : c.toDataURL('image/png'))
}
