// 얼굴형 + 계절색 + 용도 → 룩 3개 (2026-12-25). 화면·리포트가 같은 규칙을 쓴다.
import type { FaceShapeCode } from '../face-shape/types'
import type { SeasonCode } from '../personal-color/types'
import type { MakeupStyleId } from '../makeup/styles'

type T = { ko: string; en: string }
export type Occasion = 'daily' | 'guest' | 'date' | 'interview' | 'party'
export const OCCASIONS: { id: Occasion; name: T; desc: T }[] = [
  { id: 'daily', name: { ko: '매일 하는 화장', en: 'Everyday' }, desc: { ko: '가볍고 빠르게', en: 'Light and quick' } },
  { id: 'guest', name: { ko: '결혼식 하객', en: 'Wedding guest' }, desc: { ko: '단정하지만 화사하게', en: 'Polished, a little festive' } },
  { id: 'date', name: { ko: '소개팅 · 데이트', en: 'Date' }, desc: { ko: '가까이서 봐도 예쁘게', en: 'Pretty up close' } },
  { id: 'interview', name: { ko: '면접 · 증명사진', en: 'Interview or ID photo' }, desc: { ko: '또렷하고 깔끔하게', en: 'Clear and neat' } },
  { id: 'party', name: { ko: '파티 · 공연', en: 'Party or concert' }, desc: { ko: '멀리서도 눈에 띄게', en: 'Seen from across the room' } },
]

type By = Record<SeasonCode, MakeupStyleId[]>
const RANK: Record<Occasion, By> = {
  daily: { spring: ['date-soft', 'natural-glow', 'kpop-idol'], summer: ['natural-glow', 'kpop-idol', 'date-soft'], autumn: ['natural-glow', 'wedding-guest', 'id-photo'], winter: ['kpop-idol', 'natural-glow', 'id-photo'] },
  guest: { spring: ['wedding-guest', 'date-soft', 'natural-glow'], summer: ['wedding-guest', 'wedding-bride', 'natural-glow'], autumn: ['wedding-guest', 'natural-glow', 'id-photo'], winter: ['wedding-guest', 'wedding-bride', 'smoky-berry'] },
  date: { spring: ['date-soft', 'natural-glow', 'kpop-idol'], summer: ['date-soft', 'kpop-idol', 'wedding-bride'], autumn: ['date-soft', 'wedding-guest', 'natural-glow'], winter: ['date-soft', 'kpop-idol', 'douyin'] },
  interview: { spring: ['id-photo', 'natural-glow', 'date-soft'], summer: ['id-photo', 'natural-glow', 'wedding-bride'], autumn: ['id-photo', 'natural-glow', 'wedding-guest'], winter: ['id-photo', 'natural-glow', 'wedding-guest'] },
  party: { spring: ['festival-glitter', 'douyin', 'kpop-idol'], summer: ['festival-glitter', 'douyin', 'kpop-idol'], autumn: ['smoky-berry', 'festival-glitter', 'douyin'], winter: ['smoky-berry', 'douyin', 'festival-glitter'] },
}
export const matchLooks = (o: Occasion, s: SeasonCode): MakeupStyleId[] => RANK[o][s]

/** 얼굴형마다 화장에서 먼저 신경 쓸 한 가지 */
export const SHAPE_TIP: Record<FaceShapeCode, T> = {
  oval: { ko: '균형이 좋은 얼굴형이라 음영은 줄이고 피부결과 입술 색을 살리는 게 좋아요.', en: 'Your proportions are balanced, so go light on contour and let skin and lip colour lead.' },
  round: { ko: '볼은 가로로 넓히지 말고 광대 위에서 관자놀이 쪽으로 비스듬히 올려 주세요.', en: 'Sweep blush up toward the temples instead of across the cheeks.' },
  square: { ko: '턱선은 가리기보다 볼 가운데를 둥글게 물들여 시선을 안쪽으로 모아 주세요.', en: 'Keep blush round and central to draw the eye inward from the jaw.' },
  oblong: { ko: '볼을 가로로 넓게 바르면 세로로 길어 보이는 느낌이 줄어요.', en: 'A horizontal sweep of blush makes the face look less long.' },
  heart: { ko: '넓은 이마보다 입술로 시선이 가도록 볼은 옅게, 입술은 또렷하게 해 주세요.', en: 'Keep cheeks soft and lips defined, so the eye goes to the lips rather than the forehead.' },
}
/** 계절색 → 룩의 색을 고를 때 한 줄 */
export const SEASON_TIP: Record<SeasonCode, T> = {
  spring: { ko: '코랄과 피치처럼 밝고 따뜻한 색을 고르세요.', en: 'Choose bright, warm shades such as coral and peach.' },
  summer: { ko: '로즈와 라벤더 핑크처럼 부드럽고 차가운 색을 고르세요.', en: 'Choose soft, cool shades such as rose and lavender pink.' },
  autumn: { ko: '벽돌색과 말린 장미처럼 깊고 따뜻한 색을 고르세요.', en: 'Choose deep, warm shades such as brick and dried rose.' },
  winter: { ko: '체리와 플럼처럼 또렷하고 차가운 색을 고르세요.', en: 'Choose clear, cool shades such as cherry and plum.' },
}

export type Side = 'W' | 'C' | 'L' | 'D'
export interface Drape { hex: string; side: Side; name: T }
/** 색 천 네 벌. 순서를 번갈아(왼쪽=따뜻 → 왼쪽=차가움) 두어 늘 같은 쪽만 누르는 습관이 결과를 정하지 않게 한다. */
export const ROUNDS = {
  wc1: [{ hex: '#ee8a68', side: 'W', name: { ko: '따뜻한 코랄', en: 'Warm coral' } }, { hex: '#e07fae', side: 'C', name: { ko: '차가운 핑크', en: 'Cool pink' } }],
  wc2: [{ hex: '#b4b6de', side: 'C', name: { ko: '아이스 라벤더', en: 'Icy lavender' } }, { hex: '#e3b252', side: 'W', name: { ko: '골드 옐로', en: 'Golden yellow' } }],
  wc3: [{ hex: '#ad5a36', side: 'W', name: { ko: '벽돌색', en: 'Brick' } }, { hex: '#87355f', side: 'C', name: { ko: '플럼', en: 'Plum' } }],
  ldW: [{ hex: '#f9cdb0', side: 'L', name: { ko: '밝은 피치', en: 'Light peach' } }, { hex: '#8a4128', side: 'D', name: { ko: '깊은 브라운', en: 'Deep brown' } }],
  ldC: [{ hex: '#d3d5ef', side: 'L', name: { ko: '밝은 라벤더', en: 'Light lavender' } }, { hex: '#3f1f45', side: 'D', name: { ko: '깊은 자두색', en: 'Deep plum' } }],
} as const satisfies Record<string, readonly [Drape, Drape]>

/** 고른 것(모르겠어요=null) → 다음에 대 볼 천. null 이면 끝. */
export function nextRound(a: (Side | null)[]): keyof typeof ROUNDS | null {
  if (a.length < 2) return a.length ? 'wc2' : 'wc1'
  const n = (x: Side, upto: number) => a.slice(0, upto).filter((v) => v === x).length
  const tones = n('W', 2) === n('C', 2) ? 3 : 2 // 두 번이 1:1(또는 둘 다 모름)이면 한 번 더
  if (a.length < tones) return 'wc3'
  if (a.length === tones) return n('W', tones) >= n('C', tones) ? 'ldW' : 'ldC'
  return null
}
/** 천 고르기 결과 → 계절. 따뜻/차가움이 끝까지 같으면 따뜻 쪽, 밝기를 모르면 밝은 쪽(기존 퀴즈와 같은 규칙). */
export function seasonOf(a: (Side | null)[]): SeasonCode {
  const n = (s: Side) => a.filter((x) => x === s).length
  const warm = n('W') >= n('C'), light = n('L') >= n('D')
  return warm ? (light ? 'spring' : 'autumn') : light ? 'summer' : 'winter'
}

export interface FinderResult { shape: FaceShapeCode; mix?: { code: FaceShapeCode; pct: number }[]; season: SeasonCode; occasion: Occasion; at: number }
const KEY = 'kissin:finder:v1'
export function readFinder(): FinderResult | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null') as FinderResult | null
    return v && v.shape in SHAPE_TIP && v.season in SEASON_TIP && OCCASIONS.some((o) => o.id === v.occasion) ? v : null
  } catch { return null }
}
export function saveFinder(v: FinderResult) { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* 저장 없이 진행 */ } }
