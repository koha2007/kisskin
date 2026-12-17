// 홈 본문 — 2026-12-13 리디자인 (docs/redesign-benchmark.md)
// Glossier(여백·한 줄 카피·CTA 1개) + YouCam(비포/애프터 → 바로 다른 룩) + Glow Recipe(밝은 핑크 포인트).
// 순서(12/16): 히어로 → AI 스튜디오(크레딧) → 오늘의 하트(기능별 전후, 12/17) → 무료 테스트 → 9룩 → 3단계 → 가격 → 배우기 → 사진 처리
//   무료/크레딧을 어두운 판·밝은 판으로 갈라 첫 스크롤에서 보이게 한다. 서비스 목록은 src/config/services.ts
//
// GA4 select_promotion — 기존 이름 유지(측정 연속):
//   home_hero_primary(히어로 CTA) · home_hero_lucky / home_hero_paint / home_hero_hair(더 해보기)
//   home_ideal_banner(promotion_id=job_card|color_pick|free) · home_plan(promotion_id=free|starter|collection|plus) · home_tile(도구 경로)
//   새로 생긴 것: home_look_grid(promotion_id=룩 id) · home_hero_look(히어로 룩 바꾸기)
// SSR 안전: 첫 렌더는 props·상수만 쓴다(로그인·날짜·window 없음) → React #418 없음.
import { useState } from 'react'
import { LOOK_HERO } from '../../lib/makeup/lookImages'
import { MAKEUP_STYLES } from '../../lib/makeup/styles'
import type { MakeupStyleId } from '../../lib/makeup/styles'
import { smImg } from '../../lib/smImage'
import { trackEvent } from '../../lib/analytics'
import { FREE_CREDIT_DAYS, FREE_SIGNUP_CREDITS, PACKS, perCredit, usd } from '../../config/pricing'
import { ButtonLink, Card, Eyebrow, PriceBadge, Section, buttonClass } from '../ui'
import CompareSlider from '../ui/CompareSlider'
import HomeHearts from './HomeHearts'
import { FreeGrid, LearnList, StudioGrid } from '../ServiceCards'

const track = (slot: string, id?: string) => () => trackEvent('select_promotion', id ? { creative_slot: slot, promotion_id: id } : { creative_slot: slot })

/* ── 1. 히어로 비포/애프터 ─────────────────────────────────────────────── */

function HeroCompare({ id, isEn }: { id: MakeupStyleId; isEn: boolean }) {
  const look = MAKEUP_STYLES.find((s) => s.id === id)
  const name = look ? (isEn ? look.subEn : look.nameKo) : ''
  return (
    <CompareSlider
      priority
      isEn={isEn}
      before={LOOK_HERO[id].before}
      after={LOOK_HERO[id].after}
      altBefore={isEn ? 'AI-generated model, before makeup' : 'AI 생성 모델, 메이크업 전'}
      altAfter={isEn ? `Same AI-generated model with the ${name} look` : `같은 AI 생성 모델에 ${name} 룩`}
    />
  )
}

const HERO_LOOKS: MakeupStyleId[] = ['autumn-berry', 'spring-blush', 'winter-frost', 'blood-lip', 'kpop-idol']

function Hero({ isEn, prefix }: { isEn: boolean; prefix: string }) {
  const [look, setLook] = useState<MakeupStyleId>('autumn-berry')
  return (
    <section aria-labelledby="home-hero" className="bg-white">
      <div className="rd-container grid items-center gap-8 pb-12 pt-8 md:grid-cols-2 md:gap-10 md:pb-20 md:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-16">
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
            <div className="flex flex-wrap gap-2">
            <ButtonLink href={`${prefix}/makeup/`} size="lg" onClick={track('home_hero_primary')}>
              {isEn ? 'Try AI makeup' : 'AI 메이크업 하기'}
              <span className="material-symbols-outlined text-xl" aria-hidden="true">arrow_forward</span>
            </ButtonLink>
            <ButtonLink href="#free" variant="secondary" size="lg" onClick={track('home_hero_free')}>
              {isEn ? 'Free tests' : '무료 테스트'}
            </ButtonLink>
            </div>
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
      <ol className="grid gap-2.5 md:grid-cols-3 md:gap-6">
        {steps.map((s, i) => (
          <li key={s.t}>
            <Card className="flex h-full items-start gap-4 p-4 md:block md:p-8">
              <div className="flex items-center justify-between md:mb-6">
                <span className="font-heading text-3xl font-medium md:text-4xl text-accent-ink lining-nums" aria-hidden="true">0{i + 1}</span>
                <span className="material-symbols-outlined !hidden text-[28px] text-ink md:!inline-block" aria-hidden="true">{s.icon}</span>
              </div>
              <div>
                <h3 className="rd-h3 text-ink">{s.t}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-muted break-keep md:mt-2">{s.d}</p>
              </div>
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
      <ul className="grid grid-cols-3 gap-2 md:grid-cols-5 md:gap-4">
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
        {/* 10번째 칸 — 5열 두 줄을 채우고, 모바일에선 전체 너비 버튼 */}
        <li className="col-span-3 mt-2 md:col-span-1 md:mt-0">
          <a href={`${prefix}/makeup/`} onClick={track('home_look_grid', 'cta')} className="flex min-h-14 w-full items-center justify-between gap-2 rounded-full bg-ink px-6 py-3 text-base font-bold text-white transition-colors hover:bg-accent-ink md:aspect-[3/4] md:flex-col md:items-start md:rounded-card md:p-5 md:text-2xl md:leading-tight break-keep">
            {isEn ? 'See them on my face' : '내 얼굴로 해보기'}
            <span className="material-symbols-outlined text-2xl" aria-hidden="true">arrow_forward</span>
          </a>
        </li>
      </ul>
    </Section>
  )
}

/* ── AI 스튜디오(크레딧) — 어두운 판 ───────────────────────────────────── */

function Studio({ isEn }: { isEn: boolean }) {
  return (
    <section id="studio" aria-labelledby="home-studio" className="scroll-mt-16 bg-ink py-12 text-white md:py-20">
      <div className="rd-container">
        <div className="mb-6 md:mb-10">
          <h2 id="home-studio" className="rd-h2">{isEn ? 'AI Studio' : 'AI 스튜디오'}</h2>
          <p className="mt-3 text-base leading-relaxed text-white/80 break-keep">
            {isEn ? `1 credit makes 1 result. Sign up and get ${FREE_SIGNUP_CREDITS} credits free.` : `크레딧 1개로 결과 1장. 가입하면 ${FREE_SIGNUP_CREDITS}개를 무료로 드려요.`}
          </p>
        </div>
        <StudioGrid isEn={isEn} from="home" />
        <p className="mt-5 text-[13px] text-white/70">{isEn ? 'People in the photos are AI-generated.' : '사진 속 인물은 AI로 만든 모델이에요.'}</p>
      </div>
    </section>
  )
}

/* ── 무료 테스트 — 밝은 판 ─────────────────────────────────────────────── */

const SEASONS = [
  { en: 'Spring', ko: '봄 웜', c: ['#f6b38f', '#f28a6b', '#f9d27a'] },
  { en: 'Summer', ko: '여름 쿨', c: ['#c7cfe8', '#e6a4bd', '#a9c6d9'] },
  { en: 'Autumn', ko: '가을 웜', c: ['#b5683f', '#8c5a2b', '#c99a4b'] },
  { en: 'Winter', ko: '겨울 쿨', c: ['#2c2d6b', '#b0174f', '#e8e8f0'] },
]

function Free({ isEn, prefix }: { isEn: boolean; prefix: string }) {
  return (
    <section id="free" aria-labelledby="home-free" className="scroll-mt-16 bg-white py-12 md:py-20">
      <div className="rd-container">
        <div className="mb-6 md:mb-10">
          <h2 id="home-free" className="rd-h2 text-ink">{isEn ? 'Free tests' : '무료 테스트'}</h2>
          <p className="mt-3 text-base leading-relaxed text-muted break-keep">{isEn ? 'No sign-up. Retake them as often as you like.' : '가입 없이, 몇 번이든 다시 할 수 있어요.'}</p>
        </div>
        {/* ILIA 셰이드 파인더 패턴 — 단계형 퀴즈 진입 카드 */}
        <Card soft className="mb-2.5 grid items-center gap-6 p-5 md:mb-4 md:grid-cols-2 md:gap-12 md:p-10">
          <div>
            <PriceBadge kind="free" isEn={isEn} className="mb-3" />
            <h3 className="text-2xl font-bold leading-tight tracking-[-0.03em] text-ink md:text-[32px]">{isEn ? 'Find your personal color' : '내 퍼스널컬러 찾기'}</h3>
            <p className="mt-2 text-base leading-relaxed text-muted break-keep">{isEn ? 'Six questions, about a minute, and you get the colors that suit you.' : '6문항, 1분이면 나에게 어울리는 색을 알 수 있어요.'}</p>
            <ButtonLink href={`${prefix}/tools/personal-color/`} onClick={track('home_tile', '/tools/personal-color/')} className="mt-5">{isEn ? 'Start the quiz' : '진단 시작하기'}</ButtonLink>
          </div>
          <ul className="grid grid-cols-4 gap-2 md:grid-cols-2 md:gap-3" aria-hidden="true">
            {SEASONS.map((s) => (
              <li key={s.en} className="rounded-xl bg-white p-2 md:rounded-card md:p-4">
                <span className="flex -space-x-2 md:gap-1.5 md:space-x-0">{s.c.map((c) => <span key={c} className="h-7 w-7 rounded-full ring-2 ring-white md:h-9 md:w-9" style={{ background: c }} />)}</span>
                <span className="mt-2 block text-[13px] font-semibold text-ink md:mt-3 md:text-sm">{isEn ? s.en : s.ko}</span>
              </li>
            ))}
          </ul>
        </Card>
        <FreeGrid isEn={isEn} from="home" skip={['personal-color']} />
      </div>
    </section>
  )
}

function Learn({ isEn }: { isEn: boolean }) {
  return (
    <Section id="learn" titleId="home-learn" title={isEn ? 'Learn the look' : '메이크업 배우기'}>
      <LearnList isEn={isEn} from="home" />
    </Section>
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
      <ul className="grid grid-cols-2 gap-x-2.5 gap-y-4 md:gap-4 lg:grid-cols-4">
        {plans.map((p) => (
          <li key={p.id} className="relative">
            {p.best && <span className="absolute -top-3 left-4 z-10 md:left-6 rounded-full bg-accent-ink px-3 py-1 text-xs font-semibold text-white">{isEn ? 'Recommended' : '추천'}</span>}
            <Card className={`flex h-full flex-col p-4 md:p-6 ${p.best ? 'border-2 !border-ink' : ''}`}>
              <h3 className="text-sm font-semibold text-muted">{p.name}</h3>
              <p className="mt-2 font-heading text-[32px] md:mt-3 md:text-[40px] font-medium leading-none text-ink lining-nums">{p.price}</p>
              <p className="mt-3 text-[15px] font-semibold text-ink">{isEn ? `${p.credits} credits` : `크레딧 ${p.credits}개`}</p>
              <p className="mb-5 mt-1 text-[13px] leading-snug text-muted break-keep md:text-sm">{p.note}</p>
              <a href={p.href} onClick={track('home_plan', p.id)} className={buttonClass(p.best ? 'primary' : 'secondary', 'md', 'mt-auto w-full !px-2')}>{p.cta}</a>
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
      <ul className="grid gap-5 md:grid-cols-3 md:gap-10">
        {pts.map((p) => (
          <li key={p.t} className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 border-t border-line pt-5 md:block md:border-ink">
            <span className="material-symbols-outlined text-[26px] text-ink" aria-hidden="true">{p.icon}</span>
            <h3 className="rd-h3 text-ink md:mt-3">{p.t}</h3>
            <p className="col-start-2 mt-1 text-[15px] md:mt-2 leading-relaxed text-muted break-keep">{p.d}</p>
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
      <Studio isEn={isEn} />
      <HomeHearts isEn={isEn} />
      <Free isEn={isEn} prefix={prefix} />
      <LookGrid isEn={isEn} prefix={prefix} />
      <Steps isEn={isEn} />
      <Pricing isEn={isEn} prefix={prefix} />
      <Learn isEn={isEn} />
      <PhotoCare isEn={isEn} />
    </>
  )
}
