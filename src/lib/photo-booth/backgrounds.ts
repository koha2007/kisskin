// 스티커 사진 배경 16종 (2026-12-26 운영자 확정)
// 근거: 하루필름 하늘·남색 / 인생네컷 파스텔 / 모노맨션·포토그레이 무채색 단색이 주력, 엘리베이터·지하철·비행기 공간은 재미.
// 그래서 단색·커튼이 먼저, 공간·계절이 두 번째 탭. 공간·커튼 그림은 AI 로 만든 배경(글자·상표 없음).
export interface BoothBg { id: string; ko: string; en: string; group: 'plain' | 'scene'; ai?: boolean }

export const BOOTH_BGS: BoothBg[] = [
  { id: 'sky', ko: '하늘', en: 'Sky', group: 'plain' },
  { id: 'pink', ko: '핑크', en: 'Pink', group: 'plain' },
  { id: 'cream', ko: '크림', en: 'Cream', group: 'plain' },
  { id: 'gray', ko: '그레이', en: 'Gray', group: 'plain' },
  { id: 'white', ko: '화이트', en: 'White', group: 'plain' },
  { id: 'black', ko: '블랙', en: 'Black', group: 'plain' },
  { id: 'curtain-red', ko: '레드 커튼', en: 'Red curtain', group: 'plain', ai: true },
  { id: 'curtain-cream', ko: '크림 커튼', en: 'Cream curtain', group: 'plain', ai: true },
  { id: 'elevator', ko: '엘리베이터', en: 'Elevator', group: 'scene', ai: true },
  { id: 'subway', ko: '지하철', en: 'Subway', group: 'scene', ai: true },
  { id: 'plane', ko: '비행기', en: 'Airplane', group: 'scene', ai: true },
  { id: 'laundry', ko: '빨래방', en: 'Laundromat', group: 'scene', ai: true },
  { id: 'room', ko: '내 방', en: 'My room', group: 'scene', ai: true },
  { id: 'gallery', ko: '미술관', en: 'Gallery', group: 'scene', ai: true },
  { id: 'sakura', ko: '벚꽃길', en: 'Cherry blossoms', group: 'scene', ai: true },
  { id: 'snow', ko: '눈 거리', en: 'Snowy street', group: 'scene', ai: true },
]
/** 'orig' = 찍은 배경 그대로 */
export const ORIG = 'orig'
export const BG_BY_ID: Record<string, BoothBg> = Object.fromEntries(BOOTH_BGS.map((b) => [b.id, b]))
export const bgSrc = (id: string) => `/sticker-photo/bg/${id}.webp`
