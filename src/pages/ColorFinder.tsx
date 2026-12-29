// 색으로 찾기 — /color-finder/ · /en/color-finder/ (2026-11-29)
// ─────────────────────────────────────────────────────────────────
// 운영자 11/29: 색상표에서 원하는 색을 고르면 → 그 색의 입술·볼·눈 제품 1개씩 + 메이크업 룩 + AI 메이크업.
// 레이아웃(시안 v3, casting/mockups/color-finder-v3.png — 리서치: Baymard·NN/g·Fenty·Rare Beauty·Nykaa):
//   한 페이지 = 색상표(위·PC 왼쪽 고정) + 결과(아래·PC 오른쪽, 고르면 즉시 바뀜, '뒤로' 없음)
//   직접 고르기(사진에서 뽑기·컬러휠·코드) = 아래에서 올라오는 시트 / 발라 보기 = 같은 페이지 아래 단계
// 무료 미리보기 = MediaPipe 입술·볼(기기 안, 0원 — 눈은 이 엔진에서 어색해서 AI 에서만).
// AI = /api/makeup-edit pool 'color'(크레딧 1개) — 화면 세트(buildSet)를 그대로 프롬프트로(promptColorSet).
// 생성 후 결과의 입술 색을 다시 재서 일치도를 보여 준다(11/29 시험: 틴트·글로시는 오차가 커질 수 있다).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { ToolsNav, ToolsFooter } from '../components/ToolsLayout'
import { isMerchantMonetized } from '../config/affiliate'
import AiFinish from '../components/edit/AiFinish'
import { pickImage } from '../lib/nativePicker'
import { DropHint, PhotoDrop } from '../components/ui/PhotoDrop'
import { MyPhotoSlot } from '../components/ui/MyPhotoSlot'
import { trackEvent } from '../lib/analytics'
import { trackAffiliateClick } from '../lib/affiliate/track'
import { trackCheckoutReturn } from '../lib/purchaseTracking'
import { savePendingSelfieFromSrc, takePendingSelfie, keepPendingSelfie, carriedPhoto, forgetMyPhoto, rememberMyPhoto } from '../lib/makeup/pendingSelfie'
import { initEngine, type Engine, type LM } from '../lib/makeup/looksEngine'
import { tintLips, tintCheeks } from '../lib/color-finder/realTint'
import { buildMask } from '../lib/makeup/maskBuilder'
import {
  CHIPS, FAMILIES, DEFAULT_CHIP, buildSet, chipById, familyById, nearestChip, isEyeOnly, deltaEHex, matchPct, rgbToHex,
  type Finish, type Intensity, type Part,
} from '../lib/color-finder/colors'
import { matchProducts, productLinks, searchLinks, type ProductMatch } from '../lib/color-finder/products'
import { promptColorSet } from '../lib/color-finder/prompt'

const DEMO = '/styles/looks/spring-blush-before.webp'
const PENDING = 'color:pending'

const KO = {
  kicker: 'COLOR PICK · 컬러 픽', title: '바르고 싶은 색,', title2: '내 얼굴에 먼저.',
  lead: '색을 누르면 얼굴에 바로 발라져요.',
  tryFree: '내 얼굴로 해보기 · 무료', aiSub: '입술·볼·눈 세트 · 크레딧 1개', prodTitle: (n: string) => `${n} 제품`,
  fromPhoto: '📷 사진에서 색 뽑기', eyesNote: '눈은 AI 완성본에서 보여요', shopBtn: '찾아보기',
  finish: { all: '전체', matte: '매트', glossy: '글로시', tint: '틴트' } as Record<Finish, string>,
  axis: '밝게 → 진하게', hot: '요즘 많이 고른 색', direct: '📷🎨 직접 고르기',
  save: '♡ 내 팔레트에 저장', saved: '♥ 저장됨', myPalette: '내 팔레트',
  where: '이 색을', part: { lips: '💋 입술', cheeks: '🌸 볼', eyes: '👁 눈' } as Record<Part, string>,
  partName: { lips: '입술', cheeks: '볼', eyes: '눈' } as Record<Part, string>,
  setTitle: (n: string) => `${n}로 완성하는 3가지`,
  rel: { same: '같은 색', family: '같은 계열', pair: '어울리는 색' },
  more: (n: number) => `${n}개 더 보기`, less: '접기',
  noProduct: '이 색 제품은 정리 중이에요. 이 색으로 검색해 보세요.',
  coupang: '쿠팡에서 찾기', yesstyle: 'YesStyle(해외)', buy: '쿠팡', buyGlobal: '해외',
  match: (p: number) => `일치 ${p}%`,
  looks: '이 색과 비슷한 룩', howto: '방법 보기 →',
  tryTitle: '내 얼굴에 발라 보기', tryLead: '무료 미리보기는 입술·볼만, AI 완성본은 눈까지 세트 그대로 만들어요.',
  intensity: { daily: '데일리', defined: '또렷', bold: '과감' } as Record<Intensity, string>,
  camera: '셀카 찍기', gallery: '사진 고르기', change: '사진 바꾸기', backDemo: '예시 모델로 돌아가기',
  demo: '예시 모델(AI 생성)이에요. 내 사진으로 바꾸면 바로 대 볼 수 있어요.',
  loading: '얼굴 찾는 중… (처음 한 번 10초 안팎)', noFace: '얼굴을 찾지 못했어요. 정면 사진으로 바꿔 주세요.', engineErr: '인식 도구를 불러오지 못했어요. 새로고침해 주세요.', badFile: '사진을 읽지 못했어요. 다른 사진으로 해 주세요.',
  compare: '누르고 있으면 원래 얼굴', needOwn: '내 사진을 넣으면 AI 완성본을 만들 수 있어요.',
  aiMatch: (p: number) => `입술 색 일치 ${p}%`, aiMatchLow: '고른 색과 꽤 달라요. AI 가 조명·피부톤에 맞춰 색을 바꿀 때가 있어요. 다시 만들면 크레딧 1개가 더 들어요.',
  note: '화면·조명에 따라 실제 색과 조금 다를 수 있어요. 얼굴 인식은 이 기기 안에서만 하고, 사진은 AI 완성본을 만들 때만 보내며 저장하지 않아요.',
  sheetTitle: '색 직접 고르기', close: '닫기 ✕', tabPhoto: '📷 사진에서', tabWheel: '🎨 컬러휠', tabCode: '# 코드',
  photoHint: '옷·소품·네일·좋아하는 룩 사진 어디든 누르세요.', pickPhoto: '사진 올리기',
  snapTo: '가장 가까운 색', farWarn: '메이크업에 잘 쓰지 않는 색이라 가장 가까운 색으로 맞췄어요.',
  useColor: '이 색으로 찾기', codeHint: '#EC6B4E 처럼 입력',
  eyeMore: '👁 눈 화장 색 더 보기 — 골드·카키·블루·라벤더·그레이', eyeAdded: '▲ 색상표 아래에 눈 화장 색(골드·카키·블루·라벤더·그레이)이 열렸어요',
}
const EN: typeof KO = {
  kicker: 'COLOR PICK', title: 'Pick a colour,', title2: 'see it on your face.',
  lead: 'Tap a colour and it goes straight onto the face.',
  tryFree: 'Try it on my face · free', aiSub: 'Lips, cheeks & eyes set · 1 credit', prodTitle: (n: string) => `${n} products`,
  fromPhoto: '📷 Pick a colour from a photo', eyesNote: 'Eyes show in the AI finish', shopBtn: 'Shop',
  finish: { all: 'All', matte: 'Matte', glossy: 'Glossy', tint: 'Tint' },
  axis: 'Light → Deep', hot: 'Trending', direct: '📷🎨 Pick your own',
  save: '♡ Save to my palette', saved: '♥ Saved', myPalette: 'My palette',
  where: 'Wear it on', part: { lips: '💋 Lips', cheeks: '🌸 Cheeks', eyes: '👁 Eyes' },
  partName: { lips: 'Lips', cheeks: 'Cheeks', eyes: 'Eyes' },
  setTitle: (n: string) => `3 ways to wear ${n}`,
  rel: { same: 'Same colour', family: 'Same family', pair: 'Goes with it' },
  more: (n: number) => `${n} more`, less: 'Less',
  noProduct: 'We’re still curating products in this colour. Search it here for now.',
  coupang: 'Coupang (Korea)', yesstyle: 'Find on YesStyle', buy: 'Korea', buyGlobal: 'Global',
  match: (p: number) => `${p}% match`,
  looks: 'Looks in a similar colour', howto: 'How-to →',
  tryTitle: 'Try it on your face', tryLead: 'The free preview shows lips and cheeks; the AI finish makes the whole set, eyes included.',
  intensity: { daily: 'Everyday', defined: 'Defined', bold: 'Bold' },
  camera: 'Take a selfie', gallery: 'Choose a photo', change: 'Change photo', backDemo: 'Back to the sample model',
  demo: 'This is a sample model (AI-generated). Add your photo to try it on yourself.',
  loading: 'Finding your face… (about 10s the first time)', noFace: 'We couldn’t find a face. Try a front-facing photo.', engineErr: 'The tool failed to load. Please refresh.', badFile: 'Couldn’t read that photo. Please try another.',
  compare: 'Hold to see the original', needOwn: 'Add your own photo to make an AI finish.',
  aiMatch: (p: number) => `Lip colour ${p}% match`, aiMatchLow: 'Quite different from your colour — the AI sometimes shifts colour to suit the light and skin tone. Making it again uses 1 more credit.',
  note: 'Colours can look slightly different on screen and in different light. Face detection runs on this device; your photo is sent only to make the AI finish and is not stored.',
  sheetTitle: 'Pick your own colour', close: 'Close ✕', tabPhoto: '📷 From photo', tabWheel: '🎨 Wheel', tabCode: '# Code',
  photoHint: 'Tap anywhere on an outfit, accessory, nail or look photo.', pickPhoto: 'Upload a photo',
  snapTo: 'Closest colour', farWarn: 'That colour is rare in makeup, so we matched the closest one.',
  useColor: 'Find this colour', codeHint: 'e.g. #EC6B4E',
  eyeMore: '👁 More eye colours — gold, khaki, blue, lavender, gray', eyeAdded: '▲ Eye colours (gold, khaki, blue, lavender, gray) are now open in the chart',
}

// 비슷한 색의 기존 9가지 룩(방법 페이지 /looks/{id}/ 가 있다)
const LOOKS_BY_FAMILY: Record<string, string[]> = {
  red: ['douyin', 'bold-lip', 'blood-lip'], coral: ['date-soft', 'natural-glow', 'spring-blush'],
  orange: ['date-soft', 'summer-glow', 'natural-glow'], pink: ['kpop-idol', 'wedding-bride', 'festival-glitter'],
  rose: ['wedding-guest', 'wedding-bride', 'date-soft'], nude: ['natural-glow', 'id-photo', 'cloud-skin'],
  brown: ['id-photo', 'wedding-guest', 'autumn-berry'], plum: ['smoky-berry', 'autumn-berry', 'grunge'],
  // 11/30 눈 전용 계열
  gold: ['wedding-bride', 'metallic-eye', 'natural-glow'], khaki: ['grunge', 'metallic-eye', 'natural-glow'],
  blue: ['maximalist-eye', 'winter-frost', 'grunge'], lavender: ['festival-glitter', 'winter-frost', 'kpop-idol'], gray: ['grunge', 'metallic-eye', 'winter-frost'],
}
const LOOK_NAME: Record<string, [string, string]> = {
  'bold-lip': ['볼드 립', 'Bold Lip'], 'blood-lip': ['블러드 립', 'Blood Lip'], 'winter-frost': ['윈터 프로스트', 'Winter Frost'],
  'spring-blush': ['스프링 블러시', 'Spring Blush'], 'summer-glow': ['썸머 글로우', 'Summer Glow'], 'natural-glow': ['내추럴 글로우', 'Natural Glow'],
  'kpop-idol': ['K-팝 아이돌', 'K-pop Idol'], 'blush-draping': ['블러시 드레이핑', 'Blush Draping'], 'autumn-berry': ['오텀 베리', 'Autumn Berry'],
  'cloud-skin': ['클라우드 스킨', 'Cloud Skin'], 'metallic-eye': ['메탈릭 아이', 'Metallic Eye'], grunge: ['그런지', 'Grunge'], 'maximalist-eye': ['맥시멀 아이', 'Maximalist Eye'],
  'date-soft': ['소개팅 · 데이트', 'First Date'], 'wedding-guest': ['하객 메이크업', 'Wedding Guest'], 'wedding-bride': ['웨딩 신부', 'Wedding Bride'],
  'id-photo': ['증명사진 · 면접', 'ID Photo & Interview'], douyin: ['도우인 메이크업', 'Douyin Makeup'], 'smoky-berry': ['스모키 베리 글램', 'Smoky Berry Glam'],
  'festival-glitter': ['글리터 페스티벌', 'Festival Glitter'],
}

// 12/27 모바일에서 턱·입술이 잘리던 것 — 세로 사진을 가로로 긴 칸에 꽉 채우면 절반만 보였다.
// 얼굴(이마~턱)이 칸 안에 항상 들어오게 크기·위치를 정한다. 얼굴이 칸보다 크면 줄이고, 남는 옆은 같은 사진을 흐리게 깐다.
interface FaceBox { top: number; bottom: number; cx: number }
const DEMO_FACE: FaceBox = { top: 0.21, bottom: 0.73, cx: 0.5 }
const GUESS_FACE: FaceBox = { top: 0.1, bottom: 0.8, cx: 0.5 } // 얼굴을 찾기 전
const faceBoxOf = (lm: LM[]): FaceBox => {
  const xs = lm.map((p) => p.x), ys = lm.map((p) => p.y)
  const top = Math.min(...ys), bottom = Math.max(...ys), h = bottom - top
  return { top: Math.max(0, top - h * 0.12), bottom: Math.min(1, bottom + h * 0.1), cx: (Math.min(...xs) + Math.max(...xs)) / 2 }
}
/** 칸(W×H)에 사진(w×h)을 놓을 자리(px) */
function framePhoto(W: number, H: number, w: number, h: number, f: FaceBox) {
  const s = Math.min(Math.max(W / w, H / h), H / ((f.bottom - f.top) * h))
  const dw = w * s, dh = h * s
  const place = (box: number, d: number, c: number) => (d <= box ? (box - d) / 2 : Math.min(0, Math.max(box - d, box / 2 - c * d)))
  return { width: dw, height: dh, left: place(W, dw, f.cx), top: place(H, dh, (f.top + f.bottom) / 2) }
}

const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const im = new Image(); im.crossOrigin = 'anonymous'
  im.onload = () => res(im); im.onerror = () => rej(new Error('img')); im.src = src
})

/** 결과 사진의 입술 색(중앙값) — 입술 마스크 안쪽 픽셀만 */
function measureLips(eng: Engine, img: HTMLImageElement): string | null {
  const res = eng.faceLandmarker.detect(img)
  const lm = res.faceLandmarks?.[0]; if (!lm) return null
  const w = img.naturalWidth, h = img.naturalHeight
  const mask = buildMask(lm, w, h, ['lips'], { feather: 1 })
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })!; ctx.drawImage(img, 0, 0)
  const px = ctx.getImageData(0, 0, w, h).data
  const mk = mask.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data
  const rs: number[] = [], gs: number[] = [], bs: number[] = []
  for (let i = 0; i < px.length; i += 16) if (mk[i] > 200) { rs.push(px[i]); gs.push(px[i + 1]); bs.push(px[i + 2]) }
  if (rs.length < 50) return null
  const med = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1]
  return rgbToHex(med(rs), med(gs), med(bs))
}

function Swatch({ hex, size = 'h-10 w-10', round = false }: { hex: string; size?: string; round?: boolean }) {
  return <span className={`block shrink-0 ${size} ${round ? 'rounded-full' : 'rounded-md'} ring-1 ring-black/10`} style={{ background: hex, boxShadow: 'inset 0 -6px 10px -6px rgba(0,0,0,.25)' }} />
}

// 12/1 단순화(시안 v4 A안 — MAC·Sephora형): 얼굴 먼저 → 부위 → 색 계열 → 색 5개, 버튼 2개.
// 뺀 것: 질감 필터·계절 표시·내 팔레트·강도 3단·비교표·위 고정 색 줄·아래 고정 버튼. 질감=전체, 강도=데일리 고정.
const FINISH: Finish = 'all'
const INTENSITY: Intensity = 'daily'

export default function ColorFinder() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const T = isEn ? EN : KO
  const base = isEn ? '/en/color-finder/' : '/color-finder/'
  const lp = isEn ? '/en' : ''

  const [chipId, setChipId] = useState(DEFAULT_CHIP)
  const [hero, setHero] = useState<Part>('lips')
  const [sheet, setSheet] = useState(false)
  const [photo, setPhoto] = useState<string | null>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'noface' | 'error'>('loading')
  const [err, setErr] = useState<string | null>(null)
  const [peek, setPeek] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [aiLip, setAiLip] = useState<{ hex: string; pct: number } | null>(null)
  const engRef = useRef<Promise<Engine> | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const [frame, setFrame] = useState<{ w: number; h: number } | null>(null)
  const [face, setFace] = useState<{ img: HTMLImageElement; box: FaceBox } | null>(null)
  const aiRef = useRef<HTMLDivElement>(null)
  const lmRef = useRef<{ img: HTMLImageElement; lm: LM[] | null } | null>(null)

  const chip = chipById(chipId) ?? chipById(DEFAULT_CHIP)!
  const set = useMemo(() => buildSet(chip, hero), [chip, hero])
  const cname = isEn ? chip.en : chip.ko

  // URL ?c=coral-3&on=lips · 결제/로그인 복귀(resume)
  useEffect(() => { const t = window.setTimeout(() => {
    const q = new URLSearchParams(window.location.search)
    if (q.get('paid') === '1') { trackCheckoutReturn(); setRefresh((n) => n + 1) }
    const qc = q.get('c'); if (qc && chipById(qc)) setChipId(qc)
    const qo = q.get('on') as Part | null; if (qo === 'lips' || qo === 'cheeks' || qo === 'eyes') setHero(qo)
    if (qc && chipById(qc) && isEyeOnly(chipById(qc)!)) setHero('eyes') // 눈 전용 색은 눈에만
    if (q.get('resume') === '1' || q.get('paid') === '1') {
      const ph = takePendingSelfie(); if (ph) { setPhoto(ph); keepPendingSelfie(ph) }
      try {
        const st = JSON.parse(sessionStorage.getItem(PENDING) || 'null') as { chipId: string; hero: Part } | null
        if (st && chipById(st.chipId)) { setChipId(st.chipId); setHero(st.hero) }
      } catch { /* noop */ }
      setTimeout(() => aiRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 400)
    }
  }, 0); return () => window.clearTimeout(t) }, [])

  // 같은 탭에서 이미 올린 사진이 있으면 이어 쓴다
  useEffect(() => { const t = window.setTimeout(() => { const ph = carriedPhoto(); if (ph) setPhoto((p) => p ?? ph) }, 0); return () => window.clearTimeout(t) }, [])

  // 사진 + 얼굴 인식
  useEffect(() => {
    let off = false
    ;(async () => {
      try {
        const im = await loadImg(photo ?? DEMO)
        if (off) return
        setImg(im); setStatus('loading')
        if (!engRef.current) engRef.current = initEngine()
        await engRef.current
        if (!off) setStatus('ready')
      } catch { if (!off) setStatus('error') }
    })()
    return () => { off = true }
  }, [photo])

  useEffect(() => {
    const el = frameRef.current; if (!el) return
    const ro = new ResizeObserver(() => setFrame({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // 무료 미리보기 렌더
  useEffect(() => {
    const c = canvasRef.current; if (!c || !img) return
    if (status !== 'ready' || peek) { c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d')!.drawImage(img, 0, 0); return }
    let off = false
    engRef.current?.then((eng) => {
      if (off) return
      // 12/1 자연스러운 미리보기 — 원래 입술·볼의 명암·결·광택은 두고 색만 옮긴다(realTint)
      if (lmRef.current?.img !== img) {
        const found = eng.faceLandmarker.detect(img).faceLandmarks?.[0] ?? null
        lmRef.current = { img, lm: found }
        if (found && photo) setFace({ img, box: faceBoxOf(found) })
      }
      const lm = lmRef.current.lm
      const w = img.naturalWidth, h = img.naturalHeight
      c.width = w; c.height = h
      const ctx = c.getContext('2d', { willReadFrequently: true })!; ctx.drawImage(img, 0, 0)
      if (!lm) { setStatus('noface'); return }
      tintCheeks(ctx, lm, w, h, set.cheeks.hex, hero === 'cheeks' ? 0.44 : 0.32)
      tintLips(ctx, lm, w, h, set.lips.hex)
    })
    return () => { off = true }
  }, [img, status, peek, set, hero, photo])

  const pick = (id: string, from: string, on: Part = hero) => {
    const c = chipById(id)
    const where = c && isEyeOnly(c) ? 'eyes' : on // 눈 전용 색(블루·카키…)은 자동으로 눈에
    setChipId(id); setHero(where); setAiLip(null)
    trackEvent('color_pick', { chip: id, on: where, from })
  }
  // 입술·볼로 바꾸는데 지금 색이 눈 전용이면 → 가장 가까운 입술·볼 색으로
  const changeHero = (p: Part) => {
    setHero(p); setAiLip(null)
    if (p !== 'eyes' && isEyeOnly(chip)) setChipId(nearestChip(chip.hex).chip.id)
    trackEvent('color_part', { chip: chip.id, on: p })
  }
  // 계열을 바꾸면 같은 밝기 칸으로
  const pickFamily = (famId: string) => {
    const row = CHIPS.filter((c) => c.family === famId)
    const next = row[Math.min(chip.step, row.length - 1)]
    if (next) pick(next.id, 'family')
  }
  const choosePhoto = async (mode: 'camera' | 'gallery') => { const f = await pickImage(mode); if (f) await takePhoto(f, mode) }
  const takePhoto = async (file: File, mode: 'camera' | 'gallery' | 'drop') => {
    const url = URL.createObjectURL(file)
    const ok = await savePendingSelfieFromSrc(url)
    const small = ok ? takePendingSelfie() : null
    URL.revokeObjectURL(url)
    if (!small) { setErr(T.badFile); return }
    keepPendingSelfie(small); rememberMyPhoto(small); setStatus('loading'); setPhoto(small); setErr(null); setAiLip(null)
    trackEvent('makeup_photo', { mode, store: 'color' })
  }
  const stash = useCallback(() => {
    if (photo) keepPendingSelfie(photo)
    try { sessionStorage.setItem(PENDING, JSON.stringify({ chipId, hero })) } catch { /* noop */ }
  }, [photo, chipId, hero])
  const onAiResult = useCallback(async (image: string) => {
    try {
      const eng = await (engRef.current ?? (engRef.current = initEngine()))
      const im = await loadImg(image)
      const got = measureLips(eng, im)
      if (got) { const pct = matchPct(deltaEHex(got, set.lips.hex)); setAiLip({ hex: got, pct }); trackEvent('color_ai_match', { chip: chip.id, pct }) }
    } catch { /* 측정 실패는 조용히 */ }
  }, [set.lips.hex, chip.id])
  const goShop = (merchant: 'coupang' | 'yesstyle', part: Part, slot: number) =>
    trackAffiliateClick({ merchant, category: part, pageType: 'color_finder', pageSlug: chip.id, slot })

  const famRow = CHIPS.filter((c) => c.family === chip.family)
  const families = FAMILIES.filter((f) => !f.eyeOnly || hero === 'eyes')
  // 한국어 = 쿠팡, 영어 = YesStyle(해외) — 버튼은 하나만
  const shop: 'coupang' | 'yesstyle' = isEn ? 'yesstyle' : 'coupang'
  const heroColor = hero === 'lips' ? set.lips : hero === 'cheeks' ? set.cheeks : null
  const heroHex = heroColor ? heroColor.hex : set.eyes.lid
  const heroName = heroColor ? (isEn ? heroColor.en : heroColor.ko) : (isEn ? set.eyes.en : set.eyes.ko)

  // 이 색 추천 제품 3개 — 고른 부위 먼저, 나머지 두 부위(세트). 버튼은 하나씩(12/1 운영자: 1개 → 3개)
  const recs = ([hero, ...(['lips', 'cheeks', 'eyes'] as Part[]).filter((p) => p !== hero)]).map((part) => {
    const c = part === 'lips' ? set.lips : part === 'cheeks' ? set.cheeks : null
    const hexT = c ? c.hex : set.eyes.lid
    const name = c ? (isEn ? c.en : c.ko) : (isEn ? set.eyes.en : set.eyes.ko)
    const top: ProductMatch | undefined = matchProducts(part, hexT, FINISH)[0]
    const search = searchLinks(part, nearestChip(hexT, part === 'eyes').chip, isEn)
    return { part, hexT, name, top, search, href: top ? productLinks(top.product)[shop] : search[shop] }
  })
  const looks = LOOKS_BY_FAMILY[chip.family] ?? []
  const peekOff = () => setPeek(false)
  const spot = img && frame ? framePhoto(frame.w, frame.h, img.naturalWidth, img.naturalHeight, face?.img === img ? face.box : photo ? GUESS_FACE : DEMO_FACE) : null

  return (
    <div className="font-display bg-background-light min-h-screen text-navy">
      <ToolsNav />
      <PhotoDrop isEn={isEn} onFiles={([f]) => void takePhoto(f, 'drop')} />
      <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <section className="pt-3 md:pt-10">
          <p className="hidden text-[11px] font-bold uppercase tracking-[0.18em] text-primary-dark md:block">{T.kicker}</p>
          <h1 className="text-[22px] md:mt-1 md:text-4xl font-extrabold leading-[1.15] tracking-tight break-keep">{T.title} <span className="text-primary-dark">{T.title2}</span></h1>
          <p className="mt-0.5 text-[13px] text-slate-600 break-keep md:mt-1 md:text-[14px]">{T.lead}</p>
          <MyPhotoSlot slim className="mt-3 max-w-[640px]" photo={photo} isEn={isEn} onPick={(m) => void choosePhoto(m)} onClear={() => { setStatus('loading'); setPhoto(null); forgetMyPhoto(); setAiLip(null) }} clearLabel={isEn ? 'Use the sample' : '예시 모델로'}>{err && <p role="alert" className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-[13px] font-bold">{err}</p>}</MyPhotoSlot>
        </section>

        <div className="mt-3 grid gap-3 md:mt-4 md:grid-cols-[minmax(0,440px)_minmax(0,1fr)] md:items-start md:gap-8">
          {/* 얼굴 — 누르고 있으면 원래 얼굴 */}
          <div ref={frameRef} className="relative h-[38vh] max-h-[560px] min-h-[260px] select-none overflow-hidden rounded-2xl bg-slate-200 md:h-[clamp(420px,calc(100dvh-360px),600px)] md:max-h-none"
            style={{ WebkitTouchCallout: 'none' }}
            onPointerDown={() => status === 'ready' && setPeek(true)} onPointerUp={peekOff} onPointerLeave={peekOff} onPointerCancel={peekOff} onContextMenu={(e) => e.preventDefault()}>
            <img src={photo ?? DEMO} alt="" aria-hidden="true" draggable={false} className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl" />
            <canvas ref={canvasRef} className={`absolute max-w-none ${spot ? '' : 'invisible'}`} style={spot ?? undefined} />
            <div className="absolute inset-x-2.5 top-2.5 flex flex-wrap items-start justify-between gap-1.5">
            <span className="flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12.5px] font-extrabold shadow-sm">
              <Swatch hex={heroHex} size="h-3.5 w-3.5" round />{peek ? (isEn ? 'Original' : '원래 얼굴') : `${T.partName[hero]} · ${heroName}`}
            </span>
            {status === 'ready' && <span className="rounded-full bg-navy/75 px-2.5 py-1.5 text-[11px] font-bold text-white">{T.compare}</span>}
            {hero === 'eyes' && !peek && <span className="rounded-full bg-navy/80 px-2.5 py-1 text-[11px] font-bold text-white">{T.eyesNote}</span>}
            </div>
            {!photo && <span className="absolute bottom-3 left-3 text-[10.5px] font-semibold text-white drop-shadow">{isEn ? 'Sample model (AI-generated)' : '예시 모델(AI 생성)'}</span>}
            {status === 'loading' && <p className="absolute inset-x-0 bottom-0 bg-navy/80 py-2 text-center text-sm font-bold text-white">{T.loading}</p>}
            {status === 'noface' && <p className="absolute inset-x-0 bottom-0 bg-primary py-2 text-center text-sm font-bold text-ink">{T.noFace}</p>}
            {status === 'error' && <p className="absolute inset-x-0 bottom-0 bg-primary py-2 text-center text-sm font-bold text-ink">{T.engineErr}</p>}
          </div>

          {/* 고르기 + 버튼 */}
          <div className="min-w-0">
            <div className="grid grid-cols-3 overflow-hidden rounded-xl border-[1.5px] border-navy text-[14px] font-extrabold" role="radiogroup" aria-label={T.where}>
              {(['lips', 'cheeks', 'eyes'] as Part[]).map((p) => (
                <button key={p} type="button" role="radio" aria-checked={hero === p} onClick={() => changeHero(p)}
                  className={`py-2.5 ${hero === p ? 'bg-navy text-white' : 'bg-white'}`}>{T.partName[p]}</button>
              ))}
            </div>

            <div className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0" role="radiogroup" aria-label={isEn ? 'Colour family' : '색 계열'}>
              {families.map((f) => {
                const on = f.id === chip.family
                const mid = CHIPS.find((c) => c.family === f.id && c.step === 2)
                return (
                  <button key={f.id} type="button" role="radio" aria-checked={on} onClick={() => pickFamily(f.id)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-bold ${on ? 'border-navy bg-indigo-50 text-navy' : 'border-slate-300 bg-white text-slate-600'}`}>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: mid?.hex }} />{isEn ? f.en : f.ko}
                  </button>
                )
              })}
            </div>

            <div className="mt-2.5 grid grid-cols-5 gap-1" role="radiogroup" aria-label={isEn ? 'Shade' : '색'}>
              {famRow.map((c) => {
                const on = c.id === chip.id
                return (
                  <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => pick(c.id, 'chart')} className="flex flex-col items-center gap-1.5">
                    <span className={`block h-11 w-11 rounded-full md:h-14 md:w-14 ${on ? 'ring-2 ring-navy ring-offset-[3px]' : 'ring-1 ring-black/10'}`}
                      style={{ background: c.hex, boxShadow: 'inset 0 -6px 10px -6px rgba(0,0,0,.25)' }} />
                    <span className={`text-center text-[11px] leading-tight break-keep ${on ? 'font-extrabold text-navy' : 'font-semibold text-slate-500'}`}>{isEn ? c.en : c.ko}</span>
                  </button>
                )
              })}
            </div>
            <div className="mt-1 text-right">
              <button type="button" onClick={() => setSheet(true)} className="text-[11.5px] font-bold text-slate-500 underline underline-offset-4">{T.fromPhoto}</button>
            </div>

            <div ref={aiRef} className="mt-2 space-y-2 scroll-mt-20">
              <AiFinish isEn={isEn} base={base} pool="color" ready={!!photo && !!img}
                compact={{ sub: T.aiSub, onBlocked: () => void choosePhoto('gallery') }}
                build={() => (img ? { source: img, prompt: promptColorSet(set, FINISH, INTENSITY), styleId: `${chip.id}:${hero}:${FINISH}:${INTENSITY}` } : null)}
                before={photo} name={cname} desc={`${T.partName.lips} ${isEn ? set.lips.en : set.lips.ko} · ${T.partName.cheeks} ${isEn ? set.cheeks.en : set.cheeks.ko} · ${T.partName.eyes} ${isEn ? set.eyes.en : set.eyes.ko}`}
                onStash={stash} resetKey={`${photo?.length}:${chip.id}:${hero}`} refreshKey={refresh} onResult={onAiResult} />
              {aiLip && (
                <div className={`flex items-center gap-3 px-3 py-2.5 ${aiLip.pct >= 88 ? 'bg-emerald-50' : 'bg-amber-50'}`}>
                  <Swatch hex={set.lips.hex} size="h-7 w-7" /><span className="text-slate-400">→</span><Swatch hex={aiLip.hex} size="h-7 w-7" />
                  <div className="text-[12px] font-bold leading-snug"><p className={aiLip.pct >= 88 ? 'text-emerald-800' : 'text-amber-800'}>{aiLip.pct >= 88 ? '✓ ' : ''}{T.aiMatch(aiLip.pct)}</p>{aiLip.pct < 88 && <p className="font-semibold text-slate-600 break-keep">{T.aiMatchLow}</p>}</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 첫 화면 아래: 제품 하나 + 비슷한 룩 */}
        <section className="mt-10 border-t border-slate-200 pt-6">
          <h2 className="text-lg font-extrabold md:text-xl">{T.prodTitle(cname)}</h2>
          <ul className="mt-3 grid gap-2 md:grid-cols-3">
            {recs.map((r, i) => (
              <li key={r.part} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
                {r.part === 'eyes'
                  ? <span className="flex h-11 w-11 shrink-0 overflow-hidden rounded-lg ring-1 ring-black/10"><span className="flex-1" style={{ background: set.eyes.lid }} /><span className="flex-1" style={{ background: set.eyes.crease }} /></span>
                  : <Swatch hex={r.top?.product.hex ?? r.hexT} size="h-11 w-11" round={r.part === 'cheeks'} />}
                <div className="min-w-0 flex-1">
                  {r.top ? (<>
                    <p className="text-[11px] font-semibold text-slate-500">{T.partName[r.part]} · {isEn ? r.top.product.brandEn : r.top.product.brand}</p>
                    <p className="truncate text-[13.5px] font-extrabold">{isEn ? r.top.product.nameEn : r.top.product.name} · {r.top.product.shade}</p>
                  </>) : (<>
                    <p className="text-[11px] font-semibold text-slate-500">{T.partName[r.part]}</p>
                    <p className="truncate text-[13.5px] font-extrabold">{r.name} {r.search.label.split(' ').slice(1).join(' ')}</p>
                  </>)}
                </div>
                <a href={r.href} target="_blank" rel="noopener sponsored" onClick={() => goShop(shop, r.part, i)}
                  className="shrink-0 rounded-lg border-[1.5px] border-navy px-3 py-2 text-[12.5px] font-extrabold">{T.shopBtn}</a>
              </li>
            ))}
          </ul>
          {/* 12/1 운영자: Amazon·YesStyle '제휴 아님' 문구 삭제(법적 의무 없음). 쿠팡 파트너스 고지는 의무라 쿠팡 링크일 때만 한 줄 */}
          {isMerchantMonetized(shop) && <p className="mt-2 text-[11px] leading-relaxed text-slate-400" role="note">{shop === 'coupang' ? '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.' : 'Links on this page are affiliate links; we may earn a commission at no extra cost to you.'}</p>}

          {looks.length > 0 && (
            <div className="mt-6">
              <h2 className="text-base font-extrabold">{T.looks}</h2>
              <div className="mt-2 grid grid-cols-3 gap-1.5 md:max-w-xl">
                {looks.map((id) => (
                  <a key={id} href={`${lp}/looks/${id}/`} className="group relative block overflow-hidden rounded-lg">
                    <img src={`/styles/looks/${id}-after.webp`} alt={`${isEn ? LOOK_NAME[id]?.[1] : LOOK_NAME[id]?.[0]} — AI`} loading="lazy" className="aspect-[3/4] w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-2 pb-1.5 pt-5 text-[11px] font-extrabold text-white">{isEn ? LOOK_NAME[id]?.[1] : LOOK_NAME[id]?.[0]}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
          <p className="mt-6 text-[11px] leading-relaxed text-slate-500 break-keep">{T.note}</p>
        </section>
      </main>

      {sheet && <PickSheet T={T} isEn={isEn} initialHero={hero} onClose={() => setSheet(false)} onPick={(id, on) => { pick(id, 'direct', on); setSheet(false) }} />}
      <ToolsFooter />
    </div>
  )
}

function PickSheet({ T, isEn, onClose, onPick, initialHero }: { T: typeof KO; isEn: boolean; onClose: () => void; onPick: (id: string, on: Part) => void; initialHero: Part }) {
  const [hero, setHero] = useState<Part>(initialHero)
  const [tab, setTab] = useState<'photo' | 'wheel' | 'code'>('photo')
  const [hex, setHex] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [src, setSrc] = useState<string | null>(null)
  const [dot, setDot] = useState<{ x: number; y: number } | null>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  useEffect(() => () => { if (src) URL.revokeObjectURL(src) }, [src])

  const sample = (e: React.MouseEvent<HTMLImageElement>) => {
    const im = imgRef.current; if (!im) return
    const r = im.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight
    const ctx = c.getContext('2d', { willReadFrequently: true })!; ctx.drawImage(im, 0, 0)
    const px = Math.round(x * c.width), py = Math.round(y * c.height), R = Math.max(2, Math.round(c.width / 150))
    const d = ctx.getImageData(Math.max(0, px - R), Math.max(0, py - R), R * 2, R * 2).data
    let rr = 0, gg = 0, bb = 0, n = 0
    for (let i = 0; i < d.length; i += 4) { rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; n++ }
    if (!n) return
    setHex(rgbToHex(rr / n, gg / n, bb / n)); setDot({ x: x * 100, y: y * 100 })
  }
  const upload = async () => {
    const f = await pickImage('gallery'); if (f) loadFile(f)
  }
  const loadFile = (f: File) => {
    setTab('photo'); setSrc(URL.createObjectURL(f)); setHex(null); setDot(null)
  }
  const near = hex ? nearestChip(hex, hero === 'eyes') : null
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={T.sheetTitle}>
      <PhotoDrop isEn={isEn} onFiles={([f]) => loadFile(f)} />
      <button type="button" aria-label={T.close} onClick={onClose} className="absolute inset-0 bg-navy/40" />
      <div className="absolute inset-x-0 bottom-0 mx-auto max-h-[88vh] max-w-lg overflow-y-auto overflow-x-hidden rounded-t-2xl bg-white px-4 pb-6 pt-2.5">
        <div className="mx-auto mb-3 h-1 w-10 rounded bg-slate-300" />
        <div className="flex items-center justify-between"><p className="text-base font-black">{T.sheetTitle}</p><button type="button" onClick={onClose} className="text-[12px] font-bold text-slate-500">{T.close}</button></div>
        <div className="mt-3 grid grid-cols-3 border-[1.5px] border-navy text-[12px] font-extrabold">
          {(['photo', 'wheel', 'code'] as const).map((k) => <button key={k} type="button" onClick={() => setTab(k)} className={`py-2 ${tab === k ? 'bg-navy text-white' : ''}`}>{k === 'photo' ? T.tabPhoto : k === 'wheel' ? T.tabWheel : T.tabCode}</button>)}
        </div>
        {tab === 'photo' && (
          <div className="mt-3">
            {src ? (
              <div className="relative overflow-hidden rounded-xl">
                <img ref={imgRef} src={src} alt="" onClick={sample} className="block max-h-[40vh] w-full cursor-crosshair object-contain bg-slate-100" />
                {dot && hex && <span className="pointer-events-none absolute h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-lg" style={{ left: `${dot.x}%`, top: `${dot.y}%`, background: hex }} />}
              </div>
            ) : (
              <button type="button" onClick={() => void upload()} className="flex h-40 w-full items-center justify-center rounded-xl border-2 border-dashed border-slate-300 text-sm font-bold text-slate-500">{T.pickPhoto}</button>
            )}
            <DropHint isEn={isEn} className="mt-2 text-slate-600" />
            <p className="mt-2 text-[12px] text-slate-600">{T.photoHint}</p>
            {src && <button type="button" onClick={() => void upload()} className="mt-1 text-[12px] font-bold underline underline-offset-4">{T.pickPhoto}</button>}
          </div>
        )}
        {tab === 'wheel' && (
          <label className="mt-4 flex items-center gap-3">
            <input type="color" value={hex ?? '#EC6B4E'} onChange={(e) => setHex(e.target.value.toUpperCase())} className="h-24 w-24 cursor-pointer rounded-lg border border-slate-300" />
            <span className="text-[13px] font-bold">{hex ?? '#EC6B4E'}</span>
          </label>
        )}
        {tab === 'code' && (
          <div className="mt-4 flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder={T.codeHint} className="min-w-0 flex-1 border-[1.5px] border-slate-300 px-3 py-2.5 text-[14px] font-bold tracking-wider" />
            <button type="button" onClick={() => { const m = /^#?([0-9a-f]{6})$/i.exec(code.trim()); if (m) setHex(`#${m[1].toUpperCase()}`) }} className="border-[1.5px] border-navy px-4 text-[13px] font-extrabold">OK</button>
          </div>
        )}
        {near && hex && (
          <div className="mt-3 flex items-center gap-3 bg-slate-50 p-3">
            <Swatch hex={hex} size="h-9 w-9" /><span className="text-slate-400">→</span><Swatch hex={near.chip.hex} size="h-9 w-9" />
            <div className="text-[12px] leading-snug"><p className="font-extrabold">{T.snapTo}: {isEn ? `${familyById(near.chip.family).en} · ${near.chip.en}` : `${familyById(near.chip.family).ko} · ${near.chip.ko}`}</p>
              {near.dE > 20 && <p className="font-semibold text-amber-700 break-keep">{T.farWarn}</p>}</div>
          </div>
        )}
        <div className="mt-3 flex items-center gap-1.5">
          <span className="mr-1 shrink-0 text-[12px] font-extrabold">{T.where}</span>
          {(['lips', 'cheeks', 'eyes'] as Part[]).map((p) => <button key={p} type="button" onClick={() => setHero(p)} className={`flex-1 border py-2 text-[12px] font-extrabold ${hero === p ? 'border-navy bg-navy text-white' : 'border-slate-300'}`}>{T.part[p]}</button>)}
        </div>
        <button type="button" disabled={!near} onClick={() => near && onPick(near.chip.id, hero)} className="mt-3 w-full bg-primary py-3.5 text-[15px] font-black text-ink disabled:opacity-40">{T.useColor}</button>
      </div>
    </div>
  )
}
