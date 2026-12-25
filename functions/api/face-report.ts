// 내 얼굴 메이크업 리포트를 살 수 있는지·샀는지 (2026-12-25) — GET /api/face-report
// 별도 테이블 없이 충전 장부(credit_transactions)의 ref 'report:<주문id>' 로 판단하고, 환불된 주문은 뺀다.
// 비로그인이면 owned=false. 조회 실패는 503 — 화면이 "안 샀음"으로 오해해 결제를 다시 권하지 않게.
import { verifyUser } from './_freeUsage'
import { CREDIT_PACKS } from './_packs'

interface Env { SUPABASE_SERVICE_ROLE_KEY?: string; VITE_SUPABASE_URL?: string }

const json = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

export async function onRequestGet({ request, env }: { request: Request; env: Env }) {
  const available = !!CREDIT_PACKS.report.id
  const auth = request.headers.get('Authorization') || ''
  if (!available || !auth.startsWith('Bearer ')) return json({ available, owned: false })
  const url = env.VITE_SUPABASE_URL, key = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return json({ error: 'unconfigured' }, 503)
  const user = await verifyUser(env, auth.slice(7))
  if (!user) return json({ error: 'invalid_token' }, 401)
  const get = async <T>(path: string): Promise<T[]> => {
    const r = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
    if (!r.ok) throw new Error(`${r.status}`)
    return (await r.json()) as T[]
  }
  try {
    const rows = await get<{ ref: string }>(`credit_transactions?user_id=eq.${encodeURIComponent(user.id)}&type=eq.charge&ref=like.report:*&select=ref&limit=50`)
    const orders = rows.map((r) => r.ref.slice('report:'.length)).filter((id) => /^[\w-]+$/.test(id))
    if (!orders.length) return json({ available, owned: false })
    const refunded = await get<{ polar_order_id: string }>(`orders?polar_order_id=in.(${orders.join(',')})&status=eq.refunded&select=polar_order_id`)
    const gone = new Set(refunded.map((o) => o.polar_order_id))
    return json({ available, owned: orders.some((id) => !gone.has(id)) })
  } catch {
    return json({ error: 'ledger_unavailable' }, 503)
  }
}
