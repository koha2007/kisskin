// 홈 — NEW 띠: 컬러 픽 + AI 이상형 테스트 (2026-11-25 이상형 → 11/30 컬러 픽을 맨 위에)
// 벤치마크: 16Personalities(테스트 한 버튼) · Picsart("New" 표시) · NN/g·Baymard(캐러셀보다 정적 띠).
// 11/30 운영자: 컬러 픽을 이상형 위 맨 위에, 이상형은 높이를 줄여서.
//   무료·유료 두 칸 → 기능당 카드 한 장(Canva 왕관식 — 유료는 작은 표시만, 결제 권유는 무료 결과 직후.
//   RevenueCat: 페이월은 '가치를 느낀 뒤'). 이상형 유료 "이상형 옆에 선 나"는 작은 링크로 남긴다.
// GA4: select_promotion creative_slot=home_ideal_banner, promotion_id=color_pick|free|paid
import { trackEvent } from '../../lib/analytics'
import { smImg } from '../../lib/smImage'
import { idealImage } from '../../lib/ideal-type/types'
import { CHIPS } from '../../lib/color-finder/colors'

const FREE = [
  { code: 'golden-retriever', g: 'm' },
  { code: 'black-cat', g: 'f' },
  { code: 'bunny', g: 'f' },
] as const
// 11/26 예시 9장 교체: 남자 사용자(운영자 사진) 3 · 여자 사용자(예시 모델) 3 · 이상형 단독 스튜디오 3 — 데이트 6장은 배경 모두 다름
const ex = (f: string) => `/ideal-type/samples/ex-${f}.webp?v=20261126`
export const IDEAL_EXAMPLES = {
  m: ['m-bunny-popup', 'm-fox-hanbok', 'm-deer-winter'].map(ex),
  f: ['f-golden-photobooth', 'f-wolf-hongdae', 'f-blackcat-amusement'].map(ex),
  solo: ['s-fox-m', 's-deer-f', 's-teddy-m'].map(ex),
}
export const IDEAL_PAID_SAMPLES = [IDEAL_EXAMPLES.m[0], IDEAL_EXAMPLES.f[0], IDEAL_EXAMPLES.m[1]]

// 컬러 픽 미리보기 — 실제 색상표의 칩(레드·코랄·핑크·로즈 × 3단계)
const PICK_FAMILIES = ['red', 'coral', 'pink', 'rose']
const PICK_CHIPS = PICK_FAMILIES.map((f) => CHIPS.filter((c) => c.family === f && c.step >= 1 && c.step <= 3))

function Stack({ srcs, ratio }: { srcs: readonly string[]; ratio: string }) {
  return (
    <span className="relative flex items-center justify-center" aria-hidden="true">
      {srcs.map((src, i) => (
        <img key={src} {...smImg(src)} alt="" width={120} height={150} decoding="async"
          className={`${ratio} w-[36%] max-w-[96px] rounded-lg border-2 border-white object-cover shadow-md ${i ? '-ml-[10%]' : ''}`}
          style={{ transform: `rotate(${(i - 1) * 6}deg)`, zIndex: i === 1 ? 2 : 1 }} />
      ))}
    </span>
  )
}

const card = 'grid grid-cols-[38%_minmax(0,1fr)] items-center gap-3 rounded-2xl p-3 md:grid-cols-[220px_minmax(0,1fr)] md:gap-6 md:p-4'
const badge = 'rounded-full px-2 py-0.5 text-[10.5px] font-extrabold'
const sub = 'text-[12px] leading-snug md:text-[15px] break-keep'
const cta = 'mt-1 flex min-h-[38px] w-fit items-center rounded-full px-4 text-[13px] font-extrabold'

export default function HomeIdealBanner({ isEn }: { isEn: boolean }) {
  const idealHref = isEn ? '/en/tools/ideal-type/' : '/tools/ideal-type/'
  const pickHref = isEn ? '/en/color-finder/' : '/color-finder/'
  const go = (id: 'color_pick' | 'free' | 'paid') => () => trackEvent('select_promotion', { creative_slot: 'home_ideal_banner', promotion_id: id })
  return (
    <section aria-labelledby="home-ideal" className="border-b border-navy/10" style={{ background: '#f6eedc' }}>
      <div className="mx-auto max-w-[1120px] px-5 py-4 text-navy md:px-4 md:py-7">
        <h2 id="home-ideal" className="flex items-center gap-2 text-[19px] font-extrabold leading-tight tracking-[-0.04em] md:text-[28px]">
          <span className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tracking-[0.12em] text-white" style={{ background: '#d6247f' }}>NEW</span>
          {isEn ? 'Just launched' : '새로 나왔어요'}
        </h2>
        <div className="mt-3 grid gap-2.5 md:grid-cols-2 md:gap-5">
          {/* ① 컬러 픽 */}
          <a href={pickHref} onClick={go('color_pick')} className={`${card} text-white`} style={{ background: '#070953' }}>
            <span className="grid grid-cols-3 gap-1 rounded-xl bg-white p-1.5 md:gap-1.5 md:p-2" aria-hidden="true">
              {PICK_CHIPS.flat().map((c) => (
                <span key={c.id} className="aspect-[3/2] rounded md:aspect-[4/3] md:rounded-md" style={{ background: c.hex, boxShadow: 'inset 0 -4px 6px -4px rgba(0,0,0,.25)' }} />
              ))}
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="flex flex-wrap items-center gap-1">
                <span className={`${badge} text-navy`} style={{ background: '#ef4da0' }}>{isEn ? 'FREE' : '무료'}</span>
                <span className="text-[10.5px] font-bold text-white/70">{isEn ? '+ AI finish 1 credit' : '+ AI 완성본 크레딧 1'}</span>
              </span>
              <strong className="text-[17px] leading-tight md:text-[24px]">{isEn ? 'Color Pick' : '컬러 픽'}</strong>
              <span className={`${sub} text-white/80`}>{isEn ? 'Pick one colour → a lip, cheek & eye set, tried on your face' : '색 하나 고르면 입술·볼·눈 한 세트 · 내 얼굴에 발라 보기'}</span>
              <span className={`${cta} text-navy`} style={{ background: '#ef4da0' }}>{isEn ? 'Pick a colour →' : '색 고르기 →'}</span>
            </span>
          </a>

          {/* ② AI 이상형 테스트 — 카드 한 장 + 유료는 작은 링크 */}
          <div className={`${card} bg-white/70`}>
            <a href={idealHref} onClick={go('free')} aria-hidden="true" tabIndex={-1} className="py-1">
              <Stack srcs={FREE.map((p) => idealImage(p.code, p.g))} ratio="aspect-[8/9]" />
            </a>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="flex flex-wrap items-center gap-1">
                <span className={`${badge} border border-navy`}>{isEn ? 'FREE' : '무료'}</span>
                <span className="text-[10.5px] font-bold text-slate-500">{isEn ? '+ photo with them 1 credit' : '+ 함께 찍은 사진 크레딧 1'}</span>
              </span>
              <a href={idealHref} onClick={go('free')} className="text-[17px] font-extrabold leading-tight md:text-[24px]">{isEn ? 'AI Ideal Type Test' : 'AI 이상형 테스트'}</a>
              <span className={sub}>{isEn ? '10 questions · their face & style as an art poster' : '10문항 · 얼굴·패션을 포스터로 · 가입 없이'}</span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <a href={idealHref} onClick={go('free')} className={`${cta} bg-navy text-white`}>{isEn ? 'Start free →' : '무료로 시작 →'}</a>
                <a href={`${idealHref}photo/`} onClick={go('paid')} className="mt-1 text-[12px] font-bold underline underline-offset-4">{isEn ? 'Me + my ideal type' : '이상형 옆에 선 나'}</a>
              </span>
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
