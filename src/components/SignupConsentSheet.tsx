// 가입 직후 "주간 K-뷰티 메일 받으실래요?" 시트 (2026-12-20).
// ────────────────────────────────────────────────────────────────────
// 왜: 회원 102명 중 광고 수신 동의 1명(12/20 조회). 동의를 묻는 자리가 메이크업 결과 카드·마이페이지뿐이라
// 결과까지 안 간 사람은 질문을 본 적도 없다. 동의는 사이트 안에서만 받을 수 있다(동의 요청 메일 = 광고).
//
// 언제: useAuth 가 신규 가입을 세는 순간 localStorage(CONSENT_ASK_KEY)=user.id 를 남긴다 → 이 시트가
// 그 사용자로 로그인돼 있고 아직 고르지 않았으면 화면 아래에 한 번 띄운다. 고르거나 닫으면 끝.
// 셀카·생성 흐름(/analysis)과 로그인 화면에서는 띄우지 않고 다음 화면으로 미룬다(결과 화면엔 같은 카드가 이미 있다).
// 기본값은 '동의 안 함' — 미리 체크된 상자 없이 두 버튼 중 하나를 직접 고른다(정보통신망법 제50조).
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { CONSENT_ASK_KEY } from '../hooks/useAuth'
import { trackEvent } from '../lib/analytics'
import MarketingConsent from './MarketingConsent'
import { useI18n } from '../i18n/I18nContext'

const SKIP_PATH = /^\/(en\/)?(auth|analysis)(\/|$)/

function clearAsk() {
  try { localStorage.removeItem(CONSENT_ASK_KEY) } catch { /* 무시 */ }
}

export default function SignupConsentSheet() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const [show, setShow] = useState(false)

  useEffect(() => {
    let cancelled = false
    const check = async () => {
      if (SKIP_PATH.test(window.location.pathname)) return
      let ask: string | null = null
      let cookie: string | null = null
      try { ask = localStorage.getItem(CONSENT_ASK_KEY); cookie = localStorage.getItem('kissinskin_cookie_consent') } catch { return }
      if (!ask) return
      // 쿠키 안내와 같은 자리라 겹치면 동의 버튼이 가려 눌리지 않는다(12/27) → 쿠키를 고른 뒤에 띄운다
      if (cookie !== 'granted' && cookie !== 'denied') return
      const { data } = await supabase.auth.getSession()
      const u = data.session?.user
      if (cancelled || !u) return
      if (u.id !== ask) return // 다른 계정으로 로그인 — 그 계정의 차례가 아니다
      if (typeof u.user_metadata?.marketing_consent === 'boolean') { clearAsk(); return }
      setShow(true)
      trackEvent('marketing_consent_shown', { where: 'signup' })
    }
    void check()
    const onSignedUp = () => { void check() }
    window.addEventListener('kissinskin-signed-up', onSignedUp)
    window.addEventListener('kissinskin-cookie-decided', onSignedUp)
    return () => {
      cancelled = true
      window.removeEventListener('kissinskin-signed-up', onSignedUp)
      window.removeEventListener('kissinskin-cookie-decided', onSignedUp)
    }
  }, [])

  if (!show) return null

  const close = () => {
    clearAsk()
    trackEvent('marketing_consent_dismissed', { where: 'signup' })
    setShow(false)
  }

  return (
    <div
      className="fixed inset-x-0 z-[95] p-3 pointer-events-none"
      style={{ bottom: 'var(--bottom-nav-h, env(safe-area-inset-bottom, 0px))' }}
      role="dialog"
      aria-label={isEn ? 'Weekly K-beauty letter' : '주간 K-뷰티 메일'}
    >
      <div className="pointer-events-auto relative mx-auto max-w-md rounded-2xl bg-navy px-4 pb-4 pt-3 text-white shadow-2xl">
        <div className="flex items-center justify-between">
          <p className="text-[15px] font-bold">{isEn ? 'Welcome to kissinskin!' : '가입을 환영해요!'}</p>
          <button type="button" onClick={close} aria-label={isEn ? 'Close' : '닫기'} className="-mr-1 rounded-lg p-1.5 text-white/60 hover:text-white">
            <span className="material-symbols-outlined text-xl leading-none">close</span>
          </button>
        </div>
        <div className="-mt-3">
          <MarketingConsent
            isEn={isEn}
            variant="prompt"
            where="signup"
            onSaved={() => {
              clearAsk()
              // 처리 결과(전송자·일시·결과)를 읽을 시간을 주고 닫는다
              window.setTimeout(() => setShow(false), 4000)
            }}
          />
        </div>
      </div>
    </div>
  )
}
