// AI 사진 놀이 — 캐리커처 · 표정 이모티콘 16개 · 칸마다 다른 메이크업 · 얼굴 사진으로 모이기 (2026-12-26)
//   로그인 + 크레딧(STUDIO_COST)만. 무료 맛보기는 두지 않는다(운영자 12/26: 샘플을 보고 판단, 가입하면 무료 크레딧 2개).
//   ref = 작업 id 라 같은 작업은 한 번만 빠지고, 실패(5xx)면 guardAi 가 돌려준다.
// 프롬프트는 서버가 만든다(코드만 받음). 다른 사람 사진은 "만 18세 이상 + 허락받음" 확인(consent)이 있어야만 받는다. 유명인 금지는 약관·화면 안내.
// 모델: gpt-image-2.6-sunburst (gpt-image-2 는 2027-02-10 종료 — 새 기능은 처음부터 후속 모델)
import { MAKEUP_STYLES, type MakeupStyleId } from '../../src/lib/makeup/styles'
import {
  CARI_LEVELS, CARI_STYLES, CREW_BGS, CREW_MAX, CREW_MOODS, STUDIO_COST, EMO_STYLES, caricaturePrompt, cellsPrompt, crewIsSheet, crewPrompt, emotionPrompt,
  type CariLevel, type CariStyle, type CrewBg, type CrewMood, type EmoStyle, type StudioKind,
} from '../../src/lib/photo-booth/studio'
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
interface Body {
  kind?: string; images?: unknown; jobId?: string; consent?: boolean
  style?: string; level?: string; looks?: unknown; single?: boolean; mood?: string; bg?: string
}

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

interface Plan { prompts: string[]; size: string; format: 'webp' | 'jpeg' }
/** 요청 코드 → 그릴 것. 허용 목록 밖이면 null */
export function planOf(kind: StudioKind, b: Body, n: number): Plan | null {
  const portrait = '1024x1536'
  if (kind === 'caricature') {
    if (n !== 1 || !CARI_STYLES.some((s) => s.id === b.style) || !CARI_LEVELS.some((l) => l.id === b.level)) return null
    return { prompts: [caricaturePrompt(b.style as CariStyle, b.level as CariLevel)], size: portrait, format: 'jpeg' }
  }
  // 16개 = 8개짜리 시트 2장을 동시에 그린다. 바탕색으로 자르므로 손실이 적은 webp
  if (kind === 'emotion') return n === 1 && EMO_STYLES.some((e) => e.id === b.style) ? { prompts: [emotionPrompt(b.style as EmoStyle, 0), emotionPrompt(b.style as EmoStyle, 1)], size: portrait, format: 'webp' } : null
  if (kind === 'cells') {
    const looks = Array.isArray(b.looks) ? (b.looks as MakeupStyleId[]) : []
    const single = b.single === true
    if ((looks.length !== 4 && looks.length !== 6) || !looks.every((l) => MAKEUP_STYLES.some((s) => s.id === l))) return null
    if (single ? n !== 1 || looks.length !== 4 : n !== looks.length) return null
    return { prompts: [cellsPrompt(looks, single)], size: portrait, format: 'jpeg' }
  }
  if (n < 2 || n > CREW_MAX || !CREW_MOODS.some((m) => m.id === b.mood) || !CREW_BGS.includes(b.bg as CrewBg)) return null
  return { prompts: [crewPrompt(n, b.mood as CrewMood, b.bg as CrewBg)], size: crewIsSheet(n) ? portrait : '1536x1024', format: 'jpeg' }
}

async function handlePost({ request, env }: { request: Request; env: Env }, paid: Paid) {
  if (!env.OPENAI_API_KEY && !env.CF_AIG_TOKEN) return json({ error: 'not_configured' }, 500)
  if (!env.MAKEUP_USAGE) return json({ error: 'guard_unconfigured' }, 503)

  let body: Body
  try { body = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const kind = body.kind as StudioKind
  if (!Object.hasOwn(STUDIO_COST, kind ?? '')) return json({ error: 'missing_fields' }, 400)
  const images = Array.isArray(body.images) ? body.images : []
  if (body.consent !== true) return json({ error: 'consent_required' }, 400)
  if (!images.every((i): i is string => typeof i === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(i))) return json({ error: 'bad_image' }, 400)
  if (images.some((i) => i.length > MAX_IMAGE)) return json({ error: 'too_large' }, 413)
  const plan = planOf(kind, body, images.length)
  if (!plan) return json({ error: 'missing_fields' }, 400)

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
  const balance = d.balance
  if (!d.idempotent) { paid.userId = user.id; paid.ref = jobId }
  await env.MAKEUP_USAGE.put(attemptKey, String(attempts + 1), { expirationTtl: JOB_TTL })

  const base = env.OPENAI_BASE_URL?.replace(/\/$/, '')
  const headers: Record<string, string> = {}
  let url = 'https://api.openai.com/v1/images/edits'
  if (base && env.CF_AIG_TOKEN) { url = `${base}/v1/images/edits`; headers['cf-aig-authorization'] = `Bearer ${env.CF_AIG_TOKEN}` }
  else if (base) { url = `${base}/v1/images/edits`; headers.Authorization = `Bearer ${env.OPENAI_API_KEY}` }
  else headers.Authorization = `Bearer ${env.OPENAI_API_KEY}`

  const draw = async (prompt: string) => {
    const fd = new FormData()
    fd.append('model', IMAGE_MODEL)
    ;(images as string[]).forEach((im, i) => fd.append('image[]', toBlob(im), `ref${i + 1}.${im.startsWith('data:image/png') ? 'png' : im.startsWith('data:image/webp') ? 'webp' : 'jpg'}`))
    fd.append('prompt', prompt)
    fd.append('size', plan.size)
    fd.append('quality', 'medium')
    fd.append('background', 'opaque')
    fd.append('output_format', plan.format)
    fd.append('n', '1')
    const res = await fetch(url, { method: 'POST', headers, body: fd })
    const text = await res.text()
    if (!res.ok) return { status: res.status, text }
    const b64 = JSON.parse(text)?.data?.[0]?.b64_json as string | undefined
    return b64 ? { image: `data:image/${plan.format};base64,${b64}` } : { status: 502, text: '' }
  }
  try {
    const out = await Promise.all(plan.prompts.map(draw))
    const bad = out.find((o) => !o.image)
    if (bad) {
      console.error('[photo-studio]', kind, bad.status, bad.text?.slice(0, 200))
      return json({ error: 'generate_failed', status: bad.status, retryable: true, ...(/moderation|safety/i.test(bad.text ?? '') ? { moderation: true } : {}) }, 502)
    }
    return json({ images: out.map((o) => o.image), balance })
  } catch {
    return json({ error: 'generate_failed', retryable: true }, 502)
  }
}

export const onRequestPost = guardAi('photo-studio', handlePost)
