// News 글 중 thin content 후보 — X-Robots-Tag: noindex, follow 적용
// 콘텐츠는 보존, 내부 링크 흐름은 살림. 단계적 적용으로 자연스러운 변화 유지.
const NOINDEX_PATHS = new Set<string>([
  '/news/glass-nails-global-2026/',
  '/news/frosty-lipstick-comeback/',
  '/news/metallic-eye-2026-runway/',
  '/news/grunge-smoky-eye-comeback/',
])

// Simple in-memory rate limiter for API endpoints
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()

// Clean up stale entries periodically (every 100 requests)
let requestCounter = 0
function cleanupRateLimitMap() {
  requestCounter++
  if (requestCounter % 100 === 0) {
    const now = Date.now()
    for (const [key, val] of rateLimitMap) {
      if (now > val.resetAt) rateLimitMap.delete(key)
    }
  }
}

// Rate limit config per endpoint pattern
const RATE_LIMITS: Record<string, { maxRequests: number; windowMs: number }> = {
  '/api/analyze': { maxRequests: 10, windowMs: 60_000 },       // 10 per minute
  '/api/send-report': { maxRequests: 5, windowMs: 60_000 },    // 5 per minute
  '/api/checkout': { maxRequests: 10, windowMs: 60_000 },      // 10 per minute
  '/api/delete-account': { maxRequests: 3, windowMs: 300_000 }, // 3 per 5 minutes
  // 15 per minute. 9룩 결제자는 한 번에 9장을 3개씩 요청한다 — 6이면 결제 후 일부가 429 로 실패했다.
  // 비용은 로그인·무료권·크레딧과 작업당 재시도 제한(makeup-edit.ts)이 막는다.
  '/api/makeup-edit': { maxRequests: 15, windowMs: 60_000 },
  '/api/photo-studio': { maxRequests: 8, windowMs: 60_000 }, // 장당 비용이 커서 낮게(2026-12-26)
  '/api/register-push-token': { maxRequests: 10, windowMs: 60_000 }, // 10 per minute (앱 토큰 등록 스팸 방지)
}

function checkRateLimit(ip: string, pathname: string): boolean {
  const config = RATE_LIMITS[pathname]
  if (!config) return true // no limit for this endpoint

  const key = `${ip}:${pathname}`
  const now = Date.now()
  const entry = rateLimitMap.get(key)

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + config.windowMs })
    return true
  }

  entry.count++
  return entry.count <= config.maxRequests
}

export async function onRequest(context: { request: Request; next: () => Promise<Response> }) {
  const url = new URL(context.request.url)

  // kisskin.pages.dev · www → kissinskin.net redirect (exclude API routes)
  // www 는 200 으로 따로 열려 있어 로그인 세션·결제 복귀가 출처(origin)마다 갈린다(2026-10-17).
  // ⚠ 이 미들웨어는 _routes.json include(/api·/result·/blog)에만 돈다 — 일반 페이지의 www·pages.dev
  //    리다이렉트는 Cloudflare 대시보드 Redirect Rule 몫이고, 여기선 그 경로들만 덮는다.
  if ((url.hostname === 'kisskin.pages.dev' || url.hostname === 'www.kissinskin.net') && !url.pathname.startsWith('/api/')) {
    url.hostname = 'kissinskin.net'
    return Response.redirect(url.toString(), 301)
  }

  // Rate limiting for API endpoints
  if (url.pathname.startsWith('/api/')) {
    const ip = context.request.headers.get('cf-connecting-ip') || 'unknown'
    cleanupRateLimitMap()

    if (!checkRateLimit(ip, url.pathname)) {
      return new Response(JSON.stringify({ error: 'Too many requests. Please try again later.' }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': '60',
        },
      })
    }
  }

  const response = await context.next()

  // Clone response to get mutable headers (context.next() may return immutable headers)
  const newResponse = new Response(response.body, response)
  newResponse.headers.set('X-Content-Type-Options', 'nosniff')
  newResponse.headers.set('X-Frame-Options', 'DENY')
  newResponse.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  newResponse.headers.set('Permissions-Policy', 'camera=(self), microphone=()')
  newResponse.headers.set('X-XSS-Protection', '1; mode=block')

  const pathWithSlash = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/'
  if (NOINDEX_PATHS.has(pathWithSlash)) {
    newResponse.headers.set('X-Robots-Tag', 'noindex, follow')
  }

  return newResponse
}
