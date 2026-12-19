// 앱(Expo 웹뷰) 안에서는 크레딧을 팔지 않는다 — Google Play 결제 정책.
// ────────────────────────────────────────────────────────────────────
// 디지털 상품을 앱에서 팔려면 Play 결제를 쓰거나, 외부 결제 링크 프로그램(2026-06-30~ 미국·영국·EEA,
// 수수료 ~10%·거래 신고)·한국 대체 결제에 등록해야 한다. 우리는 등록하지 않았으므로 앱에서는
// 웹에서 산 크레딧을 "쓰기만" 한다(넷플릭스·스포티파이식 소비 전용). 2026-12-19 결정.
//
// ⚠️ 앱 안에서는 "웹사이트에서 사세요" 같은 안내·링크도 두지 않는다(외부 결제 유도).
//   대체 문구는 "크레딧이 없어요" 까지만.
//
// 화면: 결제 버튼에 className "app-hide", 대체 문구는 <AppNoCredit/>(app-only). CSS 는 src/index.css.
// 다시 켜려면: Play 외부 링크/대체 결제 등록 → APP_PURCHASE_ENABLED = true 와 CSS 두 줄 제거.
import { isNativeApp } from './nativePicker'
import { trackEvent } from './analytics'

export const APP_PURCHASE_ENABLED = false

/** 지금 이 화면에서 결제를 시작해도 되는가(앱 안이면 false). 이벤트 핸들러·문구 고르기용 */
export function canPurchaseHere(): boolean {
  if (typeof window === 'undefined') return true
  return APP_PURCHASE_ENABLED || !isNativeApp()
}

/** 앱 안에서 크레딧이 모자랄 때 쓰는 문구 — 구매처 안내 없이 사실만 */
export function noCreditText(isEn: boolean): string {
  return isEn ? 'You’re out of credits.' : '남은 크레딧이 없어요.'
}

/** "충전하면 이어서…" 같은 결제 유도 문구를 앱에서는 사실만 남긴 문구로 바꾼다(오류는 사용자 동작 뒤에만 그려지므로 하이드레이션과 무관) */
export function topupMsg(isEn: boolean, msg: string): string {
  if (canPurchaseHere()) return msg
  trackNoCredit('error_msg')
  return noCreditText(isEn)
}

// 앱에서 "크레딧 없음"을 본 횟수 — Play 결제를 붙일 시점을 판단하는 숫자(2026-12-19).
// GA4 이벤트 app_no_credit { where }. 같은 화면·같은 자리는 페이지당 한 번만 센다(다시 그려질 때 중복 방지).
const seenNoCredit = new Set<string>()
export function trackNoCredit(where: string): void {
  if (typeof window === 'undefined' || canPurchaseHere()) return
  const key = window.location.pathname + '|' + where
  if (seenNoCredit.has(key)) return
  seenNoCredit.add(key)
  trackEvent('app_no_credit', { where, page: window.location.pathname })
}
