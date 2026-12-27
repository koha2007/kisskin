// AI 사진 놀이 4종 — 코드·크레딧·프롬프트 한 곳 (2026-12-26 운영자 확정)
//   caricature 캐리커처 1 · emotion 표정 이모티콘 16개 2(12/28 운영자, 1→2) · cells 칸마다 다른 메이크업 2 · crew 얼굴 사진으로 모이기 2
// 서버(functions/api/photo-studio.ts)와 화면이 같이 쓴다. 화면은 코드만 보내고 프롬프트는 서버가 만든다.
import type { MakeupStyleId } from '../makeup/styles'

export type StudioKind = 'caricature' | 'emotion' | 'cells' | 'crew'
export const STUDIO_COST: Record<StudioKind, number> = { caricature: 1, emotion: 2, cells: 2, crew: 2 }

export type CariStyle = 'paint' | 'toon' | 'ink'
export type CariLevel = 'cute' | 'fun' | 'wild'
export const CARI_STYLES: { id: CariStyle; ko: string; en: string }[] = [
  { id: 'paint', ko: '유화', en: 'Oil paint' }, { id: 'toon', ko: '만화', en: 'Cartoon' }, { id: 'ink', ko: '선화', en: 'Ink line' },
]
export const CARI_LEVELS: { id: CariLevel; ko: string; en: string }[] = [
  { id: 'cute', ko: '귀엽게', en: 'Cute' }, { id: 'fun', ko: '재밌게', en: 'Funny' }, { id: 'wild', ko: '확 과장', en: 'Extreme' },
]

// 표정 16개 (2026-12-26 운영자: 내 사진으로 이모티콘 16개). 문구 근거 = 카카오 임티연구소 "최근 6개월간 자주 쓰인 키워드 100개"(2022-11 글):
//   가장 큰 말 ㅋㅋ·사랑해·고맙습니다·ㅠㅠ·잘자 → 다음 네·후덜덜·굿모닝·오케이·흥칫뿡·생일·엄지척·화이팅. '아 네…' = 2026 카카오 연말결산 키워드 '시큰둥'.
// 글씨는 AI 가 틀리므로 그리게 하지 않고 화면·저장 때 우리 글꼴로 얹는다. act = 그림 지시(느낌표만).
export type EmoStyle = 'photo' | 'toon'
export const EMO_STYLES: { id: EmoStyle; ko: string; en: string }[] = [
  { id: 'photo', ko: '사진 그대로', en: 'Real photo' }, { id: 'toon', ko: '만화', en: 'Cartoon' },
]
export const EMOTIONS: { capKo: string; capEn: string; act: string }[] = [
  { capKo: '굿모닝!', capEn: 'Good morning!', act: 'good morning: big friendly wave, bright fresh smile, a small smiling yellow sun beside the head' },
  { capKo: 'ㅋㅋㅋ', capEn: 'LOL', act: 'bursting out laughing, eyes shut, tears of joy flying, yellow burst lines' },
  { capKo: '사랑해', capEn: 'Love you', act: 'love: finger heart hand, three floating pink hearts' },
  { capKo: '고맙습니다', capEn: 'Thank you', act: 'thank you: polite bow with both palms together, face still visible with a grateful smile, small sparkles' },
  { capKo: '넵!', capEn: 'Yes!', act: 'yes sir: crisp salute, wide alert eyes, short yellow shine lines' },
  { capKo: '최고!', capEn: 'The best!', act: 'thumbs up with a proud wink, yellow shine lines' },
  { capKo: '생일 축하해', capEn: 'Happy birthday', act: 'happy birthday: holding a small cake with one lit candle, falling confetti, delighted smile' },
  { capKo: '화이팅!', capEn: 'You got this!', act: 'cheering on: raised fist, determined eyes, small orange flame' },
  { capKo: '후덜덜', capEn: 'Eek!', act: 'trembling with shock: wide eyes, open wobbly mouth, both hands on cheeks, blue shiver lines on both sides, blue sweat drops' },
  { capKo: 'ㅠㅠ', capEn: 'Boohoo', act: 'crying hard: wavy streams of tears, splashing drops' },
  { capKo: '미안해', capEn: 'Sorry', act: 'sorry: palms pressed together in front of the face, one eye closed, one big blue sweat drop' },
  { capKo: '아 네…', capEn: 'Oh. Okay.', act: 'unimpressed: blank deadpan half-closed eyes, flat mouth, three grey dots beside the head' },
  { capKo: '흥칫뿡', capEn: 'Hmph!', act: 'sulking: arms crossed, puffed cheeks, looking away, white steam puffs and a red cross-shaped anger vein mark' },
  { capKo: '오케이!', capEn: 'OK!', act: 'okay: big OK hand sign held up next to one eye, cheerful grin, small green check mark' },
  { capKo: '퇴근!', capEn: 'Off work!', act: 'off work: both arms thrown up in joy, a work bag flying beside, yellow burst lines' },
  { capKo: '잘 자', capEn: 'Good night', act: 'good night: sleeping with the head on a pillow, small moon and blue Z Z Z' },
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

const EMO_LIKE = 'LIKENESS comes from this person’s own traits: hairstyle, hair texture and hairline, eye shape, brows, smile, jaw, glasses, facial hair, freckles or moles if they have them, skin tone and real adult age. Do not turn them into a generic pretty face.'
const EMO_STYLE_PROMPT: Record<EmoStyle, string> = {
  photo: `Make photo stickers from the adult in the reference photo. ${EMO_LIKE} STYLE: real photograph look, real skin and hair, like cut-out studio photos of this same person acting out each emotion with a big funny expression, slightly enlarged head, bust only. Only the emotion marks are drawn, as flat bright comic doodles. The face is a photo, not a drawing.`,
  toon: `Turn the adult in the reference photo into a cute messenger emoticon character. ${EMO_LIKE} STYLE: big-head cartoon bust, bold clean dark outlines, flat bright colors, big readable face, comic acting. Do not copy any existing character or artist.`,
}
/** 16개 = 8개짜리 시트 2장(half 0 · 1). 한 장에 16개를 넣으면 얼굴이 작아져 닮음이 떨어진다 */
export const emotionPrompt = (style: EmoStyle, half: 0 | 1) => `${EMO_STYLE_PROMPT[style]} Make ONE sticker sheet: exactly 8 separate stickers in a strict grid of 2 columns and 4 rows, the SAME person in all 8, same clothes, in reading order: ${EMOTIONS.slice(half * 8, half * 8 + 8).map((e, i) => `${i + 1}) ${e.act}`).join('; ')}. Emotion marks sit close to the head. Thick white die-cut border around each sticker including its marks, wide empty margins, no overlap, nothing cropped, every sticker centered in its own cell, plain solid light lavender background (#d3bcf8) with no shadow. Fully clothed. No words or letters except the Zs.`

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
