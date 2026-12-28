// 푸터 링크 묶음 (2026-11-30) — 홈 푸터·ToolsFooter 가 함께 쓴다(예전엔 두 곳에 15줄씩 따로 있어 드리프트).
// 운영자 11/30: "서비스 목록이 너무 길게 펼쳐진 느낌" → 한 줄 15개를 뜻이 같은 묶음 3개 + 고객 지원으로.
// 근거: Baymard(푸터 링크는 의미별 묶음 + 분명한 제목), NN/g 요약(모바일은 링크 묶음만 접고, 약관·개인정보·문의는 접지 않는다),
//       PC 는 3~4열.
// ⚠ 접힘은 <details> — 링크가 DOM 에 그대로 있어 크롤러가 읽는다({open && …} 금지 규칙 준수).
//   PC(열)와 모바일(접힘)을 따로 그린다: <details> 를 PC 에서 강제로 펼치는 CSS 가 아직 브라우저마다 달라서.
import PlayStoreLink from './PlayStoreLink'

type L = { href: string; ko: string; en: string }

const en = (p: string, isEn: boolean) => (isEn ? `/en${p}` : p)

function groups(isEn: boolean): { ko: string; en: string; links: L[] }[] {
  const e = (p: string) => en(p, isEn)
  return [
    {
      ko: '메이크업 해 보기', en: 'Try makeup',
      links: [
        { href: e('/makeup-finder/'), ko: '내 얼굴 메이크업 찾기', en: 'Find My Makeup' },
        { href: e('/makeup/'), ko: 'AI 메이크업', en: 'AI Makeup' },
        { href: e('/lucky-makeup/'), ko: '럭키 메이크업', en: 'Lucky Makeup' },
        { href: e('/color-finder/'), ko: '컬러 픽', en: 'Color Pick' },
        { href: e('/face-paint/'), ko: '페이스 페인팅', en: 'Face Painting' },
        { href: e('/hair-color/'), ko: '헤어 컬러', en: 'Hair Color' },
        { href: e('/sticker-photo/'), ko: '스티커 사진', en: 'Photo Booth' },
        { href: e('/face-stickers/'), ko: '내 얼굴 이모티콘', en: 'Face Stickers' },
        { href: e('/caricature/'), ko: '캐리커처', en: 'Caricature' },
      ],
    },
    {
      ko: '무료 테스트', en: 'Free tests',
      links: [
        { href: e('/tools/personal-color/'), ko: '퍼스널 컬러', en: 'Personal Color' },
        { href: e('/tools/face-shape/'), ko: '얼굴형 진단', en: 'Face Shape' },
        { href: e('/tools/makeup-mbti/'), ko: '메이크업 MBTI', en: 'Makeup MBTI' },
        { href: e('/tools/job-card/'), ko: '나에게 맞는 직업은?', en: 'What Job Suits Me?' },
        { href: e('/tools/ideal-type/'), ko: 'AI 이상형 테스트', en: 'Ideal Type Test' },
        { href: e('/tools/'), ko: '전체 보기 →', en: 'See all →' },
      ],
    },
    {
      ko: '배우기', en: 'Learn',
      links: [
        { href: e('/looks/'), ko: '메이크업 방법', en: 'Makeup How-To' },
        { href: e('/class/'), ko: '메이크업 클래스', en: 'Makeup Class' },
        { href: e('/concerns/'), ko: '고민별 추천', en: 'By Concern' },
        { href: e('/products/'), ko: '제품 소개', en: 'Product Notes' },
        { href: e('/reviews/'), ko: '제품 비교', en: 'Product Comparisons' },
        { href: e('/guides/'), ko: '메이크업 가이드', en: 'Makeup Guides' },
        { href: e('/about-makeup-ai/'), ko: 'K-뷰티 가이드', en: 'K-Beauty Guide' },
      ],
    },
  ]
}

function support(isEn: boolean): L[] {
  const e = (p: string) => en(p, isEn)
  return [
    { href: e('/about/'), ko: '소개 · 운영자', en: 'About · Operator' },
    { href: e('/terms/'), ko: '이용약관', en: 'Terms' },
    { href: e('/privacy/'), ko: '개인정보처리방침', en: 'Privacy · Cookies' },
    { href: e('/refund/'), ko: '환불정책', en: 'Refunds' },
    { href: e('/account-deletion/'), ko: '계정 삭제', en: 'Delete Account' },
    { href: e('/contact/'), ko: '문의하기', en: 'Contact' },
  ]
}

const H = 'font-bold text-sm tracking-wider text-slate-100'
const A = 'hover:text-primary transition-colors'

/** 브랜드 칸(children) + 링크 묶음. md 이상 = 5열(브랜드 + 4묶음), 모바일 = 접는 묶음 3개 + 고객 지원은 펼친 한 줄. */
export default function FooterLinks({ isEn, brand }: { isEn: boolean; brand: React.ReactNode }) {
  const G = groups(isEn)
  const S = support(isEn)
  const label = (x: { ko: string; en: string }) => (isEn ? x.en : x.ko)
  return (
    <div className="mb-10">
      {/* PC */}
      <div className="hidden md:grid md:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))] md:gap-8">
        <div className="flex flex-col gap-4">{brand}<PlayStoreLink isEn={isEn} where="footer" tone="dark" /></div>
        {[...G, { ko: '고객 지원', en: 'Support', links: S }].map((g) => (
          <nav key={g.ko} aria-label={label(g)} className="flex flex-col gap-3">
            <h3 className={H}>{label(g)}</h3>
            <ul className="flex flex-col gap-2 text-slate-300 text-sm">
              {g.links.map((l) => <li key={l.href}><a href={l.href} className={A}>{label(l)}</a></li>)}
            </ul>
          </nav>
        ))}
      </div>

      {/* 모바일 */}
      <div className="md:hidden">
        <div className="flex flex-col gap-3 mb-6">{brand}<PlayStoreLink isEn={isEn} where="footer" tone="dark" /></div>
        <div className="border-t border-navy-mid">
          {G.map((g) => (
            <details key={g.ko} className="group border-b border-navy-mid">
              <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between text-sm font-bold text-slate-100 [&::-webkit-details-marker]:hidden">
                {label(g)}
                <span className="material-symbols-outlined text-[20px] text-slate-300 transition-transform group-open:rotate-180" aria-hidden="true">expand_more</span>
              </summary>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1 pb-4 text-sm text-slate-300">
                {g.links.map((l) => <li key={l.href}><a href={l.href} className={`flex min-h-[40px] items-center ${A}`}>{label(l)}</a></li>)}
              </ul>
            </details>
          ))}
        </div>
        <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-slate-300" aria-label={isEn ? 'Support' : '고객 지원'}>
          {S.map((l) => <li key={l.href}><a href={l.href} className={A}>{label(l)}</a></li>)}
        </ul>
      </div>
    </div>
  )
}
