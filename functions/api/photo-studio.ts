// AI 사진 놀이 — 캐리커처 · 표정 스티커 8개 · 칸마다 다른 메이크업 · 얼굴 사진으로 모이기 (2026-12-26)
//   · mode 'preview' = 캐리커처 맛보기만. 가입 X, IP 평생 1장, 하루 전체 PREVIEW_CAP 장. 화면이 워터마크를 박아 보여 준다.
//   · mode 'unlock'  = 맛보기와 "똑같은 그림"을 워터마크 없이 받기. 다시 그리지 않고 크레딧 1개만 뺀다(그림은 이용자 기기에 있다, 서버 저장 0).
//   · mode 'credit'  = 로그인 + 크레딧(STUDIO_COST). ref = 작업 id 라 같은 작업은 한 번만 빠지고, 실패(5xx)면 guardAi 가 돌려준다.
// 프롬프트는 서버가 만든다(코드만 받음). 다른 사람 사진은 "만 18세 이상 + 허락받음" 확인(consent)이 있어야만 받는다. 유명인 금지는 약관·화면 안내.
// 모델: gpt-image-2.6-sunburst (gpt-image-2 는 2027-02-10 종료 — 새 기능은 처음부터 후속 모델)
import { MAKEUP_STYLES, type MakeupStyleId } from '../../src/lib/makeup/styles'
import {
  CARI_LEVELS, CARI_STYLES, CREW_BGS, CREW_MAX, CREW_MOODS, STUDIO_COST, caricaturePrompt, cellsPrompt, crewIsSheet, crewPrompt, emotionPrompt,
  type CariLevel, type CariStyle, type CrewBg, type CrewMood, type StudioKind,
} from '../../src/lib/photo-booth/studio'
import { creditsConfigured, deductCredits } from './_credits'
import { ensureSignupBonus, verifyUser, type UsageStore } from './_freeUsage'
import { guardAi, type Paid } from './_aiGuard'

interface Env {
  OPENAI_API_KEY?: string
  OPENAI_BASE_URL?: string
  CF_AIG_TOKEN?: string
  MAKEUP_USAGE?: UsageStore
  SUPABASE_SERVICE_ROLE_KEY?: string
  VITE_SUPABASE_URL?: string
}
interface Body {
  kind?: string; mode?: string; images?: unknown; jobId?: string; consent?: boolean
  style?: string; level?: string; looks?: unknown; single?: boolean; mood?: string; bg?: string
}

const MODEL = 'gpt-image-2.6-sunburst'
const PREVIEW_CAP = 40
const DAY_SEC = 26 * 60 * 60
const ONCE_SEC = 400 * 24 * 60 * 60
const MAX_JOB_ATTEMPTS = 5
const JOB_TTL = 30 * 24 * 60 * 60
const MAX_IMAGE = 3_000_000 // base64 글자 수(약 2.2MB) — 화면이 1024px JPEG 로 줄여 보낸다

const json = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

function toBlob(dataUrl: string): Blob {
  const bin = atob(dataUrl.slice(dataUrl.indexOf(',') + 1))
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  return new Blob([arr], { type: dataUrl.slice(5, dataUrl.indexOf(';')) })
}

interface Plan { prompt: string; size: string; format: 'png' | 'jpeg' }
/** 요청 코드 → 그릴 것. 허용 목록 밖이면 null */
export function planOf(kind: StudioKind, b: Body, n: number): Plan | null {
  const portrait = '1024x1536'
  if (kind === 'caricature') {
    if (n !== 1 || !CARI_STYLES.some((s) => s.id === b.style) || !CARI_LEVELS.some((l) => l.id === b.level)) return null
    return { prompt: caricaturePrompt(b.style as CariStyle, b.level as CariLevel), size: portrait, format: 'jpeg' }
  }
  if (kind === 'emotion') return n === 1 ? { prompt: emotionPrompt(), size: portrait, format: 'png' } : null
  if (kind === 'cells') {
    const looks = Array.isArray(b.looks) ? (b.looks as MakeupStyleId[]) : []
    const single = b.single === true
    if ((looks.length !== 4 && looks.length !== 6) || !looks.every((l) => MAKEUP_STYLES.some((s) => s.id === l))) return null
    if (single ? n !== 1 || looks.length !== 4 : n !== looks.length) return null
    return { prompt: cellsPrompt(looks, single), size: portrait, format: 'jpeg' }
  }
  if (n < 2 || n > CREW_MAX || !CREW_MOODS.some((m) => m.id === b.mood) || !CREW_BGS.includes(b.bg as CrewBg)) return null
  return { prompt: crewPrompt(n, b.mood as CrewMood, b.bg as CrewBg), size: crewIsSheet(n) ? portrait : '1536x1024', format: 'jpeg' }
}

async function handlePost({ request, env }: { request: Request; env: Env }, paid: Paid) {
  if (!env.OPENAI_API_KEY && !env.CF_AIG_TOKEN) return json({ error: 'not_configured' }, 500)
  if (!env.MAKEUP_USAGE) return json({ error: 'guard_unconfigured' }, 503)

  let body: Body
  try { body = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const kind = body.kind as StudioKind
  if (!Object.hasOwn(STUDIO_COST, kind ?? '')) return json({ error: 'missing_fields' }, 400)
  const mode = body.mode === 'preview' || body.mode === 'unlock' ? body.mode : 'credit'
  if (mode !== 'credit' && kind !== 'caricature') return json({ error: 'bad_mode' }, 400)

  const images = Array.isArray(body.images) ? body.images : []
  let plan: Plan | null = null
  if (mode !== 'unlock') {
    if (body.consent !== true) return json({ error: 'consent_required' }, 400)
    if (!images.every((i): i is string => typeof i === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(i))) return json({ error: 'bad_image' }, 400)
    if (images.some((i) => i.length > MAX_IMAGE)) return json({ error: 'too_large' }, 413)
    plan = planOf(kind, body, images.length)
    if (!plan) return json({ error: 'missing_fields' }, 400)
  }

  let balance: number | undefined
  let giveBack = async () => {}
  if (mode === 'preview') {
    const day = new Date().toISOString().slice(0, 10)
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
    const ipKey = `caricature:once:${ip}`, allKey = `caricature:all:${day}`
    if (await env.MAKEUP_USAGE.get(ipKey)) return json({ error: 'preview_used' }, 429)
    const all = parseInt((await env.MAKEUP_USAGE.get(allKey)) || '0', 10) || 0
    if (all >= PREVIEW_CAP) return json({ error: 'preview_cap' }, 429)
    // 호출 전에 잡는다 — 실패를 되풀이해 비용을 쓰는 우회를 막는다
    await env.MAKEUP_USAGE.put(ipKey, '1', { expirationTtl: ONCE_SEC })
    await env.MAKEUP_USAGE.put(allKey, String(all + 1), { expirationTtl: DAY_SEC })
    // 그림이 안 나왔으면 그 사람의 무료 1장은 되돌린다(하루 전체 수는 그대로 세어 되풀이를 막는다)
    const kv = env.MAKEUP_USAGE
    giveBack = () => kv.put(ipKey, '', { expirationTtl: 60 }).catch(() => {})
  } else {
    const auth = request.headers.get('Authorization') || ''
    if (!auth.startsWith('Bearer ')) return json({ error: 'login_required' }, 401)
    const user = await verifyUser(env, auth.slice(7))
    if (!user) return json({ error: 'invalid_token' }, 401)
    if (!creditsConfigured(env)) return json({ error: 'credits_unconfigured' }, 503)
    const jobId = body.jobId || ''
    if (!new RegExp(`^${kind}:[A-Za-z0-9-]{8,64}$`).test(jobId)) return json({ error: 'missing_job' }, 400)
    await ensureSignupBonus(env, user)
    // 재시도 한도를 차감보다 먼저 본다 — 한도에 걸린 작업에서 크레딧이 빠지지 않게
    const attemptKey = `job:${user.id}:${jobId}`
    const attempts = parseInt((await env.MAKEUP_USAGE.get(attemptKey)) || '0', 10) || 0
    if (attempts >= MAX_JOB_ATTEMPTS) return json({ error: 'job_attempts_exceeded' }, 429)
    const d = await deductCredits(env, user.id, STUDIO_COST[kind], jobId)
    if (!d.success) {
      if (d.reason === 'insufficient' || d.reason === 'no_credits') return json({ error: 'insufficient_credits', balance: d.balance }, 402)
      return json({ error: 'credit_error' }, 503)
    }
    balance = d.balance
    if (!d.idempotent) { paid.userId = user.id; paid.ref = jobId }
    if (mode === 'unlock') return json({ unlocked: true, balance })
    await env.MAKEUP_USAGE.put(attemptKey, String(attempts + 1), { expirationTtl: JOB_TTL })
  }

  const fd = new FormData()
  fd.append('model', MODEL)
  ;(images as string[]).forEach((im, i) => fd.append('image[]', toBlob(im), `ref${i + 1}.${im.startsWith('data:image/png') ? 'png' : im.startsWith('data:image/webp') ? 'webp' : 'jpg'}`))
  fd.append('prompt', plan!.prompt)
  fd.append('size', plan!.size)
  fd.append('quality', 'medium')
  fd.append('output_format', plan!.format)
  fd.append('n', '1')

  const base = env.OPENAI_BASE_URL?.replace(/\/$/, '')
  const headers: Record<string, string> = {}
  let url = 'https://api.openai.com/v1/images/edits'
  if (base && env.CF_AIG_TOKEN) { url = `${base}/v1/images/edits`; headers['cf-aig-authorization'] = `Bearer ${env.CF_AIG_TOKEN}` }
  else if (base) { url = `${base}/v1/images/edits`; headers.Authorization = `Bearer ${env.OPENAI_API_KEY}` }
  else headers.Authorization = `Bearer ${env.OPENAI_API_KEY}`

  try {
    const res = await fetch(url, { method: 'POST', headers, body: fd })
    const text = await res.text()
    if (!res.ok) {
      console.error('[photo-studio]', kind, res.status, text.slice(0, 200))
      await giveBack()
      return json({ error: 'generate_failed', status: res.status, retryable: true, ...(/moderation|safety/i.test(text) ? { moderation: true } : {}) }, 502)
    }
    const b64 = JSON.parse(text)?.data?.[0]?.b64_json
    if (!b64) { await giveBack(); return json({ error: 'generate_failed', retryable: true }, 502) }
    return json({ image: `data:image/${plan!.format};base64,${b64}`, balance })
  } catch {
    await giveBack()
    return json({ error: 'generate_failed', retryable: true }, 502)
  }
}

export const onRequestPost = guardAi('photo-studio', handlePost)
