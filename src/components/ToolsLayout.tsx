import { useState, useEffect } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { useAuth } from '../hooks/useAuth'
import { usePageContext } from 'vike-react/usePageContext'
import { alternateUrl } from '../i18n/alternateUrl'
import { SiteShareButton, SiteShareFooterRow } from './SiteShare'
import FooterLinks from './FooterLinks'
import PlayStoreLink from './PlayStoreLink'
import { isAndroidWeb } from '../lib/playStore'
import { PriceBadge } from './ui'
import { STUDIO, FREE, LEARN, GROUP_LABEL, groupOfPath, serviceHref } from '../config/services'
import type { Service, ServiceGroup } from '../config/services'

export function ToolsNav() {
  const { t, locale, setLocale } = useI18n()
  const { user } = useAuth()
  const isEn = locale === 'en'
  const [open, setOpen] = useState(false)

  // Close on escape + lock body scroll while open
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open])

  // 2026-12-16 메뉴 7개 한 줄 → 묶음 3개. 크레딧/무료가 메뉴에서부터 갈린다. 목록은 src/config/services.ts 한 곳.
  const p = isEn ? '/en' : ''
  const here = groupOfPath(usePageContext().urlPathname ?? '/')
  const groups: { key: ServiceGroup; items: Service[] }[] = [
    { key: 'studio', items: STUDIO },
    { key: 'free', items: FREE },
    { key: 'learn', items: LEARN },
  ]
  const name = (k: ServiceGroup) => (isEn ? GROUP_LABEL[k].en : GROUP_LABEL[k].ko)
  const badge = (k: ServiceGroup) => (k === 'learn' ? null : <PriceBadge kind={k === 'free' ? 'free' : 'credit'} isEn={isEn} />)

  return (
    // ⚠ 이 바에 backdrop-blur 금지 — 안쪽 fixed 메뉴 판이 바 높이(64px)에 갇혀 투명하게 깨진다(12/16)
    <nav className="palette-brand sticky top-0 z-40 w-full bg-white border-b border-line" role="navigation">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 h-16 flex items-center justify-between">
        <a href={isEn ? '/en/' : '/'} className="flex items-center gap-2 rounded-md -ml-1 px-1 py-1 hover:bg-accent-soft transition-colors" aria-label="kissinskin home">
          <img src="/logo-sm.webp" alt="" className="h-9 w-9 rounded-full object-cover" width={36} height={36} />
          <span className="text-xl font-bold tracking-tight text-ink">kissinskin</span>
        </a>

        {/* Desktop — 묶음 이름에 올리거나 초점을 두면 펼쳐진다. 링크는 항상 DOM 에 있다(크롤러용, 조건부 렌더 금지) */}
        <ul className="hidden h-full items-stretch lg:flex">
          {groups.map((g) => (
            <li key={g.key} className="group/m relative flex">
              <a href={`${p}/tools/#${g.key}`} aria-current={here === g.key ? 'true' : undefined} className={`flex items-center gap-1 px-3 text-[15px] font-semibold transition-colors hover:text-accent-ink lg:px-4 ${here === g.key ? 'text-accent-ink' : 'text-ink'}`}>
                {name(g.key)}
                <span className="material-symbols-outlined !text-lg leading-none" aria-hidden="true">expand_more</span>
              </a>
              <div className="invisible absolute left-0 top-full w-[300px] rounded-b-card border border-line bg-white p-2 opacity-0 shadow-lg transition-opacity duration-150 group-hover/m:visible group-hover/m:opacity-100 group-focus-within/m:visible group-focus-within/m:opacity-100">
                {g.key !== 'learn' && (
                  <p className="flex items-center gap-2 px-3 pb-2 pt-2 text-[13px] text-muted">
                    {badge(g.key)}
                    {g.key === 'studio' ? (isEn ? 'per result' : '결과 1장마다') : (isEn ? 'No sign-up' : '가입 없이')}
                  </p>
                )}
                <ul>
                  {g.items.map((s) => (
                    <li key={s.id}>
                      <a href={serviceHref(s, isEn)} className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 text-[15px] font-medium text-ink hover:bg-accent-soft">
                        {isEn ? s.en : s.ko}
                        {s.koTry && <span className="text-xs font-semibold text-free-ink">{isEn ? s.enTry : s.koTry}</span>}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
          <li className="flex"><a href={`${p}/makeup/#price`} className="flex items-center px-3 text-[15px] font-semibold text-ink hover:text-accent-ink lg:px-4">{isEn ? 'Pricing' : '가격'}</a></li>
        </ul>

        {/* Actions — language / login keep their outline; AI CTA is a filled pill */}
        <div className="flex items-center gap-2 lg:gap-3">
          <button
            onClick={() => setLocale(locale === 'ko' ? 'en' : 'ko')}
            className="hidden lg:inline-flex text-sm font-medium text-ink-soft hover:text-accent-ink transition-colors px-2 py-1 rounded-full border border-line"
            aria-label="Switch language"
          >
            {locale === 'ko' ? 'EN' : '한국어'}
          </button>
          {user ? (
            <a
              href="/mypage/"
              className="hidden lg:flex text-sm font-medium text-ink-soft hover:text-accent-ink transition-colors px-3 py-1.5 rounded-full border border-line items-center gap-1.5"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>person</span>
              <span>{t('auth.mypage')}</span>
            </a>
          ) : (
            <a
              href="/auth/"
              className="hidden lg:inline-flex text-sm font-medium text-ink-soft hover:text-accent-ink transition-colors px-3 py-1.5 rounded-full border border-line"
            >
              {t('auth.login')}
            </a>
          )}
          {/* 크레딧 충전 — 홈에만 있던 것을 전 페이지로 */}
          <a href="/analysis/?topup=1" className="app-hide hidden lg:inline-flex text-sm font-medium text-ink-soft hover:text-accent-ink transition-colors px-3 py-1.5 rounded-full border border-line items-center gap-1.5">
            <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>toll</span>
            {isEn ? 'Credits' : '충전하기'}
          </a>
          {/* 공유 — 앱 전 사이트 공유 통로 */}
          <SiteShareButton />
          {/* Desktop AI CTA */}
          <a
            href={isEn ? '/en/makeup/' : '/makeup/'}
            className="hidden sm:flex bg-primary hover:bg-ink hover:text-white text-ink px-5 py-2.5 rounded-full text-sm font-bold transition-colors items-center gap-1.5"
          >
            {t('tools.nav.aiMakeup')}
          </a>

          {/* Mobile-only AI button + hamburger */}
          <a
            href={isEn ? '/en/makeup/' : '/makeup/'}
            className="sm:hidden bg-primary text-ink px-3.5 min-h-11 rounded-full text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5"
          >
            {t('tools.nav.aiMakeup')}
          </a>
          <button
            onClick={() => setOpen(true)}
            aria-label={isEn ? 'Open menu' : '메뉴 열기'}
            aria-expanded={open}
            className="lg:hidden text-ink p-2.5 rounded-full border border-line hover:bg-accent-soft"
          >
            <span className="material-symbols-outlined text-2xl leading-none align-middle">menu</span>
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="nav-drawer lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-navy/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute top-0 right-0 h-full w-[80%] max-w-sm bg-white shadow-2xl flex flex-col">
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200">
              <span className="text-base font-bold text-navy">{isEn ? 'Menu' : '메뉴'}</span>
              <button
                onClick={() => setOpen(false)}
                aria-label={isEn ? 'Close menu' : '메뉴 닫기'}
                className="p-2 rounded-md hover:bg-slate-100 text-navy"
              >
                <span className="material-symbols-outlined text-2xl leading-none align-middle">close</span>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-6">
              {groups.map((g) => (
                <section key={g.key} aria-label={name(g.key)} className="pt-6">
                  <h2 className="flex items-center justify-between text-lg font-bold text-ink">{name(g.key)}{badge(g.key)}</h2>
                  <ul className="mt-2">
                    {g.items.map((s) => (
                      <li key={s.id}>
                        <a href={serviceHref(s, isEn)} onClick={() => setOpen(false)} className="flex min-h-11 items-center justify-between gap-3 border-b border-line text-[15px] font-medium text-ink">
                          {isEn ? s.en : s.ko}
                          {s.koTry && <span className="text-xs font-semibold text-free-ink">{isEn ? s.enTry : s.koTry}</span>}
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              <ul className="mt-6">
                {[{ href: `${p}/makeup/#price`, label: isEn ? 'Pricing' : '가격' }, { href: `${p}/about/`, label: isEn ? 'About' : '소개' }].map((l) => (
                  <li key={l.href}><a href={l.href} onClick={() => setOpen(false)} className="flex min-h-11 items-center text-[15px] font-semibold text-ink">{l.label}</a></li>
                ))}
              </ul>
            </div>
            <div className="p-4 border-t border-slate-200 space-y-3">
              {/* 앱 받기 — 안드로이드 브라우저에서만(드로어는 열릴 때 클라이언트에서만 그려지므로 하이드레이션 무관) */}
              {isAndroidWeb() && <PlayStoreLink isEn={isEn} where="drawer" tone="light" full />}
              <SiteShareButton variant="drawer" />
              <button
                onClick={() => {
                  setLocale(locale === 'ko' ? 'en' : 'ko')
                  setOpen(false)
                }}
                className="w-full text-sm font-medium text-slate-700 hover:text-navy py-2.5 rounded-lg border border-slate-300"
              >
                {locale === 'ko' ? 'English' : '한국어'}
              </button>
              {user ? (
                <a
                  href="/mypage/"
                  onClick={() => setOpen(false)}
                  className="w-full text-sm font-medium text-slate-700 hover:text-navy py-2.5 rounded-lg border border-slate-300 inline-flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>person</span>
                  {t('auth.mypage')}
                </a>
              ) : (
                <a
                  href="/auth/"
                  onClick={() => setOpen(false)}
                  className="w-full text-sm font-medium text-slate-700 hover:text-navy py-2.5 rounded-lg border border-slate-300 inline-flex items-center justify-center"
                >
                  {t('auth.login')}
                </a>
              )}
              <a
                href={isEn ? '/en/makeup/' : '/makeup/'}
                onClick={() => setOpen(false)}
                className="w-full bg-primary hover:brightness-95 transition-colors text-ink py-3 rounded-full text-sm font-bold inline-flex items-center justify-center gap-1.5"
              >
                {t('tools.nav.aiMakeup')}
              </a>
            </div>
          </div>
        </div>
      )}
    </nav>
  )
}

export function ToolsFooter() {
  const { t, locale, setLocale } = useI18n()
  const isEn = locale === 'en'
  const pathname = usePageContext().urlPathname ?? '/'
  return (
    <footer className="palette-brand bg-navy text-white pt-14 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SiteShareFooterRow />
        <FooterLinks isEn={isEn} brand={<>
            <div className="flex items-center gap-2">
              <img src="/logo-sm.webp" alt="kissinskin" className="h-10 w-10 rounded-full object-cover" />
              <span className="text-2xl font-bold tracking-tight">kissinskin</span>
            </div>
            <p className="text-slate-300 text-sm max-w-xs">{t('tools.footer.brandDesc')}</p>
          </>} />
          <div className="pt-8 border-t border-navy-mid text-center text-slate-300 text-xs space-y-2">
          {/* 한글 브랜드명은 본문 텍스트로 있어야 검색엔진이 잡는다(스키마 alternateName 만으로는 안 잡힘).
              이 푸터는 홈을 제외한 전 페이지에 깔리므로 여기가 병기 지점이다. */}
          <p>
            &copy; 2026 kissinskin{isEn ? '' : '(키스인스킨)'} · {isEn ? 'Created by koha' : '제작: koha'}
          </p>
          <p>{isEn ? 'Contact: ' : '문의: '}<a href="mailto:support@kissinskin.net" className="hover:text-primary">support@kissinskin.net</a></p>
          {/* 언어 전환은 상단 토글이 하지만 그건 JS 라 크롤러가 못 따라간다. 검색엔진이 반대편
              언어를 발견하고 링크 가중치를 넘기려면 진짜 <a> 가 하나는 있어야 한다.
              href 는 크롤러용으로 이 페이지의 짝을 가리키고, 사람의 클릭은 상단 토글과 같은 길로
              보낸다 — 그냥 이동하면 저장된 언어가 안 바뀌어 'en' 선호가 도로 영문으로 되돌린다. */}
          <p>
            {isEn ? '한국어로 보기: ' : 'Read in English: '}
            <a
              href={alternateUrl(pathname, isEn ? 'ko' : 'en')}
              onClick={(e) => { e.preventDefault(); setLocale(isEn ? 'ko' : 'en') }}
              className="hover:text-primary underline underline-offset-2"
            >
              {isEn ? '한국어' : 'English'}
            </a>
          </p>
          <p className="max-w-3xl mx-auto leading-relaxed">
            {isEn
              ? 'News and guides are compiled and edited (AI-assisted) from public sources on the global beauty market. Market data is cross-referenced against public reports from BeautyMatter, NIQ, Mintel, Sephora, and Olive Young. For medical or legal questions, please consult a qualified professional.'
              : '뉴스·가이드는 글로벌 뷰티 시장 정보를 공개 자료 기반으로 정리·편집한 콘텐츠이며(AI 지원), 시장 데이터는 BeautyMatter · NIQ · Mintel · Sephora · Olive Young 공개 보고서를 교차 참조합니다. 의학·법적 판단이 필요한 내용은 전문가 상담을 권고합니다.'}
          </p>
        </div>
      </div>
    </footer>
  )
}
