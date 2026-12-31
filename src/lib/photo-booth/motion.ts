// 움직이는 이모티콘 (2026-12-28) — 이미 만든 스티커에 표정별 움직임을 입혀 이 기기 안에서 GIF 로 만든다(서버·크레딧 X, 얼굴이 바뀌지 않는다).
// 몸 아래쪽을 고정하고 위쪽이 더 크게 움직인다(기울임). 글씨와 AI 표시는 읽기 쉽게 가만히 둔다.
import { tagAi } from './aiMeta'
import { loadImg } from './image'
import { drawCaption, stickerFont } from './slice'

export const GIF_SIZE = 360
export const GIF_FRAMES = 12
export const GIF_DELAY = 80 // ms — 한 바퀴 약 1초

interface Pose { x?: number; y?: number; r?: number; sx?: number; sy?: number; k?: number }
const TAU = Math.PI * 2
const s = (t: number, n = 1) => Math.sin(TAU * n * t)
const hop = (t: number, n = 1) => Math.abs(Math.sin(Math.PI * n * t))
/** 뛰기 — 바닥에 닿을 때 살짝 눌린다 */
const jump = (t: number, n: number, h: number): Pose => { const u = hop(t, n); return { y: -h * u, sy: 0.95 + 0.07 * u, sx: 1.04 - 0.05 * u } }

// EMOTIONS 와 같은 순서(studio.ts). t = 0~1 한 바퀴
const MOTION: ((t: number) => Pose)[] = [
  (t) => ({ k: 0.09 * s(t), r: 0.03 * s(t) }), // 굿모닝 — 손 흔들며 좌우로
  (t) => ({ ...jump(t, 3, 0.035), r: 0.05 * s(t) }), // ㅋㅋㅋ — 들썩들썩
  (t) => ({ sx: 1 + 0.045 * s(t, 2), sy: 1 + 0.045 * s(t, 2) }), // 사랑해 — 두근두근
  (t) => ({ sy: 1 - 0.09 * hop(t), y: 0.01 * hop(t) }), // 고맙습니다 — 꾸벅
  (t) => (t < 0.4 ? jump(t / 0.4, 1, 0.07) : {}), // 넵 — 척!
  (t) => ({ ...jump(t, 2, 0.05), r: -0.04 * hop(t) }), // 최고
  (t) => ({ k: 0.07 * s(t), y: -0.03 * hop(t, 2) }), // 생일
  (t) => ({ sx: 1 + 0.07 * hop(t, 2), sy: 1 + 0.07 * hop(t, 2), r: 0.02 * s(t) }), // 화이팅
  (t) => ({ x: 0.014 * s(t, 5), r: 0.012 * s(t, 3) }), // 후덜덜 — 덜덜
  (t) => ({ y: 0.012 * s(t, 3), sy: 1 + 0.025 * s(t, 3), k: 0.03 * s(t) }), // ㅠㅠ — 흐느낌
  (t) => ({ sy: 1 - 0.07 * hop(t, 2), k: 0.02 * s(t) }), // 미안해
  (t) => ({ k: 0.05 * s(t) }), // 아 네… — 스르륵
  (t) => ({ x: 0.012 * s(t, 3), r: 0.035 * s(t), sx: 1 + 0.02 * s(t, 2) }), // 흥칫뿡
  (t) => ({ r: 0.05 * s(t), y: -0.025 * hop(t, 2) }), // 오케이
  (t) => jump(t, 2, 0.1), // 퇴근 — 만세 점프
  (t) => ({ sx: 1 + 0.015 * s(t), sy: 1 + 0.035 * s(t) }), // 잘 자 — 새근새근
]

/** 한 장면 그리기. 화면 미리보기와 GIF 가 같은 함수를 쓴다 */
export function drawMotion(g: CanvasRenderingContext2D, img: HTMLImageElement, i: number, t: number) {
  const S = g.canvas.width, p = MOTION[i % MOTION.length](t), base = 0.86
  g.save()
  g.translate(S / 2 + (p.x ?? 0) * S, S * (0.97 + (p.y ?? 0)))
  g.transform(1, 0, -(p.k ?? 0), 1, 0, 0)
  g.rotate(p.r ?? 0)
  g.scale(base * (p.sx ?? 1), base * (p.sy ?? 1))
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, -S / 2, -S * 0.98, S, S)
  g.restore()
}

/** 스티커 1개 → 움직이는 GIF data URL. bg 가 없으면 투명 배경 */
export async function makeGif(png: string, i: number, caption: string | null, isEn: boolean, mark: boolean, bg?: string): Promise<string> {
  const [{ GIFEncoder, quantize, applyPalette }, img] = await Promise.all([import('gifenc'), loadImg(png), stickerFont()])
  const S = GIF_SIZE, c = document.createElement('canvas'); c.width = S; c.height = S
  const g = c.getContext('2d', { willReadFrequently: true })!
  const frames: { px: Uint8ClampedArray; clear: Uint8Array }[] = []
  for (let f = 0; f < GIF_FRAMES; f++) {
    g.clearRect(0, 0, S, S)
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, S, S) }
    drawMotion(g, img, i, f / GIF_FRAMES)
    drawCaption(g, caption, i, isEn, mark)
    const px = g.getImageData(0, 0, S, S).data, clear = new Uint8Array(S * S)
    // GIF 는 반투명이 없다 → 가장자리는 흰색(스티커 테두리색)과 섞고, 절반 넘게 비치면 투명으로
    for (let n = 0, o = 0; n < clear.length; n++, o += 4) {
      const a = px[o + 3]
      if (a === 255) continue
      if (a < 128) clear[n] = 1
      for (let q = 0; q < 3; q++) px[o + q] = a < 128 ? 255 : (px[o + q] * a + 255 * (255 - a)) / 255
      px[o + 3] = 255
    }
    frames.push({ px, clear })
  }
  // 색표는 두 장면에서 뽑아 전체가 같이 쓴다(장면마다 색이 튀지 않게). 마지막 칸 = 투명
  const mid = frames[GIF_FRAMES / 4].px, both = new Uint8ClampedArray(mid.length * 2)
  both.set(frames[0].px); both.set(mid, mid.length)
  const palette = quantize(both, 255), T = palette.length
  palette.push([255, 255, 255])
  const gif = GIFEncoder()
  frames.forEach(({ px, clear }, f) => {
    const idx = applyPalette(px, palette.slice(0, T))
    if (!bg) for (let n = 0; n < idx.length; n++) if (clear[n]) idx[n] = T
    gif.writeFrame(idx, S, S, { palette: f ? undefined : palette, delay: GIF_DELAY, repeat: 0, transparent: !bg, transparentIndex: bg ? 0 : T, dispose: bg ? 1 : 2 })
  })
  gif.finish()
  const bytes = gif.bytes()
  let bin = ''
  for (let o = 0; o < bytes.length; o += 0x8000) bin += String.fromCharCode(...bytes.subarray(o, o + 0x8000))
  return tagAi(`data:image/gif;base64,${btoa(bin)}`)
}
