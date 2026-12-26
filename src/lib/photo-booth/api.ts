// AI 사진 놀이 호출(화면 쪽). 서버: functions/api/photo-studio.ts
import type { MakeupStyleId } from '../makeup/styles'
import { startPackCheckout } from '../makeup/packCheckout'
import { supabase } from '../supabase'
import { topupMsg } from '../appPurchase'
import type { StudioKind } from './studio'

export interface StudioReq {
  kind: StudioKind; mode: 'preview' | 'credit' | 'unlock'; jobId?: string; images?: string[]
  style?: string; level?: string; looks?: MakeupStyleId[]; single?: boolean; mood?: string; bg?: string
}
export type StudioErr = 'login' | 'topup' | 'preview_used' | 'preview_cap' | 'moderation' | 'failed' | 'preview_failed' | 'network'
export type StudioRes = { ok: true; image?: string; balance?: number } | { ok: false; err: StudioErr }

export const newStudioJob = (kind: StudioKind) => {
  let id: string
  try { id = crypto.randomUUID() } catch { id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}` }
  return `${kind}:${id}`
}

export async function callStudio(req: StudioReq): Promise<StudioRes> {
  try {
    let token: string | undefined
    if (req.mode !== 'preview') {
      const { data: { session } } = await supabase.auth.getSession()
      token = session?.access_token
      if (!token) return { ok: false, err: 'login' }
    }
    const res = await fetch('/api/photo-studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ ...req, consent: true }), // 화면에서 동의 칸을 체크해야만 이 함수를 부른다
    })
    const d = (await res.json().catch(() => ({}))) as { image?: string; unlocked?: boolean; balance?: number; error?: string; moderation?: boolean }
    if (res.ok && (d.image || d.unlocked)) return { ok: true, image: d.image, balance: d.balance }
    if (res.status === 401) return { ok: false, err: 'login' }
    if (res.status === 402) return { ok: false, err: 'topup' }
    if (d.error === 'preview_used' || d.error === 'preview_cap') return { ok: false, err: d.error }
    return { ok: false, err: d.moderation ? 'moderation' : req.mode === 'preview' ? 'preview_failed' : 'failed' }
  } catch { return { ok: false, err: 'network' } }
}

export function studioErrText(err: StudioErr, isEn: boolean, cost: number): string {
  switch (err) {
    case 'login': return isEn ? 'Log in to continue. New members get 2 free credits.' : '로그인하면 이어서 만들어요. 처음 가입하면 무료 크레딧 2개를 드려요.'
    case 'topup': return topupMsg(isEn, isEn ? `This needs ${cost} credit${cost > 1 ? 's' : ''}. Top up and come right back.` : `크레딧 ${cost}개가 필요해요. 충전하면 여기서 이어서 만들어요.`)
    case 'preview_used': return isEn ? 'You’ve used your free preview. The next one is 1 credit.' : '무료 맛보기는 이미 썼어요. 다음부터는 크레딧 1개예요.'
    case 'preview_cap': return isEn ? 'Today’s free previews are all gone. Try tomorrow, or use 1 credit now.' : '오늘 무료 맛보기가 모두 나갔어요. 내일 다시 하거나, 지금은 크레딧 1개로 만들 수 있어요.'
    case 'moderation': return isEn ? 'This photo couldn’t be used. Try a bright, front-facing one. You weren’t charged.' : '이 사진으로는 만들 수 없어요. 밝은 정면 사진으로 바꿔 주세요. 크레딧은 빠지지 않았어요.'
    case 'preview_failed': return isEn ? 'The preview didn’t come out. Your free one is still there, so please try again.' : '맛보기를 그리지 못했어요. 무료 기회는 그대로 있으니 다시 눌러 주세요.'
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
