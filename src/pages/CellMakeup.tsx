// 칸마다 다른 메이크업 — /sticker-photo/makeup/ (2026-12-26, 크레딧 2)
// 나 혼자(4칸) · 친구 4명 · 친구 6명. 칸마다 9룩 중 하나, 사진은 끌거나 "자리 바꾸기"로 옮긴다.
import { GenWait } from '../components/ui/GenWait'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { BoothFaq } from '../components/booth/BoothFaq'
import { Consent, Seg, StudioNotice } from '../components/booth/StudioNotice'
import StudioResult from '../components/booth/StudioResult'
import { ToolsFooter, ToolsNav } from '../components/ToolsLayout'
import { Button } from '../components/ui'
import { useI18n } from '../i18n/I18nContext'
import { trackEvent } from '../lib/analytics'
import { lookLabel } from '../lib/makeup/lookLink'
import type { MakeupStyleId } from '../lib/makeup/styles'
import { callStudio, cameBack, newStudioJob, type StudioErr } from '../lib/photo-booth/api'
import { fileToPhoto, pickPhotos } from '../lib/photo-booth/image'
import { DropHint, PhotoDrop } from '../components/ui/PhotoDrop'
import { keepRecent } from '../lib/recent'
import { getBooth, putBooth, shouldStartOver } from '../lib/photo-booth/store'
import { CELL_LOOKS, STUDIO_COST } from '../lib/photo-booth/studio'
import { trackCheckoutReturn } from '../lib/purchaseTracking'

type Mode = 'me' | 'f4' | 'f6'
interface Saved { mode: Mode; photos: (string | null)[]; looks: MakeupStyleId[]; job?: string; at?: number; image?: string; made?: MakeupStyleId[] }
const LOOKS: MakeupStyleId[] = ['smoky-berry', 'kpop-idol', 'id-photo', 'festival-glitter', 'douyin', 'natural-glow']
const DEMO = ['bob', 'p5', 'gold', 'jj', 'fox', 'deer'] // 예시 얼굴(AI 모델)

export default function CellMakeup() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const t = (ko: string, en: string) => (isEn ? en : ko)
  const path = `${isEn ? '/en' : ''}/sticker-photo/makeup/`
  const [s, setS] = useState<Saved>({ mode: 'f4', photos: [null, null, null, null, null, null], looks: LOOKS })
  const ref = useRef(s)
  const [cell, setCell] = useState(0)
  const [swap, setSwap] = useState(false)
  const [drag, setDrag] = useState<{ from: number; x: number; y: number; over: number | null } | null>(null)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<StudioErr | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const top = useRef<HTMLDivElement>(null)
  const put = (p: Partial<Saved>) => { ref.current = { ...ref.current, ...p }; setS(ref.current); return putBooth('cells', ref.current) }
  const change = (p: Partial<Saved>) => { setErr(null); setMsg(null); void put(p) } // job 은 결과를 못 받았을 때만 남는다 → 바꿔도 유지(두 번 차감 X)

  useEffect(() => {
    void trackCheckoutReturn()
    const returned = cameBack()
    void getBooth<Saved>('cells').then(async (v) => {
      if (!v) return
      const s = (await shouldStartOver(v, returned, v.job, 'cells', v.image)) ? { ...v, photos: v.photos.map(() => null), image: undefined } : v
      ref.current = s; setS(s); if (returned) setConsent(true)
    })
  }, [])

  const n = s.mode === 'f6' ? 6 : 4, me = s.mode === 'me'
  const photoOf = (i: number) => (me ? s.photos[0] : s.photos[i])
  const have = me ? (s.photos[0] ? 1 : 0) : s.photos.slice(0, n).filter(Boolean).length
  const need = me ? 1 : n

  const fill = (at: number | null) => {
    const p = pickPhotos(at === null && !me ? n - have : 1)
    void p.then((files) => putIn(files, at))
  }
  const putIn = async (files: File[], at: number | null) => {
      const ok: string[] = []
      for (const f of files) { try { ok.push(await fileToPhoto(f, 1024)) } catch { /* 아래 */ } }
      if (ok.length) {
        const next = [...ref.current.photos]
        if (me) next[0] = ok[0]
        else if (at !== null) next[at] = ok[0]
        else for (const o of ok) { const e = next.findIndex((v, i) => !v && i < n); if (e >= 0) next[e] = o }
        change({ photos: next })
      }
      if (ok.length < files.length) setMsg(t('열 수 없는 사진이 있어요. JPG나 PNG 사진으로 넣어 주세요.', 'Some photos couldn’t be opened. Try JPG or PNG.'))
  }
  // 한 장을 칸 위에 놓으면 그 칸, 아니면 빈칸부터. 다 찼으면 고른 칸을 바꾼다
  const dropped = (files: File[], el: Element | null) => {
    const on = el?.closest('[data-cell]')?.getAttribute('data-cell')
    void putIn(files, files.length > 1 && have < n ? null : on != null ? Number(on) : have < n ? null : cell)
  }
  const swapWith = (a: number, b: number) => { if (a === b) return; const next = [...s.photos]; [next[a], next[b]] = [next[b], next[a]]; change({ photos: next }); trackEvent('studio_swap', { kind: 'cells' }) }
  const tap = (i: number) => {
    if (swap) { swapWith(cell, i); setSwap(false); setCell(i); return }
    setCell(i)
    if (!photoOf(i)) fill(me ? 0 : i)
  }
  const cellAt = (e: PointerEvent) => { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-cell]'); return el ? Number(el.getAttribute('data-cell')) : null }
  const handle = (i: number) => ({
    onPointerDown: (e: PointerEvent) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDrag({ from: i, x: e.clientX, y: e.clientY, over: i }) },
    onPointerMove: (e: PointerEvent) => { if (drag) setDrag({ ...drag, x: e.clientX, y: e.clientY, over: cellAt(e) }) },
    onPointerUp: (e: PointerEvent) => { if (!drag) return; const to = cellAt(e); setDrag(null); if (to !== null && to !== drag.from) { swapWith(drag.from, to); setCell(to) } },
    onPointerCancel: () => setDrag(null),
  })

  const make = async () => {
    if (busy) return
    if (have < need) { setMsg(me ? t('내 사진을 먼저 넣어 주세요.', 'Add your photo first.') : t(`사진이 ${need - have}장 더 필요해요.`, `Add ${need - have} more photo${need - have > 1 ? 's' : ''}.`)); return }
    if (!consent) { setMsg(t('아래 확인 칸을 먼저 눌러 주세요.', 'Please tick the box below first.')); return }
    const job = ref.current.job || newStudioJob('cells'), looks = s.looks.slice(0, n)
    setBusy(true); setErr(null); setMsg(null); setSwap(false)
    await put({ job })
    trackEvent('studio_start', { kind: 'cells', n: s.mode })
    const r = await callStudio({ kind: 'cells', jobId: job, images: (me ? [s.photos[0]] : s.photos.slice(0, n)) as string[], looks, single: me })
    setBusy(false)
    if (r.ok) { void keepRecent('cells', r.images[0]); await put({ image: r.images[0], made: looks, job: undefined }); trackEvent('studio_done', { kind: 'cells', n: s.mode }); top.current?.scrollIntoView({ block: 'start' }) } else { setErr(r.err); if (r.over) await put({ job: undefined }) }
  }

  return (
    <div className="palette-brand min-h-screen bg-white font-display text-ink">
      <ToolsNav />
      <PhotoDrop isEn={isEn} max={me ? 1 : Math.max(1, n - have)} disabled={busy || !!s.image || !!drag} onFiles={dropped} label={me ? undefined : t('원하는 칸에 놓으세요', 'Drop it on the spot you want')} />
      <main>
        <div ref={top} className="scroll-mt-16" />
        <section className="rd-container max-w-[1080px] pb-12 pt-6 md:pt-12">
          <h1 className="rd-display text-ink">{t('칸마다 다른 메이크업', 'A new look in every photo')}</h1>
          {s.image && (
            <StudioResult kind="cells" image={s.image} isEn={isEn} title={t('칸마다 다른 메이크업 완성', 'Every photo, its own look')} name={t('칸마다 다른 메이크업', 'A new look in every photo')} desc={(s.made ?? []).map((l) => lookLabel(l, isEn)).join(' · ')} onAgain={() => void put({ image: undefined })}>
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {(s.made ?? []).map((l, i) => <li key={i}><a href={`${isEn ? '/en' : ''}/looks/${l}/`} className="flex min-h-11 items-center gap-2 text-[15px] font-semibold underline-offset-4 hover:underline"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13px] font-bold">{i + 1}</span>{lookLabel(l, isEn)}</a></li>)}
              </ul>
              <p className="mt-1 text-[13px] text-muted">{t('이름을 누르면 바르는 방법이 나와요.', 'Tap a name to see how to do it.')}</p>
            </StudioResult>
          )}
          <div className={s.image ? 'hidden' : ''}>
            <p className="mt-2 text-[15px] text-muted md:text-lg break-keep">{t('네 컷 속 메이크업이 전부 달라요. 혼자서도, 친구 여섯 명까지.', 'One sheet, all different makeup. Go solo or bring up to six friends.')}</p>
            <div className="mt-5 max-w-[520px]"><Seg label={t('인원', 'People')} cols={3} value={s.mode} onPick={(mode) => { setCell(0); setSwap(false); change({ mode }) }} items={[{ id: 'me', label: t('나 혼자', 'Just me') }, { id: 'f4', label: t('친구 4명', '4 friends') }, { id: 'f6', label: t('친구 6명', '6 friends') }]} /></div>
            <div className="mt-5 grid gap-6 md:grid-cols-2 [&>*]:min-w-0 md:gap-12">
              <div>
                <p className="mb-3 text-[15px] text-muted break-keep">{swap ? t('바꿀 칸을 눌러 주세요.', 'Tap the photo to swap with.') : me ? t('칸을 누르고 메이크업을 골라요.', 'Tap a photo, then pick its makeup.') : t('사진을 넣고, 손잡이를 끌면 자리가 바뀌어요.', 'Add photos, then drag the handle to swap places.')}</p>
                <div className={`grid gap-2.5 ${n === 6 ? 'grid-cols-3' : 'grid-cols-2'} ${busy ? 'opacity-40' : ''}`}>
                  {Array.from({ length: n }, (_, i) => {
                    const p = photoOf(i), hot = drag ? drag.over === i : cell === i
                    return (
                      <div key={i} data-cell={i} className={`relative overflow-hidden rounded-2xl border bg-white ${hot ? 'border-primary ring-[3px] ring-primary' : 'border-line'} ${drag?.from === i ? 'opacity-50' : ''}`}>
                        <button type="button" disabled={busy} aria-pressed={cell === i} onClick={() => tap(i)} className="block w-full text-center">
                          <span className="relative block aspect-[5/6] overflow-hidden bg-[#f7f4f6]">
                            <img src={p ?? `/sticker-photo/ex/face-${me ? 'bob' : DEMO[i]}.webp`} alt={p ? t(`${i + 1}번 칸 사진`, `Photo ${i + 1}`) : ''} className={`h-full w-full object-cover object-top ${p ? '' : 'opacity-35'}`} />
                            <span className={`absolute inset-0 flex items-center justify-center ${p ? 'hidden' : ''}`}><span className="rounded-full bg-white px-3 py-2 text-[14px] font-bold shadow">+ {t('사진', 'Photo')}</span></span>
                          </span>
                          <span className="block px-1 py-2 text-[14px] font-bold leading-tight break-keep">{lookLabel(s.looks[i], isEn)}</span>
                        </button>
                        <span {...handle(i)} aria-hidden="true" className={`absolute right-1.5 top-1.5 h-11 w-11 cursor-grab touch-none items-center justify-center rounded-full bg-white/95 shadow ${p && !me && !busy ? 'flex' : 'hidden'}`}><span className="material-symbols-outlined !text-[22px]">open_with</span></span>
                      </div>
                    )
                  })}
                </div>
                <DropHint isEn={isEn} many={!me} className="mt-3 text-muted" />
                {busy && <GenWait className="mt-3" kind="cells" isEn={isEn} title={t('메이크업하고 있어요', 'Doing the makeup')} />}
              </div>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[19px] font-extrabold">{t(`${cell + 1}번 칸 메이크업`, `Makeup for photo ${cell + 1}`)}</h2>
                  <span className="flex gap-2">
                    <Button variant="secondary" disabled={busy} className={me ? 'hidden' : ''} aria-pressed={swap} onClick={() => setSwap((v) => !v)}>{swap ? t('취소', 'Cancel') : t('자리 바꾸기', 'Swap places')}</Button>
                    <Button variant="secondary" disabled={busy} onClick={() => fill(me ? 0 : cell)}>{photoOf(cell) ? t('사진 바꾸기', 'Change photo') : t('사진 넣기', 'Add photo')}</Button>
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {CELL_LOOKS.map((l) => <button key={l} type="button" disabled={busy} aria-pressed={s.looks[cell] === l} onClick={() => change({ looks: s.looks.map((v, i) => (i === cell ? l : v)) })} className={`min-h-12 rounded-xl border px-1 text-[14px] font-bold leading-tight break-keep ${s.looks[cell] === l ? 'border-ink bg-ink text-white' : 'border-[#cfc6cc] hover:bg-accent-soft'}`}>{lookLabel(l, isEn)}</button>)}
                </div>
                <button type="button" onClick={() => fill(null)} disabled={busy} className={`mt-3 min-h-11 text-[15px] font-bold text-accent-ink underline underline-offset-4 ${me || have >= n ? 'hidden' : ''}`}>{t('사진 한꺼번에 넣기', 'Add photos all at once')}</button>
                <div className="mt-5"><Consent checked={consent} onChange={(v) => { setConsent(v); setMsg(null) }}>{me ? t('만 18세 이상이고, 본인이거나 허락받은 사람의 사진이에요', 'This is me, or someone who said yes, and they’re 18 or older') : t('모두 만 18세 이상이고, 사진을 써도 된다고 허락받았어요', 'Everyone is 18 or older and said I can use their photo')}</Consent></div>
                <p role="status" className={`mt-3 rounded-xl bg-accent-soft px-4 py-3 text-[14px] break-keep ${msg ? '' : 'hidden'}`}>{msg}</p>
                <Button size="lg" className="mt-4 w-full" disabled={busy} onClick={() => void make()}>{busy ? t('만드는 중…', 'Working…') : t(`${n}칸 만들기`, `Make all ${n}`)}<span className="rounded-full bg-white px-2.5 py-1 text-[13px] font-bold text-ink">{t('크레딧 2', '2 credits')}</span></Button>
                <StudioNotice err={err} isEn={isEn} cost={STUDIO_COST.cells} path={path} onLeave={() => put({})} />
                <p className="mt-3 text-[13px] leading-relaxed text-muted break-keep">{t('사진은 만든 뒤 바로 버려요. 실패하면 크레딧은 돌려드려요.', 'Photos are discarded right after. If it fails, your credits come back.')}</p>
                <figure className="mt-6"><img src="/sticker-photo/ex/mk4.webp" alt={t('네 명이 서로 다른 메이크업을 한 AI 생성 예시', 'AI-generated example of four people with four different looks')} width={600} height={900} loading="lazy" className="w-40 rounded-xl border border-line" /><figcaption className="mt-1.5 text-[13px] text-muted">{t('완성 예시 · AI 모델', 'Finished example · AI models')}</figcaption></figure>
              </div>
            </div>
          </div>
        </section>
        <BoothFaq isEn={isEn} page="cells" />
      </main>
      <img src={drag ? s.photos[drag.from] ?? undefined : undefined} alt="" aria-hidden="true" className={`pointer-events-none fixed z-[80] h-24 w-20 -translate-x-1/2 -translate-y-1/2 rounded-xl object-cover object-top shadow-xl ${drag ? '' : 'hidden'}`} style={drag ? { left: drag.x, top: drag.y } : undefined} />
      <ToolsFooter />
    </div>
  )
}
