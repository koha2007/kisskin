// 화면 표시용 가격 — 2026-12-13 리디자인에서 한 곳으로 모음.
// ⚠ 실제 결제 금액·크레딧은 서버 functions/api/_packs.ts + Polar 상품이 정한다. 여기를 바꿔도 결제는 안 바뀐다.
//   가격을 바꿀 땐 _packs.ts · Polar · 약관(src/pages/terms.tsx) · 이 파일을 함께.
export const FREE_SIGNUP_CREDITS = 2
export const FREE_CREDIT_DAYS = 30

export interface DisplayPack {
  id: 'starter' | 'collection' | 'plus' | 'report'
  credits: number
  usd: number
}

export const PACKS: Record<DisplayPack['id'], DisplayPack> = {
  starter: { id: 'starter', credits: 5, usd: 2.99 },
  collection: { id: 'collection', credits: 9, usd: 4.99 },
  plus: { id: 'plus', credits: 15, usd: 6.99 },
  /** 내 얼굴 메이크업 리포트 — Polar 상품 ID 가 들어오기 전에는 화면에 안 보인다(functions/api/_packs.ts) */
  report: { id: 'report', credits: 3, usd: 4.99 },
}

export const usd = (n: number) => `$${n.toFixed(2)}`
/** 장당 가격 — 소수 둘째 자리 */
export const perCredit = (p: DisplayPack) => usd(Math.round((p.usd / p.credits) * 100) / 100)
