// 10장 묶음(9장 + 3×3 모아보기) 저장·메일 공용 — 9룩 컬렉션 · 럭키 메이크업 9장 (2026-10-29)
// ────────────────────────────────────────────────────────────────────
// 운영자 10/29: "럭키 메이크업 결과물도 9가지 메이크업 결과물과 똑같이 이미지 저장과 메일로 받게."
// → MakeupCollection 에만 있던 저장 분기·메일 발송을 여기로 옮겨 두 화면이 같은 코드를 쓴다.
import { supabase } from '../supabase'
import { isNativeApp, nativeSaveImage } from '../nativePicker'

export function dataUrlToFile(dataUrl: string, name: string): File {
  const [head, b64] = dataUrl.split(',')
  const type = /data:([^;]+)/.exec(head)?.[1] || 'image/jpeg'
  const bin = atob(b64)
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  return new File([arr], name, { type })
}

/**
 * 저장할 때마다 다른 파일 이름. 이름이 같으면 안드로이드 크롬이 한 장마다 "다시 다운로드할까요?"를 묻는다
 * (2027-01-02 운영자: 두 번째 이모티콘 16개를 16번 눌러 저장). 묶음의 번호는 맨 뒤에 남긴다: kissinskin-sticker-0102-221530-03.gif
 */
export function freshName(name: string, at = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  const [, base, no, ext] = /^(.*?)(?:-(\d{1,2}))?(\.\w+)$/.exec(name) ?? ['', name, undefined, '']
  return `${base}-${p(at.getMonth() + 1)}${p(at.getDate())}-${p(at.getHours())}${p(at.getMinutes())}${p(at.getSeconds())}${no ? `-${p(Number(no))}` : ''}${ext}`
}

// 저장 경로 판정 — 인앱 브라우저(인스타·카톡·틱톡·네이버 등)는 다운로드를 무시하거나 파일 공유를
// 못 해서 "꾹 눌러 저장" 보기로 보낸다. iOS 는 공유 창의 "이미지 N개 저장"이 사진첩으로 바로 간다.
// 안드로이드 크롬 공유 창엔 "기기에 저장"이 없는 폰이 많아 공유 대신 다운로드(갤러리에 잡힌다).
const ua = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent)
const isInApp = () => /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(inapp|Line\/|musical_ly|BytedanceWebview|TikTok|Snapchat/i.test(ua())
const isIOS = () => /iPhone|iPad|iPod/.test(ua()) || (/Macintosh/.test(ua()) && typeof document !== 'undefined' && 'ontouchend' in document)

/** 'viewer' = 호출한 화면이 "꾹 눌러 저장" 보기를 열어야 한다 / 'cancel' = 공유 창을 닫음 / 'failed' = 앱이 갤러리에 못 넣음(권한 거부 등) → saveFailText 를 보여 준다 */
export type SaveAllMethod = 'native' | 'viewer' | 'share' | 'download' | 'cancel' | 'failed'

export const saveFailText = (isEn: boolean) => (isEn ? 'Couldn’t save. Allow photo access for the app in your phone settings, then try again.' : '저장하지 못했어요. 폰 설정에서 앱의 사진 권한을 허용한 뒤 다시 눌러 주세요.')

/** files 와 dataUrls 는 같은 순서(앱은 data URL 로 갤러리 저장) */
export async function saveAllImages(files: File[], dataUrls: string[], title: string): Promise<SaveAllMethod> {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (isNativeApp()) {
    // 한 장이라도 실패하면 멈춘다(권한 거부면 나머지도 다 실패한다)
    for (const u of dataUrls) if (!(await nativeSaveImage(u))) return 'failed'
    return 'native'
  }
  if (isInApp()) return 'viewer'
  // 아이폰: 공유 시트 한 번으로 10장을 사진첩에 저장/바로 올리기
  if (isIOS() && typeof nav.share === 'function' && nav.canShare?.({ files })) {
    try {
      await nav.share({ files, title })
      return 'share'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancel'
    }
  }
  // 안드로이드 크롬·데스크톱: 하나씩 내려받기(크롬이 "여러 파일 다운로드 허용"을 한 번 묻는다)
  const now = new Date()
  for (const f of files) {
    const a = document.createElement('a'), url = URL.createObjectURL(f)
    a.href = url
    a.download = freshName(f.name, now)
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    await new Promise((r) => setTimeout(r, 250))
  }
  return 'download'
}

/** 낱장 저장. 앱이 갤러리에 못 넣었으면 false */
export async function saveOneImage(file: File): Promise<boolean> {
  if (isNativeApp()) {
    const url = await new Promise<string>((res) => {
      const r = new FileReader()
      r.onload = () => res(String(r.result)); r.onerror = () => res('')
      r.readAsDataURL(file)
    })
    return !!url && nativeSaveImage(url)
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = freshName(file.name)
  document.body.appendChild(a); a.click(); a.remove()
  return true
}

/** 결과 PNG(장당 수 MB) → JPEG. 메일은 JPEG 만 받고, 기기 보관도 가벼워진다 */
export function toJpegDataUrl(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.naturalWidth; c.height = img.naturalHeight
      c.getContext('2d')!.drawImage(img, 0, 0)
      resolve(c.toDataURL('image/jpeg', 0.92))
    }
    img.onerror = () => reject(new Error('image load failed'))
    img.src = src
  })
}

export type MailResult = { k: 'sent'; to: string } | { k: 'login' } | { k: 'limit' } | { k: 'error' }

/** 로그인한 계정 메일로만 보낸다(/api/collection-mail). kind 는 메일 제목·본문·링크만 바꾼다 */
export async function mailImages(images: { name: string; dataUrl: string }[], lang: 'ko' | 'en', kind: 'collection' | 'lucky' | 'makeup5' | 'lucky5' = 'collection'): Promise<MailResult> {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return { k: 'login' }
    const res = await fetch('/api/collection-mail', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ images, lang, kind }),
    })
    const d = (await res.json().catch(() => ({}))) as { to?: string }
    if (res.status === 429) return { k: 'limit' }
    if (!res.ok) return { k: 'error' }
    return { k: 'sent', to: d.to || '' }
  } catch {
    return { k: 'error' }
  }
}
