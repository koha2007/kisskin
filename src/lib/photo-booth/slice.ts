// 표정 시트(2×4, 연보라 바탕) → 투명 스티커 8장. 느낌표(하트·Zzz·김)까지 한 칸으로 묶는다. (시험 6장 모두 8개로 잘림)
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

/** 글씨(선택)와 작은 "AI" 표시 */
export function drawCaption(g: CanvasRenderingContext2D, caption: string | null, isEn: boolean) {
  const S = g.canvas.width
  const font = '"Pretendard Variable", Pretendard, system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
  g.textAlign = 'center'; g.textBaseline = 'middle'
  if (caption) {
    // 영문은 길어서(Good morning!) 상자가 그림 밖으로 잘린다 → 폭 90% 안에 들어올 때까지 글씨를 줄인다
    let f = S * 0.13
    g.font = `800 ${f}px ${font}`
    f *= Math.min(1, (S * 0.9) / (g.measureText(caption).width + f * 1.2))
    g.font = `800 ${f}px ${font}`
    const w = g.measureText(caption).width + f * 1.2, h = f * 1.5
    g.save(); g.translate(S / 2, S - h / 2 - 4 - w * 0.025) // 기울인 만큼 올린다
    g.rotate(-0.05)
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill()
    g.lineWidth = 3; g.strokeStyle = '#18141a'; g.stroke()
    g.fillStyle = '#18141a'; g.fillText(caption, 0, f * 0.05); g.restore()
  }
  const f = S * 0.034, label = isEn ? 'AI-generated' : 'AI 생성'
  g.font = `700 ${f}px ${font}`
  const w = g.measureText(label).width + f
  g.fillStyle = 'rgba(24,20,26,0.66)'; g.beginPath(); g.roundRect(S - w - 4, 4, w, f * 1.6, f * 0.8); g.fill()
  g.fillStyle = '#ffffff'; g.fillText(label, S - w / 2 - 4, 4 + f * 0.84)
}

/** 저장용 — bg 가 없으면 투명 PNG, 있으면 그 색을 깐 JPG */
export async function finishEmotion(png: string, caption: string | null, isEn: boolean, bg?: string): Promise<string> {
  const img = await loadImg(png), S = img.naturalWidth
  const c = document.createElement('canvas'); c.width = S; c.height = S
  const g = c.getContext('2d')!
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, S, S) }
  g.drawImage(img, 0, 0)
  drawCaption(g, caption, isEn)
  return bg ? c.toDataURL('image/jpeg', 0.93) : c.toDataURL('image/png')
}
