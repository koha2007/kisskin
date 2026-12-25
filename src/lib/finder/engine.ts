// 내 얼굴 메이크업 찾기 — 셀카 재기(기기 안) + 색 천 대 보기용 얼굴 자르기 (2026-12-25)
// 사진은 이 파일 밖(서버)으로 나가지 않는다. 얼굴형 규칙은 기존 /tools/face-shape/ 와 같은 measure.ts.
import { loadLandmarker, scanFace, type ScanError, type ScanResult } from '../face-shape/measure'

export const CROP_W = 480
export const CROP_H = 640
/** 잘라 낸 사진에서 턱 끝이 오는 높이 — 천의 목선이 이 바로 아래에 온다 */
export const CHIN_Y = 424

export interface FaceScan { scan: ScanResult; crop: string; photo: string }

const load = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('image')); im.src = src })

/** 파일 → 긴 변 1280px JPEG. 결과 화면·AI 룩 만들기에 같은 사진을 쓴다. */
export async function toPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const im = await load(url)
    const s = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s)
    c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.88)
  } finally { URL.revokeObjectURL(url) }
}

export async function scanPhoto(photo: string, labels: { length: string; forehead: string; cheek: string; jaw: string }): Promise<FaceScan | ScanError> {
  const im = await load(photo)
  const scan = await scanFace(im, labels)
  if (typeof scan === 'string') return scan
  const lm = (await loadLandmarker()).detect(im).faceLandmarks?.[0]
  if (!lm) return 'no-face'
  const w = im.naturalWidth, h = im.naturalHeight
  // 얼굴 너비를 늘 같은 크기로, 턱을 늘 같은 자리에 — 두 천을 같은 조건으로 비교하려고
  const k = 236 / (Math.abs(lm[454].x - lm[234].x) * w)
  const c = document.createElement('canvas')
  c.width = CROP_W; c.height = CROP_H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#efe9ec'; ctx.fillRect(0, 0, CROP_W, CROP_H)
  ctx.drawImage(im, CROP_W / 2 - lm[152].x * w * k, CHIN_Y - lm[152].y * h * k, w * k, h * k)
  return { scan, crop: c.toDataURL('image/jpeg', 0.9), photo }
}
