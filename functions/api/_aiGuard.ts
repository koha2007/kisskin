// ════════════════════════════════════════════════════════════════════
// AI 생성 API 공통 마무리 (2026-12-19)
// ────────────────────────────────────────────────────────────────────
// 12/19 OpenAI 잔액이 0 이 되자 크레딧만 빠지고 그림은 안 나왔고, 아무도 몰랐다.
//   ① 크레딧을 뺀 뒤 응답이 5xx 면 그 차감을 되돌린다(restore_credits) → 응답에 refunded:true
//   ② OpenAI 가 잔액 부족·인증·한도(401/403/429) 를 내면 운영자에게 메일(1시간에 1번)
// 사용: export const onRequestPost = guardAi('makeup-edit', handlePost)
//       handlePost 안에서 차감 성공 직후 paid.userId / paid.ref 를 채운다.
// ════════════════════════════════════════════════════════════════════
import { restoreCredits, type CreditsEnv } from './_credits'

export interface Paid { userId?: string; ref?: string }

interface GuardEnv extends CreditsEnv {
  RESEND_API_KEY?: string
  GALLERY_ADMIN_EMAILS?: string
  MAKEUP_USAGE?: { get(k: string): Promise<string | null>; put(k: string, v: string, o?: { expirationTtl?: number }): Promise<void> }
}

const ACCOUNT_STATUS = new Set([401, 403, 429])
const ACCOUNT_TEXT = /insufficient_quota|credit_balance|billing|invalid_api_key|incorrect api key/i
const ALERT_TTL_SEC = 3600

export function guardAi<C extends { request: Request; env: GuardEnv }>(
  name: string,
  handler: (ctx: C, paid: Paid) => Promise<Response>,
) {
  return async (ctx: C): Promise<Response> => {
    const paid: Paid = {}
    let res: Response
    try {
      res = await handler(ctx, paid)
    } catch (e) {
      console.error(`[${name}] unhandled`, e instanceof Error ? e.message : e)
      res = new Response(JSON.stringify({ error: 'internal', retryable: true }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      })
    }
    if (res.status < 500) return res

    const text = await res.clone().text().catch(() => '')
    let body: Record<string, unknown> = {}
    try { body = JSON.parse(text) } catch { /* JSON 아님 */ }

    if (isAccountProblem(body, text)) await alertOps(ctx.env, name, body).catch(() => {})

    if (!paid.userId || !paid.ref) return res
    const refunded = await restoreCredits(ctx.env, paid.userId, paid.ref)
    if (!refunded) return res
    const headers = new Headers(res.headers)
    headers.set('Content-Type', 'application/json')
    return new Response(JSON.stringify({ ...body, refunded: true }), { status: res.status, headers })
  }
}

function isAccountProblem(body: Record<string, unknown>, text: string): boolean {
  const st = typeof body.status === 'number' ? body.status : 0
  return ACCOUNT_STATUS.has(st) || ACCOUNT_TEXT.test(text)
}

async function alertOps(env: GuardEnv, name: string, body: Record<string, unknown>): Promise<void> {
  const to = (env.GALLERY_ADMIN_EMAILS || '').split(',').map((s) => s.trim()).filter(Boolean)
  if (!env.RESEND_API_KEY || !to.length) return
  const key = 'ops-alert:openai-account'
  if (env.MAKEUP_USAGE) {
    if (await env.MAKEUP_USAGE.get(key)) return
    await env.MAKEUP_USAGE.put(key, String(Date.now()), { expirationTtl: ALERT_TTL_SEC })
  }
  const detail = String(body.detail ?? body.message ?? body.error ?? '').slice(0, 300)
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string))
  const html = `<div style="font-family:-apple-system,sans-serif;font-size:15px;line-height:1.7;color:#1e293b">
<h2 style="color:#c9304a;margin:0 0 12px">AI 생성이 실패하고 있어요</h2>
<p>기능: <b>${esc(name)}</b><br>OpenAI 상태: <b>${esc(String(body.status ?? '-'))}</b></p>
<pre style="white-space:pre-wrap;background:#f1f5f9;padding:12px;border-radius:8px;font-size:12px">${esc(detail)}</pre>
<p>잔액 부족이면 충전해 주세요: <a href="https://platform.openai.com/settings/organization/billing">OpenAI 결제 화면</a><br>
크레딧이 빠진 고객에게는 자동으로 돌려주고 있어요. 이 메일은 1시간에 한 번만 와요.</p></div>`
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'kissinskin <report@kissinskin.net>',
      to,
      subject: `[긴급] AI 생성 실패 — OpenAI ${String(body.status ?? '')} (${name})`,
      html,
      tags: [{ name: 'kind', value: 'ops_alert_openai' }],
    }),
  })
  if (!r.ok) console.error('[ops-alert]', r.status, (await r.text()).slice(0, 200))
}
