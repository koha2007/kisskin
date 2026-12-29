// 고민별 추천 — /concerns/ (허브) · /concerns/{slug}/ (2026-12-25)
// 제품·리뷰·가이드가 메뉴에서 빠져 검색으로만 닿던 글들을 "고민 → 이유 → 방법 → 제품" 순서로 다시 묶는 입구.
import AffiliateDisclosure from '../components/AffiliateDisclosure'
import ProductBuyButtons from '../components/ProductBuyButtons'
import RegionToggle from '../components/RegionToggle'
import { ToolsFooter, ToolsNav } from '../components/ToolsLayout'
import TryLookCard from '../components/TryLookCard'
import { ButtonLink } from '../components/ui'
import { useI18n } from '../i18n/I18nContext'
import { trackEvent } from '../lib/analytics'
import { CONCERNS, concernBySlug, type Concern } from '../lib/concerns/data'
import { smImg } from '../lib/smImage'

function RowLinks({ rows, slot }: { rows: { href: string; title: string; desc?: string }[]; slot: string }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {rows.map((r) => (
        <li key={r.href}>
          <a href={r.href} onClick={() => trackEvent('select_promotion', { promotion_id: r.href, creative_slot: slot })} className="flex min-h-16 items-center justify-between gap-4 py-3 hover:text-accent-ink">
            <span className="min-w-0">
              <span className="block text-base font-bold leading-snug break-keep">{r.title}</span>
              {r.desc && <span className="mt-0.5 block text-sm leading-snug text-muted break-keep">{r.desc}</span>}
            </span>
            <span className="material-symbols-outlined shrink-0 text-xl" aria-hidden="true">arrow_forward</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

function Tile({ c, isEn, slot }: { c: Concern; isEn: boolean; slot: string }) {
  return (
    <a href={`${isEn ? '/en' : ''}/concerns/${c.slug}/`} onClick={() => trackEvent('select_promotion', { promotion_id: c.slug, creative_slot: slot })} className="group block overflow-hidden rounded-card border border-line bg-white transition-colors hover:border-ink">
      <img {...smImg(c.img)} alt="" width={480} height={480} loading="lazy" decoding="async" className="aspect-square w-full object-cover object-[50%_55%]" />
      <span className="block p-4 md:p-5">
        <span className="block text-lg font-bold leading-snug tracking-[-0.02em] break-keep md:text-xl">{isEn ? c.card.en : c.card.ko}</span>
        <span className="mt-1.5 block text-sm leading-relaxed text-muted break-keep">{isEn ? c.desc.en : c.desc.ko}</span>
      </span>
    </a>
  )
}

const aiNote = (isEn: boolean) => (isEn ? 'Product photos are AI-made mood images, not the actual packaging.' : '제품 사진은 AI로 만든 연출컷이라 실제 포장과 달라요.')

export function ConcernsHub() {
  const isEn = useI18n().locale === 'en'
  const t = (ko: string, en: string) => (isEn ? en : ko)
  const p = isEn ? '/en' : ''
  return (
    <div className="palette-brand min-h-screen bg-white font-display text-ink">
      <ToolsNav />
      <main className="rd-container py-10 md:py-16">
        <h1 className="rd-display break-keep">{t('화장 고민별 추천', 'Fix a makeup problem')}</h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-muted md:text-lg break-keep">{t('왜 그런지부터 보고, 방법을 바꿔 보고, 그래도 필요하면 제품을 고르세요.', 'See why it happens, change how you apply, then pick a product only if you still need one.')}</p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3 md:gap-6">{CONCERNS.map((c) => <li key={c.slug}><Tile c={c} isEn={isEn} slot="concern_hub" /></li>)}</ul>
        <p className="mt-3 text-[13px] text-muted">{aiNote(isEn)}</p>

        <h2 className="rd-h2 mt-14 md:mt-20">{t('더 찾아보기', 'Browse everything')}</h2>
        <div className="mt-5">
          <RowLinks slot="concern_more" rows={[
            { href: `${p}/reviews/`, title: t('제품 비교', 'Product comparisons'), desc: t('립스틱, 쿠션, 아이 메이크업을 나란히', 'Lipsticks, cushions and eye makeup side by side') },
            { href: `${p}/products/`, title: t('제품 소개', 'Product notes'), desc: t('립, 베이스, 볼, 눈. 향수와 헤어도 여기 있어요', 'Lip, base, cheek and eye, plus fragrance and hair') },
            { href: `${p}/guides/`, title: t('메이크업 가이드', 'Makeup guides'), desc: t('자리와 피부에 맞춘 긴 글', 'Longer reads by occasion and skin type') },
            { href: `${p}/class/`, title: t('메이크업 클래스', 'Makeup class'), desc: t('기초부터 순서대로 배우기', 'Learn step by step from the basics') },
            { href: `${p}/news/`, title: t('지난 뷰티 뉴스', 'Beauty news archive') },
          ]} />
        </div>
      </main>
      <ToolsFooter />
    </div>
  )
}

export function ConcernArticle({ slug }: { slug: string }) {
  const isEn = useI18n().locale === 'en'
  const t = (ko: string, en: string) => (isEn ? en : ko)
  const p = isEn ? '/en' : ''
  const c = concernBySlug(slug)
  if (!c) {
    return (
      <div className="min-h-screen bg-white font-display text-ink">
        <ToolsNav />
        <main className="rd-container py-20 text-center"><h1 className="text-2xl font-bold">{t('글을 찾을 수 없어요', 'Page not found')}</h1><ButtonLink href={`${p}/concerns/`} className="mt-6">{t('고민별 추천 보기', 'See all concerns')}</ButtonLink></main>
        <ToolsFooter />
      </div>
    )
  }
  const x = (v: { ko: string; en: string }) => (isEn ? v.en : v.ko)
  const h2 = 'text-[24px] font-bold leading-tight tracking-[-0.03em] break-keep md:text-[32px]'
  return (
    <div className="palette-brand min-h-screen bg-white font-display text-ink">
      <ToolsNav />
      <main className="mx-auto max-w-[760px] px-5 py-8 md:py-14">
        <a href={`${p}/concerns/`} className="inline-flex min-h-11 items-center text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">{t('고민별 추천', 'All concerns')}</a>
        <h1 className="mt-2 text-[34px] font-bold leading-[1.15] tracking-[-0.035em] break-keep md:text-[52px]">{x(c.title)}</h1>

        <section className="mt-8 md:mt-10">
          <h2 className={h2}>{t('왜 그럴까요', 'Why it happens')}</h2>
          {c.why.map((w) => <p key={w.ko} className="mt-3 text-[17px] leading-[1.75] break-keep">{x(w)}</p>)}
        </section>

        <section className="mt-12">
          <h2 className={h2}>{t('이렇게 바꿔 보세요', 'What to change')}</h2>
          <ol className="mt-5 space-y-6">
            {c.steps.map((s, i) => (
              <li key={s.title.ko} className="grid grid-cols-[36px_minmax(0,1fr)] gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-base font-bold text-white">{i + 1}</span>
                <div>
                  <h3 className="pt-1 text-lg font-bold leading-snug break-keep">{x(s.title)}</h3>
                  <p className="mt-1.5 text-base leading-relaxed text-muted break-keep">{x(s.body)}</p>
                  {s.cls && <a href={`${p}/class/${s.cls}/`} onClick={() => trackEvent('select_promotion', { promotion_id: s.cls, creative_slot: 'concern_step' })} className="inline-flex min-h-11 items-center text-[15px] font-semibold text-accent-ink underline underline-offset-4">{t('그림으로 자세히 보기', 'See it on a face chart')}</a>}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <TryLookCard look={c.look} page="concern" slug={c.slug} slot="mid" className="mt-12" titleKo="제품을 사기 전에, 내 얼굴로 먼저 보기" titleEn="Before you buy, see it on your own face" />

        <section className="mt-12">
          <h2 className={h2}>{t('제품이 필요하다면', 'If you need a product')}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted break-keep">{t('브랜드와 판매처가 공개한 정보를 정리했어요. 직접 써 본 후기는 아니에요.', 'Compiled from what brands and retailers publish. These are not hands-on reviews.')}</p>
          <AffiliateDisclosure className="mt-3 !text-muted" />
          <RegionToggle pageType="concern" className="mt-4" />
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {c.products.map((d) => (
              <li key={d.slug} className="grid grid-cols-[88px_minmax(0,1fr)] gap-4 py-6 md:grid-cols-[140px_minmax(0,1fr)] md:gap-6">
                <img {...smImg(`/products/${d.slug}.webp`)} alt="" width={280} height={350} loading="lazy" decoding="async" className="aspect-[4/5] w-full rounded-xl object-cover" />
                <div>
                  <p className="text-sm font-semibold text-muted">{x(d.brand)}</p>
                  <h3 className="text-lg font-bold leading-snug break-keep">{x(d.name)}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed break-keep"><b>{t('맞는 사람 ', 'Suits you if ')}</b>{isEn ? d.fit.en.charAt(0).toLowerCase() + d.fit.en.slice(1) : d.fit.ko}</p>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted break-keep"><b>{t('아쉬운 점 ', 'Downside ')}</b>{x(d.con)}</p>
                  <ProductBuyButtons className="mt-3" coupangQuery={d.searchKo} globalQuery={d.searchEn} pageType="concern" pageSlug={c.slug} trackCategory={d.slug} />
                  <a href={`${p}/products/${d.slug}/`} className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4 hover:text-accent-ink">{t('자세히 보기', 'More details')}</a>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[13px] text-muted">{aiNote(isEn)}</p>
        </section>

        <TryLookCard look={c.look} page="concern" slug={c.slug} slot="end" className="mt-12" />

        <section className="mt-14">
          <h2 className={h2}>{t('더 읽어 보기', 'Read next')}</h2>
          <div className="mt-4"><RowLinks slot="concern_next" rows={c.more.filter((m) => !(isEn && m.koOnly)).map((m) => ({ href: `${p}${m.path}`, title: x(m.title) }))} /></div>
          <h2 className={`${h2} mt-12`}>{t('다른 고민', 'Other problems')}</h2>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">{CONCERNS.filter((o) => o.slug !== c.slug).map((o) => <li key={o.slug}><Tile c={o} isEn={isEn} slot="concern_other" /></li>)}</ul>
        </section>
      </main>
      <ToolsFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org', '@type': 'Article', headline: x(c.seoTitle), description: x(c.seoDesc), inLanguage: isEn ? 'en' : 'ko',
        datePublished: c.updated, dateModified: c.updated, image: `https://kissinskin.net${c.img}`,
        author: { '@type': 'Person', name: 'koha', url: `https://kissinskin.net${p}/about/` },
        publisher: { '@type': 'Organization', name: 'kissinskin', logo: { '@type': 'ImageObject', url: 'https://kissinskin.net/logo.png' } },
        mainEntityOfPage: `https://kissinskin.net${p}/concerns/${c.slug}/`,
      }) }} />
    </div>
  )
}
