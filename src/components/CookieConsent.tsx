import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'

const STORAGE_KEY = 'kissinskin_cookie_consent'

type Decision = 'granted' | 'denied'

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] }
  }
}

function applyConsent(decision: Decision) {
  const w = window as Window
  w.dataLayer = w.dataLayer || []
  if (!w.gtag) {
    w.gtag = function gtag(...args: unknown[]) {
      ;(w.dataLayer as unknown[]).push(args)
    }
  }
  w.gtag('consent', 'update', {
    ad_storage: decision,
    ad_user_data: decision,
    ad_personalization: decision,
    analytics_storage: decision,
  })
  // Clarity 는 GA4 동의 신호를 읽지 않는다 — 따로 넘겨야 "필수만 허용"이 Clarity 에도 먹힌다.
  // 스크립트가 아직 안 떴을 수 있으니 Clarity 공식 스텁과 같은 큐에 넣어 둔다(로드되면 처리).
  type ClarityFn = NonNullable<Window['clarity']>
  const clarity: ClarityFn =
    w.clarity ||
    (w.clarity = ((...args: unknown[]) => {
      ;(clarity.q = clarity.q || []).push(args)
    }) as ClarityFn)
  clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: decision })
}

export default function CookieConsent() {
  const { locale } = useI18n()
  const [visible, setVisible] = useState(false)
  const [details, setDetails] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    let stored: string | null = null
    try {
      stored = window.localStorage.getItem(STORAGE_KEY)
    } catch {
      // localStorage may be blocked; show banner regardless
    }
    if (stored === 'granted' || stored === 'denied') {
      applyConsent(stored as Decision)
      return
    }
    const t = window.setTimeout(() => setVisible(true), 200)
    return () => window.clearTimeout(t)
  }, [])

  const decide = (decision: Decision) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, decision)
    } catch {
      // ignore quota / privacy mode failures
    }
    applyConsent(decision)
    setVisible(false)
    window.dispatchEvent(new Event('kissinskin-cookie-decided')) // 같은 자리에서 기다리던 가입 직후 시트가 이어 뜬다
  }

  if (!visible) return null

  const t =
    locale === 'ko'
      ? {
          title: '쿠키 사용 안내',
          body: '서비스 개선을 위해 분석 쿠키(Google Analytics·Clarity)를 사용합니다.',
          short: '분석 쿠키를 써요.',
          accept: '모두 동의',
          deny: '필수만 허용',
          details: '자세히',
          link: '개인정보처리방침 보기',
          managed:
            'EU·영국·스위스 이용자는 동의 후에만 분석 쿠키가 켜집니다. 그 밖의 지역은 "필수만 허용"을 누르면 꺼집니다. 필수(보안·서비스 작동) 쿠키는 항상 사용됩니다. 결정은 언제든 변경할 수 있으며, 브라우저의 쿠키를 삭제하면 다시 표시됩니다.',
        }
      : {
          title: 'Cookie notice',
          body: 'We use analytics cookies (Google Analytics, Clarity) to improve the service.',
          short: 'We use analytics cookies.',
          accept: 'Accept all',
          deny: 'Essential only',
          details: 'Details',
          link: 'Read privacy policy',
          managed:
            'In the EU, UK and Switzerland, analytics cookies run only after you opt in. Elsewhere, "Essential only" turns them off. Strictly necessary (security and service) cookies are always on. You can change this any time by clearing site cookies.',
        }

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={t.title}
      style={{ bottom: 'var(--bottom-nav-h, 0px)' }}
      className="bottom-banner fixed inset-x-0 z-[100] p-2 md:p-4 pointer-events-none"
    >
      {/* 2026-12-17 한 줄로: 첫 화면 전후 사진의 입술을 가리고 있었다. 도구 이름·처리방침 링크는 '자세히' 안에. */}
      <div className="max-w-3xl mx-auto rounded-2xl border border-line bg-white px-3 py-1.5 shadow-[0_-4px_24px_rgba(24,20,26,0.10)] md:px-4 md:py-2 pointer-events-auto">
        <div className="sr-only">{t.title}</div>
        <div className="flex items-center gap-1.5 md:gap-3">
          <p className="min-w-0 flex-1 text-[13px] leading-tight text-slate-700 md:text-sm break-keep">
            {t.short}{' '}
            <button type="button" aria-expanded={details} onClick={() => setDetails((v) => !v)} className="min-h-6 font-medium text-navy underline underline-offset-2 hover:text-primary-dark">
              {t.details}
            </button>
          </p>
          <button type="button" onClick={() => decide('denied')} className="min-h-11 shrink-0 rounded-full px-2.5 text-[13px] font-semibold text-slate-700 underline underline-offset-4 hover:text-navy">
            {t.deny}
          </button>
          <button type="button" onClick={() => decide('granted')} className="min-h-9 shrink-0 rounded-full bg-navy px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-navy-mid">
            {t.accept}
          </button>
        </div>
        {details && (
          <div className="pb-2 pt-1 text-xs leading-relaxed text-slate-600">
            <p>{t.body} {t.managed}</p>
            <a href={locale === 'ko' ? '/privacy/' : '/en/privacy/'} className="mt-1 inline-block text-navy underline hover:text-primary-dark">{t.link}</a>
          </div>
        )}
      </div>
    </div>
  )
}
