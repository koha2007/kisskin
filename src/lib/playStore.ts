// Google Play 앱 받기 링크 (2026-12-19, vc5 1.0.1 공개 직후).
// ────────────────────────────────────────────────────────────────────
// 앱은 kissinskin.net 을 웹뷰로 보여 준다 → 앱 안(html.in-app)에서는 "앱 받기"를 숨긴다(.app-hide).
// referrer 에 utm 을 실어 보내면 Play Console(획득 보고서)·Firebase 가 어느 자리에서 설치됐는지 읽는다.
// 자리(where): banner(화면 아래 띠) · drawer(모바일 메뉴) · footer(푸터).
import { trackEvent } from './analytics'

export const PLAY_PACKAGE = 'net.kissinskin.app'

export function playStoreUrl(where: string, isEn: boolean): string {
  const ref = encodeURIComponent(`utm_source=kissinskin&utm_medium=web&utm_campaign=${where}`)
  return `https://play.google.com/store/apps/details?id=${PLAY_PACKAGE}&hl=${isEn ? 'en' : 'ko'}&referrer=${ref}`
}

/** 우리 앱(웹뷰) 안인가 — +Head.tsx 의 in-app 판정과 같은 기준 */
export function isOurApp(): boolean {
  if (typeof window === 'undefined') return false
  return !!(window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView
}

/** 안드로이드 기기의 브라우저(우리 앱 제외). 클라이언트에서만 의미가 있다. */
export function isAndroidWeb(): boolean {
  if (typeof navigator === 'undefined') return false
  return /Android/i.test(navigator.userAgent || '') && !isOurApp()
}

export function trackPlayClick(where: string): void {
  trackEvent('play_store_click', { where, page: typeof window === 'undefined' ? '' : window.location.pathname })
}
