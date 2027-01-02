// AI 메이크업 — 비포/애프터 결과 화면 (FREE_PIVOT_PLAN §2 / 커밋 P1-1, screen3 시안)
// ────────────────────────────────────────────────────────────────────
// 저장·공유·이메일 3경로 모두 buildMakeupComposite(룩 + 스타일 라벨 + kissinskin
// 브랜딩) 단일 소스를 쓴다(1-039.jpg 스타일). 옛 AnalysisApp 이 갖고 있던
//   · 합성 저장(브랜딩 포함)  · /result/{id} 공유 링크(OG 미리보기)  · 이메일 전송
// 을 free-pivot 흐름에 복원한다. 이 흐름엔 톤 분석 텍스트가 없어 합성/이메일은
// 룩 이미지 + 스타일명/설명 + 브랜딩으로 구성된다.

import { freshName } from '../../lib/makeup/collectionSave'
import { useState, useEffect, useRef } from 'react'
import MarketingConsent from '../MarketingConsent'
import AffiliateDisclosure from '../AffiliateDisclosure'
import ResultGrid from '../result-grid/ResultGrid'
import { ProductGridCard } from '../result-grid/ProductGridCard'
import BeforeAfterSlider from './BeforeAfterSlider'
import { styleById, MAKEUP_STYLES, type MakeupStyleId } from '../../lib/makeup/styles'
import { lookLabel } from '../../lib/makeup/lookLink'
import { lookImage } from '../../lib/makeup/lookImages'
import { lookProducts } from '../../lib/makeup/lookProducts'
import { savePendingSelfieFromSrc } from '../../lib/makeup/pendingSelfie'
import { luckyLookImg } from '../../lib/fortune/looks'
import { getFreeStatus } from '../../lib/freeStatus'
import { buildMakeupComposite } from '../../lib/makeup/composite'
import { saveSharedResult } from '../../lib/shareResult'
import { recordLook } from '../../lib/makeup/looks'
import { isNativeApp, nativeSaveImage, nativeShareImage } from '../../lib/nativePicker'
import { supabase } from '../../lib/supabase'
import { getCreditBalance } from '../../lib/credits'
import { LOOK_REMINDER_CONSENT } from '../../lib/makeup/lookReminder'
import { NAVY, PRIMARY, screenBg, surfaceStyle, BORDER, btnPrimary, btnPrimaryStyle } from './theme'

const TOOL_URL = 'https://kissinskin.net/analysis/'

function gtagEvent(name: string, params?: Record<string, unknown>) {
  const w = window as unknown as { gtag?: (...a: unknown[]) => void }
  if (typeof w.gtag === 'function') w.gtag('event', name, params)
}

async function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/jpeg', quality = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob null'))), type, quality)
  })
}

const isAbort = (e: unknown) => e instanceof Error && e.name === 'AbortError'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function ActionBtn({ icon, label, onClick, disabled }: { icon: string; label: string; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex-1 flex flex-col items-center gap-1.5 py-3 transition-colors hover:brightness-110 disabled:opacity-40"
      style={surfaceStyle}
    >
      <span className="material-symbols-outlined text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
      <span className="text-[11px] font-bold">{label}</span>
    </button>
  )
}

/** 이번 생성이 무료 체험이었는지 크레딧 차감이었는지 — /api/makeup-edit 응답 그대로. */
export interface MakeupUsage {
  tier: 'free' | 'credit'
  /** free tier: 지금까지 쓴 무료 횟수 / 총 무료 횟수 */
  used?: number
  free?: number
  /** credit tier: 차감 후 잔액(서버 권위값) */
  balance?: number
  /** 이번 생성 후 남은 메이크업 무료권 수(서버) */
  freeLeft?: number
}

interface Props {
  styleId: MakeupStyleId
  /** 원본 셀카 */
  beforeSrc?: string
  /** 실제 인페인팅 결과(P1-3). 없으면 "생성 준비 중" 자리표시 — 디버그 마스크는 노출 안 함. */
  afterSrc?: string
  /** 이번 생성의 과금 결과. 없으면(재진입 등) 잔액만 조회해 표시. */
  usage?: MakeupUsage
  onRetake: () => void
  onBack: () => void
  /** 9룩 컬렉션으로 — 결과에 감탄한 바로 이 순간에 "나머지도 내 얼굴로"를 권한다 */
  onCollection?: () => void
  /** 충전 화면으로(셀카·룩을 맡겨 두고 간다 → 결제 복귀 후 이어 만들기). 없으면 링크로 이동. */
  onTopup?: () => void
  /** 같은 셀카로 다른 룩 — id 를 주면 그 룩을 골라 둔 선택 화면, 없으면 선택 화면만(차감은 거기서 확인 뒤) */
  onOther?: (id?: MakeupStyleId) => void
  isEn?: boolean
}

/** 지금 룩 다음 순서로 3개 — 매번 같은 셋만 보이지 않게 */
const nextLooks = (cur: MakeupStyleId) => {
  const i = Math.max(0, MAKEUP_STYLES.findIndex((s) => s.id === cur))
  return [1, 2, 3].map((n) => MAKEUP_STYLES[(i + n) % MAKEUP_STYLES.length])
}

export default function MakeupResult({ styleId, beforeSrc, afterSrc, usage, onRetake, onBack, onCollection, onTopup, onOther, isEn = false }: Props) {
  const style = styleById(styleId)
  // 실제 메이크업 결과가 아직 없으면(P1-3 미연결) 안전한 "생성 준비 중" 상태만 노출.
  const pending = !afterSrc

  const styleName = isEn ? style.subEn : style.nameKo
  const styleDesc = isEn ? style.descEn : style.descKo
  const lang = isEn ? 'en' : 'ko'

  const [toast, setToast] = useState<string | null>(null)
  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400)
  }

  // 공유 링크(/result/{id}) — 최초 공유/저장 시 1회 생성 후 재사용.
  const [shareId, setShareId] = useState<string | null>(null)
  const [savingShare, setSavingShare] = useState(false)

  // 이메일 — 로그인 사용자는 세션 이메일로 자동 채움. 익명 사용자는 직접 입력.
  const [email, setEmail] = useState('')
  const [emailState, setEmailState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  // 남은 크레딧 — 로그인 유저만. 생성 직후(afterSrc 변경) 최신 잔액 반영.
  const [loggedIn, setLoggedIn] = useState(false)
  const [creditsLeft, setCreditsLeft] = useState<number | null>(null)
  // "나머지 8룩 알림 받기" — 결제 안내 메일 별도 동의(2026-10-29). 서버가 계정 이메일로 다음 날 한 통.
  const [remind, setRemind] = useState(false)
  const [remindBusy, setRemindBusy] = useState(false)
  // 가입 무료권은 메이크업 1 + 럭키 1인데, 메이크업 1장을 만든 뒤 럭키가 남았다는 안내가 없어 거의 쓰이지 않았다.
  const [luckyLeft, setLuckyLeft] = useState(0)
  const [goingLucky, setGoingLucky] = useState(false)

  useEffect(() => {
    let cancelled = false
    supabase.auth.getSession().then(({ data }) => {
      const e = data.session?.user?.email
      if (cancelled) return
      if (e) setEmail((cur) => cur || e)
      if (data.session?.user) {
        setLoggedIn(true)
        getCreditBalance().then((n) => { if (!cancelled) setCreditsLeft(n) }).catch(() => {})
        // 11/27: 럭키 무료권 → 남은 가입 무료 크레딧
        getFreeStatus().then((f) => { if (!cancelled) setLuckyLeft(f?.bonus?.remaining ?? 0) }).catch(() => {})
      }
    }).catch(() => { /* 세션 없음 — 익명 입력 */ })
    return () => { cancelled = true }
  }, [afterSrc])

  // 크레딧 차감 직후에는 서버가 돌려준 잔액이 가장 정확하다(RPC 재조회는 한 박자 늦을 수 있음).
  const balanceNow =
    usage?.tier === 'credit' && typeof usage.balance === 'number' ? usage.balance : creditsLeft

  const fileName = `kisskin-makeup-${styleId}.jpg`
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''
  const isMobile = /Mobi|Android|iP(hone|ad|od)/i.test(ua)
  // iPadOS Safari 는 UA 를 Mac 으로 보고하므로 터치 여부로 함께 판별.
  const isIOS = /iP(hone|ad|od)/i.test(ua) || (/Mac/.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document)

  const buildComposite = () => buildMakeupComposite({ afterSrc: afterSrc!, styleName, styleDesc, isEn })

  // 결과를 Supabase 에 저장하고 /result/{id} 공유 URL 을 반환(중복 저장 방지).
  const ensureShareUrl = async (compositeDataUrl: string): Promise<string> => {
    if (shareId) {
      void recordLook(shareId, styleId, styleName).catch(() => {})
      return `https://kissinskin.net/result/${shareId}`
    }
    const report = JSON.stringify({ analysis: null, products: [], look: styleName })
    const id = await saveSharedResult(compositeDataUrl, report, '', [styleName])
    setShareId(id)
    // 로그인 상태면 내 뷰티 기록에도 남긴다. 이미지는 방금 올라갔으니 재업로드 없음.
    // 실패해도 저장/공유는 이미 끝났으므로 조용히 넘어간다.
    void recordLook(id, styleId, styleName).catch(() => {})
    return `https://kissinskin.net/result/${id}`
  }

  // ── 모바일 공유/저장 안정화(iOS Safari) ──
  // navigator.share() 는 호출 시점에 "사용자 제스처(transient activation)" 가 살아
  // 있어야 한다. 합성 캔버스 생성·Supabase 저장 같은 async 를 탭 이후에 await 하면
  // 활성화가 만료돼 share() 가 NotAllowedError 로 실패하고, 저장 폴백 <a download> 는
  // iOS 가 무시해 "아무 일도 안 일어남" 이 된다. 그래서 결과가 준비되면 합성 파일을
  // 미리 만들어 캐시하고, 탭 핸들러는 캐시 파일로 즉시 share() 를 호출한다.
  type Composite = { file: File; dataUrl: string }
  const compositeRef = useRef<Composite | null>(null)

  const makeComposite = async (): Promise<Composite> => {
    const canvas = await buildComposite()
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92)
    const file = new File([blob], fileName, { type: 'image/jpeg' })
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9)
    return { file, dataUrl }
  }

  const getComposite = async (): Promise<Composite> => {
    if (compositeRef.current) return compositeRef.current
    const c = await makeComposite()
    compositeRef.current = c
    return c
  }

  // 결과 준비 → 합성 파일 미리 생성(탭 시 즉시 공유 → iOS 활성화 보존).
  // 공유 링크(/result/{id})도 백그라운드로 미리 만들어 둔다 → 탭 시 개인화된 결과
  // 페이지 URL(OG 미리보기 O)을 즉시 공유. 실패해도 탭 때 TOOL_URL 로 폴백.
  useEffect(() => {
    compositeRef.current = null
    if (!afterSrc) return
    let cancelled = false
    makeComposite()
      .then((c) => {
        if (cancelled) return
        compositeRef.current = c
        void ensureShareUrl(c.dataUrl).catch(() => { /* 탭 시 폴백 */ })
      })
      .catch(() => { /* 탭 시 온디맨드로 재시도 */ })
    return () => { cancelled = true }
    // styleName/styleDesc 는 styleId 파생값 → afterSrc 만 추적하면 충분.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [afterSrc])

  // 이미지를 새 탭으로 연다(iOS 사진첩 저장 경로). 팝업이 막히면 false.
  const openImageTab = (file: File): boolean => {
    const url = URL.createObjectURL(file)
    // ⚠️ 'noopener' 금지 — 명세상 window.open 이 항상 null 을 반환해 "팝업 차단" 으로
    //   오판하고, 열린 탭의 blob URL 을 즉시 revoke 해 빈 탭만 남긴다(2026-07-27).
    const win = window.open(url, '_blank')
    if (!win) {
      URL.revokeObjectURL(url)
      return false
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 60000)
    return true
  }

  const downloadFile = (file: File) => {
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = freshName(fileName)
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    gtagEvent('makeup_save', { style: styleId, method: 'download' })
    showToast(isEn ? 'Saved to your device' : '이미지를 저장했어요')
  }

  // 저장 — "저장"은 공유 시트를 열지 않는다(그건 공유 버튼의 일). 실제로 파일이
  // 기기에 남는 경로만 쓴다:
  //   · iOS: <a download> 는 Files 앱으로 새거나 인앱 웹뷰에서 무시된다 → 이미지를
  //     새 탭으로 열어 "길게 눌러 → 사진에 저장"(사진첩에 확실히 들어가는 경로).
  //   · Android/데스크톱: <a download> 로 바로 저장.
  // 합성은 결과 표시 시 미리 만들어 두므로 탭 핸들러가 동기적으로 열려 팝업차단이 없다.
  const handleSave = async () => {
    if (!afterSrc) return
    // "저장"은 갤러리에만 넣고 끝이었다 → 로그인했다면 내 뷰티 기록에도 담는다.
    // 아래 분기(네이티브/iOS/다운로드)가 제각각 일찍 return 하므로 여기서 한 번만 건다.
    void getComposite().then((c) => ensureShareUrl(c.dataUrl)).catch(() => {})
    // 앱 웹뷰: <a download> 가 무반응이라 네이티브 갤러리 저장 브릿지를 쓴다.
    if (isNativeApp()) {
      try {
        const c = compositeRef.current ?? await getComposite()
        const ok = await nativeSaveImage(c.dataUrl)
        if (ok) {
          gtagEvent('makeup_save', { style: styleId, method: 'native' })
          showToast(isEn ? 'Saved to your gallery' : '갤러리에 저장했어요')
        } else {
          showToast(isEn ? 'Save failed — allow photo permission and try again' : '저장에 실패했어요. 사진 권한을 허용하고 다시 시도해 주세요')
        }
      } catch {
        showToast(isEn ? 'Save failed — try again' : '저장에 실패했어요. 다시 시도해 주세요')
      }
      return
    }
    const cached = compositeRef.current
    const saveHint = isEn
      ? 'Press & hold the image → "Save to Photos"'
      : '이미지를 길게 눌러 "사진에 저장"을 선택하세요'
    if (isIOS && cached && openImageTab(cached.file)) {
      gtagEvent('makeup_save', { style: styleId, method: 'newtab' })
      showToast(saveHint)
      return
    }
    try {
      const c = cached ?? await getComposite()
      // 캐시가 없어 방금 만든 경우: await 이후라 팝업이 막힐 수 있다 → 막히면 다운로드.
      if (isIOS && openImageTab(c.file)) {
        gtagEvent('makeup_save', { style: styleId, method: 'newtab' })
        showToast(saveHint)
        return
      }
      downloadFile(c.file)
    } catch {
      showToast(isEn ? 'Save failed — try again' : '저장에 실패했어요. 다시 시도해 주세요')
    }
  }

  // 공유 — 모바일: 이미지+링크 네이티브 공유(바이럴 핵심) / 데스크톱: 링크 복사.
  //   빠른 경로: 캐시된 파일로 탭 즉시 공유(iOS 활성화 보존). /result 링크는 공유를
  //   막지 않도록 백그라운드로 생성해 하단 복사 링크바에 채운다.
  const handleShare = async () => {
    if (!afterSrc) return
    const nav = navigator
    const title = isEn ? 'AI Makeup — kisskin' : 'AI 메이크업 — kisskin'
    const text = isEn
      ? `I tried the ${styleName} look with AI makeup! Try it free 👉`
      : `AI 메이크업으로 ${styleName} 룩 완성! 나도 무료로 해보기 👉`
    const cached = compositeRef.current

    // 앱 웹뷰: navigator.share 가 없어 클립보드 폴백으로 새던 것 → 네이티브 공유 시트.
    if (isNativeApp()) {
      try {
        const c = cached ?? await getComposite()
        void ensureShareUrl(c.dataUrl).catch(() => {})   // 하단 복사 링크바용 /result 링크
        const ok = await nativeShareImage(c.dataUrl)
        if (ok) gtagEvent('makeup_share', { style: styleId, method: 'native' })
        else showToast(isEn ? 'Share failed — try again' : '공유에 실패했어요. 다시 시도해 주세요')
      } catch {
        showToast(isEn ? 'Share failed — try again' : '공유에 실패했어요. 다시 시도해 주세요')
      }
      return
    }

    // 빠른 경로: 캐시된 파일 → 탭 즉시 공유 시트(iOS 활성화 유지).
    if (cached && isMobile && typeof nav.canShare === 'function' && nav.canShare({ files: [cached.file] })) {
      try {
        await nav.share({ files: [cached.file], title, text, url: shareId ? `https://kissinskin.net/result/${shareId}` : TOOL_URL })
        gtagEvent('makeup_share', { style: styleId, method: 'file' })
        void ensureShareUrl(cached.dataUrl).catch(() => {})   // 하단 복사 링크바용 /result 링크 백그라운드 생성
        return
      } catch (e) {
        if (isAbort(e)) return
      }
    }

    // 느린 경로: 합성 생성 + /result 링크 후 공유/복사.
    setSavingShare(true)
    try {
      const c = cached ?? await getComposite()
      let shareUrl = TOOL_URL
      try {
        shareUrl = await ensureShareUrl(c.dataUrl)
      } catch (e) {
        console.warn('[makeup-share] save failed, falling back to tool URL', e)
      }
      if (isMobile && typeof nav.canShare === 'function' && nav.canShare({ files: [c.file] })) {
        try {
          await nav.share({ files: [c.file], title, text, url: shareUrl })
          gtagEvent('makeup_share', { style: styleId, method: 'file' })
          return
        } catch (e) {
          if (isAbort(e)) return
        }
      }
      if (isMobile && typeof nav.share === 'function') {
        try {
          await nav.share({ title, text, url: shareUrl })
          gtagEvent('makeup_share', { style: styleId, method: 'url' })
          return
        } catch (e) {
          if (isAbort(e)) return
        }
      }
      // 데스크톱: 링크 복사(하단 링크바도 함께 노출됨)
      try {
        await nav.clipboard.writeText(shareUrl)
        gtagEvent('makeup_share', { style: styleId, method: 'copy' })
        showToast(isEn ? 'Link copied to clipboard!' : '공유 링크를 복사했어요!')
      } catch {
        showToast(isEn ? 'Link ready below — copy it to share' : '아래 링크를 복사해 공유하세요')
      }
    } catch {
      showToast(isEn ? 'Share failed — try again' : '공유에 실패했어요. 다시 시도해 주세요')
    } finally {
      setSavingShare(false)
    }
  }

  const toggleRemind = async (on: boolean) => {
    setRemind(on); setRemindBusy(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/look-reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token ?? ''}` },
        body: JSON.stringify({ on, locale: isEn ? 'en' : 'ko', style: styleId }),
      })
      if (!res.ok) throw new Error(String(res.status))
      gtagEvent('look_reminder', { on, style: styleId })
    } catch {
      setRemind(!on)
      showToast(isEn ? 'Could not save. Please try again.' : '저장하지 못했어요. 다시 눌러 주세요.')
    } finally {
      setRemindBusy(false)
    }
  }

  // 같은 셀카를 맡겨 두고 간다 — 럭키 페이지가 ?resume=1 로 받아 사진을 다시 고르지 않아도 된다.
  const goLucky = async () => {
    setGoingLucky(true)
    gtagEvent('result_lucky_free', { style: styleId })
    if (beforeSrc) await savePendingSelfieFromSrc(beforeSrc)
    window.location.assign(`${isEn ? '/en' : ''}/lucky-makeup/?resume=1`)
  }

  const copyShareLink = async () => {
    if (!shareId) return
    try {
      await navigator.clipboard.writeText(`https://kissinskin.net/result/${shareId}`)
      showToast(isEn ? 'Link copied!' : '링크를 복사했어요!')
    } catch {
      showToast(isEn ? 'Copy failed' : '복사에 실패했어요')
    }
  }

  // 이메일 전송 — 합성 이미지를 첨부해 send-report 로 전송(리포트 없는 룩 전용 페이로드).
  const handleEmail = async () => {
    if (!afterSrc) return
    const target = email.trim()
    if (!EMAIL_RE.test(target)) {
      setEmailState('error')
      showToast(isEn ? 'Enter a valid email' : '올바른 이메일을 입력해 주세요')
      return
    }
    setEmailState('sending')
    try {
      const { dataUrl: compositeDataUrl } = await getComposite()
      const res = await fetch('/api/send-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: target,
          report: { summary: styleDesc || '', products: [] },
          styles: [styleName],
          resultImage: compositeDataUrl,
          lang,
        }),
      })
      if (!res.ok) throw new Error('send failed')
      setEmailState('sent')
      gtagEvent('makeup_email_sent', { style: styleId, email_domain: target.split('@')[1] })
    } catch {
      setEmailState('error')
      showToast(isEn ? 'Failed to send — try again' : '전송에 실패했어요. 다시 시도해 주세요')
    }
  }

  return (
    <div className="min-h-[100dvh] font-display text-white" style={screenBg}>
      {/* 상단: 뒤로 + 타이틀 + 스타일 칩 */}
      <header className="sticky top-0 z-30 bg-[#18141a] px-5 py-3.5 flex items-center gap-3 max-w-xl w-full mx-auto">
        <button
          onClick={onBack}
          aria-label={isEn ? 'Back' : '뒤로'}
          className="shrink-0 -ml-1 p-1 text-white/80 hover:text-white transition-colors"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="flex-1 text-center text-sm font-bold uppercase tracking-[0.18em] text-white/85">
          {isEn ? 'AI Makeup' : 'AI 메이크업'}
        </h1>
        <span className="shrink-0 px-2.5 py-1 text-[11px] font-bold" style={surfaceStyle}>{styleName}</span>
      </header>

      <main className="px-5 pt-5 pb-10 max-w-xl w-full mx-auto">
        {pending ? (
          /* P1-3 인페인팅 미연결 — 디버그 마스크 대신 안전한 "생성 준비 중" 자리표시 */
          <div className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden bg-navy" style={{ border: `1px solid ${BORDER}` }}>
            {beforeSrc && <img src={beforeSrc} alt={isEn ? 'Your selfie' : '내 셀카'} className="absolute inset-0 w-full h-full object-cover opacity-35" />}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center px-6" style={{ background: 'linear-gradient(180deg, rgba(24,20,26,0.55), rgba(24,20,26,0.78))' }}>
              <span className="material-symbols-outlined text-4xl text-white/85" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
              <p className="text-base font-extrabold">{isEn ? 'Preparing your makeup…' : '메이크업 생성 준비 중'}</p>
              <p className="text-xs text-white/70 leading-relaxed max-w-[15rem]">
                {isEn
                  ? 'Your real makeup result will appear here soon.'
                  : '실제 메이크업 결과가 곧 여기에 표시돼요.'}
              </p>
            </div>
          </div>
        ) : (
          <BeforeAfterSlider
            beforeSrc={beforeSrc}
            afterSrc={afterSrc}
            afterMood={style.mood}
            isEn={isEn}
          />
        )}

        {/* 액션 — 저장/공유는 결과 이미지가 있어야 의미 있음(생성 준비 중이면 비활성) */}
        <div className="mt-4 flex gap-2.5">
          <ActionBtn icon="download" label={isEn ? 'Save' : '저장'} onClick={handleSave} disabled={pending} />
          <ActionBtn icon="ios_share" label={isEn ? 'Share' : '공유'} onClick={handleShare} disabled={pending || savingShare} />
          <ActionBtn icon="refresh" label={isEn ? 'Retry' : '다시'} onClick={onRetake} />
        </div>

        {/* 이번 생성이 무료였는지 크레딧 차감이었는지 + 남은 잔액.
            "무료 1회를 쓴 건데 크레딧이 안 줄었다"는 오해가 없도록 사용 내역을 명시한다.
            credit tier 는 서버가 내려준 차감 후 잔액(권위값)을 우선 쓴다. */}
        {loggedIn && (usage || creditsLeft !== null) && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px]">
            <span className="material-symbols-outlined text-sm text-white/60" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
            {usage && (
              <span className="font-bold text-white/90">
                {usage.tier === 'free'
                  ? (isEn ? '1 free pass used' : '무료권 1장 사용')
                  : (isEn ? '1 credit used' : '크레딧 1개 사용')}
              </span>
            )}
            {balanceNow !== null && (
              <span className="text-white/70">
                {usage ? '· ' : ''}
                {isEn ? `${balanceNow} credit${balanceNow === 1 ? '' : 's'} left` : `크레딧 ${balanceNow}개 남음`}
              </span>
            )}
            {typeof usage?.freeLeft === 'number' && usage.freeLeft > 0 && (
              <span className="text-white/70">
                · {isEn ? `${usage.freeLeft} makeup free pass left` : `메이크업 무료권 ${usage.freeLeft}장 남음`}
              </span>
            )}
            {onTopup ? (
              <button onClick={onTopup} className="app-hide font-bold underline underline-offset-2 text-white/85">
                {isEn ? 'Top up' : '충전'}
              </button>
            ) : (
              <a href="/analysis/?topup=1" className="app-hide font-bold underline underline-offset-2 text-white/85">
                {isEn ? 'Top up' : '충전'}
              </a>
            )}
          </div>
        )}

        {/* 두 번째 룩 — 잔액이 남은 사람에게 바로 다음 장을 권한다(12/24: 첫 룩 19명 → 두 번째 1명). 글리터 룩이면 페인팅도 잇는다. */}
        {!pending && loggedIn && onOther && (balanceNow ?? 0) > 0 && (
          <section className="mt-5 p-4" style={{ ...surfaceStyle, borderColor: PRIMARY }}>
            <h2 className="text-[17px] font-extrabold leading-tight tracking-[-0.02em] break-keep">{isEn ? 'See another look on your face' : '다른 룩도 내 얼굴로 보기'}</h2>
            <p className="mt-1 text-[12px] text-white/70 break-keep">{isEn ? 'Same selfie · 1 credit each · you confirm before we make it' : '같은 셀카로 · 한 장에 크레딧 1개 · 만들기 전에 한 번 더 확인해요'}</p>
            <ul className="mt-3 grid grid-cols-3 gap-2">
              {nextLooks(styleId).map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => onOther(s.id)} className="block w-full text-left">
                    <img src={lookImage(s.id)?.after} alt="" loading="lazy" decoding="async" className="aspect-[3/4] w-full rounded-md object-cover object-[50%_25%]" />
                    <span className="mt-1.5 block text-[12px] font-bold leading-tight break-keep">{lookLabel(s.id, isEn)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => onOther()} className={`mt-3 ${btnPrimary}`} style={btnPrimaryStyle}>{isEn ? 'Choose another look' : '다른 룩 고르기'}</button>
          </section>
        )}
        {!pending && styleId === 'festival-glitter' && (
          <a href={isEn ? '/en/face-paint/' : '/face-paint/'} onClick={() => gtagEvent('select_promotion', { promotion_id: 'face_paint', creative_slot: 'result_glitter' })} className="mt-3 flex min-h-11 items-center justify-between gap-3 px-4 py-3 text-[14px] font-bold" style={surfaceStyle}>
            {isEn ? 'Add stars and gems with Face Painting' : '별·큐빅 스티커도 붙여 보기 · 페이스 페인팅'}
            <span className="material-symbols-outlined text-lg" aria-hidden="true">arrow_forward</span>
          </a>
        )}

        {/* 남은 럭키 무료권 — 결제 제안보다 먼저. 카드 없이 한 장 더 만들어 보는 것이 첫 룩 다음 단계다. */}
        {!pending && loggedIn && luckyLeft > 0 && (
          <section className="mt-5 flex items-center gap-3 p-4" style={{ ...surfaceStyle, borderColor: PRIMARY }}>
            <img src={luckyLookImg('wealth')} alt="" decoding="async" className="h-[92px] w-[72px] shrink-0 rounded-md object-cover object-[50%_20%]" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: PRIMARY }}>
                {isEn ? `${luckyLeft} free credit${luckyLeft === 1 ? '' : 's'} left` : `무료 크레딧 ${luckyLeft}개 남음`}
              </p>
              <h2 className="mt-1 text-[17px] font-extrabold leading-tight tracking-[-0.02em] break-keep">
                {isEn ? 'Try Lucky Makeup for free' : '럭키 메이크업도 무료로 만들어 보세요'}
              </h2>
              <p className="mt-1 text-[12px] text-white/70 break-keep">
                {isEn ? 'Same selfie · no payment' : '같은 셀카로 바로 · 결제 없음'}
              </p>
              <button type="button" onClick={() => void goLucky()} disabled={goingLucky} className={`mt-2.5 ${btnPrimary}`} style={btnPrimaryStyle}>
                {isEn ? 'Make my free Lucky look' : '럭키 메이크업 무료로 만들기'}
              </button>
            </div>
          </section>
        )}

        {/* 9룩 컬렉션 — 2026-10-12. 결과를 본 직후가 "다른 룩은?"이 가장 궁금한 순간(RevenueCat:
            가치를 본 순간의 결제 제안). 컬렉션은 같은 셀카로 9장을 새로 만든다 — 이 결과는 섞지 않는다. */}
        {/* 2026-10-28 결제 동선 개편 — 잔액 0(무료 1룩 직후가 대부분)이면 작은 카드 대신 "1/9 완성" 패널.
            결과를 본 지금이 다음 룩이 가장 궁금한 순간이라 결과 바로 아래, 크게. 결제 화면(onTopup)이 9룩·크레딧을 고르게 한다. */}
        {!pending && onTopup && loggedIn && balanceNow === 0 ? (
          <section className="mt-5 overflow-hidden" style={{ ...surfaceStyle, borderColor: PRIMARY }}>
            <div className="px-4 pt-4 flex items-baseline justify-between">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: PRIMARY }}>
                {isEn ? '1 of 9 done' : '9룩 중 1룩 완성'}
              </p>
              <p className="text-[11px] text-white/55">{isEn ? 'from $0.47 / look' : '1룩 $0.47부터'}</p>
            </div>
            <h2 className="px-4 pt-1.5 text-[21px] font-extrabold leading-tight tracking-[-0.02em] break-keep">
              {isEn ? 'Now see the other 8 on your face.' : '나머지 8룩도 내 얼굴로 볼까요?'}
            </h2>
            {/* 2026-11-17 "왜 결제를 안 하나": 첫 룩 19명 중 다음 장을 만든 사람 1명. 모델 사진 대신 **내 얼굴** 9칸 —
                방금 만든 룩만 선명하고 나머지 8칸은 내 셀카를 흐리게 + 그 룩 색을 얹는다(Lensa "여러 버전의 나"). 생성 비용 0. */}
            <div className="mt-3 grid grid-cols-3 gap-1 px-4" aria-label={isEn ? 'Your 9 looks' : '내 얼굴 9룩'}>
              {MAKEUP_STYLES.map((s) => {
                const done = s.id === styleId
                return (
                  <span key={s.id} className="relative block aspect-[3/4] overflow-hidden rounded-md bg-navy">
                    <img
                      src={done ? afterSrc : beforeSrc}
                      alt=""
                      decoding="async"
                      className="h-full w-full object-cover"
                      style={done ? undefined : { filter: 'blur(7px) saturate(1.15)', transform: 'scale(1.12)' }}
                    />
                    {!done && <span className="absolute inset-0 opacity-55 mix-blend-soft-light" style={{ background: s.mood }} />}
                    {!done && <span className="absolute inset-0 flex items-center justify-center"><span className="material-symbols-outlined text-[22px] text-white/90" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span></span>}
                    {done && <span className="absolute right-1 top-1 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold text-ink" style={{ background: PRIMARY }}>{isEn ? 'Done' : '완성'}</span>}
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-1 pb-1 pt-3 text-[9.5px] font-extrabold leading-tight">{isEn ? s.subEn : s.nameKo}</span>
                  </span>
                )
              })}
            </div>
            <div className="p-4 pt-3">
              <button
                type="button"
                onClick={() => { gtagEvent('result_next_look', { style: styleId }); onTopup() }}
                className={btnPrimary}
                style={btnPrimaryStyle}
              >
                {isEn ? 'See my other looks' : '내 얼굴로 다른 룩 보기'}
              </button>
              <p className="mt-2 text-center text-[11px] text-white/55">{isEn ? 'One-time payment · not a subscription' : '1회 결제 · 구독 아님'}</p>
              <label className="mt-3 flex items-start gap-2 text-left text-[12px] leading-snug text-white/75 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remind}
                  disabled={remindBusy}
                  onChange={(e) => void toggleRemind(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ accentColor: PRIMARY }}
                />
                <span className="break-keep">{LOOK_REMINDER_CONSENT[isEn ? 'en' : 'ko']}</span>
              </label>
            </div>
          </section>
        ) : !pending && onCollection && (
          <button
            type="button"
            onClick={() => { gtagEvent('collection_entry', { from: 'result', style: styleId }); onCollection() }}
            className="app-hide mt-4 w-full flex items-center gap-3 p-3 text-left hover:brightness-125 transition"
            style={{ ...surfaceStyle, borderColor: PRIMARY }}
          >
            <span className="grid grid-cols-3 gap-[2px] h-16 w-14 shrink-0 overflow-hidden rounded-md">
              {MAKEUP_STYLES.map((s) => (
                <img key={s.id} src={lookImage(s.id)?.after} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              ))}
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-extrabold">{isEn ? 'See all 9 looks on your face' : '내 얼굴로 9룩 전부 보기'}</span>
              <span className="block text-[12px] text-white/70">{isEn ? '9 looks + 1 grid image to post · $4.99' : '9룩 + 올리기 좋은 모아보기 1장 · $4.99'}</span>
            </span>
            <span className="material-symbols-outlined text-white/80">arrow_forward</span>
          </button>
        )}

        {/* 공유 링크바 — 생성되면 상시 노출(데스크톱에서도 링크 복사 확실히 보이게) */}
        {shareId && (
          <div className="mt-3 flex items-center gap-2 px-3 py-2" style={surfaceStyle}>
            <span className="material-symbols-outlined text-base text-white/70 shrink-0">link</span>
            <span className="flex-1 truncate text-[12px] text-white/75">{`kissinskin.net/result/${shareId}`}</span>
            <button
              type="button"
              onClick={copyShareLink}
              className="shrink-0 px-3 py-1 text-[11px] font-bold transition-colors hover:brightness-125"
              style={{ background: 'rgba(255,255,255,0.14)' }}
            >
              {isEn ? 'Copy' : '복사'}
            </button>
          </div>
        )}

        {/* 이 룩 직접 하는 법 — 2026-10-02. 내 얼굴에서 결과를 본 바로 그때가 "실제로 하려면?"이
            가장 궁금한 순간이다. /looks/{id}/ 단계 페이지(페이스 차트 + 4단계)로 보낸다. */}
        {!pending && (
          <a
            href={`${isEn ? '/en' : ''}/looks/${styleId}/`}
            onClick={() => gtagEvent('look_howto_from_result', { style: styleId })}
            className="mt-4 flex items-center gap-3 p-3 hover:brightness-125 transition"
            style={surfaceStyle}
          >
            <span className="relative block h-16 w-14 shrink-0 overflow-hidden rounded-md bg-[#f3eee6]">
              <img src={`/looks/charts/${styleId}.webp`} alt="" loading="lazy" decoding="async"
                className="absolute left-1/2 top-[-30%] w-[150%] max-w-none -translate-x-1/2" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[13px] font-bold">{isEn ? 'How to do this look yourself' : '이 룩 직접 하는 법'}</span>
              <span className="block text-[12px] text-white/65">{isEn ? 'Face chart + 4 steps, shades and tools' : '페이스 차트 + 4단계 · 색 · 도구'}</span>
            </span>
            <span className="material-symbols-outlined text-white/70">arrow_forward</span>
          </a>
        )}

        {/* 주간 메일 수신 동의(선택) — 아직 안 고른 회원에게만. 결과를 본 직후가 가장 받아들이는 때 */}
        {!pending && <MarketingConsent isEn={isEn} variant="prompt" />}

        {/* 이메일로 받기 — 로그인 시 자동 채움, 익명은 직접 입력 */}
        {!pending && (
          <section className="mt-4 p-4" style={surfaceStyle}>
            {emailState === 'sent' ? (
              <div className="flex items-center gap-2 text-[13px] font-bold text-emerald-300">
                <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>mark_email_read</span>
                {isEn ? 'Sent! Check your inbox (and spam).' : '전송 완료! 받은편지함(스팸함)을 확인하세요.'}
              </div>
            ) : (
              <>
                <label className="flex items-center gap-1.5 text-[12px] font-bold text-white/80 mb-2">
                  <span className="material-symbols-outlined text-base">mail</span>
                  {isEn ? 'Email me this result' : '이 결과를 이메일로 받기'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); if (emailState === 'error') setEmailState('idle') }}
                    placeholder={isEn ? 'you@example.com' : '이메일 주소'}
                    className="flex-1 min-w-0 bg-white/95 text-navy placeholder:text-slate-400 px-3 py-2.5 text-[14px] font-medium outline-none focus:ring-2 focus:ring-white/60"
                    style={{ color: NAVY }}
                  />
                  <button
                    type="button"
                    onClick={handleEmail}
                    disabled={emailState === 'sending'}
                    className="shrink-0 px-4 py-2.5 text-[13px] font-extrabold text-ink transition-opacity hover:opacity-90 disabled:opacity-50"
                    style={{ background: PRIMARY }}
                  >
                    {emailState === 'sending' ? (isEn ? 'Sending…' : '전송 중…') : (isEn ? 'Send' : '보내기')}
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-white/45">
                  {isEn
                    ? 'We email the look image + branding. No spam, unsubscribe anytime.'
                    : '룩 이미지와 브랜딩을 이메일로 보내드려요. 스팸 없이, 언제든 수신 거부 가능.'}
                </p>
              </>
            )}
          </section>
        )}

        {/* 룩 설명 */}
        <section className="mt-8">
          <h2 className="text-[26px] font-extrabold tracking-[-0.02em]">{styleName}</h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-white/80">{styleDesc}</p>
        </section>

        {/* 이 룩 따라 하기 — 룩별 단계 검색어(LOOK_HOWTO) */}
        <section className="mt-8">
          <h3 className="text-[11px] font-bold tracking-[0.18em] text-white/55 uppercase mb-3">
            {isEn ? 'Get this look' : '이 룩 따라 하기'}
          </h3>
          <ResultGrid>
            {lookProducts(styleId).map((p, i) => (
              <ProductGridCard key={p.searchKeywords} item={p} accent={PRIMARY} pageType="makeup" pageSlug={`makeup-${styleId}`} slot={i + 1} />
            ))}
          </ResultGrid>
          <p className="mt-3 text-center text-[11px] text-white/55">
            {isEn ? 'These links search by product type — not specific products we endorse.' : '제품 종류로 검색하는 링크예요. 특정 제품을 추천하는 건 아니에요.'}
          </p>
          <AffiliateDisclosure className="mt-1 text-center" />
        </section>
      </main>

      {/* 저장/복사 피드백 토스트 (모바일 네이티브 시트는 자체 피드백이 있어 토스트 없음) */}
      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-6 z-50 flex justify-center px-5 pointer-events-none"
        >
          <div className="bg-black/85 px-5 py-2.5 text-[13px] font-bold text-white shadow-lg">
            {toast}
          </div>
        </div>
      )}
    </div>
  )
}
