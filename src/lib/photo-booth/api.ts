// AI 사진 놀이 호출(화면 쪽). 서버: functions/api/photo-studio.ts
import type { MakeupStyleId } from '../makeup/styles'
import { startPackCheckout } from '../makeup/packCheckout'
import { supabase } from '../supabase'
import { topupMsg } from '../appPurchase'
import type { StudioKind } from './studio'

export interface StudioReq {
  kind: StudioKind; jobId: string; images: string[]
  style?: string; level?: string; looks?: MakeupStyleId[]; single?: boolean; mood?: string; bg?: string
}
// failed = 크레딧을 돌려줌 / retry = 실패했지만 이미 낸 작업(다시 눌러도 더 안 빠짐) / limit = 낸 작업의 재시도 5번을 다 씀
export type StudioErr = 'login' | 'topup' | 'moderation' | 'failed' | 'retry' | 'limit' | 'network'
export type StudioRes = { ok: true; images: string[]; balance?: number } | { ok: false; err: StudioErr; /** 이 작업 번호는 끝났다 → 화면이 버리고 다음엔 새 번호로 */ over?: boolean }

export const newStudioJob = (kind: StudioKind) => {
  let id: string
  try { id = crypto.randomUUID() } catch { id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}` }
  return `${kind}:${id}`
}

export async function callStudio(req: StudioReq): Promise<StudioRes> {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    if (!token) return { ok: false, err: 'login' }
    const res = await fetch('/api/photo-studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...req, consent: true }), // 화면에서 동의 칸을 체크해야만 이 함수를 부른다
    })
    const d = (await res.json().catch(() => ({}))) as { images?: string[]; balance?: number; error?: string; moderation?: boolean; refunded?: boolean }
    if (res.ok && d.images?.length) return { ok: true, images: d.images, balance: d.balance }
    if (res.status === 401) return { ok: false, err: 'login' }
    if (res.status === 402) return { ok: false, err: 'topup' }
    if (res.status === 429 && d.error === 'job_attempts_exceeded') return { ok: false, err: 'limit', over: true }
    return { ok: false, err: d.moderation ? 'moderation' : d.refunded ? 'failed' : 'retry', over: d.refunded }
  } catch { return { ok: false, err: 'network' } }
}

export function studioErrText(err: StudioErr, isEn: boolean, cost: number): string {
  switch (err) {
    case 'login': return isEn ? 'Log in to continue. New members get 2 free credits.' : '로그인하면 이어서 만들어요. 처음 가입하면 무료 크레딧 2개를 드려요.'
    case 'topup': return topupMsg(isEn, isEn ? `This needs ${cost} credit${cost > 1 ? 's' : ''}. Top up and come right back.` : `크레딧 ${cost}개가 필요해요. 충전하면 여기서 이어서 만들어요.`)
    case 'moderation': return isEn ? 'This photo couldn’t be used. Try a bright, front-facing one. A failed try never costs extra.' : '이 사진으로는 만들 수 없어요. 밝은 정면 사진으로 바꿔 주세요. 실패한 만큼 크레딧이 더 빠지지는 않아요.'
    case 'retry': return isEn ? 'That didn’t work. Try again; you won’t be charged twice.' : '만들지 못했어요. 다시 눌러 주세요. 두 번 차감되지 않아요.'
    case 'limit': return isEn ? 'This one failed several times. Email support@kissinskin.net and we’ll return your credits. Trying again starts a new one and uses credits.' : '여러 번 만들지 못했어요. support@kissinskin.net 으로 알려 주시면 크레딧을 돌려드려요. 다시 누르면 새 작업이라 크레딧이 들어요.'
    case 'network': return isEn ? 'The connection dropped. Try again; you won’t be charged twice.' : '연결이 끊겼어요. 다시 눌러 주세요. 두 번 차감되지 않아요.'
    default: return isEn ? 'That didn’t work. Your credits were returned, so please try again.' : '만들지 못했어요. 크레딧은 돌려드렸으니 다시 눌러 주세요.'
  }
}

/** 로그인하고 같은 화면으로 돌아온다(?resume=1) */
export const goLogin = (path: string) => { window.location.assign('/auth?next=' + encodeURIComponent(`${path}?resume=1`)) }
/** 5개 충전하고 같은 화면으로 돌아온다(?paid=1) */
export const goTopup = (path: string) => startPackCheckout({ id: 'starter', credits: 5, value: 2.99 }, path)
/** 로그인·충전에서 돌아온 방문인지 보고 주소를 정리한다 */
export function cameBack(): boolean {
  const q = new URLSearchParams(window.location.search)
  if (q.get('resume') !== '1' && q.get('paid') !== '1') return false
  q.delete('resume')
  const s = q.toString()
  window.history.replaceState(window.history.state, '', window.location.pathname + (s ? `?${s}` : ''))
  return true
}
