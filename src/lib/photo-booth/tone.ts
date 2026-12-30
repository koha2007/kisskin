// 사진 톤 8종 — 픽셀을 직접 바꾼다(canvas filter 는 사파리 구버전에서 안 먹는다). 화면과 저장본이 같은 함수.
export interface Tone { id: string; ko: string; en: string; bri?: number; con?: number; sat?: number; fade?: number; rgb?: [number, number, number]; grain?: number; vig?: number }
export const TONES: Tone[] = [
  { id: 'none', ko: '원본', en: 'Original' },
  { id: 'soft', ko: '뽀얗게', en: 'Soft', bri: 16, con: 0.93, sat: 0.95, fade: 10, rgb: [4, 1, 4] },
  { id: 'peach', ko: '복숭아', en: 'Peach', bri: 8, con: 0.97, sat: 1.08, rgb: [13, 2, -3] },
  { id: 'cool', ko: '쿨톤', en: 'Cool', bri: 9, con: 1.03, sat: 0.9, rgb: [-7, 1, 11] },
  { id: 'film', ko: '필름', en: 'Film', bri: 2, con: 0.95, sat: 0.88, fade: 18, rgb: [9, 3, -9], grain: 13, vig: 0.12 },
  { id: 'digicam', ko: '옛날 디카', en: 'Digicam', bri: 9, con: 1.2, sat: 1.22, rgb: [-3, 2, 7], grain: 7, vig: 0.16 },
  { id: 'mono', ko: '흑백', en: 'B&W', bri: 5, con: 1.13, sat: 0, grain: 8 },
  { id: 'retro', ko: '빈티지', en: 'Retro', bri: 0, con: 0.95, sat: 0.5, fade: 16, rgb: [20, 7, -16], grain: 10, vig: 0.24 },
]

export function applyTone(c: HTMLCanvasElement, id: string) {
  const t = TONES.find((x) => x.id === id)
  if (!t || t.id === 'none') return
  const g = c.getContext('2d', { willReadFrequently: true })!, w = c.width, h = c.height
  const d = g.getImageData(0, 0, w, h), p = d.data
  const { bri = 0, con = 1, sat = 1, fade = 0, rgb = [0, 0, 0], grain = 0, vig = 0 } = t
  let seed = 7
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4
    const l = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11
    seed = (seed * 16807) % 2147483647
    const n = grain ? (seed / 2147483647 - 0.5) * 2 * grain : 0
    const u = x / w - 0.5, v = y / h - 0.5, dark = vig ? 1 - vig * Math.min(1, (u * u + v * v) * 2.4) : 1
    for (let k = 0; k < 3; k++) {
      const s = l + (p[i + k] - l) * sat
      const o = (s - 128) * con + 128 + bri + rgb[k] + n
      p[i + k] = (fade + (o * (255 - fade)) / 255) * dark
    }
  }
  g.putImageData(d, 0, 0)
}
