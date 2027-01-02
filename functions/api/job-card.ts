// "나에게 맞는 직업은?" — 내 얼굴 직업 카드 생성 (2026-12-04)
// 셀카 1장 + 직업 id + 성별 → 그 직업 카드(그림체 변신, 닮음 우선).
//   · mode 'preview' = 맛보기: 가입 X, IP 평생 1장, 전체 하루 PREVIEW_CAP 장, quality low → 클라이언트가 PREVIEW 워터마크를 박는다
//   · mode 'credit'  = 고화질: 로그인 + 크레딧 1개(ref=jobId 멱등, 같은 작업 5회까지 재시도), quality medium
// 프롬프트는 서버가 만든다(직업 id·성별 코드만 받음) — 임의 이미지 생성기로 쓸 수 없다. 본인 사진 동의는 화면에서 받는다.
// 직업 판정(MBTI → TOP 3)은 화면에서 표로 한다 — 여기는 그림만.
import { JOB_BY_ID, buildJobPrompt, type JobGender } from '../../src/lib/job-card/jobs'
import { creditsConfigured, deductCredits } from './_credits'
import { ensureSignupBonus, verifyUser, type UsageStore } from './_freeUsage'
import { guardAi, type Paid } from './_aiGuard'
import { IMAGE_MODEL } from './_models'

interface Env {
  OPENAI_API_KEY?: string
  OPENAI_BASE_URL?: string
  CF_AIG_TOKEN?: string
  MAKEUP_USAGE?: UsageStore
  SUPABASE_SERVICE_ROLE_KEY?: string
  VITE_SUPABASE_URL?: string
}

const PREVIEW_CAP = 40
const DAY_SEC = 26 * 60 * 60
const ONCE_SEC = 400 * 24 * 60 * 60
const MAX_JOB_ATTEMPTS = 5
const JOB_TTL = 30 * 24 * 60 * 60

const json = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

function dataUrlToBlob(dataUrl: string): Blob {
  const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl
  const bin = atob(b64)
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  return new Blob([arr], { type: dataUrl.startsWith('data:image/jpeg') ? 'image/jpeg' : 'image/png' })
}

async function handlePost({ request, env }: { request: Request; env: Env }, paid: Paid) {
  if (!env.OPENAI_API_KEY && !env.CF_AIG_TOKEN) return json({ error: 'not_configured' }, 500)
  if (!env.MAKEUP_USAGE) return json({ error: 'guard_unconfigured' }, 503)

  let body: { image?: string; job?: string; g?: string; mode?: string; jobId?: string }
  try { body = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const job = JOB_BY_ID[body.job || '']
  const g: JobGender = body.g === 'm' ? 'm' : body.g === 'f' ? 'f' : 'n'
  if (!body.image || !job) return json({ error: 'missing_fields' }, 400)
  if (body.image.length > 11_000_000) return json({ error: 'too_large' }, 413)
  const preview = body.mode !== 'credit'

  let balance: number | undefined
  if (preview) {
    const day = new Date().toISOString().slice(0, 10)
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
    const ipKey = `jobcard:once:${ip}`, allKey = `jobcard:all:${day}`
    if (await env.MAKEUP_USAGE.get(ipKey)) return json({ error: 'preview_used' }, 429)
    const all = parseInt((await env.MAKEUP_USAGE.get(allKey)) || '0', 10) || 0
    if (all >= PREVIEW_CAP) return json({ error: 'preview_cap' }, 429)
    // 호출 전에 잡는다 — 실패해도 되돌리지 않음(실패 무한 재시도 우회 차단)
    await env.MAKEUP_USAGE.put(ipKey, '1', { expirationTtl: ONCE_SEC })
    await env.MAKEUP_USAGE.put(allKey, String(all + 1), { expirationTtl: DAY_SEC })
  } else {
    const auth = request.headers.get('Authorization') || ''
    if (!auth.startsWith('Bearer ')) return json({ error: 'login_required' }, 401)
    const user = await verifyUser(env, auth.slice(7))
    if (!user) return json({ error: 'invalid_token' }, 401)
    await ensureSignupBonus(env, user)
    if (!creditsConfigured(env)) return json({ error: 'credits_unconfigured' }, 503)
    const jobId = (body.jobId || '').slice(0, 100)
    if (!jobId) return json({ error: 'missing_job' }, 400)
    const d = await deductCredits(env, user.id, 1, `job-card:${jobId}`)
    if (!d.success) {
      if (d.reason === 'insufficient' || d.reason === 'no_credits') return json({ error: 'insufficient_credits', balance: d.balance }, 402)
      return json({ error: 'credit_error' }, 503)
    }
    balance = d.balance
    if (!d.idempotent) { paid.userId = user.id; paid.ref = `job-card:${jobId}` }
    const attemptKey = `job:${user.id}:job-card:${jobId}`
    const attempts = parseInt((await env.MAKEUP_USAGE.get(attemptKey)) || '0', 10) || 0
    if (attempts >= MAX_JOB_ATTEMPTS) return json({ error: 'job_attempts_exceeded' }, 429)
    await env.MAKEUP_USAGE.put(attemptKey, String(attempts + 1), { expirationTtl: JOB_TTL })
  }

  const fd = new FormData()
  fd.append('model', IMAGE_MODEL)
  fd.append('image[]', dataUrlToBlob(body.image), 'me.png')
  fd.append('prompt', buildJobPrompt(job, g))
  fd.append('size', '1024x1536')
  fd.append('quality', preview ? 'low' : 'medium')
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
    if (!res.ok) return json({ error: 'generate_failed', status: res.status, retryable: true, ...(/moderation|safety/i.test(text) ? { moderation: true } : {}) }, 502)
    const b64 = JSON.parse(text)?.data?.[0]?.b64_json
    if (!b64) return json({ error: 'generate_failed', retryable: true }, 502)
    return json({ image: `data:image/png;base64,${b64}`, mode: preview ? 'preview' : 'credit', balance })
  } catch {
    return json({ error: 'generate_failed', retryable: true }, 502)
  }
}

export const onRequestPost = guardAi('job-card', handlePost)
