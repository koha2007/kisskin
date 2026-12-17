// 전후 비교 슬라이더 — 홈 히어로와 "오늘의 하트"가 같이 쓴다(2026-12-17 HomeRedesign 에서 분리).
import { useCallback, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'

interface Props {
  before: string
  after: string
  altBefore: string
  altAfter: string
  isEn: boolean
  /** 첫 화면에 바로 보이는 자리만 true */
  priority?: boolean
  className?: string
  pos?: string
}

export default function CompareSlider({ before, after, altBefore, altAfter, isEn, priority, className = 'aspect-[4/5] md:aspect-[3/4]', pos: objectPosition = '50% 30%' }: Props) {
  const [pos, setPos] = useState(50)
  const wrap = useRef<HTMLDivElement>(null)
  const drag = useRef(false)

  const fromX = useCallback((x: number) => {
    const r = wrap.current?.getBoundingClientRect()
    if (!r) return
    setPos(Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100)))
  }, [])
  // 마우스·펜은 아무 데나 눌러 끌고, 터치는 손잡이에서만(이미지 위에서는 세로 스크롤이 되게)
  const down = (e: ReactPointerEvent) => {
    if (e.pointerType === 'touch') return
    drag.current = true
    fromX(e.clientX)
  }
  const handleDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    e.stopPropagation()
    drag.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    fromX(e.clientX)
  }
  const move = (e: ReactPointerEvent) => { if (drag.current) fromX(e.clientX) }
  const up = () => { drag.current = false }
  const key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 20 : 5
    if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - step))
    else if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + step))
    else if (e.key === 'Home') setPos(0)
    else if (e.key === 'End') setPos(100)
    else return
    e.preventDefault()
  }

  return (
    <div
      ref={wrap}
      className={`relative w-full select-none overflow-hidden rounded-card bg-accent-soft touch-pan-y ${className}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerLeave={up}
      onPointerCancel={up}
    >
      <img
        src={before}
        alt={altBefore}
        width={600}
        height={900}
        loading={priority ? undefined : 'lazy'}
        decoding="async"
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition }}
      />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
        <img
          src={after}
          alt={altAfter}
          width={600}
          height={900}
          fetchPriority={priority ? 'high' : undefined}
          loading={priority ? undefined : 'lazy'}
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition }}
        />
      </div>
      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-ink">BEFORE</span>
      <span className="absolute right-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-white">AFTER</span>
      <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-ink">{isEn ? 'AI-generated model' : 'AI 생성 모델'}</span>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white" style={{ left: `${pos}%` }}>
        <span
          role="slider"
          tabIndex={0}
          aria-label={isEn ? 'Drag to compare before and after' : '끌어서 전후 비교'}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          aria-valuetext={isEn ? `${Math.round(100 - pos)}% of the after photo shown` : `바꾼 모습 ${Math.round(100 - pos)}% 보임`}
          onKeyDown={key}
          onPointerDown={handleDown}
          className="pointer-events-auto absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full bg-white text-ink shadow-lg touch-none"
        >
          <span className="material-symbols-outlined text-xl" aria-hidden="true">code</span>
        </span>
      </div>
    </div>
  )
}
