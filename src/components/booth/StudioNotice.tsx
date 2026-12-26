// AI 사진 놀이 공통 안내 — 오류 + 로그인/충전 버튼, 인앱 브라우저용 "꾹 눌러 저장" 보기, 동의 칸, 단계 머리
import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { goLogin, goTopup, studioErrText, type StudioErr } from '../../lib/photo-booth/api'
import { Button } from '../ui'

export function StudioNotice({ err, isEn, cost, path, onLeave }: { err: StudioErr | null; isEn: boolean; cost: number; path: string; onLeave: () => Promise<unknown> }) {
  const ref = useRef<HTMLDivElement>(null)
  // 안내가 화면 아래에 숨지 않게 보이는 곳으로
  useEffect(() => { if (err) ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [err])
  if (!err) return null
  return (
    <div ref={ref} role="alert" className="mt-4 rounded-card border border-accent bg-accent-soft p-4 text-[15px] leading-relaxed text-ink break-keep">
      <p>{studioErrText(err, isEn, cost)}</p>
      {err === 'login' && <Button className="mt-3" onClick={() => { void onLeave().then(() => goLogin(path)) }}>{isEn ? 'Log in and continue' : '로그인하고 이어서'}</Button>}
      {err === 'topup' && <Button className="app-hide mt-3" onClick={() => { void onLeave().then(() => goTopup(path)) }}>{isEn ? 'Get 5 credits · $2.99' : '크레딧 5개 충전 · $2.99'}</Button>}
    </div>
  )
}

export function SaveViewer({ images, isEn, onClose }: { images: string[] | null; isEn: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!images) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [images, onClose])
  if (!images) return null
  return (
    <div role="dialog" aria-modal="true" aria-label={isEn ? 'Save image' : '이미지 저장'} className="fixed inset-0 z-[70] overflow-y-auto bg-ink/90 p-5">
      <div className="mx-auto max-w-[480px]">
        <div className="sticky top-0 flex items-center justify-between gap-3 bg-ink py-3 text-white">
          <p className="text-[15px] font-bold break-keep">{isEn ? 'Press and hold a picture to save it' : '그림을 꾹 눌러 저장하세요'}</p>
          <Button autoFocus variant="secondary" onClick={onClose}>{isEn ? 'Close' : '닫기'}</Button>
        </div>
        {images.map((s, i) => <img key={i} src={s} alt={isEn ? `Result ${i + 1}` : `결과 ${i + 1}`} className="mt-3 w-full rounded-card bg-white/10" />)}
      </div>
    </div>
  )
}

export function Consent({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[14px] font-medium leading-snug text-ink break-keep">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-[22px] w-[22px] shrink-0 accent-[#18141a]" />
      <span>{children}</span>
    </label>
  )
}

export function StepHead({ title, onBack, isEn }: { title: string; onBack: () => void; isEn: boolean }) {
  return (
    <div className="flex items-center gap-1 pt-2">
      <button type="button" onClick={onBack} aria-label={isEn ? 'Back' : '뒤로'} className="-ml-3 flex h-11 w-11 items-center justify-center rounded-full hover:bg-accent-soft">
        <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
      </button>
      <h1 className="text-[22px] font-extrabold tracking-[-0.02em] text-ink">{title}</h1>
    </div>
  )
}

/** 골라 누르는 버튼 묶음(하나 선택) */
export function Seg<T extends string>({ items, value, onPick, cols, label }: { items: { id: T; label: string }[]; value: T; onPick: (v: T) => void; cols: number; label: string }) {
  return (
    <div role="group" aria-label={label} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {items.map((i) => (
        <button key={i.id} type="button" aria-pressed={value === i.id} onClick={() => onPick(i.id)}
          className={`min-h-11 rounded-xl border px-1 text-[15px] font-bold transition-colors ${value === i.id ? 'border-ink bg-ink text-white' : 'border-[#cfc6cc] bg-white text-ink hover:bg-accent-soft'}`}>{i.label}</button>
      ))}
    </div>
  )
}
