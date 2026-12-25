// 얼굴 아래에 색 천을 덮어 보여 주는 카드 — 사진 자체의 색은 건드리지 않는다(비교가 공정하려면 천만 달라야 한다)
import { CHIN_Y, CROP_H, CROP_W } from '../../lib/finder/engine'

const y = (n: number) => CHIN_Y + n
const CLOTH = `M-6 ${y(120)}C70 ${y(84)} 126 ${y(62)} 160 ${y(48)}C190 ${y(104)} 290 ${y(104)} 320 ${y(48)}C354 ${y(62)} 410 ${y(84)} 486 ${y(120)}V${CROP_H}H-6Z`

export default function DrapeCard({ crop, hex, label, alt, onPick }: { crop: string; hex: string; label: string; alt: string; onPick: () => void }) {
  const id = `fold${hex.slice(1)}`
  return (
    <button type="button" onClick={onPick} className="group block w-full overflow-hidden rounded-card border-2 border-line bg-white text-left transition-colors hover:border-ink focus-visible:border-ink">
      <span className="relative block" style={{ aspectRatio: `${CROP_W} / ${CROP_H}` }}>
        <img src={crop} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
        <svg viewBox={`0 0 ${CROP_W} ${CROP_H}`} aria-hidden="true" className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id={id} x1="0" x2="1">
              {[['0', '#000', 0.16], ['.18', '#fff', 0.14], ['.34', '#000', 0.1], ['.5', '#fff', 0.1], ['.68', '#000', 0.12], ['.84', '#fff', 0.14], ['1', '#000', 0.16]].map(([o, c, a]) => (
                <stop key={String(o)} offset={o} stopColor={String(c)} stopOpacity={a} />
              ))}
            </linearGradient>
          </defs>
          <path d={CLOTH} fill={hex} />
          <path d={CLOTH} fill={`url(#${id})`} />
        </svg>
      </span>
      <span className="flex min-h-12 items-center justify-center px-2 text-center text-[15px] font-bold text-ink break-keep group-hover:bg-accent-soft">{label}</span>
    </button>
  )
}
