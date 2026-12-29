// 만드는 동안 보여 주는 공통 대기 표시 (2026-12-29)
// 운영자: "한없이 기다리는 느낌이야" → 내 사진 + 남은 시간 + 움직이는 막대.
// 서버는 결과를 한 번에 주므로 진짜 % 는 알 수 없다. 그래서 숫자 % 를 지어내지 않고 '예상 시간'으로 말하며,
// 막대는 끝을 채우지 않고 점점 느려진다. 예상을 넘기면 넘겼다고 그대로 알린다.
// 예상 시간은 이 기기에서 실제로 걸린 시간으로 맞춰 간다(localStorage) + gen_wait 로 집계.
import { useEffect, useRef, useState } from 'react'
import { trackEvent } from '../../lib/analytics'

export type WaitKind = 'makeup' | 'lucky' | 'five' | 'nine' | 'finish' | 'caricature' | 'emotion' | 'cells' | 'crew' | 'job' | 'ideal' | 'finder' | 'preview' | 'dna'
/** 한 장에 걸리는 예상 초(처음 쓰는 기기) */
const EST: Record<WaitKind, number> = { makeup: 45, lucky: 45, five: 45, nine: 35, finish: 45, caricature: 25, emotion: 45, cells: 35, crew: 35, job: 45, ideal: 45, finder: 55, preview: 25, dna: 45 }
const KEY = 'kk_gen_sec_'
const readEst = (k: WaitKind) => { try { const v = Number(localStorage.getItem(KEY + k)); return v >= 8 && v <= 180 ? v : EST[k] } catch { return EST[k] } }

export function GenWait({ kind, isEn, photo, title, done = 0, total = 1, parallel = 1, free = false, tone = 'light', className = '' }: {
  kind: WaitKind; isEn: boolean
  photo?: string | null
  title?: string
  /** 여러 장일 때: 끝난 장수 / 전체 / 동시에 만드는 수 */
  done?: number; total?: number; parallel?: number
  /** 크레딧을 쓰지 않는 작업 */
  free?: boolean
  tone?: 'light' | 'dark'; className?: string
}) {
  const [est] = useState(() => readEst(kind))
  const [t, setT] = useState({ sec: 0, item: 0 })
  const doneRef = useRef(done)
  useEffect(() => { doneRef.current = done }, [done])

  useEffect(() => {
    const start = Date.now()
    let itemAt = start, seen = doneRef.current
    const learn = (from: number) => {
      const sec = Math.round((Date.now() - from) / 1000)
      if (sec < 8 || sec > 180) return // 바로 난 오류·멈춘 탭은 세지 않는다
      try { localStorage.setItem(KEY + kind, String(Math.round(readEst(kind) * 0.5 + sec * 0.5))) } catch { /* 저장 못 해도 기본값으로 */ }
      trackEvent('gen_wait', { kind, sec })
    }
    const id = window.setInterval(() => {
      const now = Date.now()
      if (doneRef.current > seen) { if (parallel === 1) learn(itemAt); seen = doneRef.current; itemAt = now }
      setT({ sec: Math.floor((now - start) / 1000), item: (now - itemAt) / 1000 })
    }, 500)
    return () => { window.clearInterval(id); if (total === 1) learn(start) }
  }, [kind, parallel, total])

  const left = Math.max(1, total - done)
  const need = est * Math.ceil(left / parallel) - t.item
  const over = need <= 0
  const part = 0.92 * (1 - Math.exp((-1.7 * t.item) / est)) // 예상 시간에 약 75%, 끝까지 차지 않는다
  const bar = Math.max(0.04, Math.min(0.96, (done + part * Math.min(parallel, left)) / total))
  const say = (s: number) => {
    const v = s < 20 ? Math.max(5, Math.ceil(s / 5) * 5) : Math.ceil(s / 10) * 10
    if (v < 60) return isEn ? `about ${v} sec left` : `약 ${v}초 남음`
    const m = Math.floor(v / 60), r = v % 60
    return isEn ? `about ${m} min${r ? ` ${r} sec` : ''} left` : `약 ${m}분${r ? ` ${r}초` : ''} 남음`
  }
  const spent = t.sec < 60 ? (isEn ? `${t.sec} sec so far` : `${t.sec}초 지남`) : (isEn ? `${Math.floor(t.sec / 60)} min ${t.sec % 60} sec so far` : `${Math.floor(t.sec / 60)}분 ${t.sec % 60}초 지남`)
  const tips = [
    isEn ? 'Keep this page open. Your result appears here as soon as it’s ready.' : '이 화면을 열어 두면 완성되는 대로 바로 보여드려요.',
    ...(free ? [] : [isEn ? 'If it fails, trying again won’t charge you twice.' : '중간에 실패해도 다시 누르면 두 번 차감되지 않아요.']),
  ]
  const dark = tone === 'dark'
  return (
    <div data-gen-wait="" className={`w-full rounded-2xl p-3.5 text-left ${dark ? 'bg-white/10 text-white' : 'border border-line bg-white text-ink shadow-sm'} ${className}`}>
      <div className="flex items-center gap-3.5">
        {photo && (
          <span className="relative block h-[84px] w-[63px] shrink-0 overflow-hidden rounded-lg">
            <img src={photo} alt={isEn ? 'Photo being used' : '지금 쓰는 사진'} className="h-full w-full object-cover object-[50%_25%]" />
            <span aria-hidden="true" className="gen-sweep absolute inset-x-0 top-0 h-1/2" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p role="status" className="text-[15px] font-extrabold leading-snug break-keep">{title ?? (isEn ? 'Making it with your photo' : '내 사진으로 만들고 있어요')}{total > 1 && <span className="tabular-nums"> · {done}/{total}</span>}</p>
          <div role="progressbar" aria-label={isEn ? 'Estimated progress' : '예상 진행'} aria-valuetext={over ? spent : say(need)} className={`mt-2 h-2.5 overflow-hidden rounded-full ${dark ? 'bg-white/20' : 'bg-accent-soft'}`}>
            <div className="h-full rounded-full bg-primary transition-[width] duration-500 ease-linear" style={{ width: `${bar * 100}%` }} />
          </div>
          <p className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-[13px] font-bold tabular-nums">
            <span>{over ? (isEn ? 'Taking a little longer than usual' : '평소보다 조금 더 걸리고 있어요') : say(need)}</span>
            <span className={dark ? 'text-white/70' : 'text-muted'}>{spent}</span>
          </p>
        </div>
      </div>
      <p className={`mt-2.5 text-[12.5px] leading-snug break-keep ${dark ? 'text-white/75' : 'text-muted'}`}>{tips[Math.floor(t.sec / 8) % tips.length]}</p>
    </div>
  )
}
