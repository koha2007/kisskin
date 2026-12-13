// 사이트 공유 (2026-11-30) — 앱 출시 전, 웹에서 kissinskin 자체를 친구에게 알리는 통로.
//   ① SiteShareButton  — 상단 메뉴 아이콘(홈 nav · ToolsNav 두 곳). 지금 보는 페이지를 공유.
//   ② SiteShareFooterRow — 푸터(홈 · ToolsFooter 두 곳)의 짧은 공유 줄. 홈을 공유.
//   ③ SiteShareBand    — 홈 "친구에게 알려주기" 띠. 로그인 회원이면 초대 코드(?ref=)가 붙어
//                         친구 첫 충전 때 둘 다 +REFERRAL_BONUS 크레딧(functions/api/referral.ts).
// 폰: 기본 공유창(navigator.share — 카톡·인스타 DM·문자). PC 또는 공유창 없음: 아래 시트(링크 복사·카톡·X·페북).
// 결과 공유(ShareBar)와 같은 카카오 SDK·withRef 를 쓴다.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { useAuth } from '../hooks/useAuth'
import { withRef } from '../lib/referral'
import { loadKakaoSdk } from '../lib/kakaoSdk'
import { trackEvent } from '../lib/analytics'

const SITE = 'https://kissinskin.net'
const KAKAO_JS_KEY = (import.meta.env.VITE_KAKAO_JS_KEY as string | undefined) || ''
const REFERRAL_BONUS = 2 // functions/api/referral.ts 와 맞출 것

// 공유해도 의미 없는 개인 화면은 홈으로 대신 보낸다.
const PRIVATE_PREFIXES = ['/mypage', '/auth', '/analysis', '/en/mypage', '/en/auth', '/en/analysis']

const noSubscribe = () => () => {}

type Where = 'nav' | 'footer' | 'home_band'

function homeUrl(isEn: boolean): string {
  return `${SITE}${isEn ? '/en/' : '/'}`
}

function currentPageUrl(isEn: boolean): string {
  if (typeof window === 'undefined') return homeUrl(isEn)
  const p = window.location.pathname
  if (PRIVATE_PREFIXES.some((x) => p.startsWith(x))) return homeUrl(isEn)
  return `${SITE}${p}`
}

function copy(isEn: boolean) {
  return isEn
    ? {
        title: 'kissinskin — Try it on your face before you buy',
        text: 'Free beauty tests and AI makeup from a single selfie. Try it on your own face first 💄',
      }
    : {
        title: 'kissinskin — 바르기 전에, 내 얼굴로 먼저.',
        text: '셀카 한 장으로 무료 뷰티 테스트부터 AI 메이크업까지. 내 얼굴로 먼저 해봐 💄',
      }
}

function kakaoReady(): boolean {
  const k = typeof window === 'undefined' ? undefined : window.Kakao
  if (!k || !KAKAO_JS_KEY) return false
  if (!k.isInitialized()) {
    try { k.init(KAKAO_JS_KEY) } catch { return false }
  }
  return k.isInitialized()
}

/** 공유 동작 묶음 — 클릭 직후 바로 공유창을 열어야 해서(팝업 차단) 미리 계산할 건 없다. */
function useShareActions(where: Where, isEn: boolean) {
  const [copied, setCopied] = useState(false)
  useEffect(() => { if (!isEn) loadKakaoSdk() }, [isEn])
  const { title, text } = copy(isEn)

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(withRef(url))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
      trackEvent('share', { method: 'copy_link', content_type: 'site', item_id: where })
    } catch { /* 클립보드 막힘 */ }
  }

  /** true = 기본 공유창을 띄움(또는 사용자가 닫음). false = 공유창이 없는 기기 → 시트로. */
  const nativeShare = async (url: string): Promise<boolean> => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false
    try {
      await navigator.share({ title, text, url: withRef(url) })
      trackEvent('share', { method: 'native', content_type: 'site', item_id: where })
    } catch { /* 취소 */ }
    return true
  }

  const kakao = async (url: string) => {
    const link = withRef(url)
    trackEvent('share', { method: 'kakao', content_type: 'site', item_id: where })
    if (kakaoReady()) {
      try {
        window.Kakao!.Share.sendDefault({
          objectType: 'feed',
          content: {
            title,
            description: text,
            imageUrl: `${SITE}/og-kissinskin.png`,
            link: { mobileWebUrl: link, webUrl: link },
          },
          buttons: [{ title: 'kissinskin 구경하기', link: { mobileWebUrl: link, webUrl: link } }],
        })
        return
      } catch { /* 아래 복사로 */ }
    }
    try {
      await navigator.clipboard.writeText(link)
      alert('링크가 복사되었습니다.\n카카오톡에 붙여넣기 해주세요!')
    } catch {
      alert('링크 복사에 실패했습니다.')
    }
  }

  const xHref = (url: string) =>
    `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`
  const fbHref = (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
  const onExternal = (method: string) => () => trackEvent('share', { method, content_type: 'site', item_id: where })

  return { copied, copyLink, nativeShare, kakao, xHref, fbHref, onExternal }
}

const KakaoIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-[15px] h-[15px]" aria-hidden="true">
    <path d="M12 3C6.486 3 2 6.524 2 10.857c0 2.788 1.85 5.232 4.629 6.604-.204.762-.74 2.76-.847 3.19-.133.534.196.527.412.383.17-.113 2.703-1.834 3.793-2.575.658.097 1.337.149 2.013.149 5.514 0 10-3.523 10-7.857S17.514 3 12 3z" />
  </svg>
)
const XIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-[14px] h-[14px]" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
)
const FbIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-[15px] h-[15px]" aria-hidden="true">
    <path d="M24 12.073C24 5.446 18.627.073 12 .073S0 5.446 0 12.073c0 5.99 4.388 10.954 10.125 11.854V15.54H7.078v-3.467h3.047V9.43c0-3.007 1.792-4.668 4.533-4.668 1.312 0 2.686.234 2.686.234v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.467h-2.796v8.387C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
)

/** 링크 복사 · 카톡(한국어) · X · 페북 버튼 줄. tone=dark 는 남색 배경(푸터·시트 아님). */
function ShareButtons({ url, where, tone }: { url: string; where: Where; tone: 'light' | 'dark' }) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const a = useShareActions(where, isEn)
  const base = 'inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-bold transition-colors'
  const plain =
    tone === 'dark'
      ? `${base} border border-slate-500 text-slate-100 hover:text-primary hover:border-primary`
      : `${base} bg-white border border-slate-200 text-navy hover:border-primary hover:text-primary-dark`
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => a.copyLink(url)} className={plain}>
        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">{a.copied ? 'check' : 'link'}</span>
        {a.copied ? (isEn ? 'Copied!' : '복사됨!') : (isEn ? 'Copy link' : '링크 복사')}
      </button>
      {!isEn && (
        <button type="button" onClick={() => a.kakao(url)} className={`${base} bg-[#FEE500] text-[#191919] hover:bg-[#fdd835]`}>
          <KakaoIcon />
          카카오톡
        </button>
      )}
      <a href={a.xHref(withRef(url))} onClick={a.onExternal('x')} target="_blank" rel="noopener noreferrer" className={plain} aria-label={isEn ? 'Share on X' : 'X에 공유'}>
        <XIcon />X
      </a>
      <a href={a.fbHref(withRef(url))} onClick={a.onExternal('facebook')} target="_blank" rel="noopener noreferrer" className={plain} aria-label={isEn ? 'Share on Facebook' : 'Facebook에 공유'}>
        <FbIcon />Facebook
      </a>
    </div>
  )
}

/** ① 상단 메뉴 공유 아이콘 — 폰은 기본 공유창, 그 외엔 작은 시트. */
export function SiteShareButton({ variant = 'bar' }: { variant?: 'bar' | 'drawer' }) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const a = useShareActions('nav', isEn)
  const [sheetUrl, setSheetUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!sheetUrl) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheetUrl(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheetUrl])

  const onClick = async () => {
    const url = currentPageUrl(isEn)
    const opened = await a.nativeShare(url)
    if (!opened) setSheetUrl(url)
  }

  return (
    <>
      {variant === 'drawer' ? (
        <button
          type="button"
          onClick={onClick}
          className="w-full text-sm font-medium text-slate-700 hover:text-navy py-2.5 rounded-lg border border-slate-300 inline-flex items-center justify-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">share</span>
          {isEn ? 'Share this page' : '이 페이지 공유하기'}
        </button>
      ) : (
        // 아주 좁은 폰(<390px)은 로고와 겹쳐서 숨기고, 메뉴 서랍의 공유 버튼을 쓴다.
        <button
          type="button"
          onClick={onClick}
          aria-label={isEn ? 'Share this page' : '이 페이지 공유하기'}
          title={isEn ? 'Share' : '공유하기'}
          className="hidden min-[390px]:inline-flex items-center justify-center shrink-0 min-h-11 min-w-11 text-ink-soft hover:text-accent-ink p-1.5 md:p-2 rounded-md md:border md:border-line hover:bg-accent-soft transition-colors"
        >
          <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden="true">share</span>
        </button>
      )}
      {sheetUrl && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={isEn ? 'Share' : '공유하기'}>
          <div className="absolute inset-0 bg-navy/70 backdrop-blur-sm" onClick={() => setSheetUrl(null)} aria-hidden="true" />
          <div className="relative w-full sm:max-w-md bg-cream rounded-t-2xl sm:rounded-2xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 mb-1">
              <h2 className="font-serif text-xl font-semibold text-navy">{isEn ? 'Share kissinskin' : 'kissinskin 공유하기'}</h2>
              <button type="button" onClick={() => setSheetUrl(null)} aria-label={isEn ? 'Close' : '닫기'} className="p-1 -mr-1 rounded-md text-slate-500 hover:text-navy hover:bg-slate-100">
                <span className="material-symbols-outlined text-2xl leading-none" aria-hidden="true">close</span>
              </button>
            </div>
            <p className="text-sm text-slate-600 mb-5 break-all">{sheetUrl.replace(/^https:\/\//, '')}</p>
            <ShareButtons url={sheetUrl} where="nav" tone="light" />
          </div>
        </div>
      )}
    </>
  )
}

/** ② 푸터의 짧은 공유 줄 — 홈 주소를 공유. */
export function SiteShareFooterRow() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  return (
    <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-5 pb-8 mb-8 border-b border-navy-mid">
      <p className="text-sm font-bold text-slate-100 shrink-0">{isEn ? 'Tell a friend about kissinskin' : '친구에게 kissinskin 알려주기'}</p>
      <ShareButtons url={homeUrl(isEn)} where="footer" tone="dark" />
    </div>
  )
}

/** ③ 홈 "친구에게 알려주기" 띠 — 초대 크레딧 안내 포함. */
export function SiteShareBand() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const { user } = useAuth()
  const a = useShareActions('home_band', isEn)
  const url = homeUrl(isEn)
  // 기본 공유창 버튼은 마운트 후에만(SSR 과 어긋나면 React #418)
  const hasNative = useSyncExternalStore(noSubscribe, () => typeof navigator.share === 'function', () => false)

  return (
    <section className="bg-white border-t border-slate-100 py-12 md:py-16" aria-labelledby="site-share-title">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-cream border border-slate-200 p-6 md:p-8">
          <h2 id="site-share-title" className="font-serif text-2xl md:text-3xl font-semibold text-navy tracking-tight leading-snug mb-2">
            {isEn ? 'Know someone who’d love this?' : '친구에게 kissinskin 알려주기'}
          </h2>
          <p className="text-slate-600 text-base leading-relaxed mb-5">
            {user
              ? isEn
                ? <>Your invite code is added to the link. When your friend makes their first top-up, you <strong>both get +{REFERRAL_BONUS} credits</strong>.</>
                : <>링크에 내 초대 코드가 자동으로 붙어요. 친구가 처음 충전하면 <strong>둘 다 +{REFERRAL_BONUS} 크레딧</strong>.</>
              : isEn
                ? <>No app needed — just send the link. <a href="/auth/?next=%2Fen%2F" className="text-primary-dark font-semibold underline underline-offset-2">Log in</a> first and you both get +{REFERRAL_BONUS} credits when your friend makes their first top-up.</>
                : <>앱 없이 링크만 보내면 돼요. <a href="/auth/?next=%2F" className="text-primary-dark font-semibold underline underline-offset-2">로그인</a>하고 보내면 친구가 처음 충전할 때 둘 다 +{REFERRAL_BONUS} 크레딧.</>}
          </p>
          {hasNative && (
            <button
              type="button"
              onClick={() => { void a.nativeShare(url) }}
              className="w-full sm:w-auto mb-3 inline-flex items-center justify-center gap-2 bg-primary-dark hover:bg-primary-dark text-white px-6 py-3 rounded-full text-sm font-bold"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">ios_share</span>
              {isEn ? 'Share with a friend' : '친구에게 공유하기'}
            </button>
          )}
          <ShareButtons url={url} where="home_band" tone="light" />
        </div>
      </div>
    </section>
  )
}
