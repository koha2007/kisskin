// 꾸미기 스티커 — 직접 그린 벡터(100×100). 화면 버튼(SVG)과 저장본(canvas Path2D)이 같은 경로를 쓴다.
export type VecId = 'heart' | 'star' | 'sparkle' | 'flower' | 'ribbon' | 'smile' | 'cherry' | 'crown'
export interface Vec { ko: string; en: string; paths: { d: string; fill: string }[] }

const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`
const petals = [0, 72, 144, 216, 288].map((a) => {
  const t = ((a - 90) * Math.PI) / 180
  return circle(+(50 + 23 * Math.cos(t)).toFixed(1), +(50 + 23 * Math.sin(t)).toFixed(1), 18)
}).join('')

export const VEC: Record<VecId, Vec> = {
  heart: { ko: '하트', en: 'Heart', paths: [{ d: 'M50 88C18 64 8 48 8 32C8 18 18 10 30 10C39 10 46 15 50 23C54 15 61 10 70 10C82 10 92 18 92 32C92 48 82 64 50 88Z', fill: '#ef4da0' }] },
  star: { ko: '별', en: 'Star', paths: [{ d: 'M50 8L62.5 35.5L92 39L70 59.5L76 89L50 74L24 89L30 59.5L8 39L37.5 35.5Z', fill: '#ffd23f' }] },
  sparkle: { ko: '반짝', en: 'Sparkle', paths: [{ d: 'M42 8C46 38 54 46 84 50C54 54 46 62 42 92C38 62 30 54 6 50C30 46 38 38 42 8Z', fill: '#ffb7dc' }, { d: 'M82 8C83 19 85 21 96 22C85 23 83 25 82 36C81 25 79 23 68 22C79 21 81 19 82 8Z', fill: '#ffd23f' }] },
  flower: { ko: '꽃', en: 'Flower', paths: [{ d: petals, fill: '#ff9cc7' }, { d: circle(50, 50, 13), fill: '#ffd23f' }] },
  ribbon: { ko: '리본', en: 'Ribbon', paths: [{ d: 'M46 52L28 90L44 82L52 60L58 82L74 90L54 52Z', fill: '#c4177c' }, { d: 'M50 42C38 20 16 14 10 22C4 32 6 56 14 62C24 66 42 56 50 46C58 56 76 66 86 62C94 56 96 32 90 22C84 14 62 20 50 42Z', fill: '#ef4da0' }, { d: circle(50, 44, 10), fill: '#ffb7dc' }] },
  smile: { ko: '스마일', en: 'Smile', paths: [{ d: circle(50, 50, 40), fill: '#ffd23f' }, { d: circle(36, 42, 5) + circle(64, 42, 5) + 'M28 56C32 76 68 76 72 56L66 56C62 67 38 67 34 56Z', fill: '#18141a' }] },
  cherry: { ko: '체리', en: 'Cherry', paths: [{ d: 'M60 10C44 24 34 40 30 60L35 62C40 44 48 32 59 21C62 36 66 48 72 58L77 55C69 42 66 28 65 12Z', fill: '#2f8f5b' }, { d: circle(30, 72, 17) + circle(74, 70, 17), fill: '#e0263f' }, { d: circle(24, 66, 4) + circle(68, 64, 4), fill: '#ffc9d0' }] },
  crown: { ko: '왕관', en: 'Crown', paths: [{ d: 'M12 28L31 48L50 16L69 48L88 28L80 80L20 80Z', fill: '#ffd23f' }, { d: circle(50, 64, 6) + circle(33, 65, 4) + circle(67, 65, 4), fill: '#ef4da0' }] },
}
export const VEC_IDS = Object.keys(VEC) as VecId[]

export const PHRASES: { ko: string[]; en: string[] } = {
  ko: ['오늘의 나!', '우리 최고', '사랑해', '찐친 인증', '생일 축하해', '해피 뉴 이어'],
  en: ['It’s me!', 'Best friends', 'Love you', 'Good day', 'Happy birthday', 'Happy New Year'],
}
