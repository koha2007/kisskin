// 전체 보기 — 2026-12-16 개편. 크레딧 쓰는 것과 무료가 한 목록("무료 진단 도구")에 섞여 있던 것을 나눴다.
// 위 탭(전체·AI 스튜디오·무료·배우기)은 #studio·#free·#learn 주소와 맞물린다 → 하단 탭·상단 메뉴가 바로 그 묶음을 연다.
// ⚠ 거르기는 hidden 클래스로만. 조건부 렌더 금지(크롤러가 링크·고지를 읽어야 한다).
import { useEffect, useState } from 'react'
import { MBTI_ORDER, MAKEUP_MBTI_TYPES } from '../lib/makeup-mbti/types'
import { ToolsNav, ToolsFooter } from '../components/ToolsLayout'
import DnaProgress from '../components/beauty-dna/DnaProgress'
import { FreeGrid, LearnList, StudioGrid } from '../components/ServiceCards'
import { PriceBadge } from '../components/ui'
import { STUDIO, FREE, LEARN, GROUP_LABEL } from '../config/services'
import type { ServiceGroup } from '../config/services'
import { FREE_SIGNUP_CREDITS } from '../config/pricing'
import { useI18n } from '../i18n/I18nContext'

type Filter = 'all' | ServiceGroup
const isGroup = (h: string): h is ServiceGroup => h === 'studio' || h === 'free' || h === 'learn'
const COUNT: Record<Filter, number> = { all: STUDIO.length + FREE.length + LEARN.length, studio: STUDIO.length, free: FREE.length, learn: LEARN.length }

export default function ToolsHub() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1)
      setFilter(isGroup(h) ? h : 'all')
      window.scrollTo(0, 0)
    }
    if (window.location.hash) read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])

  const pick = (f: Filter) => {
    // '전체'는 주소의 # 를 지운다. hashchange 가 안 나므로 하단 탭에도 직접 알린다.
    if (f !== 'all') { window.location.assign(`#${f}`); return }
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  }
  const show = (g: ServiceGroup) => (filter === 'all' || filter === g ? '' : 'hidden')
  const tabs: Filter[] = ['all', 'studio', 'free', 'learn']
  const label = (f: Filter) => (f === 'all' ? (isEn ? 'All' : '전체') : isEn ? GROUP_LABEL[f].en : GROUP_LABEL[f].ko)

  return (
    <div className="font-display min-h-screen bg-white">
      <ToolsNav />

      <main>
        <div className="rd-container pb-5 pt-8 md:pb-8 md:pt-14">
          <h1 className="rd-h2 text-ink">{isEn ? 'Every beauty tool, in one place' : '뷰티 테스트와 AI 메이크업 전체 보기'}</h1>
          <p className="mt-3 max-w-[52ch] text-base leading-relaxed text-muted break-keep">
            {isEn ? 'Tests are free with no sign-up. AI results use 1 credit each.' : '테스트는 가입 없이 무료, AI로 만드는 결과는 1장에 크레딧 1개예요.'}
          </p>
        </div>

        <div className="sticky top-16 z-20 border-b border-line bg-white">
          <div className="rd-container flex gap-1.5 overflow-x-auto md:gap-2 py-2.5" role="group" aria-label={isEn ? 'Filter' : '묶음 고르기'}>
            {tabs.map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => pick(f)} className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[15px] font-semibold md:px-4 transition-colors ${filter === f ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink'}`}>
                {label(f)}
                <span className={`hidden text-[13px] font-medium tabular-nums md:inline ${filter === f ? 'text-white/75' : 'text-muted'}`}>{COUNT[f]}</span>
              </button>
            ))}
          </div>
        </div>

        <section aria-labelledby="hub-studio" className={`bg-ink py-10 text-white md:py-16 ${show('studio')}`}>
          <div className="rd-container">
            <div className="mb-5 md:mb-8">
              <h2 id="hub-studio" className="flex flex-wrap items-center gap-3 text-2xl font-bold tracking-[-0.03em] md:text-[32px]">{label('studio')}<PriceBadge kind="credit" isEn={isEn} /></h2>
              <p className="mt-2 text-[15px] text-white/80 break-keep">{isEn ? `Sign up and get ${FREE_SIGNUP_CREDITS} credits free, no card needed.` : `가입하면 크레딧 ${FREE_SIGNUP_CREDITS}개가 무료예요. 카드는 필요 없어요.`}</p>
            </div>
            <StudioGrid isEn={isEn} from="hub" />
          </div>
        </section>

        <section aria-labelledby="hub-free" className={`py-10 md:py-16 ${show('free')}`}>
          <div className="rd-container">
            <div className="mb-5 md:mb-8">
              <h2 id="hub-free" className="flex flex-wrap items-center gap-3 text-2xl font-bold tracking-[-0.03em] text-ink md:text-[32px]">{label('free')}<PriceBadge kind="free" isEn={isEn} /></h2>
              <p className="mt-2 text-[15px] text-muted break-keep">{isEn ? 'No sign-up, unlimited retries.' : '가입 없이, 몇 번이든 다시 할 수 있어요.'}</p>
            </div>
            <DnaProgress compact className="mb-5" />
            <FreeGrid isEn={isEn} from="hub" />
          </div>
        </section>

        <section aria-labelledby="hub-learn" className={`border-t border-line py-10 md:py-16 ${show('learn')}`}>
          <div className="rd-container">
            <h2 id="hub-learn" className="mb-4 text-2xl font-bold tracking-[-0.03em] text-ink md:mb-6 md:text-[32px]">{label('learn')}</h2>
            <LearnList isEn={isEn} from="hub" />
          </div>
        </section>

        {/* 🚨 EU AI Act(2026-08-02 시행) — 사람처럼 보이는 AI 이미지 고지. 어떤 묶음을 골라도 보여야 하고 조건부 렌더 금지 */}
        <p className="rd-container pb-10 text-[13px] text-muted">
          {isEn ? 'People in card photos are AI-generated, not real.' : '카드 사진 속 인물은 AI로 만든 모델이며 실제 인물이 아니에요.'}
        </p>

        {/* MBTI types preview — clean grid */}
        <section className={`border-t border-slate-200 bg-background-light py-12 md:py-16 ${show('free')}`}>
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="t-eyebrow text-primary-dark mb-3">
              {isEn ? '16 Makeup MBTI types' : '16가지 메이크업 MBTI'}
            </div>
            <h2 className="t-h2 text-navy mb-2">
              {isEn
                ? 'Browse the types before you take the quiz'
                : '테스트 전에 유형을 먼저 살펴볼 수도 있어요'}
            </h2>
            <p className="t-caption text-slate-600 mb-7">
              {isEn
                ? 'Each type page has its signature look, matched colors, and styling tips.'
                : '각 유형 페이지에는 시그니처 룩, 추천 컬러, 매칭 팁이 정리되어 있습니다.'}
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {MBTI_ORDER.map((code) => {
                const t = MAKEUP_MBTI_TYPES[code]
                return (
                  <a
                    key={code}
                    href={`${isEn ? '/en' : ''}/tools/makeup-mbti/${t.slug}/`}
                    className="group bg-white border border-slate-200 hover:border-navy rounded-lg px-3 py-2.5 transition-colors"
                  >
                    <div className="t-label text-slate-400 mb-0.5">
                      {t.code}
                    </div>
                    <div className="t-caption font-bold text-navy group-hover:text-primary truncate">
                      {isEn ? t.enName : t.koName}
                    </div>
                  </a>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      <ToolsFooter />
    </div>
  )
}
