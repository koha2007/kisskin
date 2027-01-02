// 얼굴 사진으로 모이기 — /sticker-photo/friends/ (2026-12-26, 크레딧 2)
// 멀리 있는 친구 얼굴 사진만으로 한자리에서 찍은 사진. 2~4명 = 네 컷, 5~8명 = 크게 한 컷.
// 만 18세 이상 + 허락받은 사진만(확인 칸). 사진은 서버에 저장하지 않는다.
import { GenWait } from '../components/ui/GenWait'
import { useEffect, useRef, useState } from 'react'
import { BoothFaq } from '../components/booth/BoothFaq'
import { Consent, Seg, StudioNotice } from '../components/booth/StudioNotice'
import StudioResult from '../components/booth/StudioResult'
import { ToolsFooter, ToolsNav } from '../components/ToolsLayout'
import { Button, PriceBadge } from '../components/ui'
import { useI18n } from '../i18n/I18nContext'
import { trackEvent } from '../lib/analytics'
import { callStudio, cameBack, newStudioJob, type StudioErr } from '../lib/photo-booth/api'
import { BG_BY_ID, bgSrc } from '../lib/photo-booth/backgrounds'
import { fileToPhoto, pickPhotos } from '../lib/photo-booth/image'
import { DropHint, PhotoDrop } from '../components/ui/PhotoDrop'
import { keepRecent } from '../lib/recent'
import { getBooth, putBooth, shouldStartOver } from '../lib/photo-booth/store'
import { CREW_BGS, CREW_MAX, CREW_MOODS, STUDIO_COST, crewIsSheet, type CrewBg, type CrewMood } from '../lib/photo-booth/studio'
import { trackCheckoutReturn } from '../lib/purchaseTracking'

interface Saved { photos: string[]; mood: CrewMood; bg: CrewBg; job?: string; image?: string; at?: number }

export default function CrewPhoto() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const t = (ko: string, en: string) => (isEn ? en : ko)
  const path = `${isEn ? '/en' : ''}/sticker-photo/friends/`
  const [s, setS] = useState<Saved>({ photos: [], mood: 'fun', bg: 'pink' })
  const ref = useRef(s)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<StudioErr | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const top = useRef<HTMLDivElement>(null)
  const put = (p: Partial<Saved>) => { ref.current = { ...ref.current, ...p }; setS(ref.current); return putBooth('crew', ref.current) }
  // 작업 번호(job)는 결과를 못 받았을 때만 남아 있다 → 사진·분위기를 바꿔도 그대로 써서 두 번 차감하지 않는다
  const change = (p: Partial<Saved>) => { setErr(null); setMsg(null); void put(p) }

  useEffect(() => {
    void trackCheckoutReturn()
    const returned = cameBack()
    void getBooth<Saved>('crew').then(async (v) => {
      if (!v) return
      const s = (await shouldStartOver(v, returned, v.job, 'crew', v.image)) ? { ...v, photos: [], image: undefined } : v
      ref.current = s; setS(s); if (returned) setConsent(true)
    })
  }, [])

  const n = s.photos.length
  const add = () => {
    const p = pickPhotos(CREW_MAX - n)
    void p.then(put8)
  }
  const put8 = async (files: File[]) => {
      const ok: string[] = []
      for (const f of files) { try { ok.push(await fileToPhoto(f, 1024)) } catch { /* 아래 */ } }
      if (ok.length) change({ photos: [...ref.current.photos, ...ok].slice(0, CREW_MAX) })
      if (ok.length < files.length) setMsg(t('열 수 없는 사진이 있어요. JPG나 PNG 사진으로 넣어 주세요.', 'Some photos couldn’t be opened. Try JPG or PNG.'))
  }
  const make = async () => {
    if (busy) return
    if (n < 2) { setMsg(t('두 명부터 만들 수 있어요. 사진을 더 넣어 주세요.', 'You need at least two people. Add more photos.')); return }
    if (!consent) { setMsg(t('아래 확인 칸을 먼저 눌러 주세요.', 'Please tick the box below first.')); return }
    const job = ref.current.job || newStudioJob('crew')
    setBusy(true); setErr(null); setMsg(null)
    await put({ job })
    trackEvent('studio_start', { kind: 'crew', n, mood: s.mood, bg: s.bg })
    const r = await callStudio({ kind: 'crew', jobId: job, images: s.photos, mood: s.mood, bg: s.bg })
    setBusy(false)
    if (r.ok) { void keepRecent('crew', r.images[0]); await put({ image: r.images[0], job: undefined }); trackEvent('studio_done', { kind: 'crew', n }); top.current?.scrollIntoView({ block: 'start' }) } else { setErr(r.err); if (r.over) await put({ job: undefined }) }
  }

  return (
    <div className="palette-brand min-h-screen bg-white font-display text-ink">
      <ToolsNav />
      <PhotoDrop isEn={isEn} max={CREW_MAX - n} disabled={busy || !!s.image || n >= CREW_MAX} onFiles={(f) => void put8(f)} />
      <main>
        <div ref={top} className="scroll-mt-16" />
        <section className="rd-container max-w-[1080px] pb-12 pt-6 md:pt-12">
          <h1 className="rd-display text-ink">{t('얼굴 사진으로 모이기', 'Group shot from selfies')}</h1>
          {s.image && <StudioResult kind="crew" image={s.image} isEn={isEn} title={t('한자리에 모였어요', 'You’re all together')} name={t('우리 다 모였다', 'All of us, together')} desc={t('각자 찍은 얼굴 사진으로 만든 단체 사진', 'A group shot made from separate selfies')} onAgain={() => void put({ image: undefined })} />}
          <div className={s.image ? 'hidden' : ''}>
            <p className="mt-2 text-[15px] text-muted md:text-lg break-keep">{t('멀리 있는 친구도 얼굴 사진만 있으면 한 컷에 담아요. 2명부터 8명까지.', 'No need to be in the same place. Add 2 to 8 face photos and get one shoot.')}</p>
            <div className="mt-5 grid gap-6 md:mt-9 md:grid-cols-2 [&>*]:min-w-0 md:gap-12">
              <div className="relative self-start">
                <img src={n > 0 && crewIsSheet(n) ? '/sticker-photo/ex/crew4-wide.webp' : '/sticker-photo/ex/crew8.webp'} width={1000} height={667} alt={t('AI 모델들로 만든 단체 사진 예시', 'Example group photo of AI models')} className={`w-full rounded-card object-cover ${busy ? 'opacity-30' : ''}`} fetchPriority="high" />
                <span className="absolute right-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-[12px] font-semibold text-white">{t('예시 · AI 모델', 'Example · AI models')}</span>
                {busy && <div className="absolute inset-x-3 top-1/2 -translate-y-1/2"><GenWait kind="crew" isEn={isEn} title={t('한자리에 모으고 있어요', 'Getting everyone together')} /></div>}
              </div>
              <div>
                <div className="flex items-baseline justify-between"><h2 className="text-[19px] font-extrabold">{n ? t(`${n}명`, `${n} ${n > 1 ? 'people' : 'person'}`) : t('얼굴 사진', 'Face photos')}</h2><span className="text-[14px] text-muted">{n > 4 ? t('두 줄로 서서 크게 한 컷', 'One big photo, two rows') : t('포즈 네 가지, 네 컷으로', 'Four photos, four poses')}</span></div>
                <div className="mt-3 grid grid-cols-4 gap-2.5">
                  {s.photos.map((p, i) => (
                    <div key={i} className="relative">
                      <img src={p} alt={t(`${i + 1}번 사진`, `Photo ${i + 1}`)} className="aspect-square w-full rounded-2xl object-cover object-top" />
                      <button type="button" disabled={busy} aria-label={t(`${i + 1}번 사진 빼기`, `Remove photo ${i + 1}`)} onClick={() => change({ photos: s.photos.filter((_, x) => x !== i) })} className="absolute -right-2 -top-2 flex h-11 w-11 items-center justify-center"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-white"><span className="material-symbols-outlined !text-[16px]" aria-hidden="true">close</span></span></button>
                    </div>
                  ))}
                  {Array.from({ length: CREW_MAX - n }, (_, i) => <button key={`a${i}`} type="button" disabled={busy} onClick={add} aria-label={t('사진 추가', 'Add photos')} className="flex aspect-square items-center justify-center rounded-2xl border-2 border-dashed border-[#cfc6cc] text-[14px] font-bold text-muted hover:bg-accent-soft">+ {t('추가', 'Add')}</button>)}
                </div>
                <DropHint isEn={isEn} many className="mt-3 text-muted" />
                <p className="mt-3 text-[14px] text-muted break-keep">{t('한 명씩, 정면 얼굴이 크게 나온 사진이 좋아요.', 'One person per photo, facing the camera, nice and close.')}</p>
                <h2 className="mb-2 mt-5 text-[16px] font-bold">{t('분위기', 'Mood')}</h2>
                <Seg label={t('분위기', 'Mood')} cols={3} value={s.mood} onPick={(mood) => change({ mood })} items={CREW_MOODS.map((m) => ({ id: m.id, label: t(m.ko, m.en) }))} />
                <h2 className="mb-2 mt-5 text-[16px] font-bold">{t('배경', 'Background')}</h2>
                <div className="grid grid-cols-6 gap-2">
                  {CREW_BGS.map((b) => <button key={b} type="button" aria-pressed={s.bg === b} onClick={() => change({ bg: b })} className="text-center text-[12px] font-semibold leading-tight"><img src={bgSrc(b)} alt="" loading="lazy" className={`aspect-square w-full rounded-xl border border-line object-cover ${s.bg === b ? 'ring-[3px] ring-ink ring-offset-2' : ''}`} /><span className="mt-1.5 block">{t(BG_BY_ID[b].ko, BG_BY_ID[b].en)}</span></button>)}
                </div>
                <div className="mt-6"><Consent checked={consent} onChange={(v) => { setConsent(v); setMsg(null) }}>{t('모두 만 18세 이상이고, 사진을 써도 된다고 허락받았어요', 'Everyone is 18 or older and said I can use their photo')}</Consent></div>
                <p role="status" className={`mt-3 rounded-xl bg-accent-soft px-4 py-3 text-[14px] break-keep ${msg ? '' : 'hidden'}`}>{msg}</p>
                <Button size="lg" className="mt-4 w-full" disabled={busy} onClick={() => void make()}>{busy ? t('모이는 중…', 'Getting together…') : t('모아서 찍기', 'Take the photo')}<span className="rounded-full bg-white px-2.5 py-1 text-[13px] font-bold text-ink">{t('크레딧 2', '2 credits')}</span></Button>
                <StudioNotice err={err} isEn={isEn} cost={STUDIO_COST.crew} path={path} onLeave={() => put({})} />
                <p className="mt-3 text-[13px] leading-relaxed text-muted break-keep">{t('연예인이나 모르는 사람의 사진은 쓸 수 없어요. 사진은 만든 뒤 바로 버려요. 실패하면 크레딧은 돌려드려요.', 'No celebrities or strangers. Photos are discarded right after. If it fails, your credits come back.')}</p>
              </div>
            </div>
            <a href={`${isEn ? '/en' : ''}/sticker-photo/`} className="mt-8 flex items-center justify-between gap-3 rounded-card border border-line p-4 font-bold hover:border-ink">{t('같이 있다면 무료로 찍어요', 'All in one room? Shoot it free')}<PriceBadge kind="free" isEn={isEn} /></a>
          </div>
        </section>
        <BoothFaq isEn={isEn} page="crew" />
      </main>
      <ToolsFooter />
    </div>
  )
}
