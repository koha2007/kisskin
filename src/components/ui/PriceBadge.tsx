// 무료 / 크레딧 표시 — 사이트 전체에서 이 모양 하나만 쓴다(2026-12-16).
// 무료 = 초록 바탕, 크레딧 = 진한 핑크 바탕 + 동전 아이콘. 색만으로 구분하지 않게 글자를 항상 함께 쓴다.
interface Props { kind: 'free' | 'credit'; isEn: boolean; credits?: number; className?: string }

const base = 'inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-xs font-bold leading-none'

export function PriceBadge({ kind, isEn, credits = 1, className = '' }: Props) {
  if (kind === 'free') return <span className={`${base} bg-free-soft text-free-ink ${className}`}>{isEn ? 'Free' : '무료'}</span>
  return (
    <span className={`${base} bg-accent-ink text-white ${className}`}>
      <span className="material-symbols-outlined !text-[14px] leading-none" aria-hidden="true">toll</span>
      {isEn ? `${credits} credit${credits > 1 ? 's' : ''}` : `크레딧 ${credits}`}
    </span>
  )
}
