// AI 사진 놀이 4종 — 코드·크레딧·프롬프트 한 곳 (2026-12-26 운영자 확정)
//   caricature 캐리커처 1 · emotion 표정 스티커 8개 1 · cells 칸마다 다른 메이크업 2 · crew 얼굴 사진으로 모이기 2
// 서버(functions/api/photo-studio.ts)와 화면이 같이 쓴다. 화면은 코드만 보내고 프롬프트는 서버가 만든다.
import type { MakeupStyleId } from '../makeup/styles'

export type StudioKind = 'caricature' | 'emotion' | 'cells' | 'crew'
export const STUDIO_COST: Record<StudioKind, number> = { caricature: 1, emotion: 1, cells: 2, crew: 2 }

export type CariStyle = 'paint' | 'toon' | 'ink'
export type CariLevel = 'cute' | 'fun' | 'wild'
export const CARI_STYLES: { id: CariStyle; ko: string; en: string }[] = [
  { id: 'paint', ko: '유화', en: 'Oil paint' }, { id: 'toon', ko: '만화', en: 'Cartoon' }, { id: 'ink', ko: '선화', en: 'Ink line' },
]
export const CARI_LEVELS: { id: CariLevel; ko: string; en: string }[] = [
  { id: 'cute', ko: '귀엽게', en: 'Cute' }, { id: 'fun', ko: '재밌게', en: 'Funny' }, { id: 'wild', ko: '확 과장', en: 'Extreme' },
]

export const EMOTIONS: { ko: string; en: string; capKo: string; capEn: string }[] = [
  { ko: '빵 터짐', en: 'Laughing', capKo: 'ㅋㅋㅋ', capEn: 'LOL' },
  { ko: '사랑해', en: 'Love you', capKo: '사랑해', capEn: 'Love you' },
  { ko: '고마워', en: 'Thank you', capKo: '고마워', capEn: 'Thank you' },
  { ko: '최고', en: 'Thumbs up', capKo: '최고!', capEn: 'The best!' },
  { ko: '깜짝', en: 'Shocked', capKo: '헐!', capEn: 'OMG!' },
  { ko: '엉엉', en: 'Crying', capKo: '엉엉', capEn: 'Boohoo' },
  { ko: '부글부글', en: 'Angry', capKo: '부글부글', capEn: 'Grrr' },
  { ko: '졸려', en: 'Sleepy', capKo: '졸려', capEn: 'Sleepy' },
]

export type CrewMood = 'fun' | 'cute' | 'cool'
export const CREW_MOODS: { id: CrewMood; ko: string; en: string }[] = [
  { id: 'fun', ko: '신나게', en: 'Playful' }, { id: 'cute', ko: '귀엽게', en: 'Cute' }, { id: 'cool', ko: '멋있게', en: 'Cool' },
]
export const CREW_BGS = ['sky', 'pink', 'cream', 'elevator', 'plane', 'sakura'] as const
export type CrewBg = (typeof CREW_BGS)[number]
export const CREW_MAX = 8

const CARI_LEVEL_PROMPT: Record<CariLevel, string> = {
  cute: 'EXAGGERATION: gentle and adorable. Large head on a small simplified full body (about 1:2), softly rounded features, warm smile.',
  fun: 'EXAGGERATION: medium, like a skilled street caricature artist. Push this person’s own hairstyle and a wide warm smile. Head and shoulders, oversized head, narrower shoulders.',
  wild: 'EXAGGERATION: extreme and hilarious, like a prize-winning caricature. The comedy comes from the overall head silhouette (very tall forehead area, small tapering chin), a gigantic version of this person’s own hairstyle that fills the picture (if they are bald or wear a head covering, a gigantic smooth dome or covering instead), huge sparkling eyes with one raised brow, an enormous toothy grin, tiny shoulders and a thin neck. Dramatic at first glance, yet a friend instantly knows who it is.',
}
const CARI_STYLE_PROMPT: Record<CariStyle, string> = {
  paint: 'STYLE: richly painted digital oil caricature, visible brush strokes, sculpted light, glossy highlights, plain soft coral-pink background.',
  toon: 'STYLE: hand-drawn color cartoon, confident black brush-pen outlines of varying weight, flat bright marker colors, plain white paper background.',
  ink: 'STYLE: black-and-white line drawing only, a quick street artist sketch in black brush pen with a little gray wash, no color at all, plain white paper background.',
}
const CARI_BASE = 'Draw an original caricature of the adult in the reference photo. LIKENESS comes from this person’s own traits: hairstyle, hair texture and hairline, eye shape, brows, smile, jaw, glasses, facial hair, freckles or moles if they have them, skin tone and real adult age. Do not replace them with a generic pretty or generic cartoon face, and do not copy the style of any existing artist or character. Nose, ears and lip thickness always stay in natural proportion; never exaggerate ethnic features, weight, scars or disability. Affectionate and funny, never cruel. Fully illustrated, not a photograph. Fully clothed, clothes similar to the reference. The whole head and hair fit inside the picture. No text, no logo, no signature.'

export const caricaturePrompt = (s: CariStyle, l: CariLevel) => `${CARI_BASE} ${CARI_LEVEL_PROMPT[l]} ${CARI_STYLE_PROMPT[s]}`

export const emotionPrompt = () => `${CARI_BASE} Make ONE messenger sticker sheet: exactly 8 separate stickers in a strict grid of 2 columns and 4 rows, every one the SAME person as a cute big-head cartoon bust, clearly recognizable in all 8, same clothes. The face and hand gesture are big and readable at thumbnail size. Each sticker also has bold comic emotion marks drawn close to the head: 1) bursting out laughing with eyes shut, tears of joy flying and yellow burst lines; 2) love: finger heart hand with three floating pink hearts; 3) thank you: both palms pressed together, grateful smile, small sparkles and a tiny flower; 4) thumbs up, proud grin, yellow shine lines around the thumb; 5) shocked, wide eyes and open mouth, hand on cheek, two red exclamation marks and blue sweat drops; 6) crying hard with wavy streams of tears and splashing drops; 7) angry pout, puffed cheeks, white steam puffs on both sides and a red cross-shaped anger vein mark; 8) sleepy, cheek on hand, a snot bubble and blue Z Z Z. Bold clean outlines, flat bright colors, thick white die-cut border around each sticker including its marks, wide empty margins, no overlap, nothing cropped, every sticker centered in its own cell, plain solid light lavender background (#d3bcf8) with no shadow. No words or letters except the Zs. Real adult age, not a child.`

// 칸마다 메이크업 — 9룩의 특징을 한 줄로(작은 칸에서도 차이가 보이게)
const LOOK_LINE: Partial<Record<MakeupStyleId, string>> = {
  'natural-glow': 'fresh natural glow: dewy skin, soft brown lashes, healthy coral lip',
  'kpop-idol': 'K-pop idol: pink shimmer lids, thin winged liner, glossy pink gradient lip',
  'date-soft': 'soft date look: peach blush on the cheeks, champagne pearl under the eyes, juicy coral-pink lip',
  'wedding-guest': 'elegant wedding-guest look: soft rose-brown eyes and a clear rosy MLBB lip',
  'wedding-bride': 'bridal look: luminous skin, fine champagne shimmer, soft pink cheeks and rose lip',
  'id-photo': 'neat ID-photo look: strong well-groomed brows, matte taupe eyes, muted brick-rose lip',
  douyin: 'Douyin look: sparkling under-eye glitter, long separated lashes, pink blush across the nose, glossy cherry lip',
  'smoky-berry': 'smoky berry: smoked plum-brown eyes and a deep berry lip',
  'festival-glitter': 'festival glitter: chunky silver glitter and tiny gems around the eyes, glossy lip',
}
export const CELL_LOOKS = Object.keys(LOOK_LINE) as MakeupStyleId[]

export function cellsPrompt(looks: MakeupStyleId[], single: boolean): string {
  const n = looks.length, grid = n === 6 ? 'grid of 2 columns and 3 rows' : '2x2 grid'
  const who = single
    ? `Every one of the ${n} photos shows the SAME adult from the reference photo, with a different expression and head tilt each time.`
    : `Each photo shows ONE different adult from the ${n} reference photos, in reading order: photo 1 = reference 1, photo 2 = reference 2, and so on. Every reference appears exactly once.`
  return `Create a Korean photo-booth sheet: exactly ${n} equal photos in a ${grid} with a clean white frame and thin gaps. ${who} Keep every person's own identity exactly: face shape, face width, features, skin tone, age, hairstyle and clothes. Do not mix, beautify or slim faces. Whole head visible, faces large, chest-up. Plain soft pink backdrop, bright booth flash. The makeup must be clearly visible at a glance and clearly different from photo to photo (on men, the same idea worn a little lighter, keeping facial hair): ${looks.map((l, i) => `photo ${i + 1} = ${LOOK_LINE[l]}`).join('; ')}. No text, no logo.`
}

const CREW_BG_PROMPT: Record<CrewBg, string> = {
  sky: 'plain sky-blue booth backdrop', pink: 'plain pastel-pink booth backdrop', cream: 'plain warm cream booth backdrop',
  elevator: 'a bright cream-and-gold European-style elevator interior behind them', plane: 'a bright airplane cabin with oval windows and blue sky behind them',
  sakura: 'a spring street with full pink cherry blossom trees behind them',
}
const CREW_POSE: Record<CrewMood, { four: string; one: string }> = {
  fun: { four: 'photo 1 everyone makes V signs and laughs; photo 2 finger hearts; photo 3 silly faces, cheeks puffed, pointing at each other; photo 4 heads together, two make a big heart with their arms', one: 'each doing a different fun pose (V sign, thumbs up, big laugh, wink, puffed cheeks)' },
  cute: { four: 'photo 1 chins resting on both hands; photo 2 finger hearts; photo 3 hands on cheeks, small pout; photo 4 leaning heads together with soft smiles', one: 'each doing a different cute pose (chin on hands, finger heart, hands on cheeks, soft smile, wink)' },
  cool: { four: 'photo 1 calm confident looks into the camera; photo 2 arms crossed; photo 3 one hand in the hair or on the chin, looking slightly away; photo 4 relaxed half smiles, shoulder to shoulder', one: 'each in a different cool pose (arms crossed, hand on chin, calm confident look, relaxed half smile)' },
}
const NUM = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT']

/** 4명까지 = 네 컷(세로), 5명부터 = 크게 한 컷(가로) */
export const crewIsSheet = (n: number) => n <= 4
export function crewPrompt(n: number, mood: CrewMood, bg: CrewBg): string {
  const id = `Keep every person's own identity exactly: face shape, face width, features, skin tone, age, hairstyle, glasses. Do not mix, beautify or slim faces. Exactly ${NUM[n]} people, one per reference photo: do not add, repeat or drop anyone. Each keeps clothes similar to their reference. Natural relative body sizes, consistent light and camera, correct hands. Friendly, fully clothed, non-romantic. No text, no logo.`
  if (crewIsSheet(n)) return `Create a Korean self photo-booth sheet: exactly 4 equal photos in a 2x2 grid with a clean white frame. Every one of the 4 photos shows the SAME ${NUM[n]} friends together (the people in the ${n} reference photos), squeezed close, chest-up, faces large, whole heads visible. The poses change in every photo: ${CREW_POSE[mood].four}. Background: ${CREW_BG_PROMPT[bg]}, bright flat flash. ${id}`
  const front = Math.floor(n / 2)
  return `Create ONE realistic photo-booth picture of exactly ${NUM[n]} friends together: the people in the ${n} reference photos. Two rows, ${front} in front and ${n - front} behind, squeezed close, all faces large and fully visible, whole heads visible, ${CREW_POSE[mood].one}. Background: ${CREW_BG_PROMPT[bg]}, bright flat flash. ${id}`
}
