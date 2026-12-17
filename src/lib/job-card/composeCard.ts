// 직업 카드 저장본 = 9:16(1080×1920) — 위 AI 카드(2:3) + 아래 브랜드 띠 (2026-12-04)
// 12/4 운영자 결정(벤치마크: Spotify Wrapped 공유 카드·Gemini 구석 로고):
//   · 로고는 AI 그림 안에 그리게 하지 않는다(글자 깨짐) → 저장할 때 코드로 맨 밑 띠에 붙인다.
//   · 띠 = 능력치 줄(TYPE · 특기 2개) + kissinskin 로고 · 주소 · "AI 생성"(AI 기본법 31조 표시 겸용).
//   · 무료 맛보기 = 카드 위에 PREVIEW 사선 워터마크 / 고화질 = 워터마크 없음, 띠는 둘 다 있음.
import { traitGrade, type Job } from './jobs'

const W = 1080, CARD_H = 1620, H = 1920
const NAVY = '#070953', PINK = '#ef4da0'
const FONT = '"Paperlogy", "Pretendard", system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'

const load = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const img = new Image(); img.crossOrigin = 'anonymous'
  img.onload = () => res(img); img.onerror = () => rej(new Error('load')); img.src = src
})

export async function composeJobCard(src: string, opts: { job: Job; mbti: string; isEn: boolean; preview: boolean }): Promise<string> {
  const { job, mbti, isEn, preview } = opts
  try {
    const img = await load(src)
    // 12/13 부터 페이지는 Paperlogy 를 안 쓴다 → ready 만 기다리면 글꼴이 안 받아진 채 그려진다. 직접 불러온다.
    try { await Promise.all([document.fonts?.load('800 46px Paperlogy'), document.fonts?.load('500 28px Paperlogy')]) } catch { /* noop */ }
    const c = document.createElement('canvas'); c.width = W; c.height = H
    const ctx = c.getContext('2d')
    if (!ctx) return src
    ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, H)
    // 카드(2:3) — 가로에 맞추고 위아래는 가운데 기준으로 자른다
    const s = Math.max(W / img.naturalWidth, CARD_H / img.naturalHeight)
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s
    ctx.drawImage(img, (W - dw) / 2, (CARD_H - dh) / 2, dw, dh)

    if (preview) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, CARD_H); ctx.clip()
      ctx.translate(W / 2, CARD_H / 2); ctx.rotate(-24 * Math.PI / 180)
      ctx.font = `800 46px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillStyle = 'rgba(255,255,255,0.38)'
      const line = isEn ? 'PREVIEW · kissinskin · AI-generated' : 'PREVIEW · kissinskin · AI 생성'
      for (let i = -5; i <= 5; i++) ctx.fillText(line, 0, i * 150)
      ctx.restore()
    }

    // 띠 ① 능력치 3칸
    ctx.fillStyle = NAVY; ctx.fillRect(0, CARD_H, W, H - CARD_H)
    ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(0, CARD_H, W, 2)
    const cells: [string, string, boolean][] = [
      ['TYPE', mbti, false],
      ...job.traits.map(([ko, en, l]) => [isEn ? en.toUpperCase() : ko, traitGrade(mbti, l), true] as [string, string, boolean]),
    ]
    const cw = W / 3
    cells.forEach(([label, value, pink], i) => {
      const x = cw * i + cw / 2
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = 'rgba(255,255,255,0.62)'; ctx.font = `700 28px ${FONT}`
      ctx.fillText(label, x, CARD_H + 64)
      ctx.fillStyle = pink ? PINK : '#fff'; ctx.font = `800 58px ${FONT}`
      ctx.fillText(value, x, CARD_H + 132)
    })
    ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(60, CARD_H + 172, W - 120, 2)

    // 띠 ② 로고 · 주소 · AI 생성
    const y = CARD_H + 238
    let x = 60
    try {
      const logo = await load('/logo-sm.webp')
      ctx.drawImage(logo, x, y - 34, 56, 56); x += 70
    } catch { /* 로고 없이 */ }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fff'; ctx.font = `800 42px ${FONT}`
    ctx.fillText('kissinskin', x, y - 4)
    const label = isEn ? 'AI-generated' : 'AI 생성'
    ctx.font = `700 26px ${FONT}`
    const lw = ctx.measureText(label).width + 28
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2
    ctx.strokeRect(W - 60 - lw, y - 24, lw, 44)
    ctx.fillStyle = '#fff'; ctx.fillText(label, W - 60 - lw + 14, y - 1)
    ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.72)'; ctx.font = `600 26px ${FONT}`
    ctx.fillText(isEn ? 'What job suits me? · kissinskin.net' : '나에게 맞는 직업은? · kissinskin.net', W - 60 - lw - 20, y - 1)
    return c.toDataURL('image/jpeg', preview ? 0.85 : 0.92)
  } catch { return src }
}
