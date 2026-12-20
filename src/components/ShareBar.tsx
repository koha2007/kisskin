import { useState, useEffect } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { withRef } from '../lib/referral'
import { loadKakaoSdk } from '../lib/kakaoSdk'
import { trackEvent } from '../lib/analytics'

declare global {
  interface Window {
    Kakao?: {
      isInitialized: () => boolean
      init: (key: string) => void
      Share: { sendDefault: (settings: Record<string, unknown>) => void }
    }
  }
}

const KAKAO_JS_KEY = (import.meta.env.VITE_KAKAO_JS_KEY as string | undefined) || ''

function ensureKakaoReady(): boolean {
  if (typeof window === 'undefined') return false
  const k = window.Kakao
  if (!k || !KAKAO_JS_KEY) return false
  if (!k.isInitialized()) {
    try { k.init(KAKAO_JS_KEY) } catch { return false }
  }
  return k.isInitialized()
}

interface ShareBarProps {
  /** Canonical share URL (use window.location.href or a static fallback) */
  url: string
  /** Pre-formatted share text (used by X/Twitter and clipboard fallback) */
  shareText: string
  /** Title for native Web Share API */
  shareTitle: string
  /** Where the "다시 하기" button links to (the quiz hub for this tool) */
  retakeUrl?: string
  retakeLabel?: string
}

export default function ShareBar({
  url,
  shareText,
  shareTitle,
  retakeUrl,
  retakeLabel,
}: ShareBarProps) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const retakeText = retakeLabel ?? (isEn ? 'Retake' : '다시 하기')
  const [copied, setCopied] = useState(false)
  // SSR-safe: only enable native-share button after mount, otherwise hydration mismatches (React #418).
  const [hasNativeShare, setHasNativeShare] = useState(false)
  useEffect(() => { loadKakaoSdk() }, [])
  useEffect(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') setHasNativeShare(true)
  }, [])

  // GA4 — 퀴즈 결과 공유도 사이트 공유(SiteShare)와 같은 share 이벤트로 센다(2026-12-20)
  const track = (method: string) => {
    const path = typeof window === 'undefined' ? '' : window.location.pathname
    trackEvent('share', { method, content_type: 'quiz_result', item_id: path })
  }

  // 친구 초대 — 로그인 회원이면 링크에 내 초대 코드(?ref=)를 붙인다(클릭 때만 계산 → 미리 렌더한 HTML 과 어긋나지 않음)
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(withRef(url))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
      track('copy_link')
    } catch {
      /* clipboard blocked — silently ignore */
    }
  }

  const nativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: withRef(url) })
        track('native')
      } catch {
        /* user cancelled */
      }
    }
  }

  const kakaoShare = async () => {
    const link = withRef(url)
    track('kakao')
    if (ensureKakaoReady()) {
      try {
        window.Kakao!.Share.sendDefault({
          objectType: 'feed',
          content: {
            title: shareTitle,
            description: shareText,
            imageUrl: 'https://kissinskin.net/og-kissinskin.png',
            link: { mobileWebUrl: link, webUrl: link },
          },
          buttons: [
            { title: '결과 보기', link: { mobileWebUrl: link, webUrl: link } },
            { title: '나도 테스트', link: { mobileWebUrl: 'https://kissinskin.net/tools/', webUrl: 'https://kissinskin.net/tools/' } },
          ],
        })
        return
      } catch {
        /* fall through to clipboard */
      }
    }
    try {
      await navigator.clipboard.writeText(link)
      alert('링크가 복사되었습니다.\n카카오톡에 붙여넣기 해주세요!')
    } catch {
      alert('링크 복사에 실패했습니다.')
    }
  }

  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`

  return (
    <section className="py-14 md:py-16 bg-cream">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
        <h2 className="font-serif text-2xl md:text-3xl font-semibold text-navy mb-2 tracking-tight leading-tight">
          {isEn ? 'Share your result' : '결과 공유하기'}
        </h2>
        <p className="text-sm text-slate-500 mb-7">{isEn ? 'Share your result with friends and family' : '친구·가족과 진단 결과를 공유해보세요'}</p>

        {/* Share buttons row */}
        <div className="flex flex-wrap justify-center gap-2.5">
          {/* 링크 복사 */}
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-white border border-slate-200 hover:border-primary text-navy-mid hover:text-primary t-caption font-bold transition-colors"
            aria-label={isEn ? 'Copy link' : '링크 복사'}
          >
            <span className="material-symbols-outlined text-[18px]">{copied ? 'check' : 'link'}</span>
            {copied ? (isEn ? 'Copied!' : '복사됨!') : (isEn ? 'Copy Link' : '링크 복사')}
          </button>

          {/* 공유하기 (Web Share API — mobile native sheet) */}
          {hasNativeShare && (
            <button
              type="button"
              onClick={nativeShare}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-white border border-slate-200 hover:border-primary text-navy-mid hover:text-primary t-caption font-bold transition-colors"
              aria-label={isEn ? 'Share' : '공유하기'}
            >
              <span className="material-symbols-outlined text-[18px]">ios_share</span>
              {isEn ? 'Share' : '공유하기'}
            </button>
          )}

          {/* KakaoTalk — only for Korean locale */}
          {locale === 'ko' && (
            <button
              type="button"
              onClick={kakaoShare}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#FEE500] text-[#191919] hover:bg-[#fdd835] t-caption font-bold transition-colors"
              aria-label="카카오톡으로 공유"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-[15px] h-[15px]">
                <path d="M12 3C6.486 3 2 6.524 2 10.857c0 2.788 1.85 5.232 4.629 6.604-.204.762-.74 2.76-.847 3.19-.133.534.196.527.412.383.17-.113 2.703-1.834 3.793-2.575.658.097 1.337.149 2.013.149 5.514 0 10-3.523 10-7.857S17.514 3 12 3z" />
              </svg>
              카카오톡
            </button>
          )}

          {/* X (Twitter) */}
          <a
            href={twitterUrl}
            onClick={() => track('x')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-black text-white hover:bg-zinc-800 t-caption font-bold transition-colors"
            aria-label={isEn ? 'Share on X' : 'X(Twitter)에 공유'}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-[15px] h-[15px]">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            X
          </a>

          {/* Facebook */}
          <a
            href={facebookUrl}
            onClick={() => track('facebook')}
            target="_blank"
            rel="noopener noreferrer"
            /* 페이스북 정식 파랑 #1877F2 위의 흰 글자는 4.23:1 로 AA 미달(2026-09-22 실측).
               같은 계열에서 한 단계 진한 #155bd0(6.11:1)을 기본으로 쓴다 — 페이스북으로
               읽히는 파랑은 유지되고 글자는 읽힌다. */
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#155bd0] text-white hover:bg-[#1250b8] hover:shadow-md text-sm font-semibold transition-all"
            aria-label={isEn ? 'Share on Facebook' : 'Facebook에 공유'}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-[15px] h-[15px]">
              <path d="M24 12.073C24 5.446 18.627.073 12 .073S0 5.446 0 12.073c0 5.99 4.388 10.954 10.125 11.854V15.54H7.078v-3.467h3.047V9.43c0-3.007 1.792-4.668 4.533-4.668 1.312 0 2.686.234 2.686.234v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.467h-2.796v8.387C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
            Facebook
          </a>
        </div>

        {/* Quick actions row */}
        <div className="flex flex-wrap justify-center gap-2.5 mt-8 pt-6 border-t border-slate-200/70">
          {retakeUrl && (
            <a
              href={retakeUrl}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium text-slate-600 hover:text-primary hover:bg-white transition-all"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              {retakeText}
            </a>
          )}
          <a
            href={isEn ? '/en/tools/' : '/tools/'}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium text-slate-600 hover:text-primary hover:bg-white transition-all"
          >
            <span className="material-symbols-outlined text-[16px]">apps</span>
            {isEn ? 'Try Other Tests' : '다른 테스트 해보기'}
          </a>
        </div>
      </div>
    </section>
  )
}
