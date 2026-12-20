// 틱톡·인스타 넘겨보기 — 메이크업 클래스(public/class/charts) 편, 1080×1920. 과금 0(로컬 렌더).
// 2026-12-20 운영자 "홍보에 집중": 틱톡 실측에서 조회 1위가 페이스 차트 그림(블러셔 드레이핑 1,059)이었고
// 유입 96.8%가 검색 → AI 얼굴이 아닌 "그림으로 배우는 방법" + 검색어 제목으로 36편을 시리즈화한다.
// gen-tiktok-howto.mjs(9룩용 v2) 디자인을 잇고, 바뀐 점:
//   · 첫 장 = 훅(검색어 제목 + 완성 차트)  · 단계마다 그 자리를 그림 위에 직접 그린다(C자·W자·라인 꼬리·방향 화살표)
//   · 눈 편은 화면 자체를 눈으로 확대 + 작은 얼굴 위치 원  · 실수/팁 장  · 마지막 장 = 저장 요청 + 전 단계 한눈에
// 좌표 = 차트 원본(1024×1536) 픽셀. 세 차트가 같은 빈 도안이라 MediaPipe 실측(2026-12-20) 한 세트를 쓴다.
//   node scripts/gen-tiktok-class.mjs [slug] [ko|en]  → _archive/originals/tiktok-class/<slug>-<lang>-NN.png
import { mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const OUT = resolve('_archive/originals/tiktok-class')
mkdirSync(OUT, { recursive: true })
const LESSONS = Object.fromEntries(JSON.parse(readFileSync('src/lib/class/lessons.json', 'utf8')).map((l) => [l.slug, l]))
const b64 = (p, mime) => `data:${mime};base64,` + readFileSync(p).toString('base64')
const logo = b64('public/logo-sm.webp', 'image/webp')
const PRET_XB = b64('scripts/assets/fonts/Pretendard-ExtraBold.otf', 'font/otf')
const PRET_M = b64('scripts/assets/fonts/Pretendard-Medium.otf', 'font/otf')
const DYNA = b64('scripts/assets/fonts/DynaPuff.ttf', 'font/ttf')
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const firstSentence = (s) => (s.match(/^.*?[.!?](\s|$)/) ?? [s])[0].trim()

// 화면 배치
const W = 1080, CHART_TOP = 470, CHART_H = 907
const FULL = { x: 0, y: 300, w: 1024 } // 이마(402)~턱(1050)이 다 들어오는 기본 화면
const vh = (v) => (v.w * CHART_H) / W

// ── 오버레이 도우미(차트 좌표) ──
const blob = (d, c, w = 38, o = 0.42) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`
const dash = (d, c, w = 5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${w * 2.4} ${w * 1.8}" stroke-linecap="round"/>`
const line = (d, c, w = 6, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`
const arrow = (x1, y1, x2, y2, c, w = 7) => {
  const a = Math.atan2(y2 - y1, x2 - x1), L = w * 3.4
  const p = (t) => `${x2 - L * Math.cos(a + t)},${y2 - L * Math.sin(a + t)}`
  return `${line(`M${x1},${y1} L${x2},${y2}`, c, w)}<path d="M${p(0.5)} L${x2},${y2} L${p(-0.5)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
}
const dot = (x, y, r, c, o = 0.55) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`
const label = (x, y, t, c, size = 26, anchor = 'middle') =>
  `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-weight="800" text-anchor="${anchor}" font-family="Pretendard,Inter,sans-serif" paint-order="stroke" stroke="#f6efe6" stroke-width="${size / 3.2}">${esc(t)}</text>`
const cross = (x, y, s, c, w = 7) => line(`M${x - s},${y - s} L${x + s},${y + s} M${x + s},${y - s} L${x - s},${y + s}`, c, w)

// 얼굴형 5가지 — 블러셔 방향(4단계 패널). 작은 얼굴 윤곽 + 블러셔 획.
function faceShapes(c, isEn) {
  const shapes = [
    { en: 'Oval', ko: '계란형', d: 'M0,-120 C78,-120 92,-30 82,30 C70,98 36,128 0,128 C-36,128 -70,98 -82,30 C-92,-30 -78,-120 0,-120Z', b: blob('M-58,22 a14,14 0 1,0 28,0 a14,14 0 1,0 -28,0', c, 30, 0.5) },
    { en: 'Round', ko: '둥근형', d: 'M0,-112 C80,-112 104,-40 104,10 C104,80 60,118 0,118 C-60,118 -104,80 -104,10 C-104,-40 -80,-112 0,-112Z', b: blob('M-72,40 L-44,-4', c, 28, 0.55) },
    { en: 'Long', ko: '긴 얼굴', d: 'M0,-140 C66,-140 76,-60 74,10 C72,96 40,146 0,146 C-40,146 -72,96 -74,10 C-76,-60 -66,-140 0,-140Z', b: blob('M-60,18 L-22,18', c, 28, 0.55) },
    { en: 'Square', ko: '각진형', d: 'M-80,-112 L80,-112 C96,-112 98,-96 98,-80 L98,64 C98,100 60,120 0,120 C-60,120 -98,100 -98,64 L-98,-80 C-98,-96 -96,-112 -80,-112Z', b: blob('M-74,0 Q-60,40 -30,30', c, 30, 0.55) },
    { en: 'Heart', ko: '하트형', d: 'M0,-112 C90,-118 104,-50 92,0 C78,62 34,124 0,128 C-34,124 -78,62 -92,0 C-104,-50 -90,-118 0,-112Z', b: blob('M-62,40 L-38,44', c, 26, 0.55) },
  ]
  const cols = [[190, 470], [512, 470], [834, 470], [351, 860], [673, 860]]
  return `<rect x="0" y="0" width="1024" height="1536" fill="#f6efe6" opacity=".93"/>` + shapes.map((s, i) => {
    const [x, y] = cols[i]
    return `<g transform="translate(${x},${y})"><path d="${s.d}" fill="#fffaf4" stroke="#0b0d4f" stroke-width="4"/>
      <path d="M-40,-26 h22 M18,-26 h22" stroke="#0b0d4f" stroke-width="4" stroke-linecap="round"/>${s.b}
      ${label(0, 190, isEn ? s.en : s.ko, '#0b0d4f', 38)}</g>`
  }).join('')
}

// 쿠션 1단계 — 얼굴 대신 쿠션 팩트 그림(뚜껑 안쪽에 2~3번 두드려 덜기)
function compactPanel(c, isEn) {
  return `<rect x="0" y="0" width="1024" height="1536" fill="#f6efe6" opacity=".93"/>
    <circle cx="512" cy="530" r="190" fill="#fffaf4" stroke="#0b0d4f" stroke-width="5"/>
    <circle cx="512" cy="530" r="150" fill="#eef1f4" stroke="#0b0d4f" stroke-width="3" opacity=".9"/>
    ${label(512, 540, isEn ? 'inner lid' : '뚜껑 안쪽', '#6d7090', 32)}
    <rect x="452" y="712" width="120" height="40" rx="10" fill="#0b0d4f"/>
    <circle cx="512" cy="950" r="190" fill="#fffaf4" stroke="#0b0d4f" stroke-width="5"/>
    <circle cx="512" cy="950" r="150" fill="#e8c8b0" stroke="#0b0d4f" stroke-width="3"/>
    ${label(512, 1180, isEn ? 'sponge' : '스펀지', '#6d7090', 32)}
    <g transform="translate(790,700)"><ellipse cx="0" cy="0" rx="110" ry="110" fill="#f4dccb" stroke="#0b0d4f" stroke-width="5"/>
      <rect x="-60" y="-14" width="120" height="28" rx="14" fill="none" stroke="#0b0d4f" stroke-width="4"/></g>
    ${arrow(700, 640, 640, 590, c, 8)}${arrow(700, 760, 640, 860, c, 8)}
    ${label(860, 870, isEn ? '① load' : '① 묻히기', c, 40, 'middle')}${label(860, 560, isEn ? '② tap ×2–3' : '② 2~3번 톡톡', c, 40, 'middle')}`
}

const EYE = { inner: [596, 638], outer: [701, 618], top: [657, 601], low: [653, 640], low3: [684, 632] }
const EYE_VIEW = { x: 520, y: 520, w: 300 } // 오른쪽(화면 기준) 눈 + 눈썹 꼬리

const LESSON_CFG = {
  'how-to-use-cushion': {
    accent: '#c9674a', no: 6,
    title: { en: 'How to use a cushion', ko: '쿠션 바르는 법' },
    hook: { en: 'Why your cushion\nlooks cakey', ko: '쿠션이 두껍게\n들뜨는 이유' }, saveFrom: 2,
    hookSub: { en: '4 small fixes for a smooth Korean base', ko: '4가지만 바꾸면 매끈해져요' },
    steps: [
      { view: FULL, panel: compactPanel },
      { view: FULL, focus: [330, 745, 140, 110], zoom: [330, 745, 300],
        draw: (c, en) => [[300, 720], [345, 712], [372, 752], [322, 770], [290, 760], [350, 785]].map(([x, y]) => dot(x, y, 15, c)).join('') +
          label(330, 850, en ? 'tap ✓' : '톡톡 ✓', c, 34) +
          blob('M640,760 C680,720 720,800 770,740', '#9aa0b8', 22, 0.5) + cross(705, 690, 22, '#d0342c') + label(705, 850, en ? 'swipe ✕' : '밀기 ✕', '#d0342c', 34) },
      { view: FULL,
        draw: (c, en) => `<ellipse cx="512" cy="470" rx="150" ry="55" fill="${c}" opacity=".2"/><ellipse cx="330" cy="745" rx="95" ry="70" fill="${c}" opacity=".22"/><ellipse cx="694" cy="745" rx="95" ry="70" fill="${c}" opacity=".22"/>` +
          arrow(330, 760, 270, 900, c) + arrow(694, 760, 754, 900, c) + arrow(512, 470, 340, 400, c) + arrow(512, 470, 684, 400, c) + arrow(310, 720, 236, 640, c) + arrow(714, 720, 788, 640, c) +
          label(512, 560, en ? 'thick → thin' : '중앙 두껍게 → 바깥 얇게', c, 34) },
      { view: FULL, focus: [400, 700, 120, 90], zoom: [405, 700, 230],
        draw: (c, en) => blob('M335,680 Q372,700 420,684', c, 16, 0.5) + [[440, 700], [436, 735], [430, 765]].map(([x, y]) => dot(x, y, 10, c, 0.7)).join('') +
          label(380, 600, en ? 'folded puff' : '접은 퍼프', c, 30) },
    ],
  },
  'puppy-eyeliner': {
    accent: '#7a4a32', no: 17,
    title: { en: 'Korean puppy eyeliner', ko: '강아지 아이라인' },
    hook: { en: 'Korean\npuppy eyeliner', ko: '강아지 아이라인\n그리는 법' },
    hookSub: { en: 'Softer than a cat eye — in 3 steps', ko: '캣아이보다 순한 눈매, 3단계' },
    coverView: { x: 200, y: 470, w: 640 },
    steps: [
      { view: EYE_VIEW, inset: true,
        draw: (c, en) => line(`M${EYE.inner[0] + 4},${EYE.inner[1] - 6} Q${EYE.top[0]},${EYE.top[1] - 4} ${EYE.outer[0]},${EYE.outer[1]}`, '#2a1c14', 5) + label(650, 580, en ? 'between the lashes' : '속눈썹 사이 점막', c, 15) },
      { view: EYE_VIEW, inset: true,
        draw: (c, en) => line(`M${EYE.inner[0] + 4},${EYE.inner[1] - 6} Q${EYE.top[0]},${EYE.top[1] - 4} ${EYE.outer[0]},${EYE.outer[1]} L722,630`, '#2a1c14', 5) +
          dash('M701,618 L728,596', '#9aa0b8', 3) + cross(738, 588, 6, '#d0342c', 3) + label(752, 584, en ? 'cat eye' : '캣아이', '#d0342c', 13, 'start') +
          arrow(735, 640, 724, 634, c, 3) + label(690, 668, en ? 'down 1–2 mm' : '1~2mm 아래로', c, 15) },
      { view: EYE_VIEW, inset: true,
        draw: (c, en) => line(`M${EYE.inner[0] + 4},${EYE.inner[1] - 6} Q${EYE.top[0]},${EYE.top[1] - 4} ${EYE.outer[0]},${EYE.outer[1]} L722,630`, '#2a1c14', 5) +
          `<path d="M722,630 L701,620 Q690,636 668,642 Q700,646 722,630Z" fill="#6b4a36" opacity=".55"/>` + label(700, 672, en ? 'outer ⅓ — brown shadow' : '아래 꼬리 ⅓ 브라운', c, 15) },
    ],
  },
  'blush-placement-face-shape': {
    accent: '#e05a8c', no: 23,
    title: { en: 'Blush for your face shape', ko: '얼굴형별 블러셔 위치' },
    hook: { en: 'Where does blush\ngo on YOUR face?', ko: '내 얼굴형엔\n블러셔 어디에?' },
    hookSub: { en: '4 placements, 1 chart', ko: '위치 4가지, 그림 한 장으로' },
    steps: [
      { view: FULL, focus: [512, 745, 290, 110], zoom: [325, 745, 260],
        draw: (c) => blob('M300,745 a25,25 0 1,0 50,0 a25,25 0 1,0 -50,0', c, 46, 0.42) + blob('M675,745 a25,25 0 1,0 50,0 a25,25 0 1,0 -50,0', c, 46, 0.42) + dash('M325,745 m-62,0 a62,62 0 1,0 124,0 a62,62 0 1,0 -124,0', c) },
      { view: FULL, focus: [512, 660, 330, 160], zoom: [285, 650, 330],
        draw: (c) => blob('M335,760 Q240,720 262,555', c, 44, 0.42) + blob('M689,760 Q784,720 762,555', c, 44, 0.42) + arrow(300, 735, 262, 600, c, 6) + arrow(724, 735, 762, 600, c, 6) },
      { view: FULL, focus: [512, 740, 300, 100], zoom: [512, 730, 360],
        draw: (c) => blob('M290,720 Q330,800 400,750 Q455,708 512,725 Q569,708 624,750 Q694,800 734,720', c, 34, 0.42) + dash('M290,720 Q330,800 400,750 Q455,708 512,725 Q569,708 624,750 Q694,800 734,720', c, 4) },
      { view: FULL, panel: faceShapes },
    ],
  },
}

const FONTS = `@font-face{font-family:Pretendard;font-weight:800;src:url(${PRET_XB})}
@font-face{font-family:Pretendard;font-weight:500 600 700;src:url(${PRET_M})}
@font-face{font-family:DynaPuff;src:url(${DYNA})}`

const BASE = (accent, isEn) => `<style>${FONTS}
*{box-sizing:border-box;margin:0}
body{width:${W}px;height:1920px;background:#f6efe6;font-family:${isEn ? 'Inter,' : ''}Pretendard,sans-serif;color:#0b0d4f;position:relative;overflow:hidden;word-break:keep-all}
.kicker{position:absolute;left:72px;top:118px;font-weight:800;font-size:30px;letter-spacing:.16em;color:${accent}}
.dyn{font-family:${isEn ? 'DynaPuff,' : ''}Pretendard;font-weight:800;color:#fff;-webkit-text-stroke:12px ${accent};paint-order:stroke fill}
.foot{position:absolute;left:72px;bottom:120px;display:flex;align-items:center;gap:14px;font-weight:800;font-size:30px}
.foot img{width:50px;height:50px;border-radius:50%}
.sw{display:inline-block;width:110px;height:80px;border-radius:44% 56% 52% 48%/60% 46% 54% 40%;box-shadow:inset 0 -9px 0 rgba(0,0,0,.13)}
</style>`

/** 차트 + 오버레이 한 장(svg). view = 보여 줄 차트 영역, w×h 픽셀 크기. */
function chartSvg(chart, view, w, h, { overlay = '', focus = null, id = 'm' } = {}) {
  const vH = (view.w * h) / w
  const mask = focus
    ? `<defs><mask id="${id}"><rect x="0" y="0" width="1024" height="1536" fill="#fff"/><ellipse cx="${focus[0]}" cy="${focus[1]}" rx="${focus[2]}" ry="${focus[3]}" fill="#000" filter="url(#${id}b)"/></mask>
       <filter id="${id}b"><feGaussianBlur stdDeviation="30"/></filter></defs>
       <rect x="0" y="0" width="1024" height="1536" fill="#f6efe6" opacity=".72" mask="url(#${id})"/>`
    : ''
  return `<svg width="${w}" height="${h}" viewBox="${view.x} ${view.y} ${view.w} ${vH}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <image href="${chart}" x="0" y="0" width="1024" height="1536"/>${mask}${overlay}</svg>`
}

const T = (isEn) => isEn
  ? { step: 'STEP', save1: 'save this', save2: 'for later', saveSub: 'so the steps are here when you sit down to do it.', cta1: 'free full lesson + try it on your selfie', mis: 'COMMON MISTAKE', tip: 'PRO TIP', lesson: 'LESSON', swipe: 'swipe →' }
  : { step: '단계', save1: '저장해 두고', save2: '따라 해 보기', saveSub: '거울 앞에 앉았을 때 바로 꺼내 볼 수 있게.', cta1: '전체 강의 무료 + 내 셀카로 미리 해 보기', mis: '흔한 실수', tip: '꿀팁', lesson: '클래스', swipe: '넘겨 보기 →' }

function coverSlide(cfg, L, chart, isEn) {
  const t = T(isEn), a = cfg.accent, lang = isEn ? 'en' : 'ko'
  const view = cfg.coverView ?? { x: 130, y: 330, w: 764 }
  return `<!doctype html><html><head><meta charset="utf-8">${BASE(a, isEn)}<style>
  .top{position:absolute;left:66px;right:60px;top:180px;display:flex;flex-direction:column;gap:30px}
  h1{font-size:${isEn ? 108 : 104}px;line-height:1.06;letter-spacing:-.01em}
  .sub{margin-left:6px;font-weight:700;font-size:44px;color:#2b2e55}
  .art{position:absolute;left:72px;top:680px;width:936px;height:1000px;border-radius:36px;overflow:hidden;border:6px solid #fff;box-shadow:0 14px 34px rgba(0,0,0,.12)}
  .badge{position:absolute;left:100px;top:710px;padding:10px 22px;border-radius:999px;background:${a};color:#fff;font-weight:800;font-size:26px;letter-spacing:.1em}
  .swipe{position:absolute;right:72px;bottom:118px;font-weight:800;font-size:34px;color:${a}}
  </style></head><body>
  <div class="kicker">${t.lesson} ${cfg.no} · ${esc(cfg.title[lang]).toUpperCase()}</div>
  <div class="top"><h1 class="dyn">${esc(cfg.hook[lang]).replace(/\n/g, '<br>')}</h1>
  <p class="sub">${esc(cfg.hookSub[lang])}</p></div>
  <div class="art">${chartSvg(chart, view, 924, 988)}</div>
  <span class="badge">${L.steps.length} ${isEn ? 'STEPS' : '단계'}</span>
  <div class="foot"><img src="${logo}">kissinskin</div><div class="swipe">${t.swipe}</div>
  </body></html>`
}

function stepSlide(cfg, L, chart, i, isEn) {
  const t = T(isEn), a = cfg.accent, s = L.steps[i], c = cfg.steps[i], n = i + 1
  const overlay = c.panel ? c.panel(a, isEn) : (c.draw ? c.draw(a, isEn) : '')
  const R = 165
  let extra = ''
  if (c.zoom) {
    const [zx, zy, span] = c.zoom
    extra = `<div style="position:absolute;left:72px;top:${CHART_TOP + CHART_H - R * 2 + 40}px;width:${R * 2}px;height:${R * 2}px;border-radius:50%;overflow:hidden;border:8px solid #fff;box-shadow:0 0 0 5px ${a},0 14px 30px rgba(0,0,0,.18)">
      ${chartSvg(chart, { x: zx - span / 2, y: zy - span / 2, w: span }, R * 2 - 16, R * 2 - 16, { overlay })}</div>`
  }
  if (c.inset) {
    // 눈 확대 화면 — 얼굴 어디인지 알려 주는 작은 원
    const IR = 120
    extra = `<div style="position:absolute;right:72px;top:${CHART_TOP + 24}px;width:${IR * 2}px;height:${IR * 2}px;border-radius:50%;overflow:hidden;border:6px solid #fff;box-shadow:0 0 0 4px ${a},0 10px 24px rgba(0,0,0,.15)">
      ${chartSvg(chart, { x: 230, y: 400, w: 560 }, IR * 2 - 12, IR * 2 - 12, { overlay: `<rect x="${EYE_VIEW.x}" y="${EYE_VIEW.y + 40}" width="${EYE_VIEW.w}" height="${vh(EYE_VIEW) - 80}" rx="30" fill="none" stroke="${a}" stroke-width="14"/>` })}</div>`
  }
  const pin = `<div style="position:absolute;left:${W - 72 - 88}px;top:${CHART_TOP + CHART_H - 88 - 24}px;width:88px;height:88px;border-radius:50%;background:${a};color:#fff;font:700 50px DynaPuff,Pretendard;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 0 rgba(0,0,0,.15)">${n}</div>`
  return `<!doctype html><html><head><meta charset="utf-8">${BASE(a, isEn)}<style>
  .head{position:absolute;left:72px;right:72px;top:180px}
  .step{font-weight:800;font-size:28px;letter-spacing:.16em;opacity:.55}
  h1{font-weight:800;font-size:70px;line-height:1.1;letter-spacing:-.02em;margin-top:16px}
  .chart{position:absolute;left:0;top:${CHART_TOP}px;width:${W}px;height:${CHART_H}px;overflow:hidden}
  .info{position:absolute;left:72px;right:110px;top:${CHART_TOP + CHART_H + 64}px}
  .line{font-weight:600;font-size:38px;line-height:1.42;color:#2b2e55}
  .sws{display:flex;align-items:center;gap:14px;margin-top:30px}
  .tools{font-weight:700;font-size:28px;color:#6d7090;margin-left:8px;max-width:560px;line-height:1.3}
  </style></head><body>
  <div class="kicker">${t.lesson} ${cfg.no} · ${esc(cfg.title[isEn ? 'en' : 'ko']).toUpperCase()}</div>
  <div class="head"><div class="step">${t.step} ${n} / ${L.steps.length}</div><h1>${esc(isEn ? s.titleEn : s.titleKo).replace(/-/g, '\u2011')}</h1></div>
  <div class="chart">${chartSvg(chart, c.view, W, CHART_H, { overlay, focus: c.focus, id: 'f' + n })}</div>${extra}${pin}
  <div class="info"><p class="line">${esc(firstSentence(isEn ? s.bodyEn : s.bodyKo))}</p>
  <div class="sws">${s.swatches.map((col, k) => `<span class="sw" style="background:${col};transform:rotate(${(k % 2 ? 1 : -1) * (5 + k * 4)}deg)"></span>`).join('')}<span class="tools">${esc(isEn ? s.toolsEn : s.toolsKo)}</span></div></div>
  <div class="foot"><img src="${logo}">kissinskin.net/class</div>
  </body></html>`
}

function mistakeSlide(cfg, L, isEn) {
  const t = T(isEn), a = cfg.accent
  const tips = isEn ? L.tipsEn : L.tipsKo
  return `<!doctype html><html><head><meta charset="utf-8">${BASE(a, isEn)}<style>
  .wrap{position:absolute;left:72px;right:72px;top:200px;bottom:220px;display:flex;flex-direction:column;justify-content:center;gap:48px}
  .card{border-radius:32px;padding:52px 56px}
  .tag{display:inline-flex;align-items:center;gap:12px;font-weight:800;font-size:30px;letter-spacing:.12em}
  .big{font-weight:800;font-size:76px;line-height:1}
  .card p{font-weight:600;font-size:44px;line-height:1.45;margin-top:28px}
  </style></head><body>
  <div class="kicker">${t.lesson} ${cfg.no} · ${esc(cfg.title[isEn ? 'en' : 'ko']).toUpperCase()}</div>
  <div class="wrap"><div class="card" style="background:#fff;border:5px solid #d0342c">
    <span class="tag" style="color:#d0342c"><span class="big">✕</span>${t.mis}</span>
    <p>${esc(isEn ? L.mistakeEn : L.mistakeKo)}</p></div>
  <div class="card" style="background:#0b0d4f;color:#fff">
    <span class="tag" style="color:${a === '#7a4a32' ? '#e0b08f' : a}"><span class="big">✓</span>${t.tip}</span>
    ${tips.map((x) => `<p>${esc(x)}</p>`).join('')}</div></div>
  <div class="foot"><img src="${logo}">kissinskin.net/class</div>
  </body></html>`
}

function saveSlide(cfg, L, chart, isEn) {
  const t = T(isEn), a = cfg.accent
  // 전 단계 오버레이를 한 그림에(패널 단계는 빼고)
  const all = cfg.steps.filter((c) => c.draw && c.view === FULL).map((c) => c.draw(a, isEn)).join('')
  const view = cfg.steps[0].view === EYE_VIEW ? { x: 470, y: 470, w: 400 } : { x: 150, y: 360, w: 724 }
  const last = cfg.steps.filter((c) => c.draw).at(-1)
  const overlay = cfg.saveFrom != null ? cfg.steps[cfg.saveFrom].draw(a, isEn) : cfg.steps[0].view === EYE_VIEW ? last.draw(a, isEn) : all
  return `<!doctype html><html><head><meta charset="utf-8">${BASE(a, isEn)}<style>
  h1{position:absolute;left:66px;top:180px;font-size:${isEn ? 120 : 108}px;line-height:1}
  .bm{position:absolute;right:90px;top:200px;width:130px;height:130px;transform:rotate(12deg)}
  .sub{position:absolute;left:76px;right:72px;top:${isEn ? 440 : 420}px;font-weight:600;font-size:36px;line-height:1.4;color:#2b2e55}
  .art{position:absolute;left:72px;top:560px;width:936px;height:640px;border-radius:30px;overflow:hidden;border:6px solid #fff;box-shadow:0 12px 30px rgba(0,0,0,.12)}
  .list{position:absolute;left:72px;right:72px;top:1240px;display:grid;grid-template-columns:1fr 1fr;gap:14px}
  .chip{padding:18px 22px;border-radius:18px;background:#fff;font-weight:700;font-size:28px;line-height:1.25}
  .chip b{color:${a};margin-right:10px}
  .cta{position:absolute;left:72px;right:72px;top:1560px;background:#0b0d4f;color:#fff;border-radius:28px;padding:30px 36px}
  .cta p{font-weight:600;font-size:28px;opacity:.75}.cta strong{display:block;font:700 48px DynaPuff,Pretendard;margin-top:6px}
  </style></head><body>
  <h1 class="dyn">${t.save1}<br>${t.save2}</h1>
  <svg class="bm" viewBox="0 0 24 24"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" fill="${a}" stroke="#fff" stroke-width="1.6"/></svg>
  <p class="sub">${t.saveSub}</p>
  <div class="art">${chartSvg(chart, view, 924, 628, { overlay })}</div>
  <div class="list">${L.steps.map((s, k) => `<span class="chip"><b>${k + 1}</b>${esc(isEn ? s.shortEn : s.shortKo)}</span>`).join('')}</div>
  <div class="cta"><p>${t.cta1}</p><strong>kissinskin.net/class</strong></div>
  </body></html>`
}

const [only, onlyLang] = process.argv.slice(2)
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: W, height: 1920 } })
for (const [slug, cfg] of Object.entries(LESSON_CFG)) {
  if (only && slug !== only) continue
  const L = LESSONS[slug]
  const chart = b64(`public/class/charts/${slug}.webp`, 'image/webp')
  for (const lang of ['en', 'ko']) {
    if (onlyLang && lang !== onlyLang) continue
    const isEn = lang === 'en'
    const slides = [coverSlide(cfg, L, chart, isEn), ...L.steps.map((_, i) => stepSlide(cfg, L, chart, i, isEn)), mistakeSlide(cfg, L, isEn), saveSlide(cfg, L, chart, isEn)]
    for (const [k, html] of slides.entries()) {
      const file = `${slug}-${lang}-${String(k + 1).padStart(2, '0')}.png`
      await page.setContent(html, { waitUntil: 'load' })
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `${OUT}/${file}` })
      console.log(file)
    }
  }
}
await browser.close()
