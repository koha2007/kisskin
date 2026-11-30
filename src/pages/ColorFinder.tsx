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
import AffiliateDisclosure from '../components/AffiliateDisclosure'
import AiFinish from '../components/edit/AiFinish'
import { pickImage } from '../lib/nativePicker'
import { trackEvent } from '../lib/analytics'
import { trackAffiliateClick } from '../lib/affiliate/track'
import { trackCheckoutReturn } from '../lib/purchaseTracking'
import { savePendingSelfieFromSrc, takePendingSelfie, keepPendingSelfie, clearPendingSelfie } from '../lib/makeup/pendingSelfie'
import { initEngine, renderLook, type Engine } from '../lib/makeup/looksEngine'
import { buildMask } from '../lib/makeup/maskBuilder'
import type { Look, LipStyle } from '../lib/makeup/looksConfig'
import {
  CHIPS, FAMILIES, DEFAULT_CHIP, SEASON_LABEL, buildSet, chipById, familyById, nearestChip, isEyeOnly, deltaEHex, matchPct, rgbToHex,
  type Chip, type ColorSet, type Finish, type Intensity, type Part,
} from '../lib/color-finder/colors'
import { matchProducts, productLinks, searchLinks, type ProductMatch } from '../lib/color-finder/products'
import { promptColorSet } from '../lib/color-finder/prompt'

const DEMO = '/styles/looks/spring-blush-before.webp'
const PENDING = 'color:pending'
const SAVED_KEY = 'color:palette'

const KO = {
  kicker: 'COLOR PICK · 컬러 픽', title: '바르고 싶은 색,', title2: '먼저 고르세요.',
  lead: '색 하나를 고르면 그 색의 입술·볼·눈 제품과 메이크업을 한 세트로 찾아 드려요.',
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
  kicker: 'COLOR PICK', title: 'Pick the colour', title2: 'you want to wear.',
  lead: 'Choose one colour and get matching lip, cheek and eye products — plus the look — as one set.',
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

// 요즘 많이 고른 색 — 처음엔 시즌 추천(운영 데이터가 쌓이면 color_pick 집계로 교체)
const HOT = new Set(['red-3', 'coral-2', 'coral-3', 'pink-2', 'rose-2', 'rose-3', 'nude-2', 'plum-4'])
// 비슷한 색의 기존 9가지 룩(방법 페이지 /looks/{id}/ 가 있다)
const LOOKS_BY_FAMILY: Record<string, string[]> = {
  red: ['bold-lip', 'blood-lip', 'winter-frost'], coral: ['spring-blush', 'summer-glow', 'natural-glow'],
  orange: ['summer-glow', 'spring-blush', 'natural-glow'], pink: ['kpop-idol', 'blush-draping', 'spring-blush'],
  rose: ['blush-draping', 'autumn-berry', 'cloud-skin'], nude: ['natural-glow', 'cloud-skin', 'summer-glow'],
  brown: ['autumn-berry', 'metallic-eye', 'grunge'], plum: ['autumn-berry', 'grunge', 'maximalist-eye'],
  // 11/30 눈 전용 계열
  gold: ['metallic-eye', 'maximalist-eye', 'natural-glow'], khaki: ['grunge', 'metallic-eye', 'natural-glow'],
  blue: ['maximalist-eye', 'winter-frost', 'grunge'], lavender: ['maximalist-eye', 'winter-frost', 'kpop-idol'], gray: ['grunge', 'metallic-eye', 'winter-frost'],
}
const LOOK_NAME: Record<string, [string, string]> = {
  'bold-lip': ['볼드 립', 'Bold Lip'], 'blood-lip': ['블러드 립', 'Blood Lip'], 'winter-frost': ['윈터 프로스트', 'Winter Frost'],
  'spring-blush': ['스프링 블러시', 'Spring Blush'], 'summer-glow': ['썸머 글로우', 'Summer Glow'], 'natural-glow': ['내추럴 글로우', 'Natural Glow'],
  'kpop-idol': ['K-팝 아이돌', 'K-pop Idol'], 'blush-draping': ['블러시 드레이핑', 'Blush Draping'], 'autumn-berry': ['오텀 베리', 'Autumn Berry'],
  'cloud-skin': ['클라우드 스킨', 'Cloud Skin'], 'metallic-eye': ['메탈릭 아이', 'Metallic Eye'], grunge: ['그런지', 'Grunge'], 'maximalist-eye': ['맥시멀 아이', 'Maximalist Eye'],
}

const LIP_STYLE: Record<Finish, LipStyle> = { all: 'glossy', matte: 'matte', glossy: 'glossy', tint: 'gradient' }
const ALPHA: Record<Intensity, { lip: number; blush: number }> = { daily: { lip: 0.55, blush: 0.2 }, defined: { lip: 0.7, blush: 0.27 }, bold: { lip: 0.85, blush: 0.36 } }
function previewLook(set: ColorSet, finish: Finish, intensity: Intensity): Look {
  const a = ALPHA[intensity]
  return {
    id: `color:${set.chip.id}`, gender: 'female', name: set.chip.en, nameKo: set.chip.ko, point: '',
    lip: { color: set.lips.hex, alpha: a.lip, style: LIP_STYLE[finish] },
    blush: { color: set.cheeks.hex, alpha: set.hero === 'cheeks' ? a.blush * 1.25 : a.blush },
  }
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

export default function ColorFinder() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const T = isEn ? EN : KO
  const base = isEn ? '/en/color-finder/' : '/color-finder/'
  const lp = isEn ? '/en' : ''

  const [chipId, setChipId] = useState(DEFAULT_CHIP)
  const [hero, setHero] = useState<Part>('lips')
  const [finish, setFinish] = useState<Finish>('all')
  const [intensity, setIntensity] = useState<Intensity>('daily')
  const [palette, setPalette] = useState<string[]>([])
  const [openMore, setOpenMore] = useState<Part | null>(null)
  const [sheet, setSheet] = useState(false)
  const [showMini, setShowMini] = useState(false)
  const [photo, setPhoto] = useState<string | null>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'noface' | 'error'>('loading')
  const [err, setErr] = useState<string | null>(null)
  const [peek, setPeek] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [aiLip, setAiLip] = useState<{ hex: string; pct: number } | null>(null)
  const engRef = useRef<Promise<Engine> | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const paletteRef = useRef<HTMLDivElement>(null)
  const tryRef = useRef<HTMLDivElement>(null)

  const chip = chipById(chipId) ?? chipById(DEFAULT_CHIP)!
  const fam = familyById(chip.family)
  const set = useMemo(() => buildSet(chip, hero), [chip, hero])
  const cname = isEn ? chip.en : chip.ko

  // URL ?c=coral-3&on=lips · 결제/로그인 복귀(resume)
  useEffect(() => { const t = window.setTimeout(() => {
    const q = new URLSearchParams(window.location.search)
    if (q.get('paid') === '1') { trackCheckoutReturn(); setRefresh((n) => n + 1) }
    const qc = q.get('c'); if (qc && chipById(qc)) setChipId(qc)
    const qo = q.get('on') as Part | null; if (qo === 'lips' || qo === 'cheeks' || qo === 'eyes') setHero(qo)
    if (qc && chipById(qc) && isEyeOnly(chipById(qc)!)) setHero('eyes') // 눈 전용 색은 눈에만
    try { setPalette(JSON.parse(localStorage.getItem(SAVED_KEY) || '[]')) } catch { /* noop */ }
    if (q.get('resume') === '1' || q.get('paid') === '1') {
      const ph = takePendingSelfie(); if (ph) { setPhoto(ph); keepPendingSelfie(ph) }
      try {
        const st = JSON.parse(sessionStorage.getItem(PENDING) || 'null') as { chipId: string; hero: Part; finish: Finish; intensity: Intensity } | null
        if (st && chipById(st.chipId)) { setChipId(st.chipId); setHero(st.hero); setFinish(st.finish); setIntensity(st.intensity) }
      } catch { /* noop */ }
      setTimeout(() => tryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400)
    }
  }, 0); return () => window.clearTimeout(t) }, [])

  // 색상표가 화면 밖으로 나가면 위에 작은 색 줄(모바일)
  useEffect(() => {
    const el = paletteRef.current; if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setShowMini(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 })
    io.observe(el); return () => io.disconnect()
  }, [])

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

  // 무료 미리보기 렌더
  useEffect(() => {
    const c = canvasRef.current; if (!c || !img) return
    if (status !== 'ready' || peek) { c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d')!.drawImage(img, 0, 0); return }
    let off = false
    engRef.current?.then((eng) => {
      if (off) return
      const r = renderLook(c, img, previewLook(set, finish, intensity), eng)
      if (!r.face) setStatus('noface')
    })
    return () => { off = true }
  }, [img, status, peek, set, finish, intensity])

  const pick = (id: string, from: string, on: Part = hero) => {
    const c = chipById(id)
    const where = c && isEyeOnly(c) ? 'eyes' : on // 눈 전용 색(블루·카키…)은 자동으로 눈에
    setChipId(id); setHero(where); setOpenMore(null); setAiLip(null)
    trackEvent('color_pick', { chip: id, on: where, from })
  }
  // 입술·볼로 바꾸는데 지금 색이 눈 전용이면 → 가장 가까운 입술·볼 색으로
  const changeHero = (p: Part) => {
    setHero(p); setAiLip(null)
    if (p !== 'eyes' && isEyeOnly(chip)) setChipId(nearestChip(chip.hex).chip.id)
    trackEvent('color_part', { chip: chip.id, on: p })
  }
  const toggleSave = () => {
    const next = palette.includes(chip.id) ? palette.filter((x) => x !== chip.id) : [chip.id, ...palette].slice(0, 12)
    setPalette(next); try { localStorage.setItem(SAVED_KEY, JSON.stringify(next)) } catch { /* noop */ }
    if (!palette.includes(chip.id)) trackEvent('color_save', { chip: chip.id })
  }
  const choosePhoto = async (mode: 'camera' | 'gallery') => {
    const file = await pickImage(mode); if (!file) return
    const url = URL.createObjectURL(file)
    const ok = await savePendingSelfieFromSrc(url)
    const small = ok ? takePendingSelfie() : null
    URL.revokeObjectURL(url)
    if (!small) { setErr(T.badFile); return }
    keepPendingSelfie(small); setStatus('loading'); setPhoto(small); setErr(null); setAiLip(null)
    trackEvent('makeup_photo', { mode, store: 'color' })
  }
  const stash = useCallback(() => {
    if (photo) keepPendingSelfie(photo)
    try { sessionStorage.setItem(PENDING, JSON.stringify({ chipId, hero, finish, intensity })) } catch { /* noop */ }
  }, [photo, chipId, hero, finish, intensity])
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
  // 한국어 = 쿠팡 먼저, 영어 = YesStyle(해외) 먼저
  const shopOrder: ('coupang' | 'yesstyle')[] = isEn ? ['yesstyle', 'coupang'] : ['coupang', 'yesstyle']
  const relPill = (r: 'same' | 'family' | 'pair') =>
    r === 'same' ? 'bg-emerald-50 text-emerald-800' : r === 'family' ? 'bg-amber-50 text-amber-800' : 'bg-indigo-50 text-indigo-800'

  const partCard = (part: Part, idx: number) => {
    const c = part === 'lips' ? set.lips : part === 'cheeks' ? set.cheeks : null
    const eyes = set.eyes
    const relation = c ? c.relation : eyes.relation
    const target = c ? c.hex : eyes.lid
    const label = c ? (isEn ? c.en : c.ko) : (isEn ? eyes.en : eyes.ko)
    const matches: ProductMatch[] = matchProducts(part, target, finish)
    const top = matches[0]
    const rest = matches.slice(1, 5)
    const s = searchLinks(part, chipForSearch(target, part === 'eyes'), isEn)
    return (
      <div key={part} className="border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-2 text-[12px] font-extrabold">
          <span>{T.part[part]}</span>
          <span className={`px-1.5 py-0.5 text-[10.5px] font-bold ${relPill(relation)}`}>{T.rel[relation]} · {label}</span>
          {rest.length > 0 && <button type="button" onClick={() => setOpenMore(openMore === part ? null : part)} className="ml-auto text-[11px] font-bold text-slate-500">{openMore === part ? T.less : T.more(rest.length)} ›</button>}
        </div>
        {top ? (
          <ul className="mt-2 space-y-2">
            {[top, ...(openMore === part ? rest : [])].map((m, i) => {
              const L = productLinks(m.product)
              return (
                <li key={m.product.id} className="flex items-center gap-3">
                  {m.product.palette ? <span className="flex h-10 w-10 shrink-0 overflow-hidden rounded-md ring-1 ring-black/10">{m.product.palette.map((h) => <span key={h} className="flex-1" style={{ background: h }} />)}</span> : <Swatch hex={m.product.hex} round={part === 'cheeks'} />}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-slate-500">{isEn ? m.product.brandEn : m.product.brand}</p>
                    <p className="truncate text-[13px] font-extrabold">{isEn ? m.product.nameEn : m.product.name} · {m.product.shade}</p>
                    <p className="text-[11px] font-bold text-emerald-700">{T.match(m.pct)}</p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    {shopOrder.map((mch, k) => (
                      <a key={mch} href={L[mch]} target="_blank" rel="noopener sponsored" onClick={() => goShop(mch, part, idx * 10 + i)}
                        className={k === 0 ? 'bg-navy px-2.5 py-1.5 text-center text-[11px] font-extrabold text-white' : 'border border-navy px-2.5 py-1 text-center text-[10.5px] font-bold'}>{mch === 'coupang' ? T.buy : T.buyGlobal}</a>
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="mt-2 flex items-center gap-3">
            {c ? <Swatch hex={c.hex} round={part === 'cheeks'} /> : <span className="flex h-10 w-10 shrink-0 overflow-hidden rounded-md ring-1 ring-black/10"><span className="flex-1" style={{ background: eyes.lid }} /><span className="flex-1" style={{ background: eyes.crease }} /></span>}
            <div className="min-w-0 flex-1">
              <p className="text-[11.5px] leading-snug text-slate-600 break-keep">{T.noProduct}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {shopOrder.map((mch, k) => (
                  <a key={mch} href={s[mch]} target="_blank" rel="noopener sponsored" onClick={() => goShop(mch, part, idx * 10 + k)}
                    className={k === 0 ? 'bg-navy px-2.5 py-1.5 text-[11px] font-extrabold text-white' : 'border border-navy px-2.5 py-1.5 text-[11px] font-bold'}>{(mch === 'coupang' ? T.coupang : T.yesstyle)}{k === 0 ? ` · ${s.label}` : ''}</a>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  const order: Part[] = [hero, ...(['lips', 'cheeks', 'eyes'] as Part[]).filter((p) => p !== hero)]
  const looks = LOOKS_BY_FAMILY[chip.family] ?? []
  const demoShown = !photo

  return (
    <div className="font-display bg-background-light min-h-screen text-navy">
      <ToolsNav />
      {/* 색상표가 지나가면 위에 고른 계열 5칩 줄 — PC 도(html·body overflow-x:hidden 때문에 sticky 가 안 먹어서 11/30 고정 줄로 통일) */}
      <div className={`fixed inset-x-0 top-0 z-40 border-b border-slate-200 bg-white/95 px-4 py-2 shadow-sm backdrop-blur transition-transform ${showMini ? 'translate-y-0' : '-translate-y-full'}`} aria-hidden={!showMini}>
        <div className="mx-auto max-w-xl">
        <div className="mb-1.5 flex justify-between text-[11px] font-extrabold"><span>{(isEn ? fam.en : fam.ko)} · {cname} · {T.partName[hero]}</span>
          <button type="button" tabIndex={showMini ? 0 : -1} onClick={() => paletteRef.current?.scrollIntoView({ behavior: 'smooth' })} className="font-bold text-slate-500">▲</button></div>
        <div className="flex gap-1.5">{famRow.map((c) => (
          <button key={c.id} type="button" tabIndex={showMini ? 0 : -1} aria-label={isEn ? c.en : c.ko} onClick={() => pick(c.id, 'mini')} className={`h-6 flex-1 rounded ${c.id === chip.id ? 'ring-2 ring-navy ring-offset-1' : 'ring-1 ring-black/10'}`} style={{ background: c.hex }} />
        ))}</div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <section className="pt-8 md:pt-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary-dark">{T.kicker}</p>
          <h1 className="mt-2 text-3xl font-extrabold leading-[1.12] tracking-tight md:text-5xl break-keep">{T.title} <span className="text-primary-dark">{T.title2}</span></h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-600 break-keep">{T.lead}</p>
        </section>

        <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,400px)_minmax(0,1fr)] md:items-start">
          {/* 왼쪽(PC 고정): 색상표 */}
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold">
              {(['all', 'matte', 'glossy', 'tint'] as Finish[]).map((f) => (
                <button key={f} type="button" aria-pressed={finish === f} onClick={() => setFinish(f)} className={`border px-2.5 py-1.5 ${finish === f ? 'border-navy bg-navy text-white' : 'border-slate-300 bg-white text-slate-600'}`}>{T.finish[f]}</button>
              ))}
              {palette.length > 0 && <span className="ml-auto text-[11.5px] font-extrabold">♡ {T.myPalette} <span className="text-primary-dark">{palette.length}</span></span>}
            </div>
            <div ref={paletteRef} className="mt-2 border border-slate-200 bg-white p-2.5" role="radiogroup" aria-label={isEn ? 'Colour chart' : '색상표'}>
              {FAMILIES.filter((f) => !f.eyeOnly || hero === 'eyes').map((f, i, arr) => (
                <div key={f.id} className={`mb-1.5 ${f.eyeOnly && !arr[i - 1]?.eyeOnly ? 'mt-3 border-t border-dashed border-slate-300 pt-2' : ''}`}>{f.eyeOnly && !arr[i - 1]?.eyeOnly && <p className="mb-1.5 text-[11px] font-extrabold text-slate-500">{isEn ? '👁 Eye colours' : '👁 눈 화장 색'}</p>}<div className="grid grid-cols-[50px_repeat(5,minmax(0,1fr))] items-center gap-1.5">
                  <span className="text-[11.5px] font-extrabold">{isEn ? f.en : f.ko}</span>
                  {CHIPS.filter((c) => c.family === f.id).map((c) => (
                    <button key={c.id} type="button" role="radio" aria-checked={c.id === chip.id} aria-label={isEn ? c.en : c.ko} title={isEn ? c.en : c.ko}
                      onClick={() => pick(c.id, 'chart')}
                      className={`relative h-9 rounded-md ${c.id === chip.id ? 'outline outline-[2.5px] outline-offset-2 outline-navy' : ''}`}
                      style={{ background: c.hex, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.06), inset 0 -5px 8px -5px rgba(0,0,0,.22)' }}>
                      {HOT.has(c.id) && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-primary ring-[1.5px] ring-white" />}
                      {palette.includes(c.id) && <span className="absolute bottom-0.5 left-1 text-[9px] text-white drop-shadow">♥</span>}
                      {c.id === chip.id && <span className="absolute inset-0 flex items-center justify-center text-[15px] font-black text-white drop-shadow">✓</span>}
                    </button>
                  ))}
                </div></div>
              ))}
              {hero !== 'eyes' && (
                <button type="button" onClick={() => changeHero('eyes')} className="mt-1 w-full border border-dashed border-slate-300 py-1.5 text-[11.5px] font-bold text-slate-600">
                  {T.eyeMore} <span className="ml-1 inline-flex gap-0.5 align-middle">{['gold-3', 'khaki-3', 'blue-3', 'lavender-3', 'gray-3'].map((id) => <span key={id} className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: chipById(id)!.hex }} />)}</span>
                </button>
              )}
              <div className="mt-1 flex items-center justify-between text-[10.5px] font-bold text-slate-500">
                <span>{T.axis} · <span className="text-primary">●</span> {T.hot}</span>
                <button type="button" onClick={() => setSheet(true)} className="border-b-[1.5px] border-navy font-extrabold text-navy">{T.direct}</button>
              </div>
            </div>
          </div>

          {/* 오른쪽: 결과 */}
          <div className="min-w-0 space-y-5">
            <div className="grid grid-cols-[112px_minmax(0,1fr)] border border-slate-200 bg-white shadow-[0_12px_24px_-16px_rgba(7,9,83,.35)]">
              <div className="relative min-h-[128px]" style={{ background: chip.hex }}><span className="absolute bottom-1.5 left-2 text-[10px] font-extrabold tracking-wider text-white/90">{chip.hex}</span></div>
              <div className="flex flex-col p-3">
                <p className="text-xl font-black leading-tight tracking-tight">{cname}</p>
                <p className="mt-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">{isEn ? fam.en : chip.en}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {chip.seasons.map((s, i) => <span key={s} className={`px-1.5 py-0.5 text-[10.5px] font-extrabold ${i === 0 ? 'bg-pink-50 text-primary-dark' : 'bg-slate-100'}`}>{isEn ? SEASON_LABEL[s].en : SEASON_LABEL[s].ko} {i === 0 ? '◎' : '○'}</span>)}
                </div>
                <button type="button" onClick={toggleSave} className="mt-auto pt-2 text-left text-[12px] font-extrabold text-primary-dark">{palette.includes(chip.id) ? T.saved : T.save}</button>
              </div>
            </div>

            <div className="flex items-center gap-1.5" role="radiogroup" aria-label={T.where}>
              <span className="mr-1 shrink-0 text-[12px] font-extrabold">{T.where}</span>
              {(['lips', 'cheeks', 'eyes'] as Part[]).map((p) => (
                <button key={p} type="button" role="radio" aria-checked={hero === p} onClick={() => changeHero(p)}
                  className={`flex-1 border py-2 text-[12.5px] font-extrabold ${hero === p ? 'border-navy bg-navy text-white' : 'border-slate-300 bg-white text-slate-600'}`}>{T.part[p]}</button>
              ))}
            </div>
            {hero === 'eyes' && <p className="-mt-3 text-[11.5px] font-bold text-slate-500 md:hidden">{T.eyeAdded}</p>}

            <div>
              <h2 className="text-lg font-extrabold md:text-xl">{T.setTitle(cname)}</h2>
              <div className="mt-2 space-y-2">{order.map((p, i) => partCard(p, i))}</div>
              {/* 쿠팡 파트너스·해외 링크 고지(공정위·FTC) — 승인 상태를 자동으로 따라간다 */}
              <AffiliateDisclosure className="mt-2" />
            </div>

            {looks.length > 0 && (
              <div>
                <div className="flex items-baseline justify-between"><h2 className="text-base font-extrabold">{T.looks}</h2></div>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {looks.map((id) => (
                    <a key={id} href={`${lp}/looks/${id}/`} className="group relative block overflow-hidden rounded-lg">
                      <img src={`/styles/looks/${id}-after.webp`} alt={`${isEn ? LOOK_NAME[id]?.[1] : LOOK_NAME[id]?.[0]} — AI`} loading="lazy" className="aspect-[3/4] w-full object-cover" />
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-2 pb-1.5 pt-5 text-[11px] font-extrabold text-white">{isEn ? LOOK_NAME[id]?.[1] : LOOK_NAME[id]?.[0]}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* 발라 보기 */}
            <div ref={tryRef} id="try" className="scroll-mt-16 border-t border-slate-200 pt-5">
              <h2 className="text-xl font-extrabold md:text-2xl">{T.tryTitle}</h2>
              <p className="mt-1 text-[13px] text-slate-600 break-keep">{T.tryLead}</p>
              <div className="mt-3 grid grid-cols-3 border-[1.5px] border-navy text-[12.5px] font-extrabold" role="radiogroup" aria-label="intensity">
                {(['daily', 'defined', 'bold'] as Intensity[]).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={intensity === k} onClick={() => setIntensity(k)} className={`py-2 ${intensity === k ? 'bg-navy text-white' : 'bg-white'}`}>{T.intensity[k]}</button>
                ))}
              </div>
              <div className="relative mx-auto mt-3 max-w-md overflow-hidden rounded-xl bg-slate-200">
                <canvas ref={canvasRef} className="block h-auto w-full select-none" />
                <span className="absolute left-2 top-2 flex flex-col gap-0.5 bg-white/95 px-2 py-1.5 text-[10.5px] font-extrabold">
                  <span className="flex items-center gap-1"><Swatch hex={set.lips.hex} size="h-3 w-3" />{T.partName.lips} · {isEn ? set.lips.en : set.lips.ko}</span>
                  <span className="flex items-center gap-1"><Swatch hex={set.cheeks.hex} size="h-3 w-3" />{T.partName.cheeks} · {isEn ? set.cheeks.en : set.cheeks.ko}</span>
                </span>
                {status === 'loading' && <p className="absolute inset-x-0 bottom-0 bg-navy/80 py-2 text-center text-sm font-bold text-white">{T.loading}</p>}
                {status === 'noface' && <p className="absolute inset-x-0 bottom-0 bg-primary py-2 text-center text-sm font-bold text-navy">{T.noFace}</p>}
                {status === 'error' && <p className="absolute inset-x-0 bottom-0 bg-primary py-2 text-center text-sm font-bold text-navy">{T.engineErr}</p>}
              </div>
              {status === 'ready' && (
                <button type="button" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} onContextMenu={(e) => e.preventDefault()}
                  className="mx-auto mt-2 block w-full max-w-md select-none border border-slate-300 bg-white py-2 text-[13px] font-bold touch-none">{T.compare}</button>
              )}
              {demoShown && <p className="mx-auto mt-2 max-w-md text-center text-[12px] font-semibold text-slate-600">{T.demo}</p>}
              <div className="mx-auto mt-2 grid max-w-md grid-cols-2 gap-2">
                <button type="button" onClick={() => void choosePhoto('camera')} className="bg-navy py-3 text-sm font-bold text-white">{T.camera}</button>
                <button type="button" onClick={() => void choosePhoto('gallery')} className="border border-navy bg-white py-3 text-sm font-bold">{photo ? T.change : T.gallery}</button>
              </div>
              {photo && <button type="button" onClick={() => { setStatus('loading'); setPhoto(null); clearPendingSelfie(); setAiLip(null) }} className="mx-auto mt-2 block text-[12px] font-bold text-slate-500 underline underline-offset-4">{T.backDemo}</button>}
              {err && <p className="mx-auto mt-2 max-w-md bg-primary/20 px-3 py-2 text-[13px] font-bold">{err}</p>}

              <div className="mx-auto mt-5 max-w-md space-y-3">
                <AiFinish isEn={isEn} base={base} pool="color" ready={!!photo && !!img}
                  blockedHint={!photo ? T.needOwn : undefined}
                  build={() => (img ? { source: img, prompt: promptColorSet(set, finish, intensity), styleId: `${chip.id}:${hero}:${finish}:${intensity}` } : null)}
                  before={photo} name={cname} desc={`${T.partName.lips} ${isEn ? set.lips.en : set.lips.ko} · ${T.partName.cheeks} ${isEn ? set.cheeks.en : set.cheeks.ko} · ${T.partName.eyes} ${isEn ? set.eyes.en : set.eyes.ko}`}
                  onStash={stash} resetKey={`${photo?.length}:${chip.id}:${hero}:${finish}:${intensity}`} refreshKey={refresh} onResult={onAiResult} />
                {aiLip && (
                  <div className={`flex items-center gap-3 px-3 py-2.5 ${aiLip.pct >= 88 ? 'bg-emerald-50' : 'bg-amber-50'}`}>
                    <Swatch hex={set.lips.hex} size="h-7 w-7" /><span className="text-slate-400">→</span><Swatch hex={aiLip.hex} size="h-7 w-7" />
                    <div className="text-[12px] font-bold leading-snug"><p className={aiLip.pct >= 88 ? 'text-emerald-800' : 'text-amber-800'}>{aiLip.pct >= 88 ? '✓ ' : ''}{T.aiMatch(aiLip.pct)}</p>{aiLip.pct < 88 && <p className="font-semibold text-slate-600 break-keep">{T.aiMatchLow}</p>}</div>
                  </div>
                )}
                <p className="text-[11px] leading-relaxed text-slate-500 break-keep">{T.note}</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* 모바일 하단 버튼 */}
      <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-background-light via-background-light/95 to-transparent px-4 pb-4 pt-6 md:hidden">
        <button type="button" onClick={() => tryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="flex w-full items-center justify-center gap-2 bg-primary py-3.5 text-[15px] font-black text-navy">
          <span className="h-4 w-4 rounded-full ring-2 ring-white" style={{ background: chip.hex }} />{isEn ? 'Try this set on my face' : '이 세트, 내 얼굴에 발라 보기'}
        </button>
      </div>

      {sheet && <PickSheet T={T} isEn={isEn} initialHero={hero} onClose={() => setSheet(false)} onPick={(id, on) => { pick(id, 'direct', on); setSheet(false) }} />}
      <ToolsFooter />
    </div>
  )
}

/** 검색 링크용 — 목표 색과 가장 가까운 칩의 계열 */
function chipForSearch(hex: string, withEye: boolean): Chip { return nearestChip(hex, withEye).chip }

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
    const f = await pickImage('gallery'); if (!f) return
    setSrc(URL.createObjectURL(f)); setHex(null); setDot(null)
  }
  const near = hex ? nearestChip(hex, hero === 'eyes') : null
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={T.sheetTitle}>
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
        <button type="button" disabled={!near} onClick={() => near && onPick(near.chip.id, hero)} className="mt-3 w-full bg-primary py-3.5 text-[15px] font-black text-navy disabled:opacity-40">{T.useColor}</button>
      </div>
    </div>
  )
}
