// 꾸미기 스티커 — 직접 그린 벡터(100×100). 화면 버튼(SVG)과 저장본(canvas Path2D)이 같은 경로를 쓴다.
export type VecId = 'heart' | 'star' | 'sparkle' | 'flower' | 'ribbon' | 'smile' | 'cherry' | 'crown'
  | 'daisy' | 'butterfly' | 'bolt' | 'cloud' | 'moon' | 'kiss' | 'note' | 'flame'
  | 'bunny' | 'cat' | 'shades' | 'heartglasses' | 'blush' | 'tear' | 'halo' | 'whisker'
  | 'sheep' | 'pouch' | 'hat' | 'cake' | 'balloon' | 'gift' | 'sun' | 'clover'
export interface Vec { ko: string; en: string; paths: { d: string; fill: string }[] }

const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`
const petals = [0, 72, 144, 216, 288].map((a) => {
  const t = ((a - 90) * Math.PI) / 180
  return circle(+(50 + 23 * Math.cos(t)).toFixed(1), +(50 + 23 * Math.sin(t)).toFixed(1), 18)
}).join('')
const daisy = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
  const t = (a * Math.PI) / 180
  return circle(+(50 + 27 * Math.cos(t)).toFixed(1), +(50 + 27 * Math.sin(t)).toFixed(1), 14)
}).join('')
const HEART = (x: number, y: number, k: number) => `M${x} ${y + 38 * k}C${x - 32 * k} ${y + 14 * k} ${x - 42 * k} ${y - 2 * k} ${x - 42 * k} ${y - 18 * k}C${x - 42 * k} ${y - 32 * k} ${x - 32 * k} ${y - 40 * k} ${x - 20 * k} ${y - 40 * k}C${x - 11 * k} ${y - 40 * k} ${x - 4 * k} ${y - 35 * k} ${x} ${y - 27 * k}C${x + 4 * k} ${y - 35 * k} ${x + 11 * k} ${y - 40 * k} ${x + 20 * k} ${y - 40 * k}C${x + 32 * k} ${y - 40 * k} ${x + 42 * k} ${y - 32 * k} ${x + 42 * k} ${y - 18 * k}C${x + 42 * k} ${y - 2 * k} ${x + 32 * k} ${y + 14 * k} ${x} ${y + 38 * k}Z`

export const VEC: Record<VecId, Vec> = {
  heart: { ko: '하트', en: 'Heart', paths: [{ d: 'M50 88C18 64 8 48 8 32C8 18 18 10 30 10C39 10 46 15 50 23C54 15 61 10 70 10C82 10 92 18 92 32C92 48 82 64 50 88Z', fill: '#ef4da0' }] },
  star: { ko: '별', en: 'Star', paths: [{ d: 'M50 8L62.5 35.5L92 39L70 59.5L76 89L50 74L24 89L30 59.5L8 39L37.5 35.5Z', fill: '#ffd23f' }] },
  sparkle: { ko: '반짝', en: 'Sparkle', paths: [{ d: 'M42 8C46 38 54 46 84 50C54 54 46 62 42 92C38 62 30 54 6 50C30 46 38 38 42 8Z', fill: '#ffb7dc' }, { d: 'M82 8C83 19 85 21 96 22C85 23 83 25 82 36C81 25 79 23 68 22C79 21 81 19 82 8Z', fill: '#ffd23f' }] },
  flower: { ko: '꽃', en: 'Flower', paths: [{ d: petals, fill: '#ff9cc7' }, { d: circle(50, 50, 13), fill: '#ffd23f' }] },
  ribbon: { ko: '리본', en: 'Ribbon', paths: [{ d: 'M46 52L28 90L44 82L52 60L58 82L74 90L54 52Z', fill: '#c4177c' }, { d: 'M50 42C38 20 16 14 10 22C4 32 6 56 14 62C24 66 42 56 50 46C58 56 76 66 86 62C94 56 96 32 90 22C84 14 62 20 50 42Z', fill: '#ef4da0' }, { d: circle(50, 44, 10), fill: '#ffb7dc' }] },
  smile: { ko: '스마일', en: 'Smile', paths: [{ d: circle(50, 50, 40), fill: '#ffd23f' }, { d: circle(36, 42, 5) + circle(64, 42, 5) + 'M28 56C32 76 68 76 72 56L66 56C62 67 38 67 34 56Z', fill: '#18141a' }] },
  cherry: { ko: '체리', en: 'Cherry', paths: [{ d: 'M60 10C44 24 34 40 30 60L35 62C40 44 48 32 59 21C62 36 66 48 72 58L77 55C69 42 66 28 65 12Z', fill: '#2f8f5b' }, { d: circle(30, 72, 17) + circle(74, 70, 17), fill: '#e0263f' }, { d: circle(24, 66, 4) + circle(68, 64, 4), fill: '#ffc9d0' }] },
  crown: { ko: '왕관', en: 'Crown', paths: [{ d: 'M12 28L31 48L50 16L69 48L88 28L80 80L20 80Z', fill: '#ffd23f' }, { d: circle(50, 64, 6) + circle(33, 65, 4) + circle(67, 65, 4), fill: '#ef4da0' }] },
  daisy: { ko: '데이지', en: 'Daisy', paths: [{ d: daisy + circle(50, 50, 24), fill: '#ffffff' }, { d: circle(50, 50, 14), fill: '#ffc21f' }] },
  butterfly: { ko: '나비', en: 'Butterfly', paths: [{ d: 'M48 48C40 20 14 10 8 24C4 38 22 54 48 52ZM52 48C60 20 86 10 92 24C96 38 78 54 52 52Z', fill: '#8f6be8' }, { d: 'M48 52C26 52 16 68 24 80C34 90 48 74 49 56ZM52 52C74 52 84 68 76 80C66 90 52 74 51 56Z', fill: '#c3adf7' }, { d: 'M47 30C47 26 53 26 53 30L53 76C53 80 47 80 47 76Z', fill: '#3b2a6b' }] },
  bolt: { ko: '번개', en: 'Bolt', paths: [{ d: 'M58 6L20 56L46 56L38 94L80 40L53 40Z', fill: '#ffd23f' }] },
  cloud: { ko: '구름', en: 'Cloud', paths: [{ d: 'M26 74A18 18 0 0 1 24 38A24 24 0 0 1 68 32A21 21 0 0 1 76 74Z', fill: '#a9d5f2' }] },
  moon: { ko: '달', en: 'Moon', paths: [{ d: 'M62 10A41 41 0 1 0 90 68A34 34 0 0 1 62 10Z', fill: '#ffd23f' }] },
  kiss: { ko: '입술', en: 'Kiss', paths: [{ d: 'M6 48C20 34 32 26 40 26C45 26 48 29 50 32C52 29 55 26 60 26C68 26 80 34 94 48C80 68 66 76 50 76C34 76 20 68 6 48Z', fill: '#e0264f' }, { d: 'M18 48C32 44 42 46 50 48C58 46 68 44 82 48C70 53 60 54 50 54C40 54 30 53 18 48Z', fill: '#8e0f2f' }] },
  note: { ko: '음표', en: 'Music', paths: [{ d: 'M34 16L84 8L84 66A13 11 0 1 1 74 56L74 28L44 33L44 76A13 11 0 1 1 34 66Z', fill: '#4a7be0' }] },
  flame: { ko: '불꽃', en: 'Fire', paths: [{ d: 'M52 6C56 26 82 38 80 64C79 82 66 94 50 94C33 94 20 82 20 64C20 50 28 42 32 32C38 36 40 42 41 48C48 38 54 24 52 6Z', fill: '#ff6a2b' }, { d: 'M51 50C54 60 66 64 65 76C64 85 58 90 50 90C42 90 35 85 35 76C35 66 48 62 51 50Z', fill: '#ffd23f' }] },
  bunny: { ko: '토끼 귀', en: 'Bunny ears', paths: [{ d: 'M38 92C18 70 12 28 24 10C36 2 48 44 48 88ZM62 92C82 70 88 28 76 10C64 2 52 44 52 88Z', fill: '#fdf6f9' }, { d: 'M38 78C26 60 21 32 27 20C35 18 42 50 42 78ZM62 78C74 60 79 32 73 20C65 18 58 50 58 78Z', fill: '#ff9cc7' }] },
  cat: { ko: '고양이 귀', en: 'Cat ears', paths: [{ d: 'M6 78L14 22L42 56ZM94 78L86 22L58 56Z', fill: '#2b242e' }, { d: 'M14 66L19 37L33 55ZM86 66L81 37L67 55Z', fill: '#ff9cc7' }] },
  shades: { ko: '선글라스', en: 'Sunglasses', paths: [{ d: 'M2 34L98 34L96 46C95 64 86 72 74 72C62 72 55 62 53 48L47 48C45 62 38 72 26 72C14 72 5 64 4 46Z', fill: '#18141a' }, { d: 'M14 42L26 42L18 58C15 54 14 48 14 42ZM64 42L76 42L68 58C65 54 64 48 64 42Z', fill: '#6f6775' }] },
  heartglasses: { ko: '하트 안경', en: 'Heart glasses', paths: [{ d: HEART(26, 51, 0.6) + HEART(74, 51, 0.6) + 'M44 42L56 42L56 49L44 49Z', fill: '#ef4da0' }, { d: HEART(26, 50, 0.4) + HEART(74, 50, 0.4), fill: '#ffb7dc' }] },
  blush: { ko: '볼터치', en: 'Blush', paths: [{ d: 'M4 50A18 12 0 1 0 40 50A18 12 0 1 0 4 50ZM60 50A18 12 0 1 0 96 50A18 12 0 1 0 60 50Z', fill: '#ff8fb8' }, { d: 'M13 55L18 44L21 45L16 56ZM23 55L28 44L31 45L26 56ZM69 55L74 44L77 45L72 56ZM79 55L84 44L87 45L82 56Z', fill: '#e0447f' }] },
  tear: { ko: '눈물', en: 'Tear', paths: [{ d: 'M50 8C62 32 78 48 78 66A28 28 0 0 1 22 66C22 48 38 32 50 8Z', fill: '#59b4f0' }, { d: 'M34 62A16 16 0 0 0 46 80L48 74A11 11 0 0 1 40 62Z', fill: '#ffffff' }] },
  halo: { ko: '천사 링', en: 'Halo', paths: [{ d: 'M4 50A46 18 0 1 0 96 50A46 18 0 1 0 4 50ZM18 48A32 9 0 1 1 82 48A32 9 0 1 1 18 48Z', fill: '#ffd23f' }] },
  whisker: { ko: '고양이 수염', en: 'Whiskers', paths: [{ d: 'M43 42L57 42L50 51ZM2 34L30 43L29 47L1 39ZM1 54L29 52L29 56L1 59ZM98 34L70 43L71 47L99 39ZM99 54L71 52L71 56L99 59Z', fill: '#18141a' }, { d: 'M36 56C38 66 48 66 50 58C52 66 62 66 64 56L60 56C59 61 53 61 52 54L48 54C47 61 41 61 40 56Z', fill: '#18141a' }] },
  sheep: { ko: '양(2027)', en: 'Sheep (2027)', paths: [{ d: 'M34 76L42 76L42 94L34 94ZM60 76L68 76L68 94L60 94Z', fill: '#4a3b40' }, { d: circle(28, 52, 17) + circle(44, 36, 18) + circle(64, 38, 18) + circle(76, 56, 16) + circle(62, 70, 17) + circle(40, 70, 17) + circle(52, 54, 20), fill: '#fff8ee' }, { d: 'M14 40C14 30 38 30 38 42C38 58 34 66 26 66C18 66 14 56 14 40ZM4 40C8 34 14 38 16 44C10 48 4 46 4 40ZM48 40C44 34 38 38 36 44C42 48 48 46 48 40Z', fill: '#4a3b40' }, { d: circle(21, 48, 3) + circle(31, 48, 3), fill: '#ffffff' }] },
  pouch: { ko: '복주머니', en: 'Lucky pouch', paths: [{ d: 'M36 32C10 46 6 92 50 92C94 92 90 46 64 32Z', fill: '#e0263f' }, { d: 'M30 12C38 18 42 12 50 12C58 12 62 18 70 12L64 32L36 32Z', fill: '#c4177c' }, { d: 'M32 28L68 28L68 37L32 37ZM50 48L64 64L50 80L36 64Z', fill: '#ffd23f' }] },
  hat: { ko: '고깔모자', en: 'Party hat', paths: [{ d: 'M50 14L82 86C62 94 38 94 18 86Z', fill: '#8f6be8' }, { d: 'M41 34L59 34L64 46L36 46ZM30 59L70 59L75 71L25 71Z', fill: '#ffd23f' }, { d: circle(50, 13, 10), fill: '#ef4da0' }] },
  cake: { ko: '케이크', en: 'Cake', paths: [{ d: 'M12 54L88 54L88 92L12 92Z', fill: '#ffb7dc' }, { d: 'M12 48L88 48L88 62C80 74 72 62 63 66C54 76 46 62 37 66C28 74 20 62 12 64Z', fill: '#fffaf3' }, { d: 'M46 26L54 26L54 48L46 48Z', fill: '#4a9be0' }, { d: 'M50 4C58 13 57 22 50 22C43 22 42 13 50 4Z', fill: '#ff8a3d' }] },
  balloon: { ko: '풍선', en: 'Balloon', paths: [{ d: 'M48 76L52 76L54 96L46 96Z', fill: '#8d848b' }, { d: 'M50 6C72 6 82 22 82 38C82 56 66 70 54 74L58 82L42 82L46 74C34 70 18 56 18 38C18 22 28 6 50 6Z', fill: '#ef4da0' }, { d: 'M32 34C32 24 38 18 45 17L46 22C41 24 37 28 37 35Z', fill: '#ffd3e8' }] },
  gift: { ko: '선물', en: 'Gift', paths: [{ d: 'M14 48L86 48L86 92L14 92Z', fill: '#36b37e' }, { d: 'M8 32L92 32L92 50L8 50Z', fill: '#2a9467' }, { d: 'M43 32L57 32L57 92L43 92ZM50 32C44 12 24 8 22 20C22 30 38 32 50 32ZM50 32C56 12 76 8 78 20C78 30 62 32 50 32Z', fill: '#ffd23f' }] },
  sun: { ko: '해', en: 'Sunrise', paths: [{ d: 'M8 72A42 42 0 0 1 92 72Z', fill: '#ff6a2b' }, { d: 'M46 8L54 8L52 24L48 24ZM14 22L21 17L30 32L26 35ZM86 22L79 17L70 32L74 35ZM4 78L96 78L96 85L4 85ZM18 90L82 90L82 96L18 96Z', fill: '#ffb13d' }] },
  clover: { ko: '네잎클로버', en: 'Clover', paths: [{ d: 'M48 50C52 66 56 80 66 92L60 95C50 84 46 68 44 52Z', fill: '#24784a' }, { d: circle(35, 34, 17) + circle(65, 34, 17) + circle(35, 62, 17) + circle(65, 62, 17) + circle(50, 48, 14), fill: '#3fb06c' }] },
}
export const VEC_GROUPS: { id: 'basic' | 'face' | 'party'; ko: string; en: string; ids: VecId[] }[] = [
  { id: 'basic', ko: '기본', en: 'Basic', ids: ['heart', 'star', 'sparkle', 'ribbon', 'flower', 'daisy', 'butterfly', 'kiss', 'smile', 'cherry', 'bolt', 'flame', 'moon', 'cloud', 'note', 'clover'] },
  { id: 'face', ko: '얼굴에', en: 'On faces', ids: ['bunny', 'cat', 'heartglasses', 'shades', 'blush', 'whisker', 'halo', 'tear'] },
  { id: 'party', ko: '새해·축하', en: 'Celebrate', ids: ['sheep', 'pouch', 'sun', 'crown', 'hat', 'cake', 'balloon', 'gift'] },
]

export const PHRASES: { ko: string[]; en: string[] } = {
  ko: ['오늘의 나!', '우리 최고', '사랑해', '찐친 인증', '생일 축하해', '새해 복 많이 받아', '2027 시작!'],
  en: ['It’s me!', 'Best friends', 'Love you', 'Good day', 'Happy birthday', 'Happy New Year', 'Hello 2027'],
}
