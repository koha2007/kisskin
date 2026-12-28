// 캐리커처 + 표정 이모티콘 16개 — /caricature/ · /en/caricature/ (2026-12-26)
// 캐리커처 크레딧 1 · 이모티콘 16개 크레딧 2. 무료 맛보기 대신 이상형 모델 샘플을 원본과 나란히 보여 준다(운영자 12/26). 가입하면 무료 크레딧 2개.
// 셀카·그림은 이 기기(IndexedDB)에만 둔다. 서버는 저장하지 않는다.
// GA4: caricature_start{kind,style,level} · caricature_done{…} · caricature_save{kind,n}
import { useEffect, useRef, useState } from 'react'
import { BoothFaq } from '../components/booth/BoothFaq'
import { Consent, SaveViewer, Seg, StudioNotice } from '../components/booth/StudioNotice'
import { ToolsFooter, ToolsNav } from '../components/ToolsLayout'
import { Button } from '../components/ui'
import { useI18n } from '../i18n/I18nContext'
import { stampLabel } from '../lib/aiStamp'
import { resultCardUrl } from '../lib/makeup/composite'
import { saveFailText } from '../lib/makeup/collectionSave'
import { trackEvent } from '../lib/analytics'
import { pickImage } from '../lib/nativePicker'
import { callStudio, cameBack, newStudioJob, type StudioErr } from '../lib/photo-booth/api'
import { fileToPhoto, saveImages, shareImage } from '../lib/photo-booth/image'
import { finishEmotion, sliceEmotions } from '../lib/photo-booth/slice'
import { getBooth, putBooth } from '../lib/photo-booth/store'
import { CARI_LEVELS, CARI_STYLES, EMOTIONS, EMO_STYLES, STUDIO_COST, type CariLevel, type CariStyle, type EmoStyle } from '../lib/photo-booth/studio'
import { trackCheckoutReturn } from '../lib/purchaseTracking'
import { supabase } from '../lib/supabase'

interface Saved { photo?: string; art?: string; made?: { style: CariStyle; level: CariLevel }; style: CariStyle; level: CariLevel; emoStyle?: EmoStyle; job?: string; emoJob?: string }
type Who = 'deer' | 'golden' | 'dino' | 'wolf'
// AI 이상형 테스트의 실사 모델(전부 AI 생성). 이모티콘 샘플은 앞의 세 명
const WHO: Who[] = ['deer', 'golden', 'dino', 'wolf']
const FACE = (w: Who) => `/caricature/ex/${w}-face.webp`
const EMO_BG = '#d9c6fb' // JPG 바탕 = 미리보기 바탕
const CHECKER = { backgroundColor: '#ffffff', backgroundImage: 'conic-gradient(#ece6f3 25%, transparent 0 50%, #ece6f3 0 75%, transparent 0)', backgroundSize: '28px 28px' }
const emoEx = (w: Who, s: EmoStyle, i: number) => `/caricature/ex/emo/${w}-${s}-${i}.webp`
const ex = (w: Who, s: string, l: string) => `/caricature/ex/${w}-${s}-${l}.webp`

function PickCard({ img, label, active, onPick }: { img: string; label: string; active: boolean; onPick: () => void }) {
  return (
    <button type="button" aria-pressed={active} onClick={onPick} className={`overflow-hidden rounded-2xl border bg-white text-center ${active ? 'border-ink ring-2 ring-ink' : 'border-line'}`}>
      <img src={img} alt="" loading="lazy" className="aspect-square w-full object-contain" />
      <span className={`block py-2 text-[15px] font-bold ${active ? 'bg-ink text-white' : ''}`}>{label}</span>
    </button>
  )
}

function Faces({ list, value, onPick, isEn }: { list: Who[]; value: Who; onPick: (w: Who) => void; isEn: boolean }) {
  return (
    <div className="flex gap-2.5" role="group" aria-label={isEn ? 'Sample model' : '샘플 모델'}>
      {list.map((w, i) => <button key={w} type="button" aria-pressed={value === w} aria-label={isEn ? `Model ${i + 1}` : `모델 ${i + 1}`} onClick={() => onPick(w)} className={`h-14 w-14 overflow-hidden rounded-full border-[3px] ${value === w ? 'border-primary' : 'border-white'}`}><img src={FACE(w)} alt="" className="h-full w-full object-cover object-top" /></button>)}
    </div>
  )
}

export default function Caricature() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const t = (ko: string, en: string) => (isEn ? en : ko)
  const path = isEn ? '/en/caricature/' : '/caricature/'

  const [who, setWho] = useState<Who>('deer')
  const [st, setSt] = useState<Saved>({ style: 'toon', level: 'fun' })
  const [emoWho, setEmoWho] = useState<Who>('golden')
  const [out, setOut] = useState(false) // 로그아웃 상태(가입 안내용, 첫 렌더엔 모름)
  const [stamped, setView] = useState<string | null>(null) // AI 표시를 박은 내 그림
  const [card, setCard] = useState<string | null>(null)
  const view = st.art ? stamped : null
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState<'art' | 'emo' | null>(null)
  const [err, setErr] = useState<{ at: 'art' | 'emo'; e: StudioErr } | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [emo, setEmo] = useState<string[]>([])
  const [on, setOn] = useState(0)
  const [cap, setCap] = useState<'mark' | 'text'>('text')
  const [file, setFile] = useState<'png' | 'jpg'>('png') // 저장 파일: 배경 없음 / 배경 있음
  const [viewer, setViewer] = useState<string[] | null>(null)
  const [hasDraft, setHasDraft] = useState(false)
  const emoRef = useRef<HTMLElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const stRef = useRef(st)

  const put = (p: Partial<Saved>) => { stRef.current = { ...stRef.current, ...p }; setSt(stRef.current); return putBooth('caricature', stRef.current) }

  useEffect(() => {
    void trackCheckoutReturn()
    void supabase.auth.getSession().then(({ data }) => setOut(!data.session))
    const returned = cameBack()
    void getBooth<Saved>('caricature').then((s) => {
      if (!s) return
      stRef.current = s; setSt(s)
      if (returned) setConsent(true) // 나가기 전에 이미 체크한 사람
    })
    void getBooth<string[]>('emotion').then((e) => { if (e?.length) setEmo(e) })
    void getBooth('draft').then((d) => setHasDraft(!!d))
    if (window.location.hash === '#emotion') requestAnimationFrame(() => emoRef.current?.scrollIntoView({ block: 'start' }))
  }, [])

  useEffect(() => {
    let off = false
    if (!st.art) return
    void stampLabel(st.art, isEn).then((v) => { if (!off) setView(v) })
    const label = (l: { id: string; ko: string; en: string }[], id?: string) => { const x = l.find((v) => v.id === id); return x ? (isEn ? x.en : x.ko) : '' }
    // 저장·공유는 다른 기능과 같은 카드로(12/27). 공유 창은 누른 즉시 열어야 해서 미리 만든다
    void resultCardUrl({ kind: 'caricature', afterSrc: st.art, styleName: isEn ? 'My caricature' : '내 얼굴 캐리커처', styleDesc: [label(CARI_STYLES, st.made?.style), label(CARI_LEVELS, st.made?.level)].filter(Boolean).join(' · '), isEn }).then((v) => { if (!off) setCard(v) })
    return () => { off = true }
  }, [st.art, st.made, isEn])

  const choose = (after?: (photo: string) => void) => {
    if (!consent) { setMsg('consent'); return }
    const p = pickImage('gallery')
    void p.then(async (f) => {
      if (!f) return
      setMsg(null); setErr(null)
      try {
        const photo = await fileToPhoto(f, 1024)
        await put({ photo, art: undefined }) // 작업 번호는 결과를 못 받았을 때만 남는다 → 사진을 바꿔도 유지(두 번 차감 X)
        after?.(photo)
      } catch { setMsg('file') }
    })
  }

  const draw = async (photo: string) => {
    if (busy) return
    const { style, level } = stRef.current
    const job = stRef.current.job || newStudioJob('caricature')
    setBusy('art'); setErr(null); setMsg(null)
    await put({ job }) // 만들다 끊겨도 같은 작업 번호로 이어 받는다(두 번 차감 X)
    artRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    trackEvent('caricature_start', { kind: 'art', style, level })
    const r = await callStudio({ kind: 'caricature', jobId: job, images: [photo], style, level })
    setBusy(null)
    if (r.ok) {
      await put({ art: r.images[0], made: { style, level }, job: undefined })
      trackEvent('caricature_done', { kind: 'art', style, level })
      artRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    } else { setErr({ at: 'art', e: r.err }); if (r.over) await put({ job: undefined }) }
  }
  const main = () => { if (!consent) { setMsg('consent'); return } if (st.photo) void draw(st.photo); else choose((p) => void draw(p)) }

  const emoStyle: EmoStyle = st.emoStyle ?? 'photo'
  const makeEmo = async (photo: string) => {
    if (busy) return
    const job = stRef.current.emoJob || newStudioJob('emotion')
    setBusy('emo'); setErr(null); setMsg(null)
    await put({ emoJob: job })
    trackEvent('caricature_start', { kind: 'emotion', style: emoStyle })
    const r = await callStudio({ kind: 'emotion', jobId: job, images: [photo], style: stRef.current.emoStyle ?? 'photo' })
    if (r.ok) {
      try {
        const all: string[] = []
        for (const sheet of r.images) all.push(...(await sliceEmotions(sheet)))
        setEmo(all); setOn(0)
        await putBooth('emotion', all)
        await put({ emoJob: undefined })
        trackEvent('caricature_done', { kind: 'emotion', style: emoStyle })
        emoRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      } catch { setMsg('slice') } // 작업 번호를 남겨 두면 다시 눌러도 크레딧이 더 빠지지 않는다
    } else { setErr({ at: 'emo', e: r.err }); if (r.over) await put({ emoJob: undefined }) }
    setBusy(null)
  }
  const mainEmo = () => { if (!consent) { setMsg('consent2'); return } if (st.photo) void makeEmo(st.photo); else choose((p) => void makeEmo(p)) }

  const TITLE = t('캐리커처', 'Caricature')
  const saveArt = async (share: boolean) => {
    const out = card ?? view
    if (!out) return
    trackEvent('caricature_save', { kind: 'art', n: 1 })
    if (share && (await shareImage(out, 'kissinskin-caricature', TITLE))) return
    const how = await saveImages([out], 'kissinskin-caricature', TITLE)
    if (how === 'viewer') setViewer([out]); else if (how !== 'cancel') setMsg(how === 'failed' ? 'fail' : 'saved')
  }
  const saveEmo = async (all: boolean) => {
    const pick = all ? emo.map((_, i) => i) : [on]
    const out = await Promise.all(pick.map((i) => finishEmotion(emo[i], cap === 'text' ? t(EMOTIONS[i].capKo, EMOTIONS[i].capEn) : null, isEn, file === 'jpg' ? EMO_BG : undefined)))
    trackEvent('caricature_save', { kind: 'emotion', n: out.length, file })
    const how = await saveImages(out, `kissinskin-sticker${all ? '' : `-${on + 1}`}`, t('표정 이모티콘', 'Stickers'))
    if (how === 'viewer') setViewer(out); else if (how !== 'cancel') setMsg(how === 'failed' ? 'fail2' : 'saved2')
  }

  const MSG: Record<string, string> = {
    consent: t('아래 확인 칸을 먼저 눌러 주세요.', 'Please tick the box below first.'),
    consent2: t('아래 확인 칸을 먼저 눌러 주세요.', 'Please tick the box below first.'),
    file: t('이 사진은 열 수 없어요. JPG나 PNG 사진으로 넣어 주세요.', 'That photo couldn’t be opened. Try JPG or PNG.'),
    slice: t('스티커를 나누지 못했어요. 다시 누르면 크레딧 없이 새로 그려요.', 'We couldn’t separate the stickers. Tap again to redraw at no extra cost.'),
    saved: t('저장했어요.', 'Saved.'), saved2: t('저장했어요.', 'Saved.'), fail: saveFailText(isEn), fail2: saveFailText(isEn),
  }
  const note = (keys: string[]) => msg && keys.includes(msg) && <p role="status" className="mt-3 rounded-xl bg-accent-soft px-4 py-3 text-[14px] text-ink break-keep">{MSG[msg]}</p>
  const consentBox = <Consent checked={consent} onChange={(v) => { setConsent(v); setMsg(null) }}>{t('만 18세 이상이고, 본인이거나 허락받은 사람의 사진이에요', 'This is me, or someone who said yes, and they’re 18 or older')}</Consent>

  const sample = ex(who, st.style, st.level)
  const drawLabel = busy === 'art' ? t('그리는 중… 약 20초', 'Drawing… about 20 sec') : !st.photo ? t('셀카 올리고 그리기', 'Upload a selfie') : st.art ? t('이 그림체로 새로 그리기', 'Draw in this style') : t('그리기', 'Draw it')
  const pill = <span className="rounded-full bg-white px-2.5 py-1 text-[13px] font-bold text-ink">{t('크레딧 1', '1 credit')}</span>
  const bonus = <p className={`mt-2 text-center text-[14px] font-semibold text-accent-ink ${out ? '' : 'hidden'}`}>{t('가입하면 크레딧 2개를 무료로 드려요', 'Sign up and get 2 free credits')}</p>
  const demoEmo = (i: number) => emoEx(emoWho, emoStyle, i)
  const bigEmo = emo.length ? emo[on] : demoEmo(on)
  const e = EMOTIONS[on]

  return (
    <div className="palette-brand min-h-screen bg-white font-display text-ink">
      <ToolsNav />
      <main>
        <section className="rd-container max-w-[1080px] pb-12 pt-6 md:pt-12">
          <h1 className="rd-display text-ink">{t('내 얼굴 캐리커처', 'Turn yourself into a caricature')}</h1>
          <p className="mt-2 text-[15px] text-muted md:text-lg break-keep">{t('그림체와 과장을 고르면 셀카를 그림으로 그려요. 모델 샘플로 먼저 비교해 보세요.', 'Pick a style and how far to push it. Compare the samples first.')}</p>
          <div className="mt-5 grid gap-6 md:mt-9 md:grid-cols-2 [&>*]:min-w-0 md:gap-12">
            <div ref={artRef} className="relative flex items-center justify-center self-start overflow-hidden rounded-card border border-line bg-white">
              <img src={view ?? sample} alt={view ? t('내 캐리커처', 'My caricature') : t('AI 모델 캐리커처 예시', 'Caricature example of an AI model')} width={1024} height={1536} className={`h-[52dvh] max-h-[720px] min-h-[340px] w-auto max-w-full object-contain md:h-[70dvh] ${busy === 'art' ? 'opacity-30' : ''}`} fetchPriority="high" />
              <p role="status" className={`absolute inset-x-0 top-1/2 text-center ${busy === 'art' ? '' : 'hidden'}`}><span className="rounded-full bg-ink px-5 py-3 text-[15px] font-bold text-white">{t('그리는 중… 약 20초', 'Drawing… about 20 sec')}</span></p>
              <figure className={`absolute left-3 top-3 w-[84px] overflow-hidden rounded-xl border-2 border-white bg-white shadow-lg md:w-[112px] ${busy === 'art' ? 'hidden' : ''}`}>
                <img src={view ? st.photo : FACE(who)} alt={t('원본 사진', 'Original photo')} className="aspect-[4/5] w-full object-cover object-top" />
                <figcaption className="bg-white py-0.5 text-center text-[12px] font-bold">{t('원본', 'Original')}</figcaption>
              </figure>
              <span className={`absolute right-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-[12px] font-semibold text-white ${view ? 'hidden' : ''}`}>{t('예시 · AI 모델', 'Example · AI model')}</span>
            </div>

            <div>
              <div className={view ? 'hidden' : 'mb-5'}><h2 className="mb-2 text-[16px] font-bold">{t('샘플 모델', 'Sample model')}</h2><Faces list={WHO} value={who} onPick={setWho} isEn={isEn} /></div>
              <div className={view ? 'mb-7' : 'hidden'}>
                <div className="flex gap-2"><Button size="lg" className="flex-1 !px-4" onClick={() => void saveArt(false)}>{t('저장하기', 'Save')}</Button><Button size="lg" variant="secondary" className="flex-1 !px-4" onClick={() => void saveArt(true)}>{t('공유하기', 'Share')}</Button></div>
                {note(['saved', 'fail'])}
              </div>

              <h2 className="mb-2 text-[16px] font-bold">{t('그림체', 'Style')}</h2>
              <div className="grid grid-cols-3 gap-2.5">{CARI_STYLES.map((s) => <PickCard key={s.id} img={ex(who, s.id, st.level)} label={t(s.ko, s.en)} active={st.style === s.id} onPick={() => void put({ style: s.id })} />)}</div>
              <h2 className="mb-2 mt-5 text-[16px] font-bold">{t('과장', 'How far')}</h2>
              <div className="grid grid-cols-3 gap-2.5">{CARI_LEVELS.map((l) => <PickCard key={l.id} img={ex(who, st.style, l.id)} label={t(l.ko, l.en)} active={st.level === l.id} onPick={() => void put({ level: l.id })} />)}</div>

              <div className={`mt-5 items-center gap-3 ${st.photo ? 'flex' : 'hidden'}`}>
                <img src={st.photo} alt={t('내 셀카', 'My selfie')} className="h-14 w-14 rounded-full object-cover" />
                <Button variant="ghost" disabled={!!busy} onClick={() => choose()}>{t('다른 사진으로', 'Change photo')}</Button>
              </div>
              <div className="mt-4">{consentBox}</div>
              {note(['consent', 'file'])}
              <Button size="lg" variant={view ? 'secondary' : 'primary'} className="mt-4 w-full" disabled={!!busy} onClick={main}>{drawLabel}{pill}</Button>
              {bonus}
              <StudioNotice err={err?.at === 'art' ? err.e : null} isEn={isEn} cost={1} path={path} onLeave={() => put({})} />
              <p className="mt-3 text-[13px] leading-relaxed text-muted break-keep">{t('사진은 그림을 그리는 데만 쓰고 바로 버려요. 만들기에 실패하면 크레딧은 돌려드려요.', 'Your photo is used only to draw this, then discarded. If it fails, your credit comes back.')}</p>
            </div>
          </div>
        </section>

        {/* ── 표정 이모티콘 16개 ── */}
        <section ref={emoRef} id="emotion" className="scroll-mt-16 bg-[#ece2fd]">
          <div className="rd-container max-w-[1080px] py-10 md:py-16">
            <h2 className="rd-h2">{emo.length ? t('내 이모티콘 16개', 'My 16 stickers') : t('내 사진으로 이모티콘 16개', '16 stickers from your photo')}</h2>
            <p className="mt-2 text-[15px] text-[#554c57] md:text-lg break-keep">{t('굿모닝부터 잘 자까지, 채팅에서 자주 쓰는 말로 골랐어요. 배경 없는 PNG, 배경 있는 JPG 중에 골라 저장해요.', 'From good morning to good night: everyday replies for your chats. Save them with or without a background.')}</p>
            <div className="mt-5 grid gap-6 md:grid-cols-2 [&>*]:min-w-0 md:gap-12">
              <div className="relative flex aspect-square max-h-[460px] w-full items-center justify-center rounded-card" style={emo.length && file === 'png' ? CHECKER : { backgroundColor: EMO_BG }}>
                <img key={bigEmo} src={bigEmo} alt={t(e.capKo, e.capEn)} className={`h-[88%] w-[88%] object-contain ${busy === 'emo' ? 'opacity-30' : ''}`} />
                <span className={`absolute bottom-4 -rotate-3 rounded-full border-2 border-ink bg-white px-5 py-1.5 text-[24px] font-extrabold ${cap === 'text' ? '' : 'hidden'}`}>{t(e.capKo, e.capEn)}</span>
                <span className="absolute right-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-[12px] font-semibold text-white">{emo.length ? t('AI 생성', 'AI-generated') : t('예시 · AI 모델', 'Example · AI model')}</span>
                <p role="status" className={`absolute inset-x-0 top-1/2 text-center ${busy === 'emo' ? '' : 'hidden'}`}><span className="rounded-full bg-ink px-5 py-3 text-[15px] font-bold text-white">{t('16개 만드는 중… 약 40초', 'Making 16… about 40 sec')}</span></p>
              </div>
              <div>
                <div className="mb-3"><Seg label={t('이모티콘 그림체', 'Sticker style')} cols={2} value={emoStyle} onPick={(v) => void put({ emoStyle: v })} items={EMO_STYLES.map((x) => ({ id: x.id, label: t(x.ko, x.en) }))} /></div>
                <div className={emo.length ? 'hidden' : 'mb-3'}><Faces list={WHO.slice(0, 3)} value={emoWho} onPick={setEmoWho} isEn={isEn} /></div>
                <div className="grid grid-cols-4 gap-2">
                  {EMOTIONS.map((x, i) => <button key={x.capEn} type="button" aria-pressed={on === i} aria-label={t(x.capKo, x.capEn)} onClick={() => setOn(i)} className={`aspect-square rounded-2xl bg-white p-1.5 ${on === i ? 'ring-[3px] ring-ink' : ''}`}><img src={emo[i] ?? demoEmo(i)} alt="" loading="lazy" className="h-full w-full object-contain" /></button>)}
                </div>
                <div className="mt-3"><Seg label={t('글씨', 'Caption')} cols={2} value={cap} onPick={setCap} items={[{ id: 'mark', label: t('느낌표만', 'Marks only') }, { id: 'text', label: t('글씨도 넣기', 'Add words') }]} /></div>
                <div className={emo.length ? 'mt-3' : 'hidden'}>
                  <div className="mb-5"><Seg label={t('저장 파일', 'File type')} cols={2} value={file} onPick={(v) => { setFile(v); setMsg(null) }} items={[{ id: 'png', label: t('배경 없음 · PNG', 'Clear · PNG') }, { id: 'jpg', label: t('배경 있음 · JPG', 'Background · JPG') }]} /></div>
                  <div className="flex gap-2">
                    <Button size="lg" className="flex-1 !px-4" onClick={() => void saveEmo(true)}>{t('16개 모두 저장', 'Save all 16')}</Button>
                    <Button size="lg" variant="secondary" className="flex-1 !px-4" onClick={() => void saveEmo(false)}>{t('이것만 저장', 'Save this one')}</Button>
                  </div>
                  {note(['saved2', 'fail2'])}
                  <a href={`${isEn ? '/en' : ''}/sticker-photo/?emo=1`} className="mt-2 flex min-h-12 items-center justify-center rounded-full bg-white font-bold text-accent-ink">{hasDraft ? t('내 스티커 사진에 붙이기', 'Add to my photo strip') : t('스티커 사진 찍고 붙이기', 'Use them on a photo strip')}</a>
                </div>
                <div className={emo.length ? 'mt-6 border-t border-[#cbb8ec] pt-5' : 'mt-5'}>
                  {consentBox}
                  {note(['consent2', 'slice'])}
                  <Button size="lg" variant={emo.length ? 'secondary' : 'primary'} className="mt-4 w-full" disabled={!!busy} onClick={mainEmo}>{busy === 'emo' ? t('그리는 중…', 'Drawing…') : emo.length ? t('새로 16개 만들기', 'Make a new set') : st.photo ? t('이모티콘 16개 만들기', 'Make my 16 stickers') : t('셀카 올리고 16개 만들기', 'Upload a selfie, make 16')}<span className="rounded-full bg-white px-2.5 py-1 text-[13px] font-bold text-ink">{t(`크레딧 ${STUDIO_COST.emotion}`, `${STUDIO_COST.emotion} credits`)}</span></Button>
                  {bonus}
                  <StudioNotice err={err?.at === 'emo' ? err.e : null} isEn={isEn} cost={STUDIO_COST.emotion} path={path} onLeave={() => put({})} />
                </div>
              </div>
            </div>
          </div>
        </section>
        <BoothFaq isEn={isEn} page="caricature" />
      </main>
      <SaveViewer images={viewer} isEn={isEn} onClose={() => setViewer(null)} />
      <ToolsFooter />
    </div>
  )
}
