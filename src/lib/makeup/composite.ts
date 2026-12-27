// AI 메이크업 단일 룩 → 공유용 합성 이미지 빌더
// ────────────────────────────────────────────────────────────────────
// free-pivot 흐름(MakeupResult)엔 톤 분석/추천 텍스트가 없다. 그래서 옛
// AnalysisApp.buildCompositeCanvas 를 그대로 쓰지 않고, 룩 이미지 + 스타일
// 라벨/설명 + kissinskin 브랜딩만 담은 가벼운 합성을 만든다.
// 저장·공유·이메일 3경로가 이 단일 소스를 공유한다.
//
// 2026-07-23 — 출력 비율을 **1080×1350(4:5)로 고정**했다.
//   그 전까지 캔버스 높이를 "사진 높이 + 텍스트 높이"로 계산해서, 결과 비율이
//   업로드한 셀카에 따라 매번 달라졌다(9:16 셀카면 세로로 길쭉한 이미지가 나왔다).
//   인스타그램 피드는 4:5 가 세로 최대치라, 그보다 길면 잘리거나 축소돼 올라간다.
//   저장한 이미지를 그대로 올릴 수 있어야 공유가 늘어난다. → 이 4:5 고정은 유지한다.
//
// 2026-07-25 — 사진 틀을 ~정사각으로 넓히고 크롭 기준점을 위로 올렸다.
//   (아래 2026-07-26 항목에서 이 접근 자체를 폐기했다. 기록만 남긴다.)
//
// 2026-07-26 — **운영자 시안대로 재설계.** ("메이크업 생성 결과 비율_002/003")
//   증상: 저장 이미지에서 머리 위와 턱이 잘렸다.
//   원인: 사진 틀이 982×951(거의 정사각)인데 makeup-edit 는 size='auto' 라
//     세로 셀카(9:16)가 그대로 들어온다. 정사각 틀에 cover 하면 **원본의 약 45%**
//     가 잘려나간다. 여백·폰트를 조여도 틀은 40~60px 밖에 못 키운다.
//   해결(운영자 시안 실측 반영):
//     · 사진 카드를 **3:4 세로형**으로. 캔버스 1080×1350 안에서 826×1101,
//       좌우 여백 127, 상단 43. 시안과 픽셀 단위로 맞췄다.
//     · 카드 안에서는 **contain** — 원본이 한 픽셀도 잘리지 않는다. 3:4 셀카면
//       카드를 정확히 꽉 채우고, 9:16 이면 좌우에 같은 사진의 블러가 깔린다.
//     · 라벨·설명·브랜드 록업은 카드 **아래 가운데 정렬**. 사진을 가리지 않는다.
//     · 브랜드 록업에서 핑크 'kissinskin.net' 을 빼고 'kissinskin' 만 남겼다.
//   블러는 전부 캔버스 로컬 연산(ctx.filter)이라 서버·API 비용이 0 이다.
//
// 2026-09-15 — **1080×1920(9:16) + 블러 전면 제거.** (운영자 시안 "00.jpg")
//   인스타 스토리·릴스·틱톡에 그대로 올리는 세로 풀사이즈로 바꿨다(위 07-23 의 4:5 고정을 대체).
//   · 카드 안 여백의 블러를 없앴다. 결과물이 대부분 정사각(1024²)이라 3:4 카드 위아래에
//     블러 띠가 크게 깔렸고, 그게 사진보다 눈에 먼저 들어왔다.
//   · 사진 카드 = 흰색. 캔버스 폭을 거의 꽉 채우고, 캡션 위로 남는 높이를 전부 쓴다.
//     사진은 카드 안에서 contain(원본 비율 그대로, 한 픽셀도 안 잘림)으로 최대한 크게.
//     남는 공간은 흰 여백으로 둔다.
//   · 라벨·설명·브랜드 록업은 크기·위치 규칙 그대로(카드 아래 가운데).
//
// 2026-12-27 — **모든 기능의 결과 카드가 이 파일 하나를 쓴다**(운영자: "결과물 카드 전부 다 통일").
//   캐리커처·칸마다 메이크업·모이기·이상형·직업 카드·뷰티 DNA·내 얼굴 메이크업 찾기(저장·유료 리포트)·컬러 픽까지.
//   새 기능을 만들면 CardKind 와 BADGE 에 한 줄 추가하고 buildMakeupComposite 를 부를 것 — 따로 카드를 그리지 말 것.
//   예외(형태가 다른 상품): 스티커 사진 스트립 · 투명 이모티콘 · 무료 테스트 유형 포스터(cardToPng). 9장 모아보기는 collectionGrid.

interface CompositeOpts {
  /** gpt-image 결과 data URL(afterSrc) */
  afterSrc: string
  styleName: string
  styleDesc: string
  isEn?: boolean
  /** 어느 기능 결과인지 — 카드 왼쪽 위 배지(2026-11-11 네 기능 카드 통일). 기본 makeup */
  kind?: CardKind
  /** 설명 아래 능력치 줄(직업 카드) */
  stats?: [label: string, value: string][]
  /** 무료 맛보기 — 사진 위에 PREVIEW 사선 글씨 */
  preview?: boolean
  /** 'AI 생성' 대신 쓸 말(예: 사진 속 사람이 AI 모델일 때) */
  aiLabel?: string
  /** 설명 최대 줄 수(기본 2) */
  maxLines?: number
  /** 'story' = 1080×1920(9:16, 스토리·릴스·틱톡) · 'feed' = 1080×1350(4:5, 인스타 피드) · 'auto' = 가로 사진이면 feed */
  ratio?: CardRatio | 'auto'
}

export type CardKind = 'makeup' | 'lucky' | 'paint' | 'hair' | 'color' | 'finder' | 'caricature' | 'cells' | 'crew' | 'ideal' | 'job' | 'dna'
export type CardRatio = 'story' | 'feed'
const BADGE: Record<CardKind, string> = { makeup: '9 LOOKS', lucky: 'LUCKY MAKEUP', paint: 'FACE PAINT', hair: 'HAIR COLOR', color: 'COLOR PICK', finder: 'MY MAKEUP', caricature: 'CARICATURE', cells: 'MAKEUP STRIP', crew: 'GROUP PHOTO', ideal: 'IDEAL TYPE', job: 'JOB CARD', dna: 'BEAUTY DNA' }
/** GA4 tag('paint:pearl-corner' 등) 앞부분으로 기능을 고른다 */
export function kindOfTag(tag: string): CardKind {
  const k = tag.split(':')[0]
  return k === 'lucky' || k === 'paint' || k === 'hair' || k === 'color' ? k : 'makeup'
}

/** 인스타 스토리·릴스·틱톡 세로 풀사이즈(9:16). 피드용 4:5 로 돌리려면 5 / 4. */
const OUT_W = 1080
const OUT_H: Record<CardRatio, number> = { story: 1920, feed: 1350 }

/** 설명은 2줄까지만 — 더 길어지면 카드가 그만큼 작아진다. */
const MAX_DESC_LINES = 2

// 2026-11-16 사이트 글꼴이 Paperlogy 로 바뀌었는데 카드만 Pretendard(미로드)를 찾아 기기 기본 글꼴로 그려졌다 → Paperlogy 먼저
const FONT = 'Paperlogy, "Pretendard Variable", Pretendard, system-ui, sans-serif'
// 2026-09-22 — 캔버스 바탕을 아이보리(#f6f6f4)에서 **순백**으로 바꿨다(운영자 지정).
// 사진 카드도 흰색이라 이제 한 장의 흰 종이로 읽힌다. 카드 경계는 아래 그림자가 맡는다.
const BG = '#ffffff'
const CARD_BG = '#ffffff'
const INK = '#18141a' // 12/27 옛 남색(#070953) → 사이트 글자색
const MUTED = '#6e6670'
const ACCENT = '#c4177c' // 흰 바탕 위 핑크 글자(대비 규칙)

/** 워터마크/라벨/브랜딩을 얹은 합성 캔버스를 반환. afterSrc 로드 실패 시 throw. */
export async function buildMakeupComposite({ afterSrc, styleName, styleDesc, isEn, kind = 'makeup', ratio: want = 'story', stats, preview, aiLabel, maxLines = MAX_DESC_LINES }: CompositeOpts): Promise<HTMLCanvasElement> {
  const img = new Image()
  img.crossOrigin = 'anonymous'
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('look image load failed'))
    img.src = afterSrc
  })

  const ratio: CardRatio = want === 'auto' ? (img.naturalWidth > img.naturalHeight ? 'feed' : 'story') : want
  const W = OUT_W
  const H = OUT_H[ratio]

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  // ── 로고 선로드(레이아웃 계산에 크기가 필요하다)
  let logo: HTMLImageElement | null = null
  try {
    const el = new Image()
    el.crossOrigin = 'anonymous'
    el.src = '/logo.png'
    await new Promise<void>((resolve) => { el.onload = () => resolve(); el.onerror = () => resolve() })
    if (el.complete && el.naturalWidth > 0) logo = el
  } catch { /* 로고 없이도 그린다 */ }
  // 2026-10-12 — 사이트가 로드하는 이름은 "Pretendard Variable". 'Pretendard' 만 찾으면 캔버스는
  // 대체 폰트로 그렸다. 캔버스는 폰트가 아직 안 받아졌어도 기다리지 않으므로 먼저 불러 둔다.
  try { await Promise.all([document.fonts?.load(`800 48px Paperlogy`), document.fonts?.load(`500 32px Paperlogy`)]) } catch { /* 폴백 폰트로 그린다 */ }

  // ── ① 카드 아래 텍스트 블록 선계산 — 남는 높이가 곧 카드 높이다
  const cardMargin = Math.round(W * 0.022)       // 24 — 사진이 폭을 거의 꽉 채운다
  const cardTop = cardMargin
  const cardW = W - cardMargin * 2               // 1032
  const textMaxW = W - Math.round(W * 0.1176) * 2 // 826 — 캡션 폭은 기존 그대로

  const fontName = Math.max(20, Math.round(W * 0.0444))  // 48
  const fontDesc = Math.max(14, Math.round(W * 0.0296))  // 32
  const brandFont = Math.max(16, Math.round(W * 0.0333)) // 36
  const logoSize = Math.round(W * 0.038)                 // 41
  const logoGap = Math.round(W * 0.013)

  const nameRowH = Math.round(fontName * 1.25)
  const lineH = Math.round(fontDesc * 1.45)
  const gapCardName = Math.round(W * 0.016)
  const gapDescBrand = Math.round(W * 0.016)
  const bottomPad = Math.round(W * 0.03)
  const brandRowH = logo ? logoSize : Math.round(brandFont * 1.3)

  ctx.font = `400 ${fontDesc}px ${FONT}`
  const descLines = wrapLines(ctx, styleDesc, textMaxW).slice(0, maxLines)
  const statsH = stats?.length ? Math.round(W * 0.105) : 0

  const textBlockH = gapCardName + nameRowH + descLines.length * lineH + statsH + gapDescBrand + brandRowH + bottomPad

  // ── ② 흰 카드 — 캡션 위로 남는 높이를 전부 쓴다
  const cardH = H - cardTop - textBlockH
  const cardX = cardMargin
  const cardR = Math.round(W * 0.019)

  // ── ③ 배경
  ctx.fillStyle = BG
  ctx.fillRect(0, 0, W, H)

  // ── ④ 사진 카드
  ctx.save()
  ctx.shadowColor = 'rgba(24,20,26,0.10)'
  ctx.shadowBlur = Math.round(W * 0.022)
  ctx.shadowOffsetY = Math.round(W * 0.006)
  roundRect(ctx, cardX, cardTop, cardW, cardH, cardR)
  ctx.fillStyle = CARD_BG
  ctx.fill()
  ctx.restore()

  ctx.save()
  roundRect(ctx, cardX, cardTop, cardW, cardH, cardR)
  ctx.clip()
  // 원본 전체 — contain 이라 한 픽셀도 잘리지 않는다. 남는 곳은 흰 여백.
  const nw = img.naturalWidth || cardW
  const nh = img.naturalHeight || cardH
  const fit = Math.min(cardW / nw, cardH / nh)
  const fw = Math.round(nw * fit)
  const fh = Math.round(nh * fit)
  ctx.drawImage(img, cardX + Math.round((cardW - fw) / 2), cardTop + Math.round((cardH - fh) / 2), fw, fh)
  const en = isEn ?? (typeof document !== 'undefined' && document.documentElement.lang?.toLowerCase().startsWith('en'))
  if (preview) {
    ctx.translate(W / 2, cardTop + cardH / 2)
    ctx.rotate(-24 * Math.PI / 180)
    ctx.font = `800 46px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(255,255,255,0.42)'
    const line = en ? 'PREVIEW · kissinskin · AI-generated' : 'PREVIEW · kissinskin · AI 생성'
    for (let i = -5; i <= 5; i++) ctx.fillText(line, 0, i * 150)
  }
  ctx.restore()

  // 기능 배지 — 네 기능(9가지·럭키·페인팅·헤어) 카드를 한 형식으로
  {
    const bf = Math.round(W * 0.024)                 // 26
    ctx.font = `800 ${bf}px ${FONT}`
    const label = BADGE[kind]
    const padX = Math.round(bf * 0.7), bh = Math.round(bf * 1.75)
    const bw = Math.round(ctx.measureText(label).width + padX * 2)
    const bx = cardX + Math.round(W * 0.025), by = cardTop + Math.round(W * 0.025)
    roundRect(ctx, bx, by, bw, bh, bh / 2)
    ctx.fillStyle = INK
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, bx + padX, by + bh / 2 + 1)
  }

  // AI 생성 표시 — 2026-11-25 AI 기본법 제31조(2026-01-22 시행): 저장·공유로 서비스 밖에 나가는
  // 결과물에는 AI 생성 사실을 표시, 실제 사람(내 셀카)을 닮은 사진은 눈에 보이는 표시가 원칙.
  // 사진 위(카드 오른쪽 아래)에 얹어 캡션을 잘라내도 남게 한다. isEn 을 안 넘기는 호출부는 문서 언어로.
  {
    const label = aiLabel ?? (en ? 'AI-generated' : 'AI 생성')
    const af = Math.round(W * 0.02)                  // 22
    ctx.font = `700 ${af}px ${FONT}`
    const padX = Math.round(af * 0.6), ah = Math.round(af * 1.6)
    const aw = Math.round(ctx.measureText(label).width + padX * 2)
    const m = Math.round(W * 0.022)
    const ax = cardX + cardW - aw - m, ay = cardTop + cardH - ah - m
    roundRect(ctx, ax, ay, aw, ah, ah / 2)
    ctx.fillStyle = 'rgba(24,20,26,0.62)'
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, ax + padX, ay + ah / 2 + 1)
  }

  // ── ⑤ 카드 아래 캡션 — 전부 가운데 정렬
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let y = cardTop + cardH + gapCardName

  ctx.fillStyle = INK
  ctx.font = `800 ${fontName}px ${FONT}`
  ctx.fillText(styleName, W / 2, y + nameRowH / 2, textMaxW)
  y += nameRowH

  ctx.fillStyle = MUTED
  ctx.font = `400 ${fontDesc}px ${FONT}`
  for (const line of descLines) {
    ctx.fillText(line, W / 2, y + lineH / 2)
    y += lineH
  }
  if (stats?.length) {
    const cw = textMaxW / stats.length
    stats.forEach(([label, value], i) => {
      const x = (W - textMaxW) / 2 + cw * (i + 0.5)
      ctx.fillStyle = MUTED
      ctx.font = `600 26px ${FONT}`
      ctx.fillText(label, x, y + 26, cw - 16)
      ctx.fillStyle = i ? ACCENT : INK
      ctx.font = `800 48px ${FONT}`
      ctx.fillText(value, x, y + 74, cw - 16)
    })
    y += statsH
  }
  y += gapDescBrand

  // 브랜드 록업 — 로고 + kissinskin 을 한 덩어리로 가운데
  const brandTextW = measureText(ctx, 'kissinskin', `800 ${brandFont}px ${FONT}`)
  const brandW = brandTextW + (logo ? logoSize + logoGap : 0)
  const brandX = Math.round((W - brandW) / 2)
  const brandMid = y + brandRowH / 2
  if (logo) ctx.drawImage(logo, brandX, Math.round(brandMid - logoSize / 2), logoSize, logoSize)
  ctx.textAlign = 'left'
  ctx.fillStyle = INK
  ctx.font = `800 ${brandFont}px ${FONT}`
  ctx.fillText('kissinskin', brandX + (logo ? logoSize + logoGap : 0), brandMid + 1)

  return canvas
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function measureText(ctx: CanvasRenderingContext2D, text: string, font: string): number {
  const prev = ctx.font
  ctx.font = font
  const w = ctx.measureText(text).width
  ctx.font = prev
  return w
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  if (!text) return []
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? line + ' ' + word : word
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line)
      line = word
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

/** 결과 카드 → JPEG data URL. 카드를 못 그리면 원본을 돌려준다(결과를 잃지 않게) */
export async function resultCardUrl(opts: CompositeOpts): Promise<string> {
  try { return (await buildMakeupComposite(opts)).toDataURL('image/jpeg', 0.92) } catch { return opts.afterSrc }
}
