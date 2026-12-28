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
  /** studio 전용 — true 면 '더 해보기' 줄(2026-12-25: 메이크업이 먼저, 놀이 기능은 아래) */
  more?: boolean
  /** studio 전용 — 결과까지 무료인 것(뱃지가 '무료') */
  free?: boolean
  /** studio 전용 — 크레딧을 쓰기 전에 공짜로 해 볼 수 있는 것 */
  koTry?: string
  enTry?: string
  /** GA4 select_promotion — 기존 이름 유지(측정 연속) */
  slot: string
  promo?: string
}

export const STUDIO: Service[] = [
  { id: 'finder', group: 'studio', path: '/makeup-finder/', ko: '내 얼굴 메이크업 찾기', en: 'Find My Makeup', koDesc: '얼굴형 · 어울리는 색 · 쓰는 날을 한 번에', enDesc: 'Face shape, your colors and the day, all in one', free: true, img: '/finder/hero.webp?v=20261225', pos: '50% 30%', slot: 'home_studio_finder' },
  { id: 'makeup', group: 'studio', path: '/makeup/', ko: 'AI 메이크업', en: 'AI Makeup', koDesc: '셀카 한 장으로 K-뷰티 9룩', enDesc: 'Nine K-beauty looks from one selfie', koTry: '무료 체험', enTry: 'Free try', img: LOOK_HERO['smoky-berry'].after, pos: '50% 30%', slot: 'home_studio_makeup' },
  { id: 'lucky', group: 'studio', path: '/lucky-makeup/', ko: '럭키 메이크업', en: 'Lucky Makeup', koDesc: '운을 부르는 메이크업 9가지', enDesc: 'Nine looks to call in luck', img: luckyLookImg('wealth'), pos: '50% 20%', slot: 'home_hero_lucky' },
  { id: 'color', group: 'studio', path: '/color-finder/', ko: '컬러 픽', en: 'Color Pick', koDesc: '맞는 색을 내 입술·볼에', enDesc: 'Your shades on your lips and cheeks', koTry: '무료 체험', enTry: 'Free try', img: LOOK_HERO['douyin'].after, pos: '50% 45%', slot: 'home_ideal_banner', promo: 'color_pick' },
  { id: 'stickers', group: 'studio', more: true, path: '/face-stickers/', ko: '내 얼굴 이모티콘', en: 'Face Stickers', koDesc: '움직이는 GIF까지 16개', enDesc: '16 stickers, moving GIFs too', img: '/caricature/ex/emo/golden-toon-1.webp', pos: '50% 50%', slot: 'home_studio', promo: 'stickers' },
  { id: 'caricature', group: 'studio', more: true, path: '/caricature/', ko: '캐리커처', en: 'Caricature', koDesc: '유화 · 만화 · 선화', enDesc: 'Oil, cartoon or ink', img: '/caricature/ex/golden-toon-fun.webp', pos: '50% 20%', slot: 'home_studio', promo: 'caricature' },
  { id: 'hair', group: 'studio', more: true, path: '/hair-color/', ko: '헤어 컬러', en: 'Hair Color', koDesc: '염색 전에 16가지 색', enDesc: '16 shades before you dye', koTry: '무료 체험', enTry: 'Free try', img: '/hair/jj/pink-front.webp?v=20261111b', pos: '50% 25%', slot: 'home_hero_hair' },
  { id: 'paint', group: 'studio', more: true, path: '/face-paint/', ko: '페이스 페인팅', en: 'Face Painting', koDesc: '진주 스티커부터 명화까지', enDesc: 'Pearls, gems and art', koTry: '무료 체험', enTry: 'Free try', img: '/paint/samples/cherry-blossom.webp?v=20261111c', pos: '50% 25%', slot: 'home_hero_paint' },
  { id: 'job', group: 'studio', more: true, path: '/tools/job-card/', ko: '직업 카드', en: 'Job Card', koDesc: '셀카 + MBTI로 어울리는 직업', enDesc: 'Selfie + MBTI, jobs that suit you', koTry: '무료 체험', enTry: 'Free try', img: '/job-card/ex/astronaut-op.webp', pos: '50% 20%', slot: 'home_ideal_banner', promo: 'job_card' },
  { id: 'ideal-photo', group: 'studio', more: true, path: '/tools/ideal-type/photo/', ko: '이상형 옆에 선 나', en: 'Me & My Ideal Type', koDesc: '이상형과 함께 찍은 듯한 사진', enDesc: 'A photo with your ideal type', koTry: '무료 체험', enTry: 'Free try', img: '/ideal-type/samples/ex-f-golden-photobooth.webp', pos: '50% 25%', slot: 'home_ideal_banner', promo: 'paid' },
]

export const FREE: Service[] = [
  // 2026-12-27 스튜디오 → 무료 묶음으로. 가입·크레딧 없이 끝까지 되는 기능이라 하단 '무료' 탭에서 바로 보여야 한다(무료·유료 섞지 않기 원칙).
  { id: 'booth', group: 'free', path: '/sticker-photo/', ko: '스티커 사진', en: 'Photo Booth', koDesc: '배경 16가지 · 8명까지', enDesc: '16 backgrounds · up to 8', img: '/sticker-photo/ex/tile.webp', pos: '50% 20%', slot: 'home_tile', promo: 'booth' },
  { id: 'personal-color', group: 'free', path: '/tools/personal-color/', ko: '퍼스널컬러', en: 'Personal Color', koDesc: '6문항 · 약 1분', enDesc: '6 questions · ~1 min', img: TOOL_CARD_IMAGES.personalColor, slot: 'home_tile' },
  { id: 'face-shape', group: 'free', path: '/tools/face-shape/', ko: '얼굴형', en: 'Face Shape', koDesc: '6문항 · 약 1분', enDesc: '6 questions · ~1 min', img: TOOL_CARD_IMAGES.faceShape, slot: 'home_tile' },
  { id: 'mbti', group: 'free', path: '/tools/makeup-mbti/', ko: '메이크업 MBTI', en: 'Makeup MBTI', koDesc: '8문항 · 약 2분', enDesc: '8 questions · ~2 min', img: TOOL_CARD_IMAGES.mbti, slot: 'home_tile' },
  { id: 'ideal', group: 'free', path: '/tools/ideal-type/', ko: 'AI 이상형', en: 'Ideal Type', koDesc: '10문항 · 약 1분', enDesc: '10 questions · ~1 min', img: idealImage('golden-retriever', 'f'), pos: '50% 30%', slot: 'home_ideal_banner', promo: 'free' },
  { id: 'fortune', group: 'free', path: '/tools/today-fortune/', ko: '오늘의 운세', en: 'Today’s Fortune', koDesc: '생년월일만 입력', enDesc: 'Just your birth date', img: luckyLookImg('travel'), pos: '50% 20%', slot: 'home_tile' },
  { id: 'perfume', group: 'free', path: '/tools/perfume-type/', ko: '향수 찾기', en: 'Perfume Finder', koDesc: '5문항 · 약 1분', enDesc: '5 questions · ~1 min', img: TOOL_CARD_IMAGES.perfume, slot: 'home_tile' },
]

export const LEARN: Service[] = [
  { id: 'looks', group: 'learn', path: '/looks/', ko: '메이크업 방법', en: 'Look How-Tos', koDesc: '페이스 차트 단계별', enDesc: 'Face charts, step by step', img: '/looks/charts/wedding-guest.webp', slot: 'home_tile' },
  { id: 'class', group: 'learn', path: '/class/', ko: '메이크업 클래스', en: 'Makeup Class', koDesc: '처음부터 차근차근', enDesc: 'From the basics up', img: '/looks/charts/smoky-berry.webp', slot: 'home_tile' },
  // 2026-12-25 가이드·제품·리뷰·뉴스 네 칸 → 하나로. 원래 주소는 그대로 살아 있고 /concerns/ 허브가 모두 잇는다.
  { id: 'concerns', group: 'learn', path: '/concerns/', ko: '고민별 추천', en: 'By Concern', koDesc: '이유 · 방법 · 제품을 한 번에', enDesc: 'Why, how and what to buy', img: '/looks/charts/date-soft.webp', slot: 'home_tile' },
]

export const GROUP_LABEL: Record<ServiceGroup, { ko: string; en: string }> = {
  studio: { ko: 'AI 스튜디오', en: 'AI Studio' },
  free: { ko: '무료로 해보기', en: 'Try Free' },
  learn: { ko: '배우기', en: 'Learn' },
}

export const serviceHref = (s: Service, isEn: boolean) => `${isEn ? '/en' : ''}${s.path}`

/** 지금 주소가 어느 묶음인지 — 하단 탭·상단 메뉴의 현재 위치 표시. 긴 경로부터 본다(이상형 사진 ⊂ 이상형 테스트). */
export function groupOfPath(pathname: string): ServiceGroup | null {
  const p = pathname.replace(/^\/en(?=\/|$)/, '') || '/'
  // 메뉴에서 뺀 글 묶음도 '배우기'로 표시
  if (/^\/(guides|products|reviews|news)(\/|$)/.test(p)) return 'learn'
  if (p.startsWith('/tools/beauty-dna')) return 'free'
  // 스티커 사진 안의 AI 화면 두 개는 크레딧을 쓴다
  if (/^\/sticker-photo\/(friends|makeup)(\/|$)/.test(p)) return 'studio'
  const hit = [...STUDIO, ...FREE, ...LEARN].sort((a, b) => b.path.length - a.path.length).find((s) => p.startsWith(s.path.replace(/\/$/, '')))
  return hit?.group ?? null
}

/** 모바일 하단 탭 — 자기 하단 버튼이 있는 생성 화면에서는 숨긴다 */
export const hidesBottomNav = (path: string) => /^(\/en)?\/(analysis|result)(\/|$)/.test(path)
