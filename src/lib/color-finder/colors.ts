// 색으로 찾기 — 색상표 40칩 + 색 계산 + 입술·볼·눈 세트 조합 (2026-11-29)
// ─────────────────────────────────────────────────────────────────
// 운영자 11/29: "색상표에서 원하는 색을 고르면 그 톤의 화장품·메이크업·제품 + AI 메이크업."
// · 화면 = 8계열 × 5단계(밝게→진하게) 40칩. 메이크업에 실제로 쓰는 색만(형광 초록 같은 건 없다).
// · 이름은 숫자 대신 기분 이름(Baymard·Nykaa: 숫자보다 이름이 색을 알려 준다).
// · 고른 색 = "주인공" 1곳(입술/볼/눈), 나머지 두 곳은 아래 규칙으로 자동 → 화면 세트 = AI 생성 세트.
// · 색 차이는 CIEDE2000(LipstickByColor 와 같은 방식).

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type Part = 'lips' | 'cheeks' | 'eyes'
export type Finish = 'all' | 'matte' | 'glossy' | 'tint'
export type Intensity = 'daily' | 'defined' | 'bold'

/** eyeOnly = 아이섀도 전용 계열(11/30 A안) — '이 색을 → 눈'일 때만 색상표에 나온다. 입술·볼 세트에는 쓰지 않는다. */
export interface Family { id: string; ko: string; en: string; eyeOnly?: boolean }
export interface Chip {
  id: string
  family: string
  /** 0 = 가장 밝게 … 4 = 가장 진하게 */
  step: number
  hex: string
  ko: string
  en: string
  seasons: Season[]
}

export const FAMILIES: Family[] = [
  { id: 'red', ko: '레드', en: 'Red' },
  { id: 'coral', ko: '코랄', en: 'Coral' },
  { id: 'orange', ko: '오렌지', en: 'Orange' },
  { id: 'pink', ko: '핑크', en: 'Pink' },
  { id: 'rose', ko: '로즈', en: 'Rose' },
  { id: 'nude', ko: '누드', en: 'Nude' },
  { id: 'brown', ko: '브라운', en: 'Brown' },
  { id: 'plum', ko: '플럼', en: 'Plum' },
  // 11/30 A안 — 눈 화장용(블루·그린·골드·그레이 등은 립·볼로는 거의 안 쓴다)
  { id: 'gold', ko: '골드', en: 'Gold', eyeOnly: true },
  { id: 'khaki', ko: '카키', en: 'Khaki', eyeOnly: true },
  { id: 'blue', ko: '블루', en: 'Blue', eyeOnly: true },
  { id: 'lavender', ko: '라벤더', en: 'Lavender', eyeOnly: true },
  { id: 'gray', ko: '그레이', en: 'Gray', eyeOnly: true },
]

type Row = [hex: string, ko: string, en: string, seasons: Season[]]
const ROWS: Record<string, Row[]> = {
  red: [
    ['#F28C8C', '수박 젤리', 'Watermelon Jelly', ['spring', 'summer']],
    ['#E85A5A', '토마토', 'Tomato', ['spring']],
    ['#D12B3A', '체리', 'Cherry', ['winter']],
    ['#A81E2E', '레드 와인', 'Red Wine', ['winter', 'autumn']],
    ['#6E1220', '블랙 체리', 'Black Cherry', ['winter']],
  ],
  coral: [
    ['#F7A889', '살구', 'Apricot', ['spring']],
    ['#F4876A', '피치 젤리', 'Peach Jelly', ['spring']],
    ['#EC6B4E', '코랄 젤리', 'Coral Jelly', ['spring', 'autumn']],
    ['#D2523A', '자몽', 'Grapefruit', ['autumn']],
    ['#A83C2A', '테라코타', 'Terracotta', ['autumn']],
  ],
  orange: [
    ['#F9B776', '망고', 'Mango', ['spring']],
    ['#F59A4A', '귤', 'Tangerine', ['spring']],
    ['#E9782C', '오렌지 에이드', 'Orangeade', ['spring', 'autumn']],
    ['#C95A1E', '칠리', 'Chili', ['autumn']],
    ['#96401A', '시나몬', 'Cinnamon', ['autumn']],
  ],
  pink: [
    ['#F7B8CF', '벚꽃', 'Cherry Blossom', ['summer']],
    ['#F28DB2', '핑크 레모네이드', 'Pink Lemonade', ['summer', 'spring']],
    ['#E8619A', '핫 핑크', 'Hot Pink', ['winter', 'summer']],
    ['#CF3F7D', '라즈베리', 'Raspberry', ['winter']],
    ['#A12A60', '푸크시아', 'Fuchsia', ['winter']],
  ],
  rose: [
    ['#E3A6A8', '로즈 밀크', 'Rose Milk', ['summer']],
    ['#D4848A', '말린 장미', 'Dried Rose', ['summer']],
    ['#C0636D', '로즈우드', 'Rosewood', ['summer', 'autumn']],
    ['#A04855', '모브 로즈', 'Mauve Rose', ['autumn', 'winter']],
    ['#7A3341', '버건디 로즈', 'Burgundy Rose', ['winter']],
  ],
  nude: [
    ['#E8C2AE', '크림 베이지', 'Cream Beige', ['spring', 'summer']],
    ['#D9A68E', '밀크티', 'Milk Tea', ['spring']],
    ['#C98B73', '누드 피치', 'Nude Peach', ['spring', 'autumn']],
    ['#B0705B', '토피', 'Toffee', ['autumn']],
    ['#8E5646', '코코아', 'Cocoa', ['autumn']],
  ],
  brown: [
    ['#C99A7E', '카페 라테', 'Café Latte', ['spring', 'autumn']],
    ['#B07A5E', '캐러멜', 'Caramel', ['autumn']],
    ['#94604A', '모카', 'Mocha', ['autumn']],
    ['#774A38', '초콜릿', 'Chocolate', ['autumn']],
    ['#573428', '에스프레소', 'Espresso', ['autumn', 'winter']],
  ],
  plum: [
    ['#C99AB8', '라벤더 밀크', 'Lavender Milk', ['summer']],
    ['#B0739B', '블루베리 요거트', 'Blueberry Yogurt', ['summer']],
    ['#92507D', '베리', 'Berry', ['winter', 'summer']],
    ['#73385F', '플럼', 'Plum', ['winter']],
    ['#4E2342', '블랙베리', 'Blackberry', ['winter']],
  ],
  gold: [
    ['#EAD7AE', '샴페인', 'Champagne', ['spring', 'summer']],
    ['#D8B572', '허니 골드', 'Honey Gold', ['spring', 'autumn']],
    ['#B8924E', '앤틱 골드', 'Antique Gold', ['autumn']],
    ['#8E6B3A', '브론즈', 'Bronze', ['autumn']],
    ['#5E4627', '다크 브론즈', 'Dark Bronze', ['autumn', 'winter']],
  ],
  khaki: [
    ['#CACDA8', '세이지', 'Sage', ['summer', 'autumn']],
    ['#A3A672', '올리브', 'Olive', ['autumn']],
    ['#7E7E4C', '카키', 'Khaki', ['autumn']],
    ['#5D6038', '모스', 'Moss', ['autumn']],
    ['#3F4226', '딥 올리브', 'Deep Olive', ['autumn', 'winter']],
  ],
  blue: [
    ['#AFCBEA', '스카이', 'Sky', ['summer']],
    ['#7499CA', '데님', 'Denim', ['summer']],
    ['#3F64A8', '코발트', 'Cobalt', ['winter']],
    ['#27386B', '네이비', 'Navy', ['winter']],
    ['#171F40', '미드나잇', 'Midnight', ['winter']],
  ],
  lavender: [
    ['#D6C6E8', '라일락', 'Lilac', ['summer']],
    ['#B59ED7', '라벤더', 'Lavender', ['summer']],
    ['#8C6DB9', '바이올렛', 'Violet', ['summer', 'winter']],
    ['#654B8D', '퍼플', 'Purple', ['winter']],
    ['#402E5D', '딥 퍼플', 'Deep Purple', ['winter']],
  ],
  gray: [
    ['#D7D7DA', '실버', 'Silver', ['summer', 'winter']],
    ['#A89E95', '토프', 'Taupe', ['autumn', 'summer']],
    ['#7F7D82', '그레이', 'Gray', ['summer', 'winter']],
    ['#555358', '스모키', 'Smoky', ['winter']],
    ['#302F34', '차콜', 'Charcoal', ['winter']],
  ],
}

export const CHIPS: Chip[] = FAMILIES.flatMap((f) =>
  ROWS[f.id].map(([hex, ko, en, seasons], step) => ({ id: `${f.id}-${step + 1}`, family: f.id, step, hex, ko, en, seasons })),
)
export const chipById = (id: string): Chip | undefined => CHIPS.find((c) => c.id === id)
export const familyById = (id: string): Family => FAMILIES.find((f) => f.id === id)!
export const DEFAULT_CHIP = 'coral-3'

export const SEASON_LABEL: Record<Season, { ko: string; en: string }> = {
  spring: { ko: '봄 웜', en: 'Spring warm' },
  summer: { ko: '여름 쿨', en: 'Summer cool' },
  autumn: { ko: '가을 웜', en: 'Autumn warm' },
  winter: { ko: '겨울 쿨', en: 'Winter cool' },
}

// ── 색 계산 (sRGB D65 ↔ CIELAB) ──
export type Lab = [number, number, number]
const M = [[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]
const MI = [[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.204, 1.057]]
const WHITE = [0.95047, 1, 1.08883]

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
}
export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase()
}
export function rgbToLab(r: number, g: number, b: number): Lab {
  const lin = [r, g, b].map((v) => { const c = v / 255; return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92 })
  const xyz = M.map((row, i) => (row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2]) / WHITE[i])
  const f = xyz.map((t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116))
  return [116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])]
}
export const hexToLab = (hex: string): Lab => rgbToLab(...hexToRgb(hex))
export function labToHex([L, a, b]: Lab): string {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200
  const inv = (t: number) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787)
  const xyz = [inv(fx) * WHITE[0], inv(fy) * WHITE[1], inv(fz) * WHITE[2]]
  const lin = MI.map((row) => row[0] * xyz[0] + row[1] * xyz[1] + row[2] * xyz[2])
  const rgb = lin.map((c) => 255 * (c > 0.0031308 ? 1.055 * Math.max(0, c) ** (1 / 2.4) - 0.055 : 12.92 * c))
  return rgbToHex(rgb[0], rgb[1], rgb[2])
}

/** CIEDE2000 색 차이. 2 미만 ≈ 구분 불가, 2~5 나란히 두면 보임, 5~10 같은 계열 다른 색. */
export function deltaE2000(l1: Lab, l2: Lab): number {
  const [L1, a1, b1] = l1, [L2, a2, b2] = l2
  const rad = Math.PI / 180, deg = 180 / Math.PI
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cb = (C1 + C2) / 2
  const G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)))
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2
  const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2)
  const h1p = (Math.atan2(b1, a1p) * deg + 360) % 360, h2p = (Math.atan2(b2, a2p) * deg + 360) % 360
  const dL = L2 - L1, dC = C2p - C1p
  let dh = h2p - h1p
  if (C1p * C2p === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin((dh / 2) * rad)
  const Lb = (L1 + L2) / 2, Cbp = (C1p + C2p) / 2
  const hb = C1p * C2p === 0 ? h1p + h2p : Math.abs(h1p - h2p) <= 180 ? (h1p + h2p) / 2 : (h1p + h2p + 360) / 2
  const T = 1 - 0.17 * Math.cos((hb - 30) * rad) + 0.24 * Math.cos(2 * hb * rad) + 0.32 * Math.cos((3 * hb + 6) * rad) - 0.2 * Math.cos((4 * hb - 63) * rad)
  const SL = 1 + (0.015 * (Lb - 50) ** 2) / Math.sqrt(20 + (Lb - 50) ** 2), SC = 1 + 0.045 * Cbp, SH = 1 + 0.015 * Cbp * T
  const RT = -2 * Math.sqrt(Cbp ** 7 / (Cbp ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hb - 275) / 25) ** 2)) * rad)
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH))
}
export const deltaEHex = (a: string, b: string) => deltaE2000(hexToLab(a), hexToLab(b))
/** 화면 표시용 일치도(%) — ΔE 0 → 100%, ΔE 3 → 94%, ΔE 10 → 80%. 100 근처만 '거의 같은 색'. */
export const matchPct = (dE: number) => Math.max(0, Math.round(100 - dE * 2))

export const isEyeOnly = (chip: Chip): boolean => !!familyById(chip.family).eyeOnly

/** 아무 색이나 → 가장 가까운 칩 (사진에서 뽑기·컬러휠·코드). withEye=false 면 눈 전용 계열은 뺀다(입술·볼). */
export function nearestChip(hex: string, withEye = false): { chip: Chip; dE: number } {
  const lab = hexToLab(hex)
  let best = CHIPS[0], bestD = Infinity
  for (const c of CHIPS) {
    if (!withEye && isEyeOnly(c)) continue
    const d = deltaE2000(lab, hexToLab(c.hex)); if (d < bestD) { best = c; bestD = d } }
  return { chip: best, dE: bestD }
}

// ── LCh 조작 ──
function toLch([L, a, b]: Lab): [number, number, number] { return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180) / Math.PI] }
function fromLch(L: number, C: number, h: number): Lab { const r = (h * Math.PI) / 180; return [L, C * Math.cos(r), C * Math.sin(r)] }
/** 웜(노랑 쪽) 인가 — Lab 색상각 35° 이상이면 웜, 레드·핑크·로즈·플럼은 대개 쿨 쪽 */
export function isWarm(hex: string): boolean {
  const [, C, h] = toLch(hexToLab(hex))
  if (C < 8) return false // 무채색(실버·그레이·차콜)은 쿨 쪽 — 11/30 눈 전용 색 추가 전엔 이 범위 칩이 없었다
  return h >= 35 && h <= 110
}

export interface SetColor { hex: string; ko: string; en: string; relation: 'same' | 'family' | 'pair' }
export interface EyeColor { lid: string; crease: string; ko: string; en: string; relation: 'same' | 'family' | 'pair' }
export interface ColorSet { hero: Part; chip: Chip; lips: SetColor; cheeks: SetColor; eyes: EyeColor }

const EYE_WARM: EyeColor = { lid: '#D9A68E', crease: '#94604A', ko: '웜 브라운', en: 'warm brown', relation: 'pair' }
const EYE_COOL: EyeColor = { lid: '#C9A3A8', crease: '#7E5866', ko: '모브 브라운', en: 'mauve brown', relation: 'pair' }

function snap(lab: Lab, relation: SetColor['relation']): SetColor {
  const hex = labToHex(lab)
  const n = nearestChip(hex).chip
  return { hex, ko: n.ko, en: n.en, relation }
}

/**
 * 고른 칩 + 주인공 위치 → 입술·볼·눈 세트.
 *   주인공 = 고른 색 그대로('같은 색').
 *   입술 주인공: 볼 = 같은 색상각, 한 톤 밝고 맑게('같은 계열') · 눈 = 웜/쿨 브라운('어울리는 색')
 *   볼 주인공:  입술 = 같은 색상각, 조금 진하게('같은 계열') · 눈 = 웜/쿨 브라운
 *   눈 주인공:  입술 = 같은 웜/쿨의 누드·로즈('어울리는 색') · 볼 = 눈 색을 밝고 맑게('같은 계열')
 * 화면의 세트와 AI 프롬프트가 이 함수 하나에서 나온다(보여 준 것 = 만들어지는 것).
 */
export function buildSet(chip: Chip, hero: Part): ColorSet {
  const [L, C, h] = toLch(hexToLab(chip.hex))
  const warm = isWarm(chip.hex)
  const same: SetColor = { hex: chip.hex, ko: chip.ko, en: chip.en, relation: 'same' }
  // 볼은 진한 립(레드 와인 등)에서도 블러셔답게 — 밝기 최소 66
  const lighter = fromLch(Math.min(86, Math.max(66, L + 14)), C * 0.62, h)
  const deeper = fromLch(Math.max(30, L - 8), Math.min(70, C * 1.08), h)
  if (hero === 'lips') return { hero, chip, lips: same, cheeks: snap(lighter, 'family'), eyes: warm ? EYE_WARM : EYE_COOL }
  if (hero === 'cheeks') return { hero, chip, lips: snap(deeper, 'family'), cheeks: same, eyes: warm ? EYE_WARM : EYE_COOL }
  const lipPair = chipById(warm ? 'nude-3' : 'rose-2')!
  const eyes: EyeColor = { lid: chip.hex, crease: labToHex(fromLch(Math.max(22, L - 22), C * 0.9, h)), ko: chip.ko, en: chip.en, relation: 'same' }
  // 블루·카키·그레이 같은 눈 전용 색을 볼에 옅게 깔면 멍처럼 보인다 → 볼은 웜/쿨에 맞춘 블러셔('어울리는 색')
  const cheekPair = chipById(warm ? 'coral-1' : 'rose-1')!
  const cheeks: SetColor = isEyeOnly(chip) ? { hex: cheekPair.hex, ko: cheekPair.ko, en: cheekPair.en, relation: 'pair' } : snap(lighter, 'family')
  return { hero, chip, lips: { hex: lipPair.hex, ko: lipPair.ko, en: lipPair.en, relation: 'pair' }, cheeks, eyes }
}
