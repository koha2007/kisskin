import { useEffect } from 'react'
import { usePageContext } from 'vike-react/usePageContext'
import { I18nProvider } from '../src/i18n/context'
import CookieConsent from '../src/components/CookieConsent'
import InstallPrompt from '../src/components/InstallPrompt'
import SignupConsentSheet from '../src/components/SignupConsentSheet'
import MobileBottomNav from '../src/components/home/MobileBottomNav'
import { hidesBottomNav } from '../src/config/services'
import { captureRef } from '../src/lib/referral'
import { startIdleReset } from '../src/lib/idle'
import { startAuthTracking } from '../src/hooks/useAuth'
import '../src/index.css'
import '../src/App.css'

export default function Layout({ children }: { children: React.ReactNode }) {
  // Derive the SSR/prerender locale from the route URL so /en/* pages render in
  // English (not the Korean default). The client confirms the same value from the
  // URL, so hydration matches. This is the source of truth for prerendered HTML.
  const pageContext = usePageContext()
  const path = pageContext.urlPathname ?? ''
  const initialLocale = path.startsWith('/en') ? 'en' : 'ko'
  // 팔레트 2층 구조(src/index.css 주석 참고).
  // 힐다(크림+버밀리언) = **콘텐츠** — 무료 도구·결과와 읽을거리 허브.
  // 브랜드(네이비+핑크) = **외피** — 홈·AI 메이크업·결제 리포트·계정·법적 페이지.
  // 경계를 URL 한 곳에서 정하므로 페이지마다 클래스를 흩뿌릴 필요가 없다.
  // display:contents 라 박스를 만들지 않아 레이아웃에 영향이 없고,
  // 커스텀 프로퍼티 상속은 그대로 통과한다.
  // 친구 초대 링크(?ref=) — 어느 페이지로 들어와도 기억해 두고, 로그인되면 useAuth 가 서버에 묶는다.
  useEffect(() => { captureRef() }, [path])
  useEffect(() => { startAuthTracking() }, [])
  useEffect(() => startIdleReset(), []) // 4시간 넘게 비웠다 오면 처음 화면으로
  const isContentArea = /^(\/en)?\/(tools|guides|news|reviews|products|looks)(\/|$)/.test(path)
  return (
    <I18nProvider initialLocale={initialLocale}>
      {isContentArea ? (
        <div className="palette-hilda" style={{ display: 'contents' }}>{children}</div>
      ) : (
        children
      )}
      {/* 하단 탭 + 본문이 가리지 않게 같은 높이의 빈칸(푸터와 같은 색) */}
      {!hidesBottomNav(path) && (
        <>
          <div className="bg-navy lg:hidden" style={{ height: 'var(--bottom-nav-h, 57px)' }} aria-hidden="true" />
          <MobileBottomNav />
        </>
      )}
      <CookieConsent />
      {/* 홈 화면 설치 유도 — 쿠키 배너가 정리된 뒤에만 뜬다(둘 다 화면 아래 고정). */}
      <InstallPrompt />
      {/* 가입 직후 한 번 — 주간 메일(광고) 수신 동의. 떠 있는 동안 설치 띠는 양보한다. */}
      <SignupConsentSheet />
    </I18nProvider>
  )
}
