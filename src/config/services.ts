// 서비스 목록 단일 소스 — 2026-12-16. 홈 · 상단 메뉴 · 하단 탭 · /tools/ 전체 보기가 모두 여기서 나온다.
// 원칙: 크레딧이 드는 것(studio)과 무료(free)를 절대 같은 목록에 섞지 않는다. 표시는 PriceBadge 한 가지만.
// 벤치마크: Picsart·Canva(유료 표시는 전 화면 같은 기호 하나) · Photoshop·Magnific(쓰기 전에 크레딧 수 표시) · Sephora(햄버거 → 하단 탭).
// ⚠ 크레딧 수는 화면 표시용. 실제 차감은 서버(functions/api/_credits.ts)가 정한다.
import { LOOK_HERO } from '../lib/makeup/lookImages'
import { luckyLookImg } from '../lib/fortune/looks'
import { TOOL_CARD_IMAGES } from '../lib/toolCardImages'
import { idealImage } from '../lib/ideal-type/types'

export type ServiceGroup = 'studio' | 'free' | 'learn'

export interface Service {
  id: string
  group: ServiceGroup
  /** 한국어 경로. 영문은 /en 을 앞에 붙인다(전부 /en 짝이 있음) */
  path: string
  ko: string
  en: string
  koDesc: string
  enDesc: string
  img: string
  pos?: string
  /** studio 전용 — 크레딧을 쓰기 전에 공짜로 해 볼 수 있는 것 */
  koTry?: string
  enTry?: string
  /** GA4 select_promotion — 기존 이름 유지(측정 연속) */
  slot: string
  promo?: string
}

export const STUDIO: Service[] = [
  { id: 'makeup', group: 'studio', path: '/makeup/', ko: 'AI 메이크업', en: 'AI Makeup', koDesc: '셀카 한 장으로 K-뷰티 9룩', enDesc: 'Nine K-beauty looks from one selfie', koTry: '미리보기 무료', enTry: 'Free preview', img: LOOK_HERO['autumn-berry'].after, pos: '50% 30%', slot: 'home_studio_makeup' },
  { id: 'lucky', group: 'studio', path: '/lucky-makeup/', ko: '럭키 메이크업', en: 'Lucky Makeup', koDesc: '운을 부르는 메이크업 9가지', enDesc: 'Nine looks to call in luck', img: luckyLookImg('wealth'), pos: '50% 20%', slot: 'home_hero_lucky' },
  { id: 'color', group: 'studio', path: '/color-finder/', ko: '컬러 픽', en: 'Color Pick', koDesc: '원하는 색을 내 입술·볼에', enDesc: 'Your color on your lips and cheeks', koTry: '체험 무료', enTry: 'Free try-on', img: LOOK_HERO['blood-lip'].after, pos: '50% 45%', slot: 'home_ideal_banner', promo: 'color_pick' },
  { id: 'paint', group: 'studio', path: '/face-paint/', ko: '페이스 페인팅', en: 'Face Painting', koDesc: '진주 스티커부터 명화까지', enDesc: 'Pearls, gems and art', koTry: '체험 무료', enTry: 'Free try-on', img: '/paint/samples/cherry-blossom.webp?v=20261111c', pos: '50% 25%', slot: 'home_hero_paint' },
  { id: 'hair', group: 'studio', path: '/hair-color/', ko: '헤어 컬러', en: 'Hair Color', koDesc: '염색 전에 16가지 색', enDesc: '16 shades before you dye', koTry: '체험 무료', enTry: 'Free try-on', img: '/hair/jj/pink-front.webp?v=20261111b', pos: '50% 25%', slot: 'home_hero_hair' },
  { id: 'job', group: 'studio', path: '/tools/job-card/', ko: '직업 카드', en: 'Job Card', koDesc: '셀카 + MBTI로 어울리는 직업', enDesc: 'Selfie + MBTI, jobs that suit you', koTry: '결과 무료', enTry: 'Free results', img: '/job-card/ex/astronaut-op.webp', pos: '50% 20%', slot: 'home_ideal_banner', promo: 'job_card' },
  { id: 'ideal-photo', group: 'studio', path: '/tools/ideal-type/photo/', ko: '이상형 옆에 선 나', en: 'Me & My Ideal Type', koDesc: '이상형과 함께 찍은 듯한 사진', enDesc: 'A photo with your ideal type', koTry: '맛보기 무료', enTry: 'Free preview', img: '/ideal-type/samples/ex-f-golden-photobooth.webp', pos: '50% 25%', slot: 'home_ideal_banner', promo: 'paid' },
]

export const FREE: Service[] = [
  { id: 'personal-color', group: 'free', path: '/tools/personal-color/', ko: '퍼스널컬러', en: 'Personal Color', koDesc: '6문항 · 약 1분', enDesc: '6 questions · ~1 min', img: TOOL_CARD_IMAGES.personalColor, slot: 'home_tile' },
  { id: 'face-shape', group: 'free', path: '/tools/face-shape/', ko: '얼굴형', en: 'Face Shape', koDesc: '6문항 · 약 1분', enDesc: '6 questions · ~1 min', img: TOOL_CARD_IMAGES.faceShape, slot: 'home_tile' },
  { id: 'mbti', group: 'free', path: '/tools/makeup-mbti/', ko: '메이크업 MBTI', en: 'Makeup MBTI', koDesc: '8문항 · 약 2분', enDesc: '8 questions · ~2 min', img: TOOL_CARD_IMAGES.mbti, slot: 'home_tile' },
  { id: 'ideal', group: 'free', path: '/tools/ideal-type/', ko: 'AI 이상형', en: 'Ideal Type', koDesc: '10문항 · 약 1분', enDesc: '10 questions · ~1 min', img: idealImage('golden-retriever', 'f'), pos: '50% 30%', slot: 'home_ideal_banner', promo: 'free' },
  { id: 'fortune', group: 'free', path: '/tools/today-fortune/', ko: '오늘의 운세', en: 'Today’s Fortune', koDesc: '생년월일만 입력', enDesc: 'Just your birth date', img: luckyLookImg('travel'), pos: '50% 20%', slot: 'home_tile' },
  { id: 'perfume', group: 'free', path: '/tools/perfume-type/', ko: '향수 찾기', en: 'Perfume Finder', koDesc: '5문항 · 약 1분', enDesc: '5 questions · ~1 min', img: TOOL_CARD_IMAGES.perfume, slot: 'home_tile' },
  { id: 'dna', group: 'free', path: '/tools/beauty-dna/', ko: '나만의 메이크업 찾기', en: 'My Makeup Match', koDesc: '진단 4가지를 하나로', enDesc: 'Your 4 quizzes in one', img: '/looks/charts/spring-blush.webp', slot: 'home_tile' },
]

export const LEARN: Service[] = [
  { id: 'looks', group: 'learn', path: '/looks/', ko: '메이크업 방법', en: 'Look How-Tos', koDesc: '페이스 차트 단계별', enDesc: 'Face charts, step by step', img: '/looks/charts/autumn-berry.webp', slot: 'home_tile' },
  { id: 'class', group: 'learn', path: '/class/', ko: '메이크업 클래스', en: 'Makeup Class', koDesc: '처음부터 차근차근', enDesc: 'From the basics up', img: '/looks/charts/maximalist-eye.webp', slot: 'home_tile' },
  { id: 'guides', group: 'learn', path: '/guides/', ko: '가이드', en: 'Guides', koDesc: '깊이 읽는 메이크업 글', enDesc: 'In-depth makeup reads', img: TOOL_CARD_IMAGES.guide, slot: 'home_tile' },
  { id: 'products', group: 'learn', path: '/products/', ko: '신제품', en: 'New Products', koDesc: '새로 나온 메이크업 제품', enDesc: 'New makeup launches', img: '/products/clio-pro-eye-palette-air.webp', slot: 'home_tile' },
  { id: 'reviews', group: 'learn', path: '/reviews/', ko: '제품 리뷰', en: 'Reviews', koDesc: '사기 전에 읽어 보기', enDesc: 'Read before you buy', img: '/products/espoir-lip-tint-glaze.webp', slot: 'home_tile' },
  { id: 'news', group: 'learn', path: '/news/', ko: 'K-뷰티 뉴스', en: 'K-Beauty News', koDesc: '글로벌 트렌드 소식', enDesc: 'Global trend news', img: '/news/cooling-blush-2026-cheek-trend.webp', slot: 'home_tile' },
]

export const GROUP_LABEL: Record<ServiceGroup, { ko: string; en: string }> = {
  studio: { ko: 'AI 스튜디오', en: 'AI Studio' },
  free: { ko: '무료 테스트', en: 'Free Tests' },
  learn: { ko: '배우기', en: 'Learn' },
}

export const serviceHref = (s: Service, isEn: boolean) => `${isEn ? '/en' : ''}${s.path}`

/** 지금 주소가 어느 묶음인지 — 하단 탭·상단 메뉴의 현재 위치 표시. 긴 경로부터 본다(이상형 사진 ⊂ 이상형 테스트). */
export function groupOfPath(pathname: string): ServiceGroup | null {
  const p = pathname.replace(/^\/en(?=\/|$)/, '') || '/'
  const hit = [...STUDIO, ...FREE, ...LEARN].sort((a, b) => b.path.length - a.path.length).find((s) => p.startsWith(s.path.replace(/\/$/, '')))
  return hit?.group ?? null
}

/** 모바일 하단 탭 — 자기 하단 버튼이 있는 생성 화면에서는 숨긴다 */
export const hidesBottomNav = (path: string) => /^(\/en)?\/(analysis|result)(\/|$)/.test(path)
