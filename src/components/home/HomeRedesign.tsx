// 홈 본문 — 2026-12-13 리디자인 (docs/redesign-benchmark.md)
// Glossier(여백·한 줄 카피·CTA 1개) + YouCam(비포/애프터 → 바로 다른 룩) + Glow Recipe(밝은 핑크 포인트).
// 순서(12/27): 히어로(사진 올리기) → 스티커 사진(무료) + AI 사진 놀이 → 무료 테스트 → AI 스튜디오(크레딧) → 오늘의 하트(기능별 전후) → 가격 → 배우기
//   뺀 것: 9룩 그리드·3단계·사진 처리 섹션(첫 화면과 반복) — 룩별 방법 링크는 배우기에, 사진 안내는 히어로에 한 줄로.
//   서비스 목록은 src/config/services.ts
//
// GA4 select_promotion — 기존 이름 유지:
//   home_hero_primary(⚠ 12/17부터 '메이크업 페이지로 이동'이 아니라 '사진 고르기' 클릭, promotion_id=gallery|camera)
//   home_hero_look · home_studio_makeup · home_hero_lucky/paint/hair · home_ideal_banner · home_plan · home_tile · home_look_grid(배우기의 룩 이름 링크)
//   새 이벤트 home_hero_upload = 사진을 실제로 고른 뒤 이동. 없어진 것: home_hero_free
// SSR 안전: 첫 렌더는 props·상수만 쓴다(로그인·날짜·window 없음) → React #418 없음.
import { useState } from 'react'
import { LOOK_HERO, lookThumb } from '../../lib/makeup/lookImages'
import { MAKEUP_STYLES } from '../../lib/makeup/styles'
import type { MakeupStyleId } from '../../lib/makeup/styles'
import { smImg } from '../../lib/smImage'
import { trackEvent } from '../../lib/analytics'
import { playStoreUrl, trackPlayClick } from '../../lib/playStore'
import { FREE_CREDIT_DAYS, FREE_SIGNUP_CREDITS, PACKS, perCredit, usd } from '../../config/pricing'
import { Button, Card, PriceBadge, Section, buttonClass } from '../ui'
import CompareSlider from '../ui/CompareSlider'
import RecentResults from './RecentResults'
import HomeHearts from './HomeHearts'
import { StudioGrid } from '../ServiceCards'
import { FREE, LEARN, serviceHref } from '../../config/services'
import type { Service } from '../../config/services'
import { pickImage } from '../../lib/nativePicker'
import { DropHint, PhotoDrop } from '../ui/PhotoDrop'
import { savePendingSelfie } from '../../lib/makeup/pendingSelfie'

const track = (slot: string, id?: string) => () => trackEvent('select_promotion', id ? { creative_slot: slot, promotion_id: id } : { creative_slot: slot })

/* ── 1. 히어로 비포/애프터 ─────────────────────────────────────────────── */

function HeroCompare({ id, isEn }: { id: MakeupStyleId; isEn: boolean }) {
  const look = MAKEUP_STYLES.find((s) => s.id === id)
  const name = look ? (isEn ? look.subEn : look.nameKo) : ''
  return (
    <CompareSlider
      priority
      isEn={isEn}
      className="aspect-square md:aspect-[4/5]"
      before={LOOK_HERO[id].before}
      after={LOOK_HERO[id].after}
      altBefore={isEn ? 'AI-generated model, before makeup' : 'AI 생성 모델, 메이크업 전'}
      altAfter={isEn ? `Same AI-generated model with the ${name} look` : `같은 AI 생성 모델에 ${name} 룩`}
    />
  )
}

// 전후 차이가 한눈에 보이는 순서(2026-12-17) — 은은한 룩이 먼저 나오면 "뭐가 달라졌지?"가 된다
const HERO_LOOKS: MakeupStyleId[] = ['smoky-berry', 'douyin', 'festival-glitter', 'kpop-idol', 'wedding-guest', 'date-soft']

/** 첫 화면에서 바로 사진 고르기 → /analysis/ 룩 선택 화면으로(사진은 이 탭에만 잠깐 보관). 생성은 거기서 한 번 더 확인한 뒤. */
function HeroUpload({ look, isEn }: { look: MakeupStyleId; isEn: boolean }) {
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle')
  const choose = (mode: 'gallery' | 'camera') => {
    trackEvent('select_promotion', { creative_slot: 'home_hero_primary', promotion_id: mode })
    pickImage(mode).then((f) => { if (f) void take(f) })
  }
  const take = async (f: File) => {
    setState('busy')
    if (!(await savePendingSelfie(f))) { setState('error'); return }
    trackEvent('home_hero_upload', { style: look })
    window.location.href = `/analysis/?pick=${look}`
  }
  return (
    <div className="mt-5 max-w-md rounded-card border border-dashed border-accent-ink/45 bg-accent-soft p-3 md:mt-8 md:p-5">
      <div className="flex gap-2">
        <Button size="lg" onClick={() => choose('gallery')} disabled={state === 'busy'} className="flex-1 !px-4">
          <span className="material-symbols-outlined text-xl" aria-hidden="true">add_a_photo</span>
          {state === 'busy' ? (isEn ? 'Opening…' : '여는 중…') : isEn ? 'Upload a selfie' : '셀카 올리기'}
        </Button>
        <Button variant="secondary" size="lg" onClick={() => choose('camera')} disabled={state === 'busy'} className="!px-5">
          {isEn ? 'Camera' : '촬영'}
        </Button>
      </div>
      <p className="mt-2.5 text-center text-sm font-semibold text-ink break-keep">
        {isEn ? '1 free preview, no sign-up' : '가입 없이 1장 미리보기'}
      </p>
      <DropHint isEn={isEn} className="mt-1 text-muted" />
      <PhotoDrop isEn={isEn} disabled={state === 'busy'} onFiles={([f]) => { trackEvent('select_promotion', { creative_slot: 'home_hero_primary', promotion_id: 'drop' }); void take(f) }} />
      {state === 'error' && (
        <p role="alert" className="mt-1 text-center text-sm text-accent-ink break-keep">
          {isEn ? 'We couldn’t open that photo. Please pick a JPG or PNG.' : '이 사진은 열 수 없어요. JPG나 PNG 사진으로 골라 주세요.'}
        </p>
      )}
    </div>
  )
}

function Hero({ isEn }: { isEn: boolean }) {
  const [look, setLook] = useState<MakeupStyleId>(HERO_LOOKS[0])
  return (
    <section aria-labelledby="home-hero" className="bg-white">
      {/* grid-cols-1 = minmax(0,1fr): 룩 버튼 줄이 칸을 밀어 영문 모바일에서 오른쪽이 잘리던 것 방지 */}
      <div className="rd-container grid grid-cols-1 items-center gap-4 pb-10 pt-5 md:grid-cols-2 md:gap-10 md:pb-20 md:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-16">
        <div className="min-w-0">
          <h1 id="home-hero" className={`rd-display text-balance text-ink ${isEn ? 'max-md:!text-[34px]' : ''}`}>
            {isEn ? 'Try K-beauty makeup on your own face' : <>바르기 전에,<br />내 얼굴로 먼저.</>}
          </h1>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted md:mt-6 md:text-lg break-keep">
            {isEn ? 'Nine AI makeup looks from one selfie.' : '셀카 한 장으로 해 보는 AI 메이크업 9가지'}
          </p>
          <HeroUpload look={look} isEn={isEn} />
        </div>
        <div className="min-w-0">
          <HeroCompare id={look} isEn={isEn} />
          {/* YouCam 패턴 — 결과 바로 아래 "다른 룩 해보기" */}
          <div className="mt-4">
            <p className="mb-2 text-sm font-semibold text-ink">{isEn ? 'Try another look' : '다른 룩 해보기'}</p>
            <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0" role="group" aria-label={isEn ? 'Choose a look' : '룩 고르기'}>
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
          <p className="mt-3 text-[13px] leading-relaxed text-muted break-keep">
            {isEn ? 'Your selfie is used only to create your result; kissinskin doesn’t keep it on our servers.' : '셀카는 결과를 만드는 데만 쓰고, 키스인스킨 서버에는 보관하지 않아요.'}{' '}
            <a href={isEn ? '/en/privacy/' : '/privacy/'} className="text-ink underline underline-offset-2">{isEn ? 'Photo & privacy' : '사진 처리 방식'}</a>
          </p>
        </div>
      </div>
    </section>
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
            {isEn ? `From 1 credit each. Sign up and get ${FREE_SIGNUP_CREDITS} credits free.` : `크레딧 1개부터 만들 수 있어요. 가입하면 ${FREE_SIGNUP_CREDITS}개를 무료로 드려요.`}
          </p>
        </div>
        <StudioGrid isEn={isEn} from="home" />
        <p className="mt-5 text-[13px] text-white/70">{isEn ? 'People in the photos are AI-generated.' : '사진 속 인물은 AI로 만든 모델이에요.'}</p>
      </div>
    </section>
  )
}

/* ── 안드로이드 앱 설치(12/25 운영자) — 앱 안에서는 숨긴다(.app-hide) ── */

function AppCard({ isEn }: { isEn: boolean }) {
  return (
    <section id="app" aria-labelledby="home-app" className="app-hide bg-white py-10 md:py-16">
      <div className="rd-container">
        <div className="flex flex-col gap-5 rounded-card bg-accent-soft p-5 md:flex-row md:items-center md:justify-between md:gap-8 md:p-8">
          <div className="flex min-w-0 items-center gap-4 md:gap-6">
            <img src="/icons/icon-192x192-v2.png" alt="" width={72} height={72} loading="lazy" decoding="async" className="h-16 w-16 shrink-0 rounded-2xl border border-line bg-white md:h-[72px] md:w-[72px]" />
            <div className="min-w-0">
              <h2 id="home-app" className="rd-h3 text-ink break-keep">{isEn ? 'Get the kissinskin app' : '키스인스킨 앱 설치하기'}</h2>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted break-keep">{isEn ? 'For Android. Log in with the same account and your credits come with you.' : '안드로이드 앱이에요. 같은 계정으로 로그인하면 크레딧이 그대로 이어져요.'}</p>
            </div>
          </div>
          <a href={playStoreUrl('home', isEn)} target="_blank" rel="noopener" onClick={() => trackPlayClick('home')} className={buttonClass('primary', 'lg', 'w-full shrink-0 md:w-auto')}>
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">android</span>
            {isEn ? 'Install from Google Play' : 'Google Play에서 설치'}
          </a>
        </div>
      </div>
    </section>
  )
}

/* ── 무료 테스트 — 첫 화면 바로 아래. 검색으로 가장 많이 들어오는 세 가지만 크게, 나머지는 글자 링크 ── */

/* ── 스티커 사진(무료) → AI 사진 놀이(크레딧) — 2026-12-27 ──
   무료로 끝까지 되는 것을 크게, 거기서 이어지는 유료 넷을 옆에 작게. 크레딧 수는 누르기 전에 보인다.
   근거: docs/BOOTH_PLACEMENT.md (Photoroom · Meitu · SNOW). GA4 select_promotion creative_slot=home_booth */

const PHOTO_PLAY = [
  { id: 'emotion', path: '/face-stickers/', ko: '내 얼굴 이모티콘 16개', en: '16 stickers of me', koDesc: '움직이는 GIF로도 저장', enDesc: 'Save as moving GIFs, too', img: '/caricature/ex/emo/golden-photo-2.webp', c: 2 },
  { id: 'caricature', path: '/caricature/', ko: '캐리커처', en: 'Caricature', koDesc: '유화 · 만화 · 선화', enDesc: 'Oil, cartoon or ink', img: '/caricature/ex/golden-toon-fun.webp', c: 1 },
  { id: 'cells', path: '/sticker-photo/makeup/', ko: '칸마다 다른 메이크업', en: 'A new look per photo', koDesc: '혼자서도, 친구 6명까지', enDesc: 'Solo or up to 6 friends', img: '/sticker-photo/ex/mk4.webp', c: 2 },
  { id: 'crew', path: '/sticker-photo/friends/', ko: '얼굴 사진으로 모이기', en: 'Group shot', koDesc: '멀리 있는 친구도 한 컷에', enDesc: 'From everyone’s selfies', img: '/sticker-photo/ex/crew4.webp', c: 2 },
]

function PhotoPlay({ isEn, prefix }: { isEn: boolean; prefix: string }) {
  return (
    <section id="photo" aria-labelledby="home-photo" className="scroll-mt-16 border-t border-line bg-white py-10 md:py-16">
      <div className="rd-container">
        <h2 id="home-photo" className="rd-h2 text-ink">{isEn ? 'Free photo booth' : '스티커 사진'}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-muted md:text-base break-keep">{isEn ? 'Shoot, swap the background, save. No sign‑up.' : '찍고, 배경 바꾸고, 저장까지. 가입 없이 돼요.'}</p>
        <div className="mt-5 grid gap-3 md:mt-8 md:grid-cols-2 md:gap-6 [&>*]:min-w-0">
          <a href={`${prefix}/sticker-photo/`} onClick={track('home_booth', 'booth')} className="group flex flex-col overflow-hidden rounded-card border border-line bg-white transition-colors hover:border-ink">
            <span className="relative block overflow-hidden md:flex-1">
              <img src="/sticker-photo/ex/hero.webp" width={1000} height={620} loading="lazy" decoding="async" alt={isEn ? 'Four AI-model photos with sky, red curtain, airplane and cherry blossom backgrounds' : '하늘색, 레드 커튼, 비행기, 벚꽃길로 배경을 바꾼 AI 모델 네 컷'} className="aspect-[100/62] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] md:h-full" />
              <PriceBadge kind="free" isEn={isEn} className="absolute left-2.5 top-2.5" />
            </span>
            <span className="flex items-center justify-between gap-3 p-4 md:p-5">
              <span className="min-w-0"><strong className="block text-lg font-bold leading-tight break-keep md:text-xl">{isEn ? 'Take a photo strip' : '스티커 사진 찍기'}</strong><span className="mt-1 block text-sm text-muted break-keep">{isEn ? '16 backgrounds, 1 to 8 people' : '배경 16가지, 1~8명'}</span></span>
              <span className="material-symbols-outlined shrink-0 text-2xl" aria-hidden="true">chevron_right</span>
            </span>
          </a>
          <div>
            <h3 className="mb-2.5 mt-3 text-base font-bold text-ink md:mt-0">{isEn ? 'Go further with AI' : 'AI로 더 해보기'}</h3>
            <ul className="grid gap-2.5 md:gap-3">
              {PHOTO_PLAY.map((s) => (
                <li key={s.id}>
                  <a href={`${prefix}${s.path}`} onClick={track('home_booth', s.id)} className="flex items-center gap-3 rounded-card border border-line p-2.5 pr-3 transition-colors hover:border-ink md:p-3">
                    <img src={s.img} alt="" width={64} height={96} loading="lazy" decoding="async" className="h-24 w-16 shrink-0 rounded-xl bg-accent-soft object-cover" />
                    <span className="min-w-0 flex-1"><strong className="block text-base font-bold leading-tight break-keep">{isEn ? s.en : s.ko}</strong><span className="mt-1 block text-[13px] leading-snug text-muted break-keep">{isEn ? s.enDesc : s.koDesc}</span></span>
                    <PriceBadge kind="credit" credits={s.c} isEn={isEn} className="shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-4 text-[13px] text-muted break-keep">{isEn ? 'People in the photos are AI-generated.' : '사진 속 인물은 AI로 만든 모델이에요.'}</p>
      </div>
    </section>
  )
}

const TOP_FREE = ['face-shape', 'personal-color', 'mbti']

function FreeTests({ isEn, prefix }: { isEn: boolean; prefix: string }) {
  const top = TOP_FREE.map((id) => FREE.find((s) => s.id === id)).filter((s) => s !== undefined)
  const rest = FREE.filter((s) => !TOP_FREE.includes(s.id) && s.id !== 'booth')
  const tap = (s: Service) => track(s.slot, s.promo ?? s.path)
  return (
    <section id="free" aria-labelledby="home-free" className="scroll-mt-16 bg-accent-soft py-10 md:py-16">
      <div className="rd-container">
        <div className="mb-5 flex items-end justify-between gap-3 md:mb-8">
          <div>
            <h2 id="home-free" className="rd-h2 text-ink">{isEn ? 'Free tests' : '무료 테스트'}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted md:text-base break-keep">{isEn ? 'No sign-up. Retake them as often as you like.' : '가입 없이, 몇 번이든 다시 할 수 있어요.'}</p>
          </div>
        </div>
        <ul className="grid grid-cols-3 gap-2 md:gap-4">
          {top.map((s) => (
            <li key={s.id}>
              <a href={serviceHref(s, isEn)} onClick={tap(s)} className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition-colors hover:border-free-ink">
                <span className="relative block aspect-square overflow-hidden md:aspect-[16/10]">
                  <img {...smImg(s.img)} alt="" width={400} height={400} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  <PriceBadge kind="free" isEn={isEn} className="absolute left-2 top-2" />
                </span>
                <span className="flex flex-1 flex-col p-2.5 md:p-4">
                  <span className="text-[15px] font-bold leading-tight text-ink break-keep md:text-lg">{isEn ? s.en : s.ko}</span>
                  <span className="mt-1 text-xs leading-snug text-muted break-keep md:text-sm">{isEn ? s.enDesc : s.koDesc}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <ul className="mt-3 flex flex-wrap gap-2 md:mt-5">
          {rest.map((s) => (
            <li key={s.id}><a href={serviceHref(s, isEn)} onClick={tap(s)} className={chipLink}>{isEn ? s.en : s.ko}</a></li>
          ))}
          <li><a href={`${prefix}/tools/#free`} className={`${chipLink} !border-transparent !bg-transparent underline underline-offset-4`}>{isEn ? 'See all' : '전체 보기'}</a></li>
        </ul>
      </div>
    </section>
  )
}

const chipLink = 'inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink transition-colors hover:border-ink'

/* ── 배우기 — 글자만 있던 것을 사진 카드로(12/17 운영자) + 9룩 방법 동그라미 ── */

function Learn({ isEn, prefix }: { isEn: boolean; prefix: string }) {
  return (
    <section id="learn" aria-labelledby="home-learn" className="scroll-mt-16 bg-white py-10 md:py-16">
      <div className="rd-container">
        <h2 id="home-learn" className="rd-h2 text-ink">{isEn ? 'Learn the look' : '메이크업 배우기'}</h2>
        <ul className="mt-5 grid grid-cols-3 gap-x-2 gap-y-4 md:mt-8 md:gap-6">
          {LEARN.map((s) => (
            <li key={s.id}>
              <a href={serviceHref(s, isEn)} onClick={track(s.slot, s.promo ?? s.path)} className="group block text-ink hover:text-accent-ink">
                <span className="block overflow-hidden rounded-card bg-accent-soft">
                  <img {...smImg(s.img)} alt="" width={240} height={240} loading="lazy" decoding="async" className="aspect-square w-full object-cover md:aspect-[4/3] transition-transform duration-500 group-hover:scale-[1.03]" />
                </span>
                <span className="mt-2 block text-sm font-bold leading-tight break-keep md:text-base">{isEn ? s.en : s.ko}</span>
                <span className="mt-1 block text-xs leading-snug text-muted break-keep md:text-[13px]">{isEn ? s.enDesc : s.koDesc}</span>
              </a>
            </li>
          ))}
        </ul>
        <h3 className="rd-h3 mt-8 text-ink md:mt-12">{isEn ? 'How to do each look' : '룩별 메이크업 방법'}</h3>
        <ul className="-mx-5 mt-3 flex gap-3 overflow-x-auto px-5 pb-1 md:mx-0 md:grid md:grid-cols-9 md:gap-4 md:overflow-visible md:px-0">
          {MAKEUP_STYLES.map((s) => (
            <li key={s.id} className="w-[76px] shrink-0 md:w-auto">
              <a href={`${prefix}/looks/${s.id}/`} onClick={track('home_look_grid', s.id)} className="block text-center text-ink hover:text-accent-ink">
                <img src={lookThumb(s.id)} alt="" width={192} height={192} loading="lazy" decoding="async" className="aspect-square w-full rounded-full bg-accent-soft object-cover" />
                <span className="mt-2 block text-xs font-semibold leading-tight break-keep md:text-[13px]">{isEn ? s.subEn.charAt(0) + s.subEn.slice(1).toLowerCase() : s.nameKo}</span>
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
      className="app-hide scroll-mt-16"
      titleId="home-paid"
      eyebrow={isEn ? 'Credits' : '크레딧'}
      title={isEn ? `First ${FREE_SIGNUP_CREDITS} looks free` : `처음 ${FREE_SIGNUP_CREDITS}장은 무료`}
      lead={isEn ? '1 look = 1 credit. One-time payments, no subscription. Paid credits never expire.' : '1룩 = 크레딧 1개. 구독 없이 한 번만 결제하고, 결제한 크레딧은 기한이 없어요.'}
    >
      <ul className="grid grid-cols-2 gap-x-2.5 gap-y-4 md:gap-4 lg:grid-cols-4">
        {plans.map((p) => (
          <li key={p.id} className="relative">
            {p.best && <span className="absolute -top-3 left-4 z-10 md:left-6 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-ink">{isEn ? 'Recommended' : '추천'}</span>}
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

export default function HomeRedesign({ isEn }: { isEn: boolean }) {
  const prefix = isEn ? '/en' : ''
  return (
    <>
      <Hero isEn={isEn} />
      <RecentResults isEn={isEn} />
      <PhotoPlay isEn={isEn} prefix={prefix} />
      <FreeTests isEn={isEn} prefix={prefix} />
      <Studio isEn={isEn} />
      <AppCard isEn={isEn} />
      <HomeHearts isEn={isEn} />
      <Pricing isEn={isEn} prefix={prefix} />
      <Learn isEn={isEn} prefix={prefix} />
    </>
  )
}
