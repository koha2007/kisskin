// 오래 비웠다 돌아오면 처음 화면으로 (2027-01-02 운영자: "며칠이 지나도 결과 화면이 그대로 남아 있다")
// ────────────────────────────────────────────────────────────────────
// 기준 4시간 = 파이어폭스 안드로이드의 첫 화면 기본값("4시간 쓰지 않으면 홈").
//   · 탭·앱을 그대로 두었다 4시간 뒤 돌아옴 → 홈으로. 웹은 도구·결과 화면만(읽던 글은 그대로), 앱은 전부.
//   · 검색·링크로 도구를 새로 열었을 때는 그 도구를 열되, 지난 방문의 결과는 접어 둔다(isOldResult).
// 결과는 지우지 않는다 — 홈의 "지난 결과"(lib/recent.ts)에서 다시 연다.
import { isNativeApp } from './nativePicker'

export const IDLE_MS = 4 * 60 * 60 * 1000
const SEEN = 'kk_seen', VISIT = 'kk_visit'
const TOOL = /^(\/en)?\/(analysis|makeup-finder|lucky-makeup|caricature|face-stickers|sticker-photo|face-paint|hair-color|color-finder|tools\/[^/]+)(\/|$)/

const read = (k: string) => { try { return Number(localStorage.getItem(k)) || 0 } catch { return 0 } }
const write = (k: string, v: number) => { try { localStorage.setItem(k, String(v)) } catch { /* 저장 불가 환경 */ } }

let booted = false, cameBackLate = false
function boot() {
  if (booted || typeof window === 'undefined') return
  booted = true
  const now = Date.now(), seen = read(SEEN)
  cameBackLate = seen > 0 && now - seen > IDLE_MS
  if (!seen || cameBackLate) write(VISIT, now)
  write(SEEN, now)
}

/** 이번 방문보다 먼저 만든 것인가(언제 만들었는지 모르는 예전 결과도 지난 것으로 본다) */
export function isOldResult(at?: number): boolean {
  boot()
  return !at || at < read(VISIT)
}

/** 레이아웃에서 한 번만 건다. 돌려주는 함수로 해제 */
export function startIdleReset(): () => void {
  boot()
  const goHome = () => {
    const p = window.location.pathname
    const home = /^\/en(\/|$)/.test(p) ? '/en/' : '/'
    if (p === home || /^\/auth(\/|$)/.test(p)) return
    if (isNativeApp() || TOOL.test(p)) window.location.replace(home)
  }
  // 브라우저가 탭을 되살린 경우만. 주소·링크로 새로 연 화면은 사용자가 원해서 온 곳이라 그대로 둔다
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  if (cameBackLate && nav && nav.type !== 'navigate') goHome()
  cameBackLate = false

  let hiddenAt = 0, touched = Date.now()
  const hide = () => { if (!hiddenAt) { hiddenAt = Date.now(); write(SEEN, hiddenAt) } }
  const show = () => {
    const away = hiddenAt ? Date.now() - hiddenAt : 0
    hiddenAt = 0
    write(SEEN, Date.now())
    if (away > IDLE_MS) { write(VISIT, Date.now()); goHome() }
  }
  const vis = () => (document.visibilityState === 'hidden' ? hide() : show())
  const touch = () => { const n = Date.now(); if (n - touched > 60_000) { touched = n; write(SEEN, n) } }
  document.addEventListener('visibilitychange', vis)
  window.addEventListener('pagehide', hide)
  window.addEventListener('pageshow', show)
  window.addEventListener('pointerdown', touch, { passive: true })
  return () => {
    document.removeEventListener('visibilitychange', vis)
    window.removeEventListener('pagehide', hide)
    window.removeEventListener('pageshow', show)
    window.removeEventListener('pointerdown', touch)
  }
}
