// 생성 결과 "이미지 저장 + 메일로 받기" — 럭키 메이크업 결과용 (2026-10-24)
// ────────────────────────────────────────────────────────────────────
// 운영자: "럭키 메이크업 결과 값을 메이크업 9종과 똑같이 이미지 저장과 메일로 받기로."
// → MakeupResult(9종)의 handleSave·handleEmail 과 같은 규칙을 그대로 옮겼다:
//   · 저장 이미지 = buildMakeupComposite(9:16, 룩 이름·설명·kissinskin 브랜딩) — 9종과 같은 장
//   · 합성은 결과가 나오면 미리 만들어 둔다(iOS 는 탭 직후 동기로 열어야 팝업이 안 막힘)
//   · 앱 웹뷰 = 네이티브 갤러리 저장 / iOS = 새 탭 열고 "길게 눌러 사진에 저장" / 그 외 = 바로 다운로드
//   · 메일 = /api/send-report (합성 이미지 첨부), 로그인했으면 이메일 자동 채움 + 주간 메일 동의(선택)
import { freshName } from '../../lib/makeup/collectionSave'
import { useEffect, useRef, useState } from 'react'
import MarketingConsent from '../MarketingConsent'
import { buildMakeupComposite, kindOfTag, type CardRatio } from '../../lib/makeup/composite'
import { isNativeApp, nativeSaveImage, nativeShareImage } from '../../lib/nativePicker'
import { withRef } from '../../lib/referral'
import { supabase } from '../../lib/supabase'
import { trackEvent } from '../../lib/analytics'
import { GalleryShareButton } from '../gallery/GalleryShare'
import type { GallerySource } from '../../lib/gallery'

const SITE = 'https://kissinskin.net'
const REFERRAL_BONUS = 2 // functions/api/referral.ts 와 맞출 것
const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type Composite = { file: File; dataUrl: string }

export default function ResultSaveEmail({ image, name, desc, fileName, tag, isEn, gallery, galleryNeedsOwnPhoto }: {
  /** 생성 결과 data URL */
  image: string
  /** 룩 이름(합성 이미지·메일 라벨) */
  name: string
  desc: string
  fileName: string
  /** GA4 구분값(예: 'lucky:wealth') */
  tag: string
  isEn: boolean
  /** 있으면 '갤러리에 올리기' 버튼을 보여 준다 */
  gallery?: { source: GallerySource; lookId: string }
  /** 예시 모델 사진이라 갤러리에 못 올릴 때 — 내 사진으로 하면 올릴 수 있다고 알려 준다(11/13) */
  galleryNeedsOwnPhoto?: boolean
}) {
  const [toast, setToast] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [emailState, setEmailState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  // 2026-11-11 — 9:16(스토리·릴스·틱톡)과 4:5(인스타 피드) 둘 다 미리 만든다(iOS 는 탭 직후 동기로 열어야 해서)
  const compositeRef = useRef<Partial<Record<CardRatio, Composite>>>({})
  // 친구 초대 안내 — 내 초대 코드가 링크에 붙는 회원(웹)에게만. 앱 안에서는 충전 얘기를 하지 않는다(Play 정책, 12/19).
  const [shareHint, setShareHint] = useState<'ref' | 'app' | 'plain'>('plain')
  useEffect(() => { setShareHint(isNativeApp() ? 'app' : withRef(SITE + '/') !== SITE + '/' ? 'ref' : 'plain') }, [])
  const flash = (m: string) => { setToast(m); window.setTimeout(() => setToast((c) => (c === m ? null : c)), 2400) }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''
  // iPadOS Safari 는 UA 를 Mac 으로 보고하므로 터치 여부로 함께 판별
  const isIOS = /iP(hone|ad|od)/i.test(ua) || (/Mac/.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document)

  const makeComposite = async (ratio: CardRatio = 'story'): Promise<Composite> => {
    const canvas = await buildMakeupComposite({ afterSrc: image, styleName: name, styleDesc: desc, isEn, kind: kindOfTag(tag), ratio })
    const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('toBlob null'))), 'image/jpeg', 0.92))
    return { file: new File([blob], fileName, { type: 'image/jpeg' }), dataUrl: canvas.toDataURL('image/jpeg', 0.9) }
  }
  const getComposite = async (ratio: CardRatio = 'story') => (compositeRef.current[ratio] ??= await makeComposite(ratio))

  // 결과가 나오면 합성을 미리 만든다 + 로그인 이메일 자동 채움
  useEffect(() => {
    compositeRef.current = {}
    let off = false
    for (const r of ['story', 'feed'] as const) makeComposite(r).then((c) => { if (!off) compositeRef.current[r] = c }).catch(() => { /* 탭 때 다시 */ })
    supabase.auth.getSession().then(({ data }) => {
      const e = data.session?.user?.email
      if (!off && e) setEmail((cur) => cur || e)
    }).catch(() => { /* 익명 — 직접 입력 */ })
    return () => { off = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image])

  const openImageTab = (file: File): boolean => {
    const url = URL.createObjectURL(file)
    // 'noopener' 금지 — window.open 이 항상 null 을 돌려줘 팝업 차단으로 오판한다(MakeupResult 2026-07-27)
    const win = window.open(url, '_blank')
    if (!win) { URL.revokeObjectURL(url); return false }
    window.setTimeout(() => URL.revokeObjectURL(url), 60000)
    return true
  }
  const download = (file: File) => {
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url; a.download = freshName(fileName); a.rel = 'noopener'
    document.body.appendChild(a); a.click(); a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    trackEvent('makeup_save', { style: tag, method: 'download' })
    flash(isEn ? 'Saved to your device' : '이미지를 저장했어요')
  }

  const save = async (ratio: CardRatio = 'story') => {
    if (isNativeApp()) {
      try {
        const ok = await nativeSaveImage((await getComposite(ratio)).dataUrl)
        trackEvent('makeup_save', { style: tag, method: 'native', ratio })
        flash(ok ? (isEn ? 'Saved to your gallery' : '갤러리에 저장했어요') : (isEn ? 'Save failed — allow photo permission and try again' : '저장에 실패했어요. 사진 권한을 허용하고 다시 시도해 주세요'))
      } catch { flash(isEn ? 'Save failed — try again' : '저장에 실패했어요. 다시 시도해 주세요') }
      return
    }
    const hint = isEn ? 'Press & hold the image → "Save to Photos"' : '이미지를 길게 눌러 "사진에 저장"을 선택하세요'
    const cached = compositeRef.current[ratio]
    if (isIOS && cached && openImageTab(cached.file)) { trackEvent('makeup_save', { style: tag, method: 'newtab', ratio }); flash(hint); return }
    try {
      const c = cached ?? await getComposite(ratio)
      if (isIOS && openImageTab(c.file)) { trackEvent('makeup_save', { style: tag, method: 'newtab', ratio }); flash(hint); return }
      download(c.file)
    } catch { flash(isEn ? 'Save failed — try again' : '저장에 실패했어요. 다시 시도해 주세요') }
  }

  // 결과 공유 강화 (2026-12-20) — Lensa·Epik 처럼 "내 결과 사진"이 홍보물이 되게.
  // 사진(9:16, kissinskin 로고 띠 포함) + 이 기능 페이지 링크(로그인 회원이면 ?ref= 초대 코드).
  // 링크는 text 안에도 넣는다 — 파일과 같이 보내면 url 칸을 버리는 앱이 있다.
  const shareToFriend = async () => {
    const page = typeof window === 'undefined' ? SITE + '/' : SITE + window.location.pathname
    const link = withRef(page)
    const title = 'kissinskin'
    const text = isEn
      ? `I tried "${name}" on my own selfie 💄 Try it on your face 👉 ${link}`
      : `내 셀카로 "${name}" 해 봤어 💄 너도 네 얼굴로 해 봐 👉 ${link}`
    const track = (method: string) => trackEvent('share', { method, content_type: 'result', item_id: tag })
    const fail = () => flash(isEn ? 'Share failed — try again' : '공유에 실패했어요. 다시 시도해 주세요')

    // 앱 웹뷰: 기존 shareImage 브릿지(새 브릿지 없음). 링크는 사진에 못 붙으니 먼저 복사해 둔다.
    if (isNativeApp()) {
      let copied = false
      try { await navigator.clipboard.writeText(link); copied = true } catch { /* 복사 막힘 — 사진만 */ }
      try {
        const ok = await nativeShareImage((await getComposite('story')).dataUrl)
        if (ok) { track('native'); if (copied) flash(isEn ? 'Link copied too — paste it with the photo' : '링크도 복사해 뒀어요. 사진과 함께 붙여 넣어 보세요') }
        else fail()
      } catch { fail() }
      return
    }

    const nav = navigator
    const cached = compositeRef.current.story
    if (cached && typeof nav.canShare === 'function' && nav.canShare({ files: [cached.file] })) {
      try { await nav.share({ files: [cached.file], title, text }); track('file'); return } catch (e) { if (isAbort(e)) return }
    }
    if (typeof nav.share === 'function') {
      try { await nav.share({ title, text, url: link }); track('native'); return } catch (e) { if (isAbort(e)) return }
    }
    try {
      await nav.clipboard.writeText(text)
      track('copy_link')
      flash(isEn ? 'Link copied — paste it to a friend' : '링크를 복사했어요. 친구에게 붙여 넣어 보내세요')
    } catch { fail() }
  }

  const sendEmail = async () => {
    const target = email.trim()
    if (!EMAIL_RE.test(target)) { setEmailState('error'); flash(isEn ? 'Enter a valid email' : '올바른 이메일을 입력해 주세요'); return }
    setEmailState('sending')
    try {
      const { dataUrl } = await getComposite('story')
      const res = await fetch('/api/send-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: target, report: { summary: desc, products: [] }, styles: [name], resultImage: dataUrl, lang: isEn ? 'en' : 'ko' }),
      })
      if (!res.ok) throw new Error('send failed')
      setEmailState('sent')
      trackEvent('makeup_email_sent', { style: tag, email_domain: target.split('@')[1] })
    } catch {
      setEmailState('error')
      flash(isEn ? 'Failed to send — try again' : '전송에 실패했어요. 다시 시도해 주세요')
    }
  }

  return (
    <div className="space-y-2 text-white">
      {toast && <div role="status" className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full bg-navy px-5 py-2.5 text-sm font-bold text-white shadow-lg">{toast}</div>}
      {gallery && <GalleryShareButton image={image} name={name} source={gallery.source} lookId={gallery.lookId} isEn={isEn} />}
      {!gallery && galleryNeedsOwnPhoto && (
        <p className="flex items-start gap-2 border border-white/25 px-3 py-2.5 text-[12px] font-semibold leading-snug text-white/85 break-keep">
          <span className="material-symbols-outlined text-base text-primary-on-dark" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
          <span>{isEn ? 'This is the sample model. Use your own photo to post it to the ' : '예시 모델 사진이라 갤러리엔 못 올려요. 내 사진으로 만들면 '}
            <a href={isEn ? '/en/gallery/' : '/gallery/'} className="font-extrabold text-white underline underline-offset-2">{isEn ? 'heart gallery' : '하트 갤러리'}</a>{isEn ? ' and collect hearts.' : '에 올려 하트를 받을 수 있어요.'}</span>
        </p>
      )}
      <button type="button" onClick={() => void save('story')} className="flex w-full items-center justify-center gap-1.5 rounded-full bg-primary py-3.5 text-[15px] font-bold text-ink hover:brightness-95 transition-colors">
        <span className="material-symbols-outlined text-base">download</span>{isEn ? 'Save · Story 9:16' : '이미지 저장 · 스토리 9:16'}
      </button>
      <button type="button" onClick={() => void shareToFriend()} className="flex w-full items-center justify-center gap-1.5 rounded-full bg-white py-3.5 text-[15px] font-bold text-navy hover:bg-white/90 transition-colors">
        <span className="material-symbols-outlined text-base">ios_share</span>{isEn ? 'Send to a friend' : '친구에게 보내기'}
      </button>
      <p className="px-1 text-center text-[11px] leading-snug text-white/60 break-keep">
        {shareHint === 'ref'
          ? (isEn ? `Your invite code is in the link — when a friend makes their first top-up, you both get +${REFERRAL_BONUS} credits.` : `링크에 내 초대 코드가 붙어요. 친구가 처음 충전하면 둘 다 +${REFERRAL_BONUS} 크레딧.`)
          : shareHint === 'app'
          ? (isEn ? 'Sends your photo. The link is copied too — paste it in the chat.' : '사진을 보내고, 링크는 복사돼요. 대화창에 붙여 넣어 주세요.')
          : (isEn ? 'Your photo + a link so they can try it on their own face.' : '내 사진과 함께, 친구도 자기 얼굴로 해 볼 수 있는 링크가 가요.')}
      </p>
      <button type="button" onClick={() => void save('feed')} className="flex w-full items-center justify-center gap-1.5 border border-white/60 py-2.5 text-[13px] font-bold text-white">
        {isEn ? 'Save for feed · 4:5' : '피드용으로 저장 · 4:5'}
      </button>

      <MarketingConsent isEn={isEn} variant="prompt" />

      {/* 메일로 받기 — 로그인 시 자동 채움, 익명은 직접 입력 */}
      <div className="bg-white/10 p-4">
        {emailState === 'sent' ? (
          <p className="flex items-center gap-2 text-[13px] font-bold text-emerald-300">
            <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>mark_email_read</span>
            {isEn ? 'Sent! Check your inbox (and spam).' : '전송 완료! 받은편지함(스팸함)을 확인하세요.'}
          </p>
        ) : (
          <>
            <label htmlFor="lucky-email" className="mb-2 flex items-center gap-1.5 text-[12px] font-bold text-white/80">
              <span className="material-symbols-outlined text-base">mail</span>{isEn ? 'Email me this result' : '이 결과를 메일로 받기'}
            </label>
            <div className="flex gap-2">
              <input id="lucky-email" type="email" inputMode="email" autoComplete="email" value={email}
                onChange={(e) => { setEmail(e.target.value); if (emailState === 'error') setEmailState('idle') }}
                placeholder={isEn ? 'you@example.com' : '이메일 주소'}
                className="min-w-0 flex-1 bg-white px-3 py-2.5 text-[14px] font-medium text-navy placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-white/60" />
              <button type="button" onClick={() => void sendEmail()} disabled={emailState === 'sending'}
                className="shrink-0 bg-primary px-4 py-2.5 text-[13px] font-extrabold text-ink hover:brightness-95 disabled:opacity-50 transition-colors">
                {emailState === 'sending' ? (isEn ? 'Sending…' : '전송 중…') : (isEn ? 'Send' : '보내기')}
              </button>
            </div>
            <p className="mt-2 text-[11px] text-white/45">{isEn ? 'We email the look image + branding. No spam, unsubscribe anytime.' : '룩 이미지와 브랜딩을 메일로 보내드려요. 스팸 없이, 언제든 수신 거부 가능.'}</p>
          </>
        )}
      </div>
    </div>
  )
}
