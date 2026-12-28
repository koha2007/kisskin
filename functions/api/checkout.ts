// Checkout API — supports both subscription and one-time product checkout
// POLAR_PRODUCT_ID env var determines which product to use (subscription or one-time)

// Checkout API — supports per-analysis (default), subscription, and credit-pack checkout
import { CREDIT_PACKS, isPackId } from './_packs'

const LUCKY_BACKS = new Set(['/lucky-makeup/', '/en/lucky-makeup/'])
// 5장·15장 결제 후 돌아올 페이지 — 고르던 룩과 셀카로 이어 만든다(2026-11-02). 열린 리다이렉트 방지용 허용 목록.
const PACK_BACKS = new Set(['/makeup/', '/en/makeup/', ...LUCKY_BACKS,
  // 2026-11-11 페이스 페인팅·헤어 컬러 AI 완성본(크레딧 1개)
  '/face-paint/', '/en/face-paint/', '/hair-color/', '/en/hair-color/',
  // 2026-11-30 색으로 찾기 AI 완성본(크레딧 1개)
  '/color-finder/', '/en/color-finder/',
  // 2026-12-26 AI 사진 놀이(캐리커처·칸마다 메이크업·모이기)
  '/caricature/', '/en/caricature/', '/face-stickers/', '/en/face-stickers/', '/sticker-photo/friends/', '/en/sticker-photo/friends/', '/sticker-photo/makeup/', '/en/sticker-photo/makeup/'])

const REPORT_BACKS = new Set(['/makeup-finder/', '/en/makeup-finder/'])
const IDEAL_BACK = /^\/(en\/)?tools\/(ideal-type\/(golden-retriever|black-cat|fox|bunny|teddy-bear|deer|wolf|dino|photo)|job-card)\/$/ // 12/4 직업 카드 추가

interface Env {
  POLAR_ACCESS_TOKEN: string
  POLAR_PRODUCT_ID?: string       // Subscription product ID (set in Cloudflare env)
  // ── 크레딧 팩(P1-5 4단계, 방안 A) — checkout metadata 에 user_id 주입용 ──
  SUPABASE_SERVICE_ROLE_KEY?: string
  VITE_SUPABASE_URL?: string
}

// Per-analysis one-time product
const ONE_TIME_PRODUCT_ID = 'e38a68d7-9b32-4ec2-a616-2f62d7dbc41b'

const errJson = (msg: string, status: number, extra?: Record<string, unknown>) =>
  new Response(JSON.stringify({ error: msg, ...extra }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

/** Supabase 토큰 → user_id 검증(makeup-edit.ts 와 동일 패턴, auth 무변경). */
async function verifyUserId(env: Env, token: string): Promise<string | null> {
  if (!env.VITE_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null
  try {
    const res = await fetch(`${env.VITE_SUPABASE_URL}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: env.SUPABASE_SERVICE_ROLE_KEY },
    })
    if (!res.ok) return null
    const u = (await res.json()) as { id?: string }
    return u.id || null
  } catch {
    return null
  }
}

/** 계정에 크레딧 충전 이력이 없으면 true(첫 결제 특가 자격). 친구 초대 보상(ref 'referral:…')은 결제가 아니라 세지 않는다. 조회 실패 = false(특가를 함부로 열지 않음) */
export async function isFirstPurchase(env: { VITE_SUPABASE_URL?: string; SUPABASE_SERVICE_ROLE_KEY?: string }, userId: string): Promise<boolean> {
  if (!env.VITE_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return false
  try {
    const res = await fetch(
      `${env.VITE_SUPABASE_URL}/rest/v1/credit_transactions?user_id=eq.${encodeURIComponent(userId)}&type=eq.charge&or=(ref.is.null,ref.not.like.referral:*)&select=id&limit=1`,
      { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } },
    )
    if (!res.ok) return false
    return ((await res.json()) as unknown[]).length === 0
  } catch {
    return false
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context

  if (!env.POLAR_ACCESS_TOKEN) {
    return new Response(JSON.stringify({ error: 'Payment not configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  try {
    const body = await request.json().catch(() => ({})) as { redirect?: boolean; email?: string; type?: string; pack?: string; back?: string }
    const useRedirect = !!body.redirect
    // 결제 후 돌아올 주소의 앞부분 — 요청 헤더를 그대로 믿지 않고 우리 사이트(·미리보기·로컬)만 받는다(11/12 점검).
    const reqOrigin = request.headers.get('Origin') || ''
    const origin = /^https:\/\/((www\.)?kissinskin\.net|[a-z0-9-]+\.kisskin\.pages\.dev)$|^http:\/\/localhost(:\d+)?$/.test(reqOrigin)
      ? reqOrigin : 'https://kissinskin.net'

    const checkoutBody: Record<string, unknown> = {
      allow_discount_codes: true,
    }

    if (body.pack !== undefined) {
      // ── 크레딧 팩 결제 (P1-5 4단계, 방안 A: metadata 에 user_id) ──
      // 로그인 토큰 검증 → user_id 를 checkout metadata 에 실어 보낸다. Polar 가
      // 이 metadata 를 결과 order 로 전파 → 웹훅이 user_id 로 크레딧을 충전한다.
      if (!isPackId(body.pack)) return errJson('invalid_pack', 400)

      const authHeader = request.headers.get('Authorization') || ''
      if (!authHeader.startsWith('Bearer ')) {
        return errJson('login_required', 401, { message: '로그인 후 충전할 수 있어요.' })
      }
      const userId = await verifyUserId(env, authHeader.slice(7))
      if (!userId) {
        return errJson('invalid_token', 401, { message: '로그인이 만료됐어요. 다시 로그인해 주세요.' })
      }

      const pack = CREDIT_PACKS[body.pack]
      if (!pack.id) return errJson('pack_unavailable', 503, { message: '아직 준비 중인 상품이에요.' })
      // 첫 결제 한정 — 충전 이력이 한 번이라도 있으면 거절(계정당 1회)
      if (body.pack === 'first' && !(await isFirstPurchase(env, userId))) {
        return errJson('first_used', 409, { message: '첫 결제 특가는 한 번만 쓸 수 있어요.' })
      }
      checkoutBody.products = [pack.id]
      checkoutBody.metadata = {
        user_id: userId,
        pack: body.pack,
        credits: String(pack.credits), // Polar metadata 값은 문자열 — 웹훅은 product ID 로 크레딧 결정(이건 참고용)
      }
    } else {
      // 2026-11-26 점검: 옛 단건($2.99 분석)·구독 흐름은 화면에서 더 이상 쓰지 않는다(AnalysisApp 미사용).
      // 로그인 없이 누구나 Polar 결제창을 만들 수 있어 막는다. 결제는 크레딧 팩(pack)만.
      return errJson('legacy_checkout_removed', 410, { message: '지금은 크레딧 충전만 할 수 있어요.' })
    }

    // Customer 연결은 "반복 결제(구독)"에만 건다.
    // customer_email 을 넘기면 Polar 가 그 이메일의 기존 고객을 인식하고, 호스티드
    // 결제창에 그 고객의 "저장된 결제수단(카드)"을 띄운다. 일회성 결제(크레딧 팩·$2.99
    // 분석)에는 이게 바람직하지 않아 customer 를 연결하지 않는다(매번 새로 입력).
    //   · 크레딧 충전: 충전은 metadata.user_id 로 처리 → email 불필요.
    //   · 웹훅/verify/GA: 구매자가 결제창에 입력한 이메일을 그대로 받으므로 무영향.
    //   · 구독: 반복 청구에 저장 카드가 필요하므로 연결 유지.
    if (body.email && body.type === 'subscription') {
      checkoutBody.customer_email = body.email
    }

    if (useRedirect) {
      // Return to /analysis/ — that page hosts the checkout-return handler that
      // verifies the payment, resumes the analysis, and fires the GA4 purchase.
      // (The bare homepage has no such handler, so returning to `/` silently drops
      // the conversion.) Trailing slash matches the prerendered canonical route.
      // 컬렉션은 복귀하자마자 저장해 둔 셀카로 9룩 생성을 이어가야 해서 collection=1 을 붙인다.
      const extra = body.pack === 'collection' ? 'collection=1&' : ''
      checkoutBody.success_url = `${origin}/analysis/?${extra}checkout_id={CHECKOUT_ID}`
      // 럭키 메이크업 9장(2026-10-22): 같은 컬렉션 팩이지만 복귀는 럭키 페이지로 — 거기서 기기에 둔 셀카로
      // 9가지 운을 이어 만든다(purchase 추적 trackCheckoutReturn 은 경로와 무관하게 checkout_id 만 본다).
      // 열린 리다이렉트가 되지 않게 정해진 경로만 받는다.
      if (body.pack === 'collection' && body.back && LUCKY_BACKS.has(body.back)) {
        checkoutBody.success_url = `${origin}${body.back}?nine=1&checkout_id={CHECKOUT_ID}`
      }
      // 2026-11-25 이상형 테스트 유형 페이지("이상형 옆에 선 나" 고화질) — 고정 경로 16개만
      if ((body.pack === 'starter' || body.pack === 'plus') && body.back && (PACK_BACKS.has(body.back) || IDEAL_BACK.test(body.back))) {
        checkoutBody.success_url = `${origin}${body.back}?paid=1&checkout_id={CHECKOUT_ID}`
      }
      if (body.pack === 'report') {
        const back = body.back && REPORT_BACKS.has(body.back) ? body.back : '/makeup-finder/'
        checkoutBody.success_url = `${origin}${back}?paid=1&checkout_id={CHECKOUT_ID}`
      }
    } else {
      checkoutBody.embed_origin = origin
    }

    const res = await fetch('https://api.polar.sh/v1/checkouts/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${env.POLAR_ACCESS_TOKEN}`,
      },
      body: JSON.stringify(checkoutBody),
    })

    if (!res.ok) {
      const errText = await res.text()
      return new Response(JSON.stringify({ error: `Polar API error: ${errText}` }), {
        status: res.status,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const data = await res.json() as { id: string; url: string; client_secret?: string }

    return new Response(JSON.stringify({ id: data.id, url: data.url }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (e) {
    return new Response(JSON.stringify({
      error: `Server error: ${e instanceof Error ? e.message : String(e)}`,
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
