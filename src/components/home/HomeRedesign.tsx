// 홈 본문 — 2026-12-13 리디자인 (docs/redesign-benchmark.md)
// Glossier(여백·한 줄 카피·CTA 1개) + YouCam(비포/애프터 → 바로 다른 룩) + Glow Recipe(밝은 핑크 포인트).
// 순서: 히어로 → 3단계 → 9룩 그리드 → 더 해보기 → 퍼스널컬러·무료 도구 → 가격 → 사진 처리
//
// GA4 select_promotion — 기존 이름 유지(측정 연속):
//   home_hero_primary(히어로 CTA) · home_hero_lucky / home_hero_paint / home_hero_hair(더 해보기)
//   home_ideal_banner(promotion_id=job_card|color_pick|free) · home_plan(promotion_id=free|starter|collection|plus) · home_tile(도구 경로)
//   새로 생긴 것: home_look_grid(promotion_id=룩 id) · home_hero_look(히어로 룩 바꾸기)
// SSR 안전: 첫 렌더는 props·상수만 쓴다(로그인·날짜·window 없음) → React #418 없음.
import { useCallback, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { LOOK_HERO } from '../../lib/makeup/lookImages'
import { MAKEUP_STYLES } from '../../lib/makeup/styles'
import type { MakeupStyleId } from '../../lib/makeup/styles'
import { smImg } from '../../lib/smImage'
import { luckyLookImg } from '../../lib/fortune/looks'
import { TOOL_CARD_IMAGES } from '../../lib/toolCardImages'
import { idealImage } from '../../lib/ideal-type/types'
import { trackEvent } from '../../lib/analytics'
import { FREE_CREDIT_DAYS, FREE_SIGNUP_CREDITS, PACKS, perCredit, usd } from '../../config/pricing'
import { ButtonLink, Card, Eyebrow, Section, buttonClass } from '../ui'

const track = (slot: string, id?: string) => () => trackEvent('select_promotion', id ? { creative_slot: slot, promotion_id: id } : { creative_slot: slot })

/* ── 1. 히어로 비포/애프터 ─────────────────────────────────────────────── */

function HeroCompare({ id, isEn }: { id: MakeupStyleId; isEn: boolean }) {
  const [pos, setPos] = useState(50)
  const wrap = useRef<HTMLDivElement>(null)
  const drag = useRef(false)
  const look = MAKEUP_STYLES.find((s) => s.id === id)
  const name = look ? (isEn ? look.subEn : look.nameKo) : ''

  const fromX = useCallback((x: number) => {
    const r = wrap.current?.getBoundingClientRect()
    if (!r) return
    setPos(Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100)))
  }, [])
  // 마우스·펜은 아무 데나 눌러 끌고, 터치는 손잡이에서만(이미지 위에서는 세로 스크롤이 되게)
  const down = (e: ReactPointerEvent) => {
    if (e.pointerType === 'touch') return
    drag.current = true
    fromX(e.clientX)
  }
  const handleDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    e.stopPropagation()
    drag.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    fromX(e.clientX)
  }
  const move = (e: ReactPointerEvent) => { if (drag.current) fromX(e.clientX) }
  const up = () => { drag.current = false }
  const key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 20 : 5
    if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - step))
    else if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + step))
    else if (e.key === 'Home') setPos(0)
    else if (e.key === 'End') setPos(100)
    else return
    e.preventDefault()
  }

  return (
    <div
      ref={wrap}
      className="relative aspect-[4/5] w-full select-none overflow-hidden rounded-card bg-accent-soft touch-pan-y md:aspect-[3/4]"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerLeave={up}
      onPointerCancel={up}
    >
      <img
        src={LOOK_HERO[id].before}
        alt={isEn ? 'AI-generated model, before makeup' : 'AI 생성 모델, 메이크업 전'}
        width={600}
        height={900}
        decoding="async"
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover object-[50%_30%]"
      />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
        <img
          src={LOOK_HERO[id].after}
          alt={isEn ? `Same AI-generated model with the ${name} look` : `같은 AI 생성 모델에 ${name} 룩`}
          width={600}
          height={900}
          fetchPriority="high"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover object-[50%_30%]"
        />
      </div>
      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-ink">BEFORE</span>
      <span className="absolute right-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-white">AFTER</span>
      <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-ink">{isEn ? 'AI-generated model' : 'AI 생성 모델'}</span>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white" style={{ left: `${pos}%` }}>
        <span
          role="slider"
          tabIndex={0}
          aria-label={isEn ? 'Drag to compare before and after' : '끌어서 메이크업 전후 비교'}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          aria-valuetext={isEn ? `${Math.round(100 - pos)}% makeup shown` : `메이크업 ${Math.round(100 - pos)}% 보임`}
          onKeyDown={key}
          onPointerDown={handleDown}
          className="pointer-events-auto absolute left-1/2 top-[82%] flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full bg-white text-ink shadow-lg touch-none"
        >
          <span className="material-symbols-outlined text-xl" aria-hidden="true">code</span>
        </span>
      </div>
    </div>
  )
}

const HERO_LOOKS: MakeupStyleId[] = ['autumn-berry', 'spring-blush', 'winter-frost', 'blood-lip', 'kpop-idol']

function Hero({ isEn, prefix }: { isEn: boolean; prefix: string }) {
  const [look, setLook] = useState<MakeupStyleId>('autumn-berry')
  return (
    <section aria-labelledby="home-hero" className="bg-white">
      <div className="rd-container grid items-center gap-8 pb-16 pt-8 md:grid-cols-[minmax(0,1fr)_minmax(0,520px)] md:gap-16 md:pb-24 md:pt-16">
        <div className="md:order-1">
          <Eyebrow>{isEn ? 'AI makeup try-on' : 'AI 메이크업 미리보기'}</Eyebrow>
          <h1 id="home-hero" className="rd-display text-balance text-ink">
            {isEn ? 'Try K-beauty makeup on your own face' : <>바르기 전에,<br />내 얼굴로 먼저.</>}
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-muted md:mt-6 md:text-lg break-keep">
            {isEn
              ? 'Upload one selfie and see nine K-beauty looks on your own face in about 2–3 minutes.'
              : '셀카 한 장이면 2~3분 안에 K-뷰티 메이크업 9가지를 내 얼굴로 볼 수 있어요.'}
          </p>
          <div className="mt-8 flex flex-col items-start gap-3">
            <ButtonLink href={`${prefix}/makeup/`} size="lg" onClick={track('home_hero_primary')}>
              {isEn ? 'Start free' : '무료로 시작하기'}
              <span className="material-symbols-outlined text-xl" aria-hidden="true">arrow_forward</span>
            </ButtonLink>
            <p className="text-sm text-muted break-keep">
              {isEn ? `${FREE_SIGNUP_CREDITS} free looks when you sign up · no card needed` : `가입하면 ${FREE_SIGNUP_CREDITS}장 무료 · 카드 필요 없어요`}
            </p>
          </div>
        </div>
        <div className="md:order-2">
          <HeroCompare id={look} isEn={isEn} />
          {/* YouCam 패턴 — 결과 바로 아래 "다른 룩 해보기" */}
          <div className="mt-4">
            <p className="mb-2 text-sm font-semibold text-ink">{isEn ? 'Try another look' : '다른 룩 해보기'}</p>
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={isEn ? 'Choose a look' : '룩 고르기'}>
              {HERO_LOOKS.map((id) => {
                const s = MAKEUP_STYLES.find((x) => x.id === id)
                const on = id === look
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => { setLook(id); trackEvent('select_promotion', { creative_slot: 'home_hero_look', promotion_id: id }) }}
                    className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-[13px] font-medium transition-colors ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink'}`}
                  >
                    <img {...smImg(LOOK_HERO[id].after)} alt="" width={32} height={32} loading="lazy" decoding="async" className="h-8 w-8 rounded-full object-cover object-[50%_28%]" />
                    {s ? (isEn ? s.subEn.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : s.nameKo) : id}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── 2. 3단계 ───────────────────────────────────────────────────────── */

function Steps({ isEn }: { isEn: boolean }) {
  const steps = isEn
    ? [
        { icon: 'add_a_photo', t: 'Upload a selfie', d: 'One front-facing photo. Picking one from your album works too.' },
        { icon: 'auto_awesome', t: 'Pick a look', d: 'Choose from nine looks and AI puts it on your face in about 2–3 minutes.' },
        { icon: 'ios_share', t: 'Save & share', d: 'Keep the ones you like, then see the how-to and products for that look.' },
      ]
    : [
        { icon: 'add_a_photo', t: '셀카 올리기', d: '정면 셀카 한 장이면 돼요. 앨범에서 골라도 괜찮아요.' },
        { icon: 'auto_awesome', t: '룩 고르기', d: '9가지 중에서 고르면 2~3분 안에 AI가 내 얼굴에 입혀요.' },
        { icon: 'ios_share', t: '저장·공유', d: '마음에 드는 룩은 저장하고, 그 룩의 방법과 제품까지 이어서 봐요.' },
      ]
  return (
    <Section tone="soft" titleId="home-steps" eyebrow={isEn ? 'How it works' : '사용 방법'} title={isEn ? 'Three steps, about 3 minutes' : '세 단계, 3분이면 충분해요'}>
      <ol className="grid gap-4 md:grid-cols-3 md:gap-6">
        {steps.map((s, i) => (
          <li key={s.t}>
            <Card className="h-full p-5 md:p-8">
              <div className="mb-3 flex items-center justify-between md:mb-6">
                <span className="font-heading text-3xl font-medium md:text-4xl text-accent-ink lining-nums" aria-hidden="true">0{i + 1}</span>
                <span className="material-symbols-outlined text-[28px] text-ink" aria-hidden="true">{s.icon}</span>
              </div>
              <h3 className="rd-h3 text-ink">{s.t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted break-keep">{s.d}</p>
            </Card>
          </li>
        ))}
      </ol>
    </Section>
  )
}

/* ── 3. 9룩 그리드 (Fenty 식 나열 · 호버 시 민낯) ─────────────────────── */

function LookGrid({ isEn, prefix }: { isEn: boolean; prefix: string }) {
  return (
    <Section
      titleId="home-looks"
      eyebrow={isEn ? '9 looks' : '9가지 룩'}
      title={isEn ? 'One selfie, nine of you' : '셀카 한 장, 아홉 명의 나'}
      lead={isEn
        ? <>The same AI-generated model in nine looks.<span className="hidden md:inline"> Hover to see her bare face.</span></>
        : <>같은 AI 생성 모델 한 명에게 9가지 룩을 입혔어요.<span className="hidden md:inline"> 마우스를 올리면 메이크업 전 얼굴이 보여요.</span></>}
      aside={<ButtonLink href={`${prefix}/looks/`} variant="ghost" className="self-start md:self-end">{isEn ? 'How to do each look' : '룩별 메이크업 방법'} →</ButtonLink>}
    >
      <ul className="grid grid-cols-3 gap-2 md:max-w-[960px] md:gap-5">
        {MAKEUP_STYLES.map((s) => (
          <li key={s.id}>
            <a href={`${prefix}/looks/${s.id}/`} onClick={track('home_look_grid', s.id)} className="group block">
              <span className="relative block aspect-[3/4] overflow-hidden rounded-card bg-accent-soft">
                <img {...smImg(LOOK_HERO[s.id].after)} alt={isEn ? `${s.subEn} look, AI-generated model` : `${s.nameKo} 룩, AI 생성 모델`} width={480} height={720} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[50%_30%] transition-opacity duration-300 group-hover:opacity-0 group-focus-visible:opacity-0" />
                <img {...smImg(LOOK_HERO[s.id].before)} alt="" width={480} height={720} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[50%_30%] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" />
              </span>
              <span className="mt-2 block text-[13px] font-semibold leading-tight text-ink md:mt-3 md:text-base break-keep">{isEn ? s.subEn.charAt(0) + s.subEn.slice(1).toLowerCase() : s.nameKo}</span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  )
}

/* ── 4. 더 해보기 ───────────────────────────────────────────────────── */

function More({ isEn, prefix }: { isEn: boolean; prefix: string }) {
  const items = [
    { t: isEn ? 'Lucky Makeup' : '럭키 메이크업', d: isEn ? 'Makeup to call in luck' : '운을 부르는 메이크업', img: luckyLookImg('wealth'), href: `${prefix}/lucky-makeup/`, on: track('home_hero_lucky') },
    { t: isEn ? 'Face Painting' : '페이스 페인팅', d: isEn ? 'Pearls, gems & art' : '진주 스티커부터 명화까지', img: '/paint/samples/cherry-blossom.webp?v=20261111c', href: `${prefix}/face-paint/`, on: track('home_hero_paint') },
    { t: isEn ? 'Hair Color' : '헤어 컬러', d: isEn ? '16 shades before you dye' : '염색 전에 16가지 색', img: '/hair/jj/pink-front.webp?v=20261111b', href: `${prefix}/hair-color/`, on: track('home_hero_hair') },
    { t: isEn ? 'Find Your Job' : '나에게 맞는 직업은?', d: isEn ? 'Selfie + MBTI job card' : '셀카 + MBTI 직업 카드', img: '/job-card/ex/astronaut-op.webp', href: `${prefix}/tools/job-card/`, on: track('home_ideal_banner', 'job_card') },
    { t: isEn ? 'AI Ideal Type' : 'AI 이상형', d: isEn ? '10 questions, free' : '10문항 무료 테스트', img: idealImage('golden-retriever', 'f'), href: `${prefix}/tools/ideal-type/`, on: track('home_ideal_banner', 'free') },
  ]
  return (
    <Section titleId="home-more" eyebrow={isEn ? 'More to try' : '더 해보기'} title={isEn ? 'Beyond makeup' : '메이크업 말고도'}>
      <ul className="-mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-5 md:gap-5 md:overflow-visible md:px-0">
        {items.map((it) => (
          <li key={it.href} className="w-[42%] shrink-0 snap-start md:w-auto">
            <a href={it.href} onClick={it.on} className="group block">
              <span className="block aspect-square overflow-hidden rounded-card bg-accent-soft">
                <img {...smImg(it.img)} alt="" width={400} height={400} loading="lazy" decoding="async" className="h-full w-full object-cover object-[50%_25%] transition-transform duration-500 group-hover:scale-[1.03]" />
              </span>
              <span className="mt-3 block text-[15px] font-semibold leading-tight text-ink break-keep">{it.t}</span>
              <span className="mt-1 block text-[13px] leading-snug text-muted break-keep">{it.d}</span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  )
}

/* ── 5. 퍼스널컬러 + 무료 도구 ─────────────────────────────────────────── */

interface Tile { ko: string; en: string; img: string; path: string }
const FREE_TOOLS: Tile[] = [
  { ko: '얼굴형', en: 'Face Shape', img: TOOL_CARD_IMAGES.faceShape, path: '/tools/face-shape/' },
  { ko: '메이크업 MBTI', en: 'Makeup MBTI', img: TOOL_CARD_IMAGES.mbti, path: '/tools/makeup-mbti/' },
  { ko: '향수 찾기', en: 'Perfume Finder', img: TOOL_CARD_IMAGES.perfume, path: '/tools/perfume-type/' },
  { ko: '오늘의 운세', en: 'Today’s Fortune', img: luckyLookImg('travel'), path: '/tools/today-fortune/' },
  { ko: '색으로 찾기', en: 'Color Finder', img: '/looks/charts/spring-blush.webp', path: '/color-finder/' },
  { ko: '룩 따라 하기', en: 'Look How-Tos', img: '/looks/charts/autumn-berry.webp', path: '/looks/' },
  { ko: '메이크업 클래스', en: 'Makeup Class', img: '/looks/charts/winter-frost.webp', path: '/class/' },
  { ko: 'K-뷰티 뉴스', en: 'K-Beauty News', img: '/news/cooling-blush-2026-cheek-trend.webp', path: '/news/' },
]
const SEASONS = [
  { ko: '봄 웜', en: 'Spring', c: ['#f6b38f', '#f28a6b', '#f9d27a'] },
  { ko: '여름 쿨', en: 'Summer', c: ['#c7cfe8', '#e6a4bd', '#a9c6d9'] },
  { ko: '가을 웜', en: 'Autumn', c: ['#b5683f', '#8c5a2b', '#c99a4b'] },
  { ko: '겨울 쿨', en: 'Winter', c: ['#2c2d6b', '#b0174f', '#e8e8f0'] },
]

function Free({ isEn, prefix }: { isEn: boolean; prefix: string }) {
  return (
    <section id="free" aria-labelledby="home-free" className="rd-section scroll-mt-16 bg-white">
      <div className="rd-container">
        {/* ILIA 셰이드 파인더 패턴 — 단계형 퀴즈 진입 카드 */}
        <Card soft className="grid items-center gap-8 overflow-hidden p-6 md:grid-cols-2 md:gap-12 md:p-12">
          <div>
            <Eyebrow>{isEn ? 'Free · no sign-up' : '무료 · 가입 없이'}</Eyebrow>
            <h2 id="home-free" className="rd-h2 text-ink">{isEn ? 'Find your personal color' : '내 퍼스널컬러 찾기'}</h2>
            <p className="mt-4 text-base leading-relaxed text-muted break-keep">
              {isEn ? 'Answer 6 quick questions, one at a time, and get your season with colors that suit you.' : '6문항에 하나씩 답하면 내 계절과 어울리는 색을 알려 드려요.'}
            </p>
            <ol className="mt-6 flex items-center gap-2" aria-label={isEn ? '6 steps' : '6단계'}>
              {Array.from({ length: 6 }, (_, i) => (
                <li key={i} className={`h-1.5 flex-1 rounded-full ${i === 0 ? 'bg-accent' : 'bg-white'}`} />
              ))}
            </ol>
            <ButtonLink href={`${prefix}/tools/personal-color/`} onClick={track('home_tile', '/tools/personal-color/')} className="mt-8">
              {isEn ? 'Start the quiz' : '진단 시작하기'}
            </ButtonLink>
          </div>
          <ul className="grid grid-cols-2 gap-3" aria-hidden="true">
            {SEASONS.map((s) => (
              <li key={s.en} className="rounded-card bg-white p-4">
                <span className="flex gap-1.5">
                  {s.c.map((c) => <span key={c} className="h-9 w-9 rounded-full" style={{ background: c }} />)}
                </span>
                <span className="mt-3 block text-sm font-semibold text-ink">{isEn ? s.en : s.ko}</span>
              </li>
            ))}
          </ul>
        </Card>

        <h3 className="rd-h3 mt-14 text-ink md:mt-20">{isEn ? 'More free tools' : '무료 도구 더 보기'}</h3>
        <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-1 md:grid-cols-4 md:gap-x-8">
          {FREE_TOOLS.map((it) => (
            <li key={it.path}>
              <a href={`${prefix}${it.path}`} onClick={track('home_tile', it.path)} className="flex min-h-14 items-center gap-3 border-b border-line py-2.5 text-ink hover:text-accent-ink">
                <img {...smImg(it.img)} alt="" width={44} height={44} loading="lazy" decoding="async" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
                <span className="text-[15px] font-medium leading-tight break-keep">{isEn ? it.en : it.ko}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ── 6. 가격 ────────────────────────────────────────────────────────── */

function Pricing({ isEn, prefix }: { isEn: boolean; prefix: string }) {
  const plans = [
    { id: 'free', name: isEn ? 'Free' : '무료', price: isEn ? 'Free' : '무료', credits: FREE_SIGNUP_CREDITS, note: isEn ? `${FREE_CREDIT_DAYS} days · any feature · no card` : `${FREE_CREDIT_DAYS}일 · 모든 기능 · 카드 없음`, href: '/auth/?next=%2Fanalysis%2F', cta: isEn ? 'Sign up free' : '무료로 가입', best: false },
    { id: 'starter', name: 'Starter', price: usd(PACKS.starter.usd), credits: PACKS.starter.credits, note: isEn ? `about ${perCredit(PACKS.starter)} a look` : `장당 약 ${perCredit(PACKS.starter)}`, href: `${prefix}/makeup/#price`, cta: isEn ? 'Get 5 credits' : '5개 충전', best: false },
    { id: 'collection', name: isEn ? 'All 9 looks' : '9룩 컬렉션', price: usd(PACKS.collection.usd), credits: PACKS.collection.credits, note: isEn ? 'One selfie → 9 looks + 1 grid image' : '같은 셀카로 9장 + 모아보기 1장', href: '/analysis/?collection=new', cta: isEn ? 'Get all 9' : '9룩 한 번에', best: true },
    { id: 'plus', name: 'Plus', price: usd(PACKS.plus.usd), credits: PACKS.plus.credits, note: isEn ? `about ${perCredit(PACKS.plus)} a look` : `장당 약 ${perCredit(PACKS.plus)}`, href: `${prefix}/makeup/#price`, cta: isEn ? 'Get 15 credits' : '15개 충전', best: false },
  ]
  return (
    <Section
      id="paid"
      tone="soft"
      className="scroll-mt-16"
      titleId="home-paid"
      eyebrow={isEn ? 'Credits' : '크레딧'}
      title={isEn ? `First ${FREE_SIGNUP_CREDITS} looks free` : `처음 ${FREE_SIGNUP_CREDITS}장은 무료`}
      lead={isEn ? '1 look = 1 credit. One-time payments, no subscription. Paid credits never expire.' : '1룩 = 크레딧 1개. 구독 없이 한 번만 결제하고, 결제한 크레딧은 기한이 없어요.'}
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((p) => (
          <li key={p.id} className="relative">
            {p.best && <span className="absolute -top-3 left-6 z-10 rounded-full bg-accent-ink px-3 py-1 text-xs font-semibold text-white">{isEn ? 'Recommended' : '추천'}</span>}
            <Card className={`flex h-full flex-col p-6 ${p.best ? 'border-2 !border-ink' : ''}`}>
              <h3 className="text-sm font-semibold text-muted">{p.name}</h3>
              <p className="mt-3 font-heading text-[40px] font-medium leading-none text-ink lining-nums">{p.price}</p>
              <p className="mt-3 text-[15px] font-semibold text-ink">{isEn ? `${p.credits} credits` : `크레딧 ${p.credits}개`}</p>
              <p className="mt-1 text-sm text-muted break-keep">{p.note}</p>
              <a href={p.href} onClick={track('home_plan', p.id)} className={buttonClass(p.best ? 'primary' : 'secondary', 'md', 'mt-6 w-full')}>{p.cta}</a>
            </Card>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-[13px] text-muted break-keep">{isEn ? 'Prices in USD. Tax may be added at checkout.' : '가격은 달러 기준이에요. 결제창에서 세금이 더해질 수 있어요.'}</p>
    </Section>
  )
}

/* ── 7. 사진 처리 — 코드로 확인한 사실만(2026-12-13, docs/redesign-benchmark.md §3) ─── */

function PhotoCare({ isEn }: { isEn: boolean }) {
  const pts = isEn
    ? [
        { icon: 'photo_camera', t: 'Your selfie', d: 'Used only to create your result. kissinskin does not keep it on our servers.' },
        { icon: 'bookmark', t: 'Your results', d: 'Saved to your account only when you tap save or share, and deleted with your account.' },
        { icon: 'verified', t: 'Labelled as AI', d: 'Result screens and saved cards carry an AI-generated label.' },
      ]
    : [
        { icon: 'photo_camera', t: '셀카', d: '결과를 만드는 데만 쓰고, 키스인스킨 서버에는 보관하지 않아요.' },
        { icon: 'bookmark', t: '결과 이미지', d: '저장이나 공유를 누를 때만 내 계정에 남고, 탈퇴하면 함께 지워져요.' },
        { icon: 'verified', t: 'AI 표시', d: '결과 화면과 저장 카드에는 AI 생성 표시가 붙어요.' },
      ]
  return (
    <Section titleId="home-photo" eyebrow={isEn ? 'Privacy' : '개인정보'} title={isEn ? 'How we handle your photo' : '사진은 이렇게 다뤄요'}>
      <ul className="grid gap-8 md:grid-cols-3 md:gap-10">
        {pts.map((p) => (
          <li key={p.t} className="border-t border-ink pt-5">
            <span className="material-symbols-outlined text-[26px] text-ink" aria-hidden="true">{p.icon}</span>
            <h3 className="rd-h3 mt-3 text-ink">{p.t}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted break-keep">{p.d}</p>
          </li>
        ))}
      </ul>
      <a href={isEn ? '/en/privacy/' : '/privacy/'} className={buttonClass('ghost', 'md', 'mt-8')}>{isEn ? 'Read the privacy policy' : '개인정보처리방침 보기'} →</a>
    </Section>
  )
}

export default function HomeRedesign({ isEn }: { isEn: boolean }) {
  const prefix = isEn ? '/en' : ''
  return (
    <>
      <Hero isEn={isEn} prefix={prefix} />
      <Steps isEn={isEn} />
      <LookGrid isEn={isEn} prefix={prefix} />
      <More isEn={isEn} prefix={prefix} />
      <Free isEn={isEn} prefix={prefix} />
      <Pricing isEn={isEn} prefix={prefix} />
      <PhotoCare isEn={isEn} />
    </>
  )
}
