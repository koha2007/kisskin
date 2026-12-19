// 주간 제품 다이제스트 메일 — 공유 헬퍼.
// announce-products.ts(발송)와 email-optout.ts(수신거부 링크 검증)가 함께 쓴다.
// `_` 프리픽스라 라우트로 노출되지 않는다.

export const SITE = 'https://kissinskin.net'

// ── 수신거부 링크 서명 ──────────────────────────────────────────────
// 링크는 GET /api/email-optout?e=<email>&t=<hmac> 형태다. t 는 이메일을
// EMAIL_OPTOUT_SECRET 으로 HMAC-SHA256 한 hex. 서명이 없으면 아무나 남의
// 주소를 수신거부 처리할 수 있으므로 필수다.

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
}

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function signEmail(secret: string, email: string): Promise<string> {
  const key = await hmacKey(secret)
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(email.toLowerCase()))
  return toHex(sig)
}

export async function verifyEmailSig(secret: string, email: string, hex: string): Promise<boolean> {
  if (!hex || !/^[0-9a-f]{64}$/i.test(hex)) return false
  const expected = await signEmail(secret, email)
  // 길이가 같으므로 상수시간 비교
  let diff = 0
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ hex.charCodeAt(i)
  return diff === 0
}

export async function optoutUrl(secret: string, email: string): Promise<string> {
  const t = await signEmail(secret, email)
  return `${SITE}/api/email-optout?e=${encodeURIComponent(email)}&t=${t}`
}

// ── 용도별 서명 (구독 확인 링크) ────────────────────────────────────
// 위 signEmail 은 "수신거부" 전용이다. 구독 확인 링크에 같은 서명을 쓰면 한쪽에서 샌
// 토큰으로 다른 쪽을 실행할 수 있으므로, 용도 문자열을 붙여 서로 다른 값이 나오게 한다.

export async function signScoped(secret: string, scope: string, email: string): Promise<string> {
  const key = await hmacKey(secret)
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${scope}:${email.toLowerCase()}`),
  )
  return toHex(sig)
}

export async function verifyScoped(
  secret: string,
  scope: string,
  email: string,
  hex: string,
): Promise<boolean> {
  if (!hex || !/^[0-9a-f]{64}$/i.test(hex)) return false
  const expected = await signScoped(secret, scope, email)
  let diff = 0
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ hex.charCodeAt(i)
  return diff === 0
}

// ── 링크 추적 (UTM) ────────────────────────────────────────────────
// 2026-09-21: 다이제스트가 사이트로 사람을 얼마나 데려오는지 **우리 쪽에서** 재는 장치.
// Resend 대시보드의 열람/클릭은 Resend 안에만 남고 GA4 와 이어지지 않는다. UTM 을
// 붙여야 "메일에서 온 세션이 몇이고 그중 몇이 가입했는가"를 한 화면에서 볼 수 있다.
//
// utm_content 에 카드별 식별자를 넣어 **어느 카드가 눌리는지**까지 가른다.
export function withUtm(url: string, campaign: string, content: string): string {
  const q = `utm_source=email&utm_medium=digest&utm_campaign=${encodeURIComponent(campaign)}&utm_content=${encodeURIComponent(content)}`
  return url + (url.includes('?') ? '&' : '?') + q
}

/** 발송 1회를 식별하는 캠페인 id. 회차별 비교의 기준이라 발송기가 한 번만 만들어 넘긴다. */
export function campaignId(d = new Date()): string {
  return `digest_${d.toISOString().slice(0, 10).replace(/-/g, '')}`
}

// ── 메일 본문 ──────────────────────────────────────────────────────

export interface DigestItem {
  slug: string
  brand: string
  name: string
  summary: string
  image?: string
  category?: string
  url: string
  /** 메이크업 방법 카드 전용 — "10분 · 쉬움" */
  meta?: string
  /** 메이크업 방법 카드 전용 — 단계 제목(순서대로) */
  steps?: string[]
  /** 메이크업 방법 카드 전용 — 9룩 중 몇 번째인지 */
  number?: number
  /** 번호 줄 문구를 직접 지정(메이크업 클래스: "메이크업 클래스 5편 / 36") — 없으면 lookNo */
  label?: string
}

const COPY = {
  ko: {
    // 제목은 실린 내용에 맞춘다 — 제품만이던 시절의 "N선" 을 뉴스만 실린 주에 쓰면 거짓말이 된다.
    subject: (p: number, n: number, look: string, isClass = false) => {
      const parts = [p && `신제품 ${p}건`, n && `뉴스 ${n}건`, look && (isClass ? look : `${look} 메이크업 방법`)].filter(Boolean)
      // 정보통신망법 제50조 ④ — 광고성 메일은 제목 맨 앞에 (광고)
      return `(광고) 이번 주 K-뷰티 — ${parts.join(' · ')}`
    },
    preheader: '지난 한 주 키스인스킨에 올라온 신제품·뉴스, 그리고 이번 주의 메이크업 방법.',
    heading: '이번 주의 K-뷰티',
    intro: '지난 한 주 동안 키스인스킨에 새로 올라온 제품과 뉴스, 그리고 이번 주에 따라 해 볼 메이크업이에요.',
    productsTitle: '신제품',
    newsTitle: '뉴스',
    looksTitle: '이번 주 메이크업 방법',
    lookNo: (n: number) => `9가지 룩 중 ${n}번`,
    lookCta: '단계별로 따라하기',
    cta: '자세히 보기',
    unsub: '이런 메일을 그만 받고 싶으시면 ',
    unsubLink: '수신거부',
    signoff: 'kissinskin — 셀카 한 장으로 AI K-뷰티 메이크업·퍼스널컬러 진단',
  },
  en: {
    subject: (p: number, n: number, look: string, isClass = false) => {
      const parts = [p && `${p} new`, n && `${n} in the news`, look && (isClass ? look.toLowerCase() : `how to do ${look}`)].filter(Boolean)
      return `This week in K-beauty — ${parts.join(', ')}`
    },
    preheader: 'New products and stories from kissinskin, plus this week’s makeup how-to.',
    heading: 'This week in K-beauty',
    intro: 'What was newly added to kissinskin this past week, plus one makeup look to try.',
    productsTitle: 'New arrivals',
    newsTitle: 'News',
    looksTitle: 'Makeup how-to of the week',
    lookNo: (n: number) => `Look ${n} of 9`,
    lookCta: 'Follow the steps',
    cta: 'View details',
    unsub: 'To stop receiving these emails, ',
    unsubLink: 'unsubscribe here',
    signoff: 'kissinskin — AI K-beauty makeup & personal color analysis from one selfie',
  },
} as const

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const ADDRESS = '코하(koha) · 대표 김용헌 · 사업자등록번호 108-16-82025 · 경기도 남양주시 해밀예당1로'

/** 제품은 "브랜드 제품명", 뉴스는 brand 가 비어 있어 제목만 쓴다. */
const headline = (it: DigestItem) => `${it.brand} ${it.name}`.trim()

export interface DigestSections {
  products: DigestItem[]
  news: DigestItem[]
  /** 메이크업 방법 — 매주 1룩 (2026-10-04 추가) */
  looks: DigestItem[]
}

// ── 안드로이드 앱 출시 띠 (2026-12-19) ─────────────────────────────
// 앱 출시 메일을 따로 보내지 않고 12/20(일) 주간 메일 맨 위에 싣는다(운영자 결정 — 같은 날 두 통 방지).
// 광고 동의자에게만 가는 주간 메일이라 법적 기준(정보통신망법 제50조)을 그대로 따른다.
// APP_LAUNCH_UNTIL 이 지나면 자동으로 빠진다(이번 회차 한 번만).
const APP_LAUNCH_UNTIL = Date.parse('2026-12-26T00:00:00+09:00')
const PLAY_URL = (lang: 'ko' | 'en', campaign: string) =>
  `https://play.google.com/store/apps/details?id=net.kissinskin.app&hl=${lang}&referrer=${encodeURIComponent(`utm_source=kissinskin&utm_medium=email&utm_campaign=${campaign}`)}`
export const appLaunchActive = (now = Date.now()) => now < APP_LAUNCH_UNTIL

function appLaunchBlock(lang: 'ko' | 'en', campaign: string, FONT: string): string {
  const ko = lang === 'ko'
  return `<tr><td style="padding:0 0 28px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#1a1626;border-radius:14px;">
      <tr>
        <td width="64" valign="middle" style="padding:18px 0 18px 18px;"><img src="${SITE}/icons/icon-192x192-v2.png" width="52" height="52" alt="kissinskin" style="display:block;width:52px;height:52px;border-radius:12px;background:#fff;"/></td>
        <td valign="middle" style="padding:18px 18px 18px 14px;">
          <div style="font:700 17px/1.35 ${FONT};color:#fff;">${ko ? '키스인스킨 안드로이드 앱이 나왔어요' : 'kissinskin is now on Google Play'}</div>
          <div style="font:400 13px/1.55 ${FONT};color:rgba(255,255,255,.72);padding:4px 0 12px;">${ko ? '지금 쓰는 계정으로 로그인하면 크레딧과 기록이 그대로 이어져요. 셀카 올리기부터 저장·공유까지 앱에서 한 번에.' : 'Sign in with the account you already have — your credits and looks carry over. Selfie, makeup, save and share, all in the app.'}</div>
          <a href="${esc(PLAY_URL(lang, campaign))}" style="display:inline-block;font:700 13px/1 ${FONT};color:#1a1626;background:#fff;text-decoration:none;padding:11px 18px;border-radius:8px;">${ko ? 'Google Play 에서 받기 →' : 'Get it on Google Play →'}</a>
        </td>
      </tr>
    </table>
  </td></tr>`
}

export function renderDigest(
  lang: 'ko' | 'en',
  sections: DigestSections,
  unsubHref: string,
  campaign: string = campaignId(),
): { subject: string; html: string } {
  const t = COPY[lang]
  // 클래스 편(label 있음)은 제목 자체가 "쿠션 바르는 법"이라 "~ 메이크업 방법"을 붙이지 않는다
  const baseSubject = t.subject(sections.products.length, sections.news.length, sections.looks[0]?.name ?? '', !!sections.looks[0]?.label)
  const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif"
  const app = appLaunchActive()
  // 앱 출시 회차는 제목 앞머리를 앱 소식으로 — "(광고)" 는 여전히 맨 앞
  const subject = !app
    ? baseSubject
    : lang === 'ko'
      ? baseSubject.replace('(광고) 이번 주 K-뷰티', '(광고) 키스인스킨 앱 출시 · 이번 주 K-뷰티')
      : `kissinskin app is out · ${baseSubject}`

  const renderCards = (items: DigestItem[], kind: 'product' | 'news') =>
    items
      .map((it, i) => {
        const head = headline(it)
        // 카드마다 다른 utm_content → 어느 줄이 실제로 눌리는지 보인다.
        const link = withUtm(it.url, campaign, `${kind}${i + 1}_${it.slug}`)
        const img = it.image
          ? `<tr><td style="padding:0 0 12px;"><a href="${esc(link)}"><img src="${SITE}${esc(it.image)}" width="536" alt="${esc(head)}" style="width:100%;max-width:536px;border-radius:12px;display:block;"/></a></td></tr>`
          : ''
        return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
        ${img}
        <tr><td style="font:600 17px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111;padding-bottom:4px;">
          ${esc(head)}
        </td></tr>
        <tr><td style="font:400 14px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#555;padding-bottom:12px;">
          ${esc(it.summary)}
        </td></tr>
        <tr><td>
          <a href="${esc(link)}" style="display:inline-block;font:600 13px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#fff;background:#111;text-decoration:none;padding:10px 18px;border-radius:8px;">
            ${t.cta} →
          </a>
        </td></tr>
      </table>`
      })
      .join('')

  // 룩 사진은 1024×1536 세로라 폭 가득 넣으면 화면 하나를 다 먹는다 → 사진 왼쪽 좁게 + 단계 목록 오른쪽.
  // (메일 클라이언트는 object-fit 크롭을 안 받아 줘서 잘라 보여줄 수 없다.)
  const renderLooks = (items: DigestItem[]) =>
    items
      .map((it) => {
        const link = withUtm(it.url, campaign, `look${it.number ?? 1}_${it.slug}`)
        const steps = (it.steps ?? [])
          .map(
            (st, i) =>
              `<tr><td valign="top" style="font:700 13px/1.5 ${FONT};color:#c2410c;width:22px;padding:0 0 6px;">${i + 1}</td><td style="font:400 14px/1.5 ${FONT};color:#333;padding:0 0 6px;">${esc(st)}</td></tr>`,
          )
          .join('')
        const img = it.image
          ? `<td valign="top" width="170" style="padding:0 18px 0 0;"><a href="${esc(link)}"><img src="${SITE}${esc(it.image)}" width="170" alt="${esc(it.name)}" style="width:170px;max-width:170px;border-radius:12px;display:block;"/></a></td>`
          : ''
        return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
        <tr>${img}<td valign="top">
          ${it.number ? `<div style="font:600 12px/1.4 ${FONT};color:#999;padding-bottom:4px;">${esc(it.label ?? t.lookNo(it.number))}${it.meta ? ` · ${esc(it.meta)}` : ''}</div>` : ''}
          <div style="font:600 17px/1.4 ${FONT};color:#111;padding-bottom:4px;">${esc(it.name)}</div>
          <div style="font:400 14px/1.6 ${FONT};color:#555;padding-bottom:12px;">${esc(it.summary)}</div>
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 14px;">${steps}</table>
          <a href="${esc(link)}" style="display:inline-block;font:600 13px/1 ${FONT};color:#fff;background:#111;text-decoration:none;padding:10px 18px;border-radius:8px;">${t.lookCta} →</a>
        </td></tr>
      </table>`
      })
      .join('')

  // 섹션 제목은 두 섹션 이상 실릴 때만 — 하나만 실린 주엔 군더더기다.
  const both = [sections.products, sections.news, sections.looks].filter((x) => x.length > 0).length > 1
  const sectionTitle = (label: string) =>
    both
      ? `<tr><td style="font:700 12px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#c2410c;padding:0 0 14px;">${esc(label)}</td></tr>`
      : ''

  const block = (label: string, items: DigestItem[], kind: 'product' | 'news') =>
    items.length ? `${sectionTitle(label)}<tr><td>${renderCards(items, kind)}</td></tr>` : ''

  const body =
    (app ? appLaunchBlock(lang, campaign, FONT) : '') +
    block(t.productsTitle, sections.products, 'product') +
    block(t.newsTitle, sections.news, 'news') +
    (sections.looks.length ? `${sectionTitle(t.looksTitle)}<tr><td>${renderLooks(sections.looks)}</td></tr>` : '')

  const html = `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(subject)}</title></head>
<body style="margin:0;background:#f5f4f2;">
  <span style="display:none!important;opacity:0;color:#f5f4f2;">${esc(app ? (lang === 'ko' ? '안드로이드 앱이 Google Play 에 나왔어요. 지금 계정 그대로 로그인하세요.' : 'kissinskin is on Google Play — sign in with your current account.') : t.preheader)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f4f2;padding:32px 0;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border-radius:16px;padding:32px;">
        <tr><td style="font:700 22px/1.3 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111;padding-bottom:8px;">
          ${t.heading}
        </td></tr>
        <tr><td style="font:400 14px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#555;padding-bottom:28px;">
          ${t.intro}
        </td></tr>
        ${body}
        <tr><td style="border-top:1px solid #eee;padding-top:20px;font:400 12px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#999;">
          ${t.signoff}<br/>
          <a href="${esc(withUtm(SITE + '/', campaign, 'footer'))}" style="color:#999;">kissinskin.net</a>
          ${ADDRESS ? `<br/>${esc(ADDRESS)}` : ''}
          <br/>${lang === 'ko' ? '문의' : 'Contact'}: <a href="mailto:support@kissinskin.net" style="color:#999;">support@kissinskin.net</a>
          <br/>${lang === 'ko' ? '이 메일은 수신에 동의하신 분께 보내는 광고성 정보입니다.' : 'You are receiving this because you opted in to the kissinskin letter.'}
          <br/><br/>
          ${t.unsub}<a href="${esc(unsubHref)}" style="color:#999;text-decoration:underline;">${t.unsubLink}</a>.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`

  return { subject, html }
}
