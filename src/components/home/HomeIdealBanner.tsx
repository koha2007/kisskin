// 홈 — NEW 띠: 컬러 픽 + AI 이상형 테스트 (2026-11-25 이상형 → 11/30 컬러 픽을 맨 위에)
// 벤치마크: 16Personalities(테스트 한 버튼) · Picsart("New" 표시) · NN/g·Baymard(캐러셀보다 정적 띠).
// 11/30 운영자: 컬러 픽을 이상형 위 맨 위에, 이상형은 높이를 줄여서.
//   무료·유료 두 칸 → 기능당 카드 한 장(Canva 왕관식 — 유료는 작은 표시만, 결제 권유는 무료 결과 직후.
//   RevenueCat: 페이월은 '가치를 느낀 뒤'). 이상형 유료 "이상형 옆에 선 나"는 테두리 버튼(11/30 운영자 '유료는?' → 링크보다 분명히).
// 11/30 운영자: 아이보리 바탕 없애고 흰색, 두 카드 모두 박스 라인만(남색 채움 X).
// 12/1 운영자: 이상형 카드에 무료·유료 버튼 다시(제목 밑 가운데).
// GA4: select_promotion creative_slot=home_ideal_banner, promotion_id=color_pick|free|paid
import { trackEvent } from '../../lib/analytics'
import { smImg } from '../../lib/smImage'
import { idealCardImage } from '../../lib/ideal-type/types'
import { CHIPS } from '../../lib/color-finder/colors'
import { JOB_EXAMPLES, jobExampleSrc } from '../../lib/job-card/examples'

// 11/30 운영자: 컬러 픽 칸(3열×4줄)과 칸수·간격 같게 — 무료 6장(위 2줄) + 유료 6장(아래 2줄)
const FREE = [
  { code: 'golden-retriever', g: 'm' }, { code: 'black-cat', g: 'f' }, { code: 'fox', g: 'm' },
  { code: 'bunny', g: 'f' }, { code: 'wolf', g: 'm' }, { code: 'deer', g: 'f' },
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

// 두 카드 같은 틀: 왼쪽 3열×4줄 칸(같은 칸 비율·간격) + 오른쪽 제목과 버튼만(11/30 운영자: 부제·설명 지우고 제목만,
// 11/30 운영자: 버튼 모두 삭제, 제목만 — 제목이 링크(컬러 픽은 카드 전체, 이상형은 제목=무료 테스트·사진 칸=무료/유료)).
const card = 'grid grid-cols-[42%_minmax(0,1fr)] items-center gap-3 rounded-2xl border-[1.5px] border-navy/15 bg-white p-3 md:grid-cols-[240px_minmax(0,1fr)] md:gap-6 md:p-4'
const grid = 'relative grid grid-cols-3 gap-1 md:gap-1.5'
const cell = 'aspect-square rounded md:rounded-md'
const title = 'text-[18px] font-extrabold leading-tight tracking-[-0.03em] md:text-[26px]'
const tag = 'absolute left-0.5 top-0.5 rounded-full bg-white/95 px-1.5 py-px text-[9px] font-extrabold text-navy md:left-1 md:top-1 md:text-[10px]'

export default function HomeIdealBanner({ isEn }: { isEn: boolean }) {
  const idealHref = isEn ? '/en/tools/ideal-type/' : '/tools/ideal-type/'
  const pickHref = isEn ? '/en/color-finder/' : '/color-finder/'
  const jobHref = isEn ? '/en/tools/job-card/' : '/tools/job-card/'
  const go = (id: 'job_card' | 'color_pick' | 'free' | 'paid') => () => trackEvent('select_promotion', { creative_slot: 'home_ideal_banner', promotion_id: id })
  return (
    <section aria-labelledby="home-ideal" className="border-b border-navy/10 bg-white">
      <div className="mx-auto max-w-[1120px] px-5 py-4 text-navy md:px-4 md:py-7">
        <h2 id="home-ideal" className="flex items-center gap-2 text-[19px] font-extrabold leading-tight tracking-[-0.04em] md:text-[28px]">
          <span className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tracking-[0.12em] text-white" style={{ background: '#d6247f' }}>NEW</span>
          {isEn ? 'Just launched' : '새로 나왔어요'}
        </h2>
        <div className="mt-3 grid gap-2.5 md:grid-cols-2 md:gap-5">
          {/* 12/4 직업 카드 — 맨 앞, PC 에선 두 칸 폭. 예시 12장(실제 생성 결과) */}
          <a href={jobHref} onClick={go('job_card')} className={`${card} md:col-span-2 md:grid-cols-[492px_minmax(0,1fr)]`}>
            <span className={`${grid} md:grid-cols-6`} aria-hidden="true">
              {JOB_EXAMPLES.map((x) => (
                <span key={x.file} className={`relative block overflow-hidden ${cell}`}>
                  <img {...smImg(jobExampleSrc(x.file))} alt="" width={80} height={80} loading="lazy" decoding="async" className="h-full w-full object-cover object-[50%_25%]" />
                </span>
              ))}
              <span className="pointer-events-none absolute bottom-0.5 right-0.5 rounded bg-black/60 px-1 py-px text-[8.5px] font-bold text-white md:bottom-1 md:right-1 md:text-[9.5px]">{isEn ? 'AI-generated' : 'AI 생성 예시'}</span>
            </span>
            <span className="flex min-w-0 flex-col items-center justify-center gap-2.5 self-stretch py-0.5 text-center md:gap-3">
              <strong className={`${title} break-keep`}>{isEn ? 'What job suits me?' : '나에게 맞는 직업은?'}</strong>
              <span className="text-[12px] leading-snug text-slate-600 break-keep md:text-[15px]">{isEn ? 'Selfie + MBTI → job cards with your face' : '셀카 + MBTI → 내 얼굴 직업 카드'}</span>
              <span className="w-full max-w-[240px] rounded-xl bg-navy px-3 py-2.5 text-[13px] font-extrabold text-white md:py-3 md:text-[15px]">{isEn ? 'Start free' : '무료로 시작'}</span>
            </span>
          </a>

          {/* ① 컬러 픽 */}
          <a href={pickHref} onClick={go('color_pick')} className={card}>
            <span className={grid} aria-hidden="true">
              {PICK_CHIPS.flat().map((c) => (
                <span key={c.id} className={cell} style={{ background: c.hex, boxShadow: 'inset 0 -4px 6px -4px rgba(0,0,0,.25)' }} />
              ))}
            </span>
            <span className="flex min-w-0 flex-col gap-3 self-stretch py-0.5">
              <strong className={`${title} underline-offset-4 hover:underline`}>{isEn ? 'Color Pick' : '컬러 픽'}</strong>
            </span>
          </a>

          {/* ② AI 이상형 테스트 — 위 2줄 무료 일러스트 6 · 아래 2줄 유료 데이트 사진 6 */}
          <div className={card}>
            <span className={grid}>
              {[...FREE.map((p) => ({ src: idealCardImage(p.code, p.g), paid: false })), ...[...IDEAL_EXAMPLES.m, ...IDEAL_EXAMPLES.f].map((src) => ({ src, paid: true }))].map((x, i) => (
                <a key={x.src} href={x.paid ? `${idealHref}photo/` : idealHref} onClick={go(x.paid ? 'paid' : 'free')} tabIndex={-1} aria-hidden="true" className={`relative block overflow-hidden ${cell}`}>
                  <img {...smImg(x.src)} alt="" width={80} height={80} loading="lazy" decoding="async" className="h-full w-full object-cover object-top" />
                  {(i === 0 || i === 6) && <span className={tag}>{x.paid ? (isEn ? 'PAID' : '유료') : (isEn ? 'FREE' : '무료')}</span>}
                </a>
              ))}
              <span className="pointer-events-none absolute bottom-0.5 right-0.5 rounded bg-black/60 px-1 py-px text-[8.5px] font-bold text-white md:bottom-1 md:right-1 md:text-[9.5px]">{isEn ? 'AI-generated' : 'AI 생성 예시'}</span>
            </span>
            {/* 12/1 운영자: 무료·유료 버튼을 제목 밑 가운데에 잘 보이게 */}
            <span className="flex min-w-0 flex-col items-center justify-center gap-2.5 self-stretch py-0.5 text-center md:gap-3">
              <a href={idealHref} onClick={go('free')} className={`${title} underline-offset-4 hover:underline break-keep`}>{isEn ? 'AI Ideal Type Test' : 'AI 이상형 테스트'}</a>
              <span className="flex w-full max-w-[240px] flex-col gap-1.5 md:gap-2">
                <a href={idealHref} onClick={go('free')} className="rounded-xl bg-navy px-3 py-2.5 text-[13px] font-extrabold text-white md:py-3 md:text-[15px]">{isEn ? 'Free test' : '무료 테스트'}</a>
                <a href={`${idealHref}photo/`} onClick={go('paid')} className="rounded-xl border-[1.5px] border-navy bg-white px-3 py-2 text-[13px] font-extrabold text-navy md:py-2.5 md:text-[15px]">{isEn ? 'Paid · Me with my type' : '유료 · 이상형 옆에 선 나'}</a>
              </span>
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
