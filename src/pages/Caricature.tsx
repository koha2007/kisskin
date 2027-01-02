// 캐리커처 — /caricature/ · /en/caricature/ (2026-12-26). 이모티콘 16개는 12/28 전용 페이지(FaceStickers)로 옮겼다. 셀카·저장 칸(IndexedDB 'caricature')은 같이 쓴다.
// 크레딧 1. 무료 맛보기 대신 이상형 모델 샘플을 원본과 나란히 보여 준다(운영자 12/26). 가입하면 무료 크레딧 2개.
// 셀카·그림은 이 기기(IndexedDB)에만 둔다. 서버는 저장하지 않는다.
// GA4: caricature_start{kind,style,level} · caricature_done{…} · caricature_save{kind,n}
import { MyPhotoSlot } from '../components/ui/MyPhotoSlot'
import { GenWait } from '../components/ui/GenWait'
import { carriedPhoto, forgetMyPhoto, rememberMyPhoto, scrollToMyPhoto } from '../lib/makeup/pendingSelfie'
import { useEffect, useRef, useState } from 'react'
import { BoothFaq } from '../components/booth/BoothFaq'
import { Consent, SaveViewer, StudioNotice } from '../components/booth/StudioNotice'
import { ToolsFooter, ToolsNav } from '../components/ToolsLayout'
import { Button } from '../components/ui'
import { useI18n } from '../i18n/I18nContext'
import { stampLabel } from '../lib/aiStamp'
import { resultCardUrl } from '../lib/makeup/composite'
import { saveFailText } from '../lib/makeup/collectionSave'
import { trackEvent } from '../lib/analytics'
import { pickImage } from '../lib/nativePicker'
import { PhotoDrop } from '../components/ui/PhotoDrop'
import { callStudio, cameBack, newStudioJob, type StudioErr } from '../lib/photo-booth/api'
import { fileToPhoto, saveImages, shareImage } from '../lib/photo-booth/image'
import { keepRecent } from '../lib/recent'
import { getBooth, putBooth, shouldStartOver } from '../lib/photo-booth/store'
import { CARI_LEVELS, CARI_STYLES, type CariLevel, type CariStyle, type EmoStyle } from '../lib/photo-booth/studio'
import { trackCheckoutReturn } from '../lib/purchaseTracking'
import { supabase } from '../lib/supabase'

interface Saved { at?: number; photo?: string; art?: string; made?: { style: CariStyle; level: CariLevel }; style: CariStyle; level: CariLevel; emoStyle?: EmoStyle; job?: string; emoJob?: string }
type Who = 'deer' | 'golden' | 'dino' | 'wolf'
// AI 이상형 테스트의 실사 모델(전부 AI 생성). 이모티콘 샘플은 앞의 세 명
const WHO: Who[] = ['deer', 'golden', 'dino', 'wolf']
const FACE = (w: Who) => `/caricature/ex/${w}-face.webp`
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
      {list.map((w, i) => <button key={w} type="button" aria-pressed={value === w} aria-label={isEn ? `Model ${i + 1}` : `모델 ${i + 1}`} onClick={() => onPick(w)} className={`h-14 w-14 overflow-hidden rounded-full border-[3px] ${value === w ? 'border-primary' : 'border-white'}`}><img src={FACE(w)} alt="" className="h-full w-full object-cover object-[50%_60%]" /></button>)}
    </div>
  )
}

export default function Caricature() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const t = (ko: string, en: string) => (isEn ? en : ko)
  const path = isEn ? '/en/caricature/' : '/caricature/'
  const stickers = isEn ? '/en/face-stickers/' : '/face-stickers/'

  const [who, setWho] = useState<Who>('deer')
  const [st, setSt] = useState<Saved>({ style: 'toon', level: 'fun' })
  const [out, setOut] = useState(false) // 로그아웃 상태(가입 안내용, 첫 렌더엔 모름)
  const [stamped, setView] = useState<string | null>(null) // AI 표시를 박은 내 그림
  const [card, setCard] = useState<string | null>(null)
  const view = st.art ? stamped : null
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState<'art' | null>(null)
  const [err, setErr] = useState<StudioErr | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [viewer, setViewer] = useState<string[] | null>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const stRef = useRef(st)

  const put = (p: Partial<Saved>) => { stRef.current = { ...stRef.current, ...p }; setSt(stRef.current); return putBooth('caricature', stRef.current) }

  useEffect(() => {
    void trackCheckoutReturn()
    void supabase.auth.getSession().then(({ data }) => setOut(!data.session))
    const returned = cameBack()
    void getBooth<Saved>('caricature').then(async (v) => {
      const s = v && (await shouldStartOver(v, returned, v.job || v.emoJob, 'caricature', v.art)) ? { ...v, photo: undefined, art: undefined } : v
      if (s) { stRef.current = s; setSt(s) }
      const ph = carriedPhoto() // 다른 AI 화면에서 올린 사진을 이어 쓴다
      if (ph && !stRef.current.photo) { stRef.current = { ...stRef.current, photo: ph }; setSt(stRef.current) }
      if (returned) setConsent(true) // 나가기 전에 이미 체크한 사람
    })
    // 예전 이모티콘 자리로 온 링크 → 전용 페이지
    if (window.location.hash === '#emotion') window.location.replace(stickers + window.location.search)
  }, [stickers])

  useEffect(() => {
    let off = false
    if (!st.art) return
    void stampLabel(st.art, isEn).then((v) => { if (!off) setView(v) })
    const label = (l: { id: string; ko: string; en: string }[], id?: string) => { const x = l.find((v) => v.id === id); return x ? (isEn ? x.en : x.ko) : '' }
    // 저장·공유는 다른 기능과 같은 카드로(12/27). 공유 창은 누른 즉시 열어야 해서 미리 만든다
    void resultCardUrl({ kind: 'caricature', afterSrc: st.art, styleName: isEn ? 'My caricature' : '내 얼굴 캐리커처', styleDesc: [label(CARI_STYLES, st.made?.style), label(CARI_LEVELS, st.made?.level)].filter(Boolean).join(' · '), isEn }).then((v) => { if (!off) setCard(v) })
    return () => { off = true }
  }, [st.art, st.made, isEn])

  const choose = (after?: (photo: string) => void, mode: 'camera' | 'gallery' = 'gallery') => {
    const p = pickImage(mode)
    void p.then(async (f) => {
      if (f) await take(f, after)
    })
  }
  const take = async (f: File, after?: (photo: string) => void) => {
    setMsg(null); setErr(null)
    try {
      const photo = await fileToPhoto(f, 1024)
      await put({ photo, art: undefined }) // 작업 번호는 결과를 못 받았을 때만 남는다 → 사진을 바꿔도 유지(두 번 차감 X)
      rememberMyPhoto(photo)
      after?.(photo)
    } catch { setMsg('file') }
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
      void keepRecent('caricature', r.images[0])
      await put({ art: r.images[0], made: { style, level }, job: undefined })
      trackEvent('caricature_done', { kind: 'art', style, level })
      artRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    } else { setErr(r.err); if (r.over) await put({ job: undefined }) }
  }
  const main = () => { if (!consent) { setMsg('consent'); scrollToMyPhoto(); return } if (st.photo) void draw(st.photo); else choose((p) => void draw(p)) }

  const TITLE = t('캐리커처', 'Caricature')
  const saveArt = async (share: boolean) => {
    const out = card ?? view
    if (!out) return
    trackEvent('caricature_save', { kind: 'art', n: 1 })
    if (share && (await shareImage(out, 'kissinskin-caricature', TITLE))) return
    const how = await saveImages([out], 'kissinskin-caricature', TITLE)
    if (how === 'viewer') setViewer([out]); else if (how !== 'cancel') setMsg(how === 'failed' ? 'fail' : 'saved')
  }
  const MSG: Record<string, string> = {
    consent: t('확인 칸을 먼저 눌러 주세요.', 'Please tick this box first.'),
    file: t('이 사진은 열 수 없어요. JPG나 PNG 사진으로 넣어 주세요.', 'That photo couldn’t be opened. Try JPG or PNG.'),
    saved: t('저장했어요.', 'Saved.'), fail: saveFailText(isEn),
  }
  const note = (keys: string[]) => msg && keys.includes(msg) && <p role="status" className="mt-3 rounded-xl bg-accent-soft px-4 py-3 text-[14px] text-ink break-keep">{MSG[msg]}</p>
  const consentBox = <Consent checked={consent} onChange={(v) => { setConsent(v); setMsg(null) }}>{t('만 18세 이상이고, 본인이거나 허락받은 사람의 사진이에요', 'This is me, or someone who said yes, and they’re 18 or older')}</Consent>

  const sample = ex(who, st.style, st.level)
  const drawLabel = busy === 'art' ? t('그리는 중…', 'Drawing…') : !st.photo ? t('셀카 올리고 그리기', 'Upload a selfie') : st.art ? t('이 그림체로 새로 그리기', 'Draw in this style') : t('그리기', 'Draw it')
  const pill = <span className="rounded-full bg-white px-2.5 py-1 text-[13px] font-bold text-ink">{t('크레딧 1', '1 credit')}</span>
  const bonus = <p className={`mt-2 text-center text-[14px] font-semibold text-accent-ink ${out ? '' : 'hidden'}`}>{t('가입하면 크레딧 2개를 무료로 드려요', 'Sign up and get 2 free credits')}</p>

  return (
    <div className="palette-brand min-h-screen bg-white font-display text-ink">
      <ToolsNav />
      <PhotoDrop isEn={isEn} disabled={!!busy} onFiles={([f]) => void take(f)} />
      <main>
        <section className="rd-container max-w-[1080px] pb-12 pt-6 md:pt-12">
          <h1 className="rd-display text-ink">{t('내 얼굴 캐리커처', 'Turn yourself into a caricature')}</h1>
          <p className="mt-2 text-[15px] text-muted md:text-lg break-keep">{t('그림체와 과장을 고르면 셀카를 그림으로 그려요. 모델 샘플로 먼저 비교해 보세요.', 'Pick a style and how far to push it. Compare the samples first.')}</p>
          <MyPhotoSlot className="mt-5 max-w-[640px]" photo={st.photo} isEn={isEn} busy={!!busy} onPick={(m) => choose(undefined, m)} onClear={() => { forgetMyPhoto(); void put({ photo: undefined }) }}>
            <div className="mt-3">{consentBox}</div>
            {note(['consent', 'file'])}
          </MyPhotoSlot>
          <div className="mt-5 grid gap-6 md:mt-9 md:grid-cols-2 [&>*]:min-w-0 md:gap-12">
            <div ref={artRef} className="relative flex items-center justify-center self-start overflow-hidden rounded-card border border-line bg-white">
              <img src={view ?? sample} alt={view ? t('내 캐리커처', 'My caricature') : t('AI 모델 캐리커처 예시', 'Caricature example of an AI model')} width={1024} height={1536} className={`h-[52dvh] max-h-[720px] min-h-[340px] w-auto max-w-full object-contain md:h-[70dvh] ${busy === 'art' ? 'opacity-30' : ''}`} fetchPriority="high" />
              {busy === 'art' && <div className="absolute inset-x-3 top-1/2 -translate-y-1/2"><GenWait kind="caricature" isEn={isEn} photo={st.photo} /></div>}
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
              <Button size="lg" variant={view ? 'secondary' : 'primary'} className="mt-4 w-full" disabled={!!busy} onClick={main}>{drawLabel}{pill}</Button>
              {bonus}
              <StudioNotice err={err} isEn={isEn} cost={1} path={path} onLeave={() => put({})} />
              <p className="mt-3 text-[13px] leading-relaxed text-muted break-keep">{t('사진은 그림을 그리는 데만 쓰고 바로 버려요. 만들기에 실패하면 크레딧은 돌려드려요.', 'Your photo is used only to draw this, then discarded. If it fails, your credit comes back.')}</p>
            </div>
          </div>
        </section>

        {/* 이모티콘은 전용 페이지로(2026-12-28) — 같은 셀카가 그대로 이어진다 */}
        <section className="bg-[#ece2fd]">
          <div className="rd-container max-w-[1080px] py-10 md:py-14">
            <a href={stickers} onClick={() => trackEvent('caricature_next', { to: 'emotion' })} className="flex items-center gap-4 rounded-card bg-white p-4 md:gap-6 md:p-6">
              <img src="/caricature/ex/emo/golden-toon-1.webp" alt="" width={112} height={112} loading="lazy" className="h-24 w-24 shrink-0 object-contain md:h-28 md:w-28" />
              <span className="min-w-0 flex-1"><strong className="block text-[19px] font-extrabold leading-tight md:text-2xl break-keep">{t('내 얼굴로 움직이는 이모티콘', 'Moving stickers of your face')}</strong><span className="mt-1.5 block text-[15px] text-muted break-keep">{t('셀카 한 장으로 16개를 한 번에', '16 at once from one selfie')}</span></span>
              <span className="material-symbols-outlined shrink-0" aria-hidden="true">chevron_right</span>
            </a>
          </div>
        </section>
        <BoothFaq isEn={isEn} page="caricature" />
      </main>
      <SaveViewer images={viewer} isEn={isEn} onClose={() => setViewer(null)} />
      <ToolsFooter />
    </div>
  )
}
