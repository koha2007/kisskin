// 앱(웹뷰)에서 결제 버튼 대신 보이는 문구. 브라우저에서는 CSS(.app-only)로 숨는다 — src/lib/appPurchase.ts
// 이 문구는 "크레딧이 없는" 분기에서만 그려지므로, 앱이면 보인 순간 app_no_credit 을 센다(브라우저면 trackNoCredit 이 무시).
import { useEffect } from 'react'
import { noCreditText, trackNoCredit } from '../../lib/appPurchase'

export default function AppNoCredit({ isEn, className = '', where = 'inline' }: { isEn: boolean; className?: string; where?: string }) {
  // 잔액을 읽는 동안 잠깐 이 분기가 그려질 수 있어 2초 뒤에도 남아 있을 때만 센다
  useEffect(() => { const t = setTimeout(() => trackNoCredit(where), 2000); return () => clearTimeout(t) }, [where])
  return (
    <p className={`app-only py-3 text-center text-[13px] font-bold opacity-80 break-keep ${className}`}>
      {noCreditText(isEn)}
    </p>
  )
}
