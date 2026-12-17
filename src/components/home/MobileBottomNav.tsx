// 모바일 하단 탭 — 2026-12-16 전 페이지로 확대(pages/+Layout.tsx). 예전엔 홈에만 있었고 '결과'와 '마이'가 같은 곳으로 갔다.
// 홈 · AI 스튜디오(크레딧) · 무료 · 배우기 · 마이. 벤치마크: Sephora 가 햄버거를 하단 탭으로 바꾼 사례, 탭은 5개까지(NN/g).
// SSR 안전: 주소는 pageContext 에서만 읽는다. 전체 보기(/tools/)의 #studio·#free 는 마운트 뒤에 반영.
import { useEffect, useState } from 'react'
import { usePageContext } from 'vike-react/usePageContext'
import { useAuth } from '../../hooks/useAuth'
import { useI18n } from '../../i18n/I18nContext'
import { trackEvent } from '../../lib/analytics'
import { groupOfPath } from '../../config/services'

export default function MobileBottomNav() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const { user } = useAuth()
  const path = usePageContext().urlPathname ?? '/'
  const bare = path.replace(/^\/en(?=\/|$)/, '') || '/'
  const isHub = bare === '/tools/' || bare === '/tools'
  const [hash, setHash] = useState('')
  useEffect(() => {
    const read = () => setHash(window.location.hash.slice(1))
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [path])

  const p = isEn ? '/en' : ''
  const now = bare === '/' ? 'home' : /^\/(mypage|auth)/.test(bare) ? 'my' : isHub ? hash : groupOfPath(path)
  const items = [
    { key: 'home', icon: 'home', label: isEn ? 'Home' : '홈', href: `${p}/` },
    { key: 'studio', icon: 'auto_awesome', label: isEn ? 'AI Studio' : 'AI 스튜디오', href: `${p}/tools/#studio` },
    { key: 'free', icon: 'quiz', label: isEn ? 'Free' : '무료', href: `${p}/tools/#free` },
    { key: 'learn', icon: 'menu_book', label: isEn ? 'Learn' : '배우기', href: `${p}/tools/#learn` },
    { key: 'my', icon: 'person', label: isEn ? 'My' : '마이', href: user ? '/mypage/' : '/auth/' },
  ]

  return (
    <nav
      className="bottom-nav fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label={isEn ? 'Bottom navigation' : '하단 메뉴'}
    >
      <ul className="grid grid-cols-5">
        {items.map((it) => {
          const on = it.key === now
          return (
            <li key={it.key}>
              <a
                href={it.href}
                aria-current={on ? 'page' : undefined}
                onClick={() => trackEvent('bottom_nav', { tab: it.key })}
                className={`flex h-14 flex-col items-center justify-center gap-1 text-xs leading-none tracking-[-0.02em] transition-colors ${on ? 'font-bold text-accent-ink' : 'font-medium text-muted'}`}
              >
                <span className="material-symbols-outlined text-2xl leading-none" aria-hidden="true" style={on ? { fontVariationSettings: "'FILL' 1" } : undefined}>{it.icon}</span>
                {it.label}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
