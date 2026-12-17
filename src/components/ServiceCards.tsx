// 서비스 카드 — 홈과 /tools/ 전체 보기가 같이 쓴다(2026-12-16).
// 크레딧 카드(사진 위 글자·어두운 판)와 무료 카드(밝은 판·사진 아래 글자)는 생김새부터 다르게 둔다.
import { LOOK_HERO } from '../lib/makeup/lookImages'
import { smImg } from '../lib/smImage'
import { trackEvent } from '../lib/analytics'
import { STUDIO, FREE, LEARN, serviceHref } from '../config/services'
import type { Service } from '../config/services'
import { PriceBadge } from './ui'

const go = (s: Service, from: string) => () =>
  trackEvent('select_promotion', { creative_slot: from === 'home' ? s.slot : `${from}_${s.group}`, promotion_id: from === 'home' ? s.promo ?? s.path : s.id })

const COLLAGE = ['autumn-berry', 'kpop-idol', 'spring-blush', 'maximalist-eye'] as const

function StudioCard({ s, isEn, from, big }: { s: Service; isEn: boolean; from: string; big?: boolean }) {
  const tryLabel = isEn ? s.enTry : s.koTry
  return (
    <a href={serviceHref(s, isEn)} onClick={go(s, from)} className={`group relative block h-full overflow-hidden rounded-card bg-navy-light ${big ? 'aspect-[4/3] md:aspect-auto' : 'aspect-[3/4]'}`}>
      {big ? (
        <span className="absolute inset-0 grid grid-cols-3 gap-px md:grid-cols-2 md:grid-rows-2">
          {COLLAGE.map((id, i) => (
            <img key={id} {...smImg(LOOK_HERO[id].after)} alt="" width={480} height={720} loading="lazy" decoding="async" className={`h-full min-h-0 w-full object-cover object-[50%_30%] ${i === 3 ? 'hidden md:block' : ''}`} />
          ))}
        </span>
      ) : (
        <img {...smImg(s.img)} alt="" width={480} height={640} loading="lazy" decoding="async" style={{ objectPosition: s.pos }} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      )}
      <span className={`absolute inset-x-0 bottom-0 ${big ? 'h-1/2' : 'h-2/3'} bg-gradient-to-t from-black/90 via-black/55 to-transparent`} aria-hidden="true" />
      <PriceBadge kind="credit" isEn={isEn} className="absolute left-2.5 top-2.5 md:left-3 md:top-3" />
      <span className={`absolute inset-x-0 bottom-0 flex flex-col items-start ${big ? 'p-4 md:p-6' : 'p-3 md:p-4'}`}>
        {tryLabel && <span className="mb-2 rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-ink">{tryLabel}</span>}
        <span className={`font-bold leading-tight tracking-[-0.02em] text-white break-keep ${big ? 'text-2xl md:text-[32px]' : 'text-base md:text-lg'}`}>{isEn ? s.en : s.ko}</span>
        <span className={`mt-1 leading-snug text-white/85 break-keep ${big ? 'text-sm md:text-base' : 'text-[13px]'}`}>{isEn ? s.enDesc : s.koDesc}</span>
      </span>
    </a>
  )
}

/** 크레딧 서비스 7개 — 첫 카드(AI 메이크업)만 크게. 5열 × 2줄이 꽉 찬다. */
export function StudioGrid({ isEn, from }: { isEn: boolean; from: string }) {
  return (
    <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4 lg:grid-cols-5">
      {STUDIO.map((s, i) => (
        <li key={s.id} className={i === 0 ? 'col-span-2 md:col-span-3 md:min-h-[320px] lg:col-span-2 lg:row-span-2' : ''}>
          <StudioCard s={s} isEn={isEn} from={from} big={i === 0} />
        </li>
      ))}
    </ul>
  )
}

/** 무료 카드 — 밝은 판. 문항 수·걸리는 시간을 앞세운다. */
export function FreeGrid({ isEn, from, skip = [] }: { isEn: boolean; from: string; skip?: string[] }) {
  const items = FREE.filter((s) => !skip.includes(s.id))
  return (
    <ul className={`grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:gap-4 ${items.length === 6 ? 'lg:grid-cols-6' : 'lg:grid-cols-4'}`}>
      {items.map((s, i) => (
        <li key={s.id} className="last:odd:col-span-2 sm:last:odd:col-span-1">
          <a href={serviceHref(s, isEn)} onClick={go(s, from)} className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition-colors hover:border-free-ink">
            <span className={`relative block overflow-hidden bg-accent-soft ${items.length % 2 && i === items.length - 1 ? 'aspect-[5/2] sm:aspect-[4/3]' : 'aspect-[4/3]'}`}>
              <img {...smImg(s.img)} alt="" width={400} height={300} loading="lazy" decoding="async" style={{ objectPosition: s.pos }} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
              <PriceBadge kind="free" isEn={isEn} className="absolute left-2.5 top-2.5" />
            </span>
            <span className="flex flex-1 flex-col p-3">
              <span className="text-[15px] font-bold leading-tight text-ink break-keep">{isEn ? s.en : s.ko}</span>
              <span className="mt-1 text-[13px] leading-snug text-muted break-keep">{isEn ? s.enDesc : s.koDesc}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/** 읽을거리 — 가격이 없는 콘텐츠라 배지 없이 줄로만. */
export function LearnList({ isEn, from }: { isEn: boolean; from: string }) {
  return (
    <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
      {LEARN.map((s) => (
        <li key={s.id}>
          <a href={serviceHref(s, isEn)} onClick={go(s, from)} className="flex min-h-16 items-center gap-4 border-b border-line py-3 text-ink hover:text-accent-ink">
            <img {...smImg(s.img)} alt="" width={56} height={56} loading="lazy" decoding="async" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold leading-tight break-keep">{isEn ? s.en : s.ko}</span>
              <span className="mt-1 block text-[13px] leading-snug text-muted break-keep">{isEn ? s.enDesc : s.koDesc}</span>
            </span>
            <span className="material-symbols-outlined text-xl text-muted" aria-hidden="true">chevron_right</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
