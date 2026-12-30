// 사진 읽기 · 고르기 · 저장 · 공유 공용
import { isNativeApp, nativeKeepsFormat, nativeShareImage, pickImage } from '../nativePicker'
import { dataUrlToFile, saveAllImages } from '../makeup/collectionSave'

export function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image()
    i.onload = () => res(i); i.onerror = () => rej(new Error('image')); i.src = src
  })
}

/** 파일 → 긴 변 max 의 JPEG data URL. 못 여는 형식(일부 HEIC)이면 throw */
export async function fileToPhoto(file: Blob, max = 1280): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImg(url)
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.9)
  } finally { URL.revokeObjectURL(url) }
}

/** 사진첩에서 여러 장. 앱은 다리가 한 장씩만 주므로 1장. ⚠ 클릭 안에서 바로 부를 것 */
export function pickPhotos(max: number): Promise<File[]> {
  if (isNativeApp() || max <= 1) return pickImage('gallery').then((f) => (f ? [f] : []))
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'; input.multiple = true
    input.accept = 'image/jpeg,image/png,image/webp,image/heic,image/heif'
    input.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'
    input.onchange = () => { resolve([...(input.files ?? [])].slice(0, max)); setTimeout(() => input.remove(), 0) }
    document.body.appendChild(input); input.click()
  })
}

const extOf = (url: string) => (url.startsWith('data:image/png') ? 'png' : url.startsWith('data:image/gif') ? 'gif' : 'jpg')

/** 여러 장 저장. 'viewer' 면 호출한 화면이 "꾹 눌러 저장" 보기를 연다(인앱 브라우저) */
export function saveImages(urls: string[], name: string, title: string) {
  const ext = extOf(urls[0])
  return saveAllImages(urls.map((u, i) => dataUrlToFile(u, `${name}${urls.length > 1 ? `-${i + 1}` : ''}.${ext}`)), urls, title)
}

/** 이 브라우저·앱이 GIF 를 공유 창으로 넘길 수 있는지 */
export function canShareGif(): boolean {
  if (isNativeApp()) return nativeKeepsFormat()
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  return typeof nav.share === 'function' && !!nav.canShare?.({ files: [new File(['x'], 'a.gif', { type: 'image/gif' })] })
}

/** 공유 창. 지원하지 않는 브라우저면 false → 저장으로 대신한다 */
export async function shareImage(url: string, name: string, title: string): Promise<boolean> {
  if (isNativeApp()) return nativeShareImage(url)
  const file = dataUrlToFile(url, `${name}.${extOf(url)}`)
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (typeof nav.share !== 'function' || !nav.canShare?.({ files: [file] })) return false
  try { await nav.share({ files: [file], title }); return true } catch (e) { return (e as Error).name === 'AbortError' }
}
