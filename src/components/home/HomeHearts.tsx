// 홈 "오늘의 하트" — 2026-12-17 운영자: "콘텐츠마다 샘플로 올린 이미지를 더 다양하고, 더 직관적으로 효과를 볼 수 있게 자리를 만들어줘."
// 위: 기능을 고르면 같은 모델의 전/후를 끌어서 비교 + 아래 작은 사진으로 다른 결과 바꿔 보기.
// 아래: 갤러리 카드(최신순) + 직업 카드·이상형 시험 이미지 모아보기(HomeGalleryStrip). 화면 가까이 왔을 때만 불러온다.
// 사진은 전부 이미 있는 실제 생성 결과. 전 사진이 없는 직업 카드·이상형은 결과 카드만 보여 준다(가짜 비포 금지).
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { LOOK_HERO } from '../../lib/makeup/lookImages'
import { LUCKY_BEFORE_IMG, luckyLookImg } from '../../lib/fortune/looks'
import { smImg } from '../../lib/smImage'
import { trackEvent } from '../../lib/analytics'
import { STUDIO, serviceHref } from '../../config/services'
import { ButtonLink, PriceBadge, Section } from '../ui'
import CompareSlider from '../ui/CompareSlider'

const HeartCards = lazy(() => import('./HomeGalleryStrip'))

interface Sample { id: string; ko: string; en: string; after: string; before?: string; /** 그 결과로 바로 여는 주소(없으면 기능 첫 화면) */ q?: string }
interface Tab { id: string; pos?: string; items: Sample[] }

// 페인팅만 전후 얼굴 크기·높이가 달랐다 → 얼굴 기준점으로 맞춘 전용 사진(12/17). 헤어·럭키·메이크업은 원래 일치
const paint = (id: string, ko: string, en: string): Sample => ({ id, ko, en, before: '/paint/compare/before.webp?v=20261217b', after: `/paint/compare/${id}.webp?v=20261217b`, q: `?d=${id}` })
const hair = (id: string, ko: string, en: string): Sample => ({ id, ko, en, before: '/hair/model/front.webp', after: `/hair/jj/${id}-front.webp?v=20261111b`, q: `?c=${id}` })
const lucky = (id: Parameters<typeof luckyLookImg>[0], ko: string, en: string): Sample => ({ id, ko, en, before: LUCKY_BEFORE_IMG, after: luckyLookImg(id), q: `?look=${id}` })
const makeup = (id: keyof typeof LOOK_HERO, ko: string, en: string): Sample => ({ id, ko, en, ...LOOK_HERO[id], q: `?look=${id}` })
const job = (id: string, ko: string, en: string): Sample => ({ id, ko, en, after: `/job-card/ex/${id}.webp?v=20261204` })
const ideal = (id: string, ko: string, en: string): Sample => ({ id, ko, en, after: `/ideal-type/samples/ex-${id}.webp?v=20261126` })

// 변화가 가장 크게 보이는 순서. AI 메이크업은 히어로에 이미 크게 있어 뒤쪽.
const TABS: Tab[] = [
  { id: 'paint', pos: '50% 35%', items: [
    paint('cherry-blossom', '벚꽃', 'Cherry Blossom'), paint('starry-night', '별이 빛나는 밤', 'Starry Night'), paint('mermaid', '인어 비늘', 'Mermaid Scales'), paint('ice-princess', '아이스 프린세스', 'Ice Princess'),
    paint('golden-klimt', '클림트 금박', 'Golden Klimt'), paint('monarch', '제왕나비', 'Monarch Wings'), paint('xmas-emerald', '크리스마스 에메랄드', 'Christmas Emerald'), paint('rainbow', '레인보우', 'Rainbow'),
  ] },
  { id: 'hair', items: [
    hair('pink', '베이비 핑크', 'Baby Pink'), hair('copper', '코퍼 오렌지', 'Copper'), hair('blue-black', '블루 블랙', 'Blue Black'), hair('honey-blonde', '허니 블론드', 'Honey Blonde'),
    hair('lavender', '라벤더', 'Lavender'), hair('cherry-red', '체리 레드', 'Cherry Red'), hair('mint', '민트', 'Mint'), hair('milk-brown', '밀크 브라운', 'Milk Brown'),
  ] },
  { id: 'lucky', items: [
    lucky('love', '연애운', 'Love Luck'), lucky('wealth', '재물운', 'Wealth Luck'), lucky('travel', '해외·이동운', 'Travel Luck'), lucky('career', '직업·승진운', 'Career Luck'),
    lucky('popularity', '인복·인기운', 'People Luck'), lucky('exam', '합격·면접운', 'Exam Luck'), lucky('health', '건강운', 'Health Luck'), lucky('marriage', '결혼·인연운', 'Marriage Luck'),
  ] },
  { id: 'job', items: [
    job('astronaut-op', '우주비행사', 'Astronaut'), job('pilot-f', '파일럿', 'Pilot'), job('chef-op', '셰프', 'Chef'), job('archmage-black', '대마법사', 'Archmage'),
    job('kpop-performer-west', 'K-pop 퍼포머', 'K-pop Performer'), job('detective-sea', '탐정', 'Detective'), job('tarot-master-f', '타로 마스터', 'Tarot Master'), job('racer-op', '레이싱 드라이버', 'Racing Driver'),
    job('firefighter-op', '소방관', 'Firefighter'), job('white-hacker-f', '화이트 해커', 'White Hacker'), job('makeup-artist-f', '메이크업 아티스트', 'Makeup Artist'), job('surgeon-op', '외과의사', 'Surgeon'),
  ] },
  { id: 'ideal-photo', items: [
    ideal('f-golden-photobooth', '포토부스', 'Photo booth'), ideal('m-fox-hanbok', '한복 나들이', 'Hanbok date'), ideal('f-wolf-hongdae', '홍대 밤거리', 'Hongdae at night'), ideal('m-deer-winter', '겨울 데이트', 'Winter date'),
    ideal('f-blackcat-amusement', '놀이공원', 'Amusement park'), ideal('m-bunny-popup', '팝업 스토어', 'Pop-up store'),
  ] },
  { id: 'makeup', items: [
    makeup('kpop-idol', 'K-pop 아이돌 메이크업', 'K-pop Idol'), makeup('smoky-berry', '스모키 베리 글램', 'Smoky Berry Glam'), makeup('douyin', '도우인 메이크업', 'Douyin Makeup'), makeup('festival-glitter', '글리터 페스티벌', 'Festival Glitter'),
    makeup('date-soft', '소개팅 · 데이트', 'First Date'), makeup('wedding-guest', '하객 메이크업', 'Wedding Guest'), makeup('wedding-bride', '웨딩 신부', 'Wedding Bride'), makeup('id-photo', '증명사진 · 면접', 'ID Photo & Interview'),
  ] },
]

export default function HomeHearts({ isEn }: { isEn: boolean }) {
  const [tabId, setTabId] = useState(TABS[0].id)
  const [picked, setPicked] = useState<Record<string, string>>({})
  const [near, setNear] = useState(false)
  const cards = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = cards.current
    if (!el) return
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); io.disconnect() } }, { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const tab = TABS.find((t) => t.id === tabId) ?? TABS[0]
  const s = tab.items.find((x) => x.id === picked[tab.id]) ?? tab.items[0]
  const service = STUDIO.find((x) => x.id === tab.id) ?? STUDIO[0]
  const name = isEn ? s.en : s.ko
  const serviceName = isEn ? service.en : service.ko

  return (
    <Section
      id="hearts"
      tone="soft"
      className="scroll-mt-16"
      titleId="home-hearts"
      title={isEn ? 'Today’s hearts' : '오늘의 하트'}
      lead={isEn ? 'Pick a feature and see what it changes.' : '기능을 고르면 얼마나 달라지는지 바로 보여요.'}
    >
      <div role="group" aria-label={isEn ? 'Choose a feature' : '기능 고르기'} className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:mb-6 md:flex-wrap md:px-0">
        {TABS.map((t) => {
          const v = STUDIO.find((x) => x.id === t.id)
          const on = t.id === tab.id
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={on}
              onClick={() => { setTabId(t.id); trackEvent('select_promotion', { creative_slot: 'home_hearts_tab', promotion_id: t.id }) }}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors md:text-[15px] ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink'}`}
            >
              {v ? (isEn ? v.en : v.ko) : t.id}
            </button>
          )
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-10 lg:gap-14">
        {s.before ? (
          <CompareSlider
            key={tab.id}
            isEn={isEn}
            before={s.before}
            after={s.after}
            pos={tab.pos}
            className="aspect-square md:aspect-[4/5]"
            altBefore={isEn ? 'AI-generated model, before' : 'AI 생성 모델, 바꾸기 전'}
            altAfter={isEn ? `Same model after ${serviceName}: ${name}` : `같은 모델에 ${serviceName} ${name} 적용`}
          />
        ) : (
          <div className="relative aspect-square md:aspect-[4/5] overflow-hidden rounded-card bg-ink">
            <img src={s.after} alt={isEn ? `${serviceName} AI result: ${name}` : `${serviceName} AI 결과, ${name}`} width={600} height={900} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain" />
            <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-ink">{isEn ? 'AI-generated' : 'AI 생성'}</span>
          </div>
        )}

        <div className="flex min-w-0 flex-col">
          <div className="order-2 mt-4 md:order-1 md:mt-0">
            <PriceBadge kind="credit" isEn={isEn} />
            <h3 aria-live="polite" className="mt-2 text-2xl font-bold leading-tight tracking-[-0.03em] text-ink md:text-[32px] break-keep">{name}</h3>
            <p className="mt-1 text-[15px] text-muted md:text-base break-keep">{isEn ? service.enDesc : service.koDesc}</p>
          </div>
          <ul className="order-1 -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:order-2 md:mx-0 md:mt-6 md:grid md:grid-cols-4 md:gap-3 md:overflow-visible md:px-0">
            {tab.items.map((x) => {
              const on = x.id === s.id
              return (
                <li key={x.id} className="w-[76px] shrink-0 md:w-auto">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => { setPicked((p) => ({ ...p, [tab.id]: x.id })); trackEvent('select_promotion', { creative_slot: 'home_hearts_sample', promotion_id: `${tab.id}:${x.id}` }) }}
                    className="block w-full text-left"
                  >
                    <span className={`block overflow-hidden rounded-xl border-2 p-0.5 transition-colors ${on ? 'border-ink' : 'border-transparent hover:border-line'}`}>
                      <img {...smImg(x.after)} alt="" width={160} height={160} loading="lazy" decoding="async" style={{ objectPosition: tab.pos ?? '50% 28%' }} className="aspect-square w-full rounded-lg object-cover" />
                    </span>
                    <span className={`mt-1 block text-[12px] leading-tight break-keep md:text-[13px] ${on ? 'font-bold text-ink' : 'text-muted'}`}>{isEn ? x.en : x.ko}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          <ButtonLink
            href={serviceHref(service, isEn) + (s.q ?? '')}
            size="lg"
            onClick={() => trackEvent('select_promotion', { creative_slot: 'home_hearts_cta', promotion_id: `${tab.id}:${s.id}` })}
            className="order-3 mt-5 w-full md:mt-8 md:w-auto md:self-start"
          >
            {isEn ? 'Try it on my photo' : '내 사진으로 해보기'}
            <span className="material-symbols-outlined text-xl" aria-hidden="true">arrow_forward</span>
          </ButtonLink>
        </div>
      </div>

      {/* 자리 높이를 미리 잡아 아래가 밀리지 않게 */}
      <div ref={cards} className="mt-10 min-h-[472px] md:mt-14 md:min-h-[600px]">
        {near && <Suspense fallback={null}><HeartCards isEn={isEn} /></Suspense>}
      </div>
    </Section>
  )
}
