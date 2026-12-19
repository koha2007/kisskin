// 앱(웹뷰)에서 결제 버튼 대신 보이는 문구. 브라우저에서는 CSS(.app-only)로 숨는다 — src/lib/appPurchase.ts
import { noCreditText } from '../../lib/appPurchase'

export default function AppNoCredit({ isEn, className = '' }: { isEn: boolean; className?: string }) {
  return (
    <p className={`app-only py-3 text-center text-[13px] font-bold opacity-80 break-keep ${className}`}>
      {noCreditText(isEn)}
    </p>
  )
}
