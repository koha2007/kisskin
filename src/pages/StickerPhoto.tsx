// 스티커 사진 — /sticker-photo/ · /en/sticker-photo/ (2026-12-26)
// 무료. 사진은 이 기기를 떠나지 않는다(배경 지우기·합성·저장 모두 브라우저 안).
// 흐름: 시작 → 몇 명 → 연속 촬영(웹 카메라) 또는 사진첩 → 고르기 → 배경 → 꾸미기 → 완성
// 화면 단계는 주소의 #해시로 둔다 — 휴대폰 뒤로 가기를 눌러도 찍은 사진이 사라지지 않게.
// 앱(웹뷰)은 연속 촬영 권한이 없어 기존 카메라 다리로 한 장씩 찍는다.
// GA4: booth_start{people,via} · booth_shots{n} · booth_bg{bg,mode} · booth_done{layout,frame,items} · booth_save{via} · booth_next{to} · booth_signup_view
import { useCallback, useEffect, useRef, useState } from 'react'
import CameraShoot from '../components/booth/CameraShoot'
import DecoCanvas from '../components/booth/DecoCanvas'
import { SaveViewer, Seg, StepHead } from '../components/booth/StudioNotice'
import { BoothFaq } from '../components/booth/BoothFaq'
import { ToolsFooter, ToolsNav } from '../components/ToolsLayout'
import { Button, PriceBadge, buttonClass } from '../components/ui'
import { useI18n } from '../i18n/I18nContext'
import { trackEvent } from '../lib/analytics'
import { isNativeApp, pickImage } from '../lib/nativePicker'
import { DropHint, PhotoDrop } from '../components/ui/PhotoDrop'
import { BOOTH_BGS, ORIG, bgSrc } from '../lib/photo-booth/backgrounds'
import { cutout, loadSegmenter, type Cut } from '../lib/photo-booth/cutout'
import { saveFailText } from '../lib/makeup/collectionSave'
import { fileToPhoto, pickPhotos, saveImages, shareImage } from '../lib/photo-booth/image'
import { getBooth, putBooth, takeBooth } from '../lib/photo-booth/store'
import { PHRASES, VEC, VEC_IDS } from '../lib/photo-booth/stickers'
import { supabase } from '../lib/supabase'
import { FRAMES, LAYOUT, drawStrip, renderBase, type Item, type Layout, type Shot } from '../lib/photo-booth/strip'

type Step = 'home' | 'people' | 'pick' | 'bg' | 'deco' | 'done'
const STEPS: Step[] = ['home', 'people', 'pick', 'bg', 'deco', 'done']
type Tab = 'frame' | 'sticker' | 'text' | 'emo'
interface Draft { layout: Layout; shots: { id: number; src: string }[]; order: number[]; bgs: string[]; frame: string; items: Item[]; imported?: string }

const MIX = ['sky', 'curtain-red', 'plane', 'sakura']
const SPOTS = [[0.14, 0.09], [0.86, 0.47], [0.2, 0.84], [0.84, 0.1], [0.5, 0.48], [0.14, 0.47], [0.82, 0.82]]
const today = () => { const d = new Date(); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}` }

export default function StickerPhoto() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const t = (ko: string, en: string) => (isEn ? en : ko)
  const prefix = isEn ? '/en' : ''

  const [step, setStep] = useState<Step>('home')
  const [layout, setLayout] = useState<Layout>('quad')
  const [camera, setCamera] = useState(false)
  const [shots, setShots] = useState<Shot[]>([])
  const [order, setOrder] = useState<number[]>([])
  const [bgs, setBgs] = useState<string[]>(['sky', 'sky', 'sky', 'sky'])
  const [each, setEach] = useState(false)
  const [cell, setCell] = useState(0)
  const [bgTab, setBgTab] = useState<'plain' | 'scene' | 'orig'>('plain')
  const [frame, setFrame] = useState(FRAMES[0])
  const [items, setItems] = useState<Item[]>([])
  const [sel, setSel] = useState<number | null>(null)
  const [tab, setTab] = useState<Tab>('frame')
  const [text, setText] = useState('')
  const [emo, setEmo] = useState<string[]>([])
  const [imported, setImported] = useState<string | undefined>()
  const [base, setBase] = useState<HTMLCanvasElement | null>(null)
  const [result, setResult] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [cutting, setCutting] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [viewer, setViewer] = useState<string[] | null>(null)
  const [invite, setInvite] = useState(false) // 저장·공유한 뒤, 로그아웃 상태일 때만 가입 안내(12/27) — 찍고 저장하는 건 가입 없이 그대로
  const nextId = useRef(1)
  const topRef = useRef<HTMLDivElement>(null)
  const inviteRef = useRef<HTMLDivElement>(null)
  // 폰에서는 안내가 저장 버튼 아래로 가려진다 → 뜰 때 보이는 곳까지 내린다
  useEffect(() => { if (invite) inviteRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [invite])
  const cuts = useRef(new Map<number, Cut | null>())
  const ready = useRef({ shots: false, picked: false })

  const kind = layout === 'import' ? 'one' : layout
  const { cells, shots: maxShots, aspect } = LAYOUT[kind]
  useEffect(() => { ready.current = { shots: shots.length > 0 || !!imported, picked: !!imported || order.length === cells } }, [shots, order, cells, imported])

  // ── 단계 이동(#해시) ──
  const go = useCallback((s: Step) => {
    setMsg(null)
    if (s === 'home') window.history.pushState(window.history.state, '', window.location.pathname)
    else window.location.hash = s
    setStep(s)
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: 'start' }))
  }, [])
  const back = () => { if (window.history.length > 1) window.history.back(); else go('home') }
  useEffect(() => {
    const on = () => {
      const h = window.location.hash.slice(1) as Step
      const s = STEPS.includes(h) ? h : 'home'
      const ok = s === 'home' || s === 'people' || (s === 'pick' ? ready.current.shots : ready.current.picked)
      setCamera(false); setMsg(null); setStep(ok ? s : 'home')
      topRef.current?.scrollIntoView({ block: 'start' })
    }
    window.addEventListener('hashchange', on)
    window.addEventListener('popstate', on)
    return () => { window.removeEventListener('hashchange', on); window.removeEventListener('popstate', on) }
  }, [])

  // ── 다른 화면에서 넘어온 것: AI 결과 꾸미기(import) · 표정 스티커 붙이기(emo) ──
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    void getBooth<string[]>('emotion').then((e) => { if (e?.length) setEmo(e) })
    const clean = () => window.history.replaceState(window.history.state, '', window.location.pathname + '#deco')
    if (q.get('import') === '1') {
      void takeBooth<string>('import').then((img) => {
        if (!img) return
        setImported(img); setLayout('import'); setItems([]); ready.current = { shots: true, picked: true }
        clean(); setStep('deco')
      })
    } else if (q.get('emo') === '1') {
      void takeBooth<Draft>('draft').then(async (d) => {
        if (!d) { setMsg('emo'); window.history.replaceState(window.history.state, '', window.location.pathname); return }
        const list: Shot[] = d.shots
        nextId.current = Math.max(0, ...d.shots.map((s) => s.id), ...d.items.map((i) => i.id)) + 1
        setLayout(d.layout); setShots(list); setOrder(d.order); setBgs(d.bgs); setItems(d.items); setImported(d.imported)
        setEach(new Set(d.bgs.slice(0, d.order.length)).size > 1)
        setFrame(FRAMES.find((f) => f.id === d.frame) ?? FRAMES[0]); setTab('emo')
        ready.current = { shots: true, picked: true }
        clean(); setStep('deco')
        if (!d.imported) await cutAll(list, d.order)
      })
    } else if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 들어올 때 한 번만
  }, [])

  // ── 사진 넣기 ──
  const addPhotos = (srcs: string[], fresh = false) => {
    const add = srcs.map((src) => ({ id: nextId.current++, src }))
    const all = fresh ? add : [...shots, ...add]
    if (fresh) { cuts.current.clear(); setItems([]); setImported(undefined) }
    setShots(all)
    const keep = fresh ? [] : order
    setOrder([...keep, ...all.map((s) => s.id).filter((id) => !keep.includes(id))].slice(0, cells))
    ready.current.shots = true
    trackEvent('booth_shots', { n: all.length })
    void loadSegmenter().catch(() => {}) // 고르는 동안 미리 받아 둔다
  }
  const fromFiles = async (files: File[], fresh: boolean) => {
    if (!files.length) return
    setBusy(true); setMsg(null)
    const ok: string[] = []
    for (const f of files) { try { ok.push(await fileToPhoto(f)) } catch { /* 아래에서 알린다 */ } }
    setBusy(false)
    if (ok.length) { addPhotos(ok, fresh); if (fresh) go('pick') }
    if (ok.length < files.length) setMsg('file')
  }
  const viaAlbum = (fresh: boolean) => { const p = pickPhotos(fresh ? maxShots : 6); trackEvent('booth_start', { people: layout, via: 'album' }); void p.then((f) => fromFiles(f, fresh)) }
  const viaOneShot = (fresh: boolean) => { const p = pickImage('camera'); void p.then((f) => fromFiles(f ? [f] : [], fresh)) }
  const viaCamera = () => {
    trackEvent('booth_start', { people: layout, via: 'camera' })
    if (isNativeApp() || !navigator.mediaDevices?.getUserMedia) { viaOneShot(true); return }
    setMsg(null); setCamera(true)
  }

  // ── 배경 지우기 ──
  const cutAll = async (list: Shot[], ids: number[]) => {
    const todo = ids.filter((id) => !cuts.current.has(id))
    let fail = false
    for (let i = 0; i < todo.length && !fail; i++) {
      setCutting(t(`배경 지우는 중 ${i + 1}/${todo.length}`, `Removing the background ${i + 1}/${todo.length}`))
      await new Promise((r) => setTimeout(r, 30)) // 안내 문구가 먼저 보이게
      try { cuts.current.set(todo[i], await cutout(list.find((s) => s.id === todo[i])!.src)) } catch { fail = true }
    }
    setCutting(null)
    setShots(list.map((s) => ({ ...s, cut: cuts.current.get(s.id) ?? s.cut })))
    if (fail) { setMsg('model'); setBgs((b) => b.map(() => ORIG)); setBgTab('orig') }
    else if (ids.some((id) => cuts.current.get(id) === null)) setMsg('noone')
  }
  const toBg = () => { go('bg'); void cutAll(shots, order) }
  const retryCut = () => { setMsg(null); setBgs((b) => b.map(() => 'sky')); setBgTab('plain'); void cutAll(shots, order) }

  // ── 바탕 다시 그리기 ──
  const drawing = useRef(0)
  useEffect(() => {
    if (step !== 'bg' && step !== 'deco' && step !== 'done') return
    const my = ++drawing.current
    const picked = order.map((id) => shots.find((s) => s.id === id)!).filter(Boolean)
    void renderBase({ layout, shots: picked, bgs, frame, date: today(), isEn, imported, aiSticker: items.some((i) => i.kind === 'img') })
      .then((c) => { if (my === drawing.current) setBase(c) }).catch(() => setMsg('draw'))
  }, [step, layout, order, shots, bgs, frame, isEn, imported, items])

  const pickBg = (id: string) => {
    setBgs((b) => (each ? b.map((v, i) => (i === cell ? id : v)) : b.map(() => id)))
    trackEvent('booth_bg', { bg: id, mode: each ? 'each' : 'same' })
  }
  const setMode = (m: 'same' | 'each') => {
    setEach(m === 'each')
    if (m === 'same') setBgs((b) => b.map(() => b[cell]))
    else if (new Set(bgs).size === 1 && bgs[0] !== ORIG) setBgs(MIX)
  }

  // ── 꾸미기 ──
  const add = (k: Item['kind'], ref: string) => {
    const id = nextId.current++, [x, y] = SPOTS[items.length % SPOTS.length]
    setItems((l) => [...l, { id, kind: k, ref, x: k === 'text' ? Math.max(0.24, Math.min(0.76, x)) : x, y, s: k === 'text' ? 0.36 : k === 'img' ? 0.26 : 0.15, r: k === 'text' ? -5 : k === 'vec' ? -10 : 0 }])
    setSel(id)
  }
  const edit = (f: (i: Item) => Item) => setItems((l) => l.map((i) => (i.id === sel ? f(i) : i)))
  const leaveForEmo = async () => {
    trackEvent('booth_next', { to: 'emotion' })
    if (shots.length || imported) await putBooth('draft', { layout, shots: shots.map(({ id, src }) => ({ id, src })), order, bgs, frame: frame.id, items, imported } satisfies Draft)
    window.location.assign(`${prefix}/face-stickers/`)
  }
  const finish = async () => {
    if (!base) return
    setSel(null)
    const c = document.createElement('canvas')
    await drawStrip(c, base, items)
    setResult(c.toDataURL('image/jpeg', 0.93))
    trackEvent('booth_done', { layout, frame: frame.id, items: items.length })
    go('done')
  }
  const NAME = 'kissinskin-photo'
  const save = async () => {
    if (!result) return
    const how = await saveImages([result], NAME, t('스티커 사진', 'Photo strip'))
    trackEvent('booth_save', { via: how })
    if (how === 'viewer') setViewer([result])
    else if (how !== 'cancel') setMsg(how === 'failed' ? 'saveFail' : 'saved')
    if (how !== 'cancel' && how !== 'failed') await offerSignup()
  }
  const share = async () => {
    if (!result) return
    trackEvent('booth_save', { via: 'share_button' })
    if (await shareImage(result, NAME, t('스티커 사진', 'Photo strip'))) await offerSignup()
    else await save()
  }
  const offerSignup = async () => {
    const { data } = await supabase.auth.getSession()
    if (data.session || invite) return
    setInvite(true)
    trackEvent('booth_signup_view')
  }
  // 혼자 찍은 4컷이면 첫 사진을 캐리커처 화면에 넣어 둔다(이 기기 안에서만). 확인 칸은 거기서 본인이 직접 누른다
  const face = layout === 'quad' && !imported ? shots.find((s) => s.id === order[0])?.src : undefined
  const goSignup = async () => {
    trackEvent('booth_next', { to: 'signup' })
    if (face) {
      const cur = await getBooth<{ art?: string }>('caricature')
      if (!cur?.art) await putBooth('caricature', { style: 'toon', level: 'fun', ...cur, photo: face })
    }
    window.location.assign('/auth?next=' + encodeURIComponent(`${prefix}/caricature/`))
  }

  const POSES: Record<string, string[]> = {
    quad: isEn ? ['V sign with both hands', 'Chin on your hands', 'Finger heart', 'Big heart over your head', 'Blow a kiss', 'Your best smile'] : ['양손 브이', '두 손 꽃받침', '손가락 하트', '머리 위로 큰 하트', '손 키스', '제일 활짝 웃기'],
    duo: isEn ? ['V signs together', 'Heads together', 'Finger hearts', 'Silly faces'] : ['다 같이 브이', '머리 맞대기', '다 같이 손가락 하트', '제일 웃긴 얼굴'],
    one: isEn ? ['Two rows, V signs', 'Everyone cheer', 'Funny faces'] : ['두 줄로 서서 브이', '다 같이 만세', '제일 웃긴 얼굴'],
  }
  const MSG: Record<string, string> = {
    camera: t('카메라를 열지 못했어요. 브라우저에서 카메라를 허용하거나, 사진첩에서 골라 주세요.', 'The camera didn’t open. Allow camera access in your browser, or pick photos from your album.'),
    file: t('열 수 없는 사진이 있어요. JPG나 PNG 사진으로 넣어 주세요.', 'Some photos couldn’t be opened. Try JPG or PNG.'),
    model: t('배경 지우는 도구를 불러오지 못했어요. 지금은 찍은 배경 그대로 쓸 수 있어요.', 'The background tool didn’t load. You can keep the original background for now.'),
    noone: t('사람을 찾지 못한 사진은 찍은 배경 그대로 두었어요.', 'We couldn’t find a person in one photo, so it keeps its own background.'),
    draw: t('그림을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', 'A picture didn’t load. Check your connection.'),
    saved: t('저장했어요.', 'Saved.'), saveFail: saveFailText(isEn),
    emo: t('표정 스티커를 넣어 뒀어요. 사진을 찍고 꾸미기의 "내 표정"에서 붙이세요.', 'Your stickers are ready. Take photos, then find them under “My faces” when you decorate.'),
  }
  const note = msg && (
    <div role="status" className="mt-3 rounded-xl bg-accent-soft px-4 py-3 text-[14px] leading-relaxed text-ink break-keep">
      {MSG[msg]}
      {msg === 'model' && step === 'bg' && <button type="button" onClick={retryCut} className="ml-2 min-h-11 font-bold underline underline-offset-4">{t('다시 시도', 'Try again')}</button>}
    </div>
  )
  const swatch = (on: boolean) => `block aspect-square w-full rounded-2xl border border-line object-cover ${on ? 'ring-[3px] ring-ink ring-offset-2' : ''}`
  const tabBtn = (on: boolean) => `min-h-11 flex-1 whitespace-nowrap border-b-2 px-1 text-[15px] font-bold ${on ? 'border-ink text-ink' : 'border-line text-muted'}`
  const canvasCls = layout === 'one' || layout === 'import' ? 'w-full max-w-[520px]' : 'h-[46dvh] min-h-[320px] w-auto md:h-[68dvh]'
  const now = bgs[each ? cell : 0]
  const more = cells - order.length

  const NEXT = [
    { to: 'emotion', href: `${prefix}/face-stickers/`, img: '/caricature/ex/emo/golden-photo-2.webp', title: t('내 이모티콘 16개', '16 stickers of me'), desc: t('내 사진으로 만들어 채팅에 써요', 'Made from your photo, for chats'), c: 2 },
    { to: 'cells', href: `${prefix}/sticker-photo/makeup/`, img: '/sticker-photo/ex/mk4.webp', title: t('칸마다 다른 메이크업', 'A new look in every photo'), desc: t('혼자서도, 친구 6명까지', 'Solo or up to 6 friends'), c: 2 },
    { to: 'crew', href: `${prefix}/sticker-photo/friends/`, img: '/sticker-photo/ex/crew4.webp', title: t('얼굴 사진으로 모이기', 'Group shot from selfies'), desc: t('멀리 있는 친구도 한 컷에', 'Friends who aren’t here, too'), c: 2 },
  ]

  return (
    <div className="palette-brand min-h-screen bg-white font-display text-ink">
      <ToolsNav />
      <PhotoDrop isEn={isEn} max={step === 'people' ? maxShots : 6} disabled={busy || camera || !(step === 'people' || step === 'pick')} onFiles={(f) => { trackEvent('booth_start', { people: layout, via: 'drop' }); void fromFiles(f, step === 'people') }} />
      <main>
        <div ref={topRef} className="scroll-mt-16" />

        {/* ── 시작 ── */}
        <section className={step === 'home' ? '' : 'hidden'}>
          <div className="rd-container pb-12 pt-6 md:pt-14">
            <h1 className="rd-display text-ink">{t('스티커 사진, 어떻게 찍을까요?', 'How do you want your photo strip?')}</h1>
            {note}
            <div className="mt-6 grid gap-4 md:mt-10 md:grid-cols-2 [&>*]:min-w-0 md:gap-6">
              <button type="button" onClick={() => go('people')} className="group overflow-hidden rounded-card border border-line bg-white text-left hover:border-ink">
                <img src="/sticker-photo/ex/hero.webp" width={1000} height={620} alt={t('하늘색, 레드 커튼, 비행기, 벚꽃길로 배경을 바꾼 AI 모델 네 컷', 'Four AI-model photos with sky, red curtain, airplane and cherry blossom backgrounds')} fetchPriority="high" className="aspect-[100/62] w-full object-cover" />
                <span className="flex items-center justify-between gap-3 p-4 md:p-6">
                  <span><strong className="block text-[19px] font-extrabold md:text-2xl">{t('지금 찍고 배경 바꾸기', 'Snap now, swap the background')}</strong><span className="mt-1 block text-[15px] text-muted">{t('같이 있는 사람끼리, 1~8명', 'Everyone in the room, 1 to 8 people')}</span></span>
                  <PriceBadge kind="free" isEn={isEn} />
                </span>
              </button>
              <a href={`${prefix}/sticker-photo/friends/`} onClick={() => trackEvent('booth_next', { to: 'crew_home' })} className="group overflow-hidden rounded-card border border-line bg-white hover:border-ink">
                <img src="/sticker-photo/ex/crew8.webp" width={1000} height={620} alt={t('여덟 명이 한자리에 모인 AI 생성 단체 사진', 'AI-generated group photo of eight friends')} className="aspect-[100/62] w-full object-cover object-top" />
                <span className="flex items-center justify-between gap-3 p-4 md:p-6">
                  <span><strong className="block text-[19px] font-extrabold md:text-2xl">{t('얼굴 사진으로 모이기', 'Group shot from selfies')}</strong><span className="mt-1 block text-[15px] text-muted">{t('멀리 있는 친구도, 2~8명', 'Friends far away, 2 to 8 people')}</span></span>
                  <PriceBadge kind="credit" credits={2} isEn={isEn} />
                </span>
              </a>
            </div>
            <div className="mt-4 grid gap-3 md:mt-6 md:grid-cols-2 [&>*]:min-w-0 md:gap-6">
              {[NEXT[1], { ...NEXT[0], href: `${prefix}/caricature/`, img: '/caricature/ex/golden-toon-fun.webp', title: t('캐리커처', 'Caricature'), desc: t('유화·만화·선화로 그려요', 'Oil, cartoon or ink'), to: 'caricature' }].map((n) => <NextCard key={n.to} n={n} isEn={isEn} />)}
            </div>
            <p className="mt-4 text-[13px] text-muted">{t('예시 사진 속 인물은 모두 AI로 만든 모델이에요.', 'Everyone in the example photos is an AI-generated model.')}</p>
          </div>
          <BoothFaq isEn={isEn} page="booth" />
        </section>

        {/* ── 몇 명 ── */}
        {step === 'people' && (
          <section className="rd-container max-w-[1040px] pb-16">
            <StepHead title={t('지금 몇 명이에요?', 'How many people?')} onBack={back} isEn={isEn} />
            <div className="mt-3 grid gap-6 md:grid-cols-2 [&>*]:min-w-0 md:gap-12">
              <div className="-mx-5 flex items-center justify-center bg-accent-soft p-5 md:mx-0 md:rounded-card">
                <img key={layout} src={`/sticker-photo/ex/strip-${kind}.webp`} alt={t('완성 예시(AI 모델)', 'Finished example (AI models)')} className="h-[42dvh] min-h-[280px] w-auto max-w-full object-contain drop-shadow-xl md:h-[60dvh]" />
              </div>
              <div className="md:self-center">
                <Seg label={t('인원', 'People')} cols={3} value={kind} onPick={(v) => { setLayout(v); setBgs(['sky', 'sky', 'sky', 'sky']); setEach(false); setCell(0) }}
                  items={[{ id: 'quad', label: t('1명', 'Just me') }, { id: 'duo', label: t('2~4명', '2–4') }, { id: 'one', label: t('5~8명', '5–8') }]} />
                <h2 className="mt-5 text-[21px] font-extrabold">{{ quad: t('세로 네 칸', 'Four tall photos'), duo: t('가로로 넓은 두 칸', 'Two wide photos'), one: t('크게 한 칸', 'One big photo') }[kind]}</h2>
                <p className="mt-1 text-[15px] text-muted break-keep">{{ quad: t('포즈 네 가지를 한 장에 담아요.', 'Four poses on one strip.'), duo: t('넷이 붙어 서도 얼굴이 잘리지 않아요.', 'Four of you fit without cropping a face.'), one: t('두 줄로 서면 여덟 명까지 들어가요.', 'Stand in two rows to fit eight.') }[kind]}</p>
                <div className="mt-6 flex gap-2">
                  <Button size="lg" className="flex-1 !px-4" disabled={busy} onClick={viaCamera}>{t('카메라로 찍기', 'Use camera')}</Button>
                  <Button size="lg" variant="secondary" className="flex-1 !px-4" disabled={busy} onClick={() => viaAlbum(true)}>{busy ? t('여는 중…', 'Opening…') : t('사진첩에서', 'From album')}</Button>
                </div>
                <DropHint isEn={isEn} many className="mt-2 text-muted" />
                {note}
                <p className="mt-4 text-[13px] leading-relaxed text-muted break-keep">{t('사진은 이 기기 안에서만 다뤄요. 서버로 보내지 않아요.', 'Your photos stay on this device. Nothing is uploaded.')}</p>
                <a href={`${prefix}/sticker-photo/friends/`} className="mt-1 inline-flex min-h-11 items-center font-bold text-accent-ink underline underline-offset-4">{t('친구가 옆에 없어요', 'My friends aren’t here')}</a>
              </div>
            </div>
          </section>
        )}

        {/* ── 고르기 ── */}
        {step === 'pick' && (
          <section className="rd-container max-w-[860px] pb-16">
            <StepHead title={t(`${cells}장 고르기`, `Pick ${cells} photo${cells > 1 ? 's' : ''}`)} onBack={back} isEn={isEn} />
            <p className="mt-1 text-[15px] text-muted">{cells > 1 ? t('누른 순서대로 칸에 들어가요.', 'They go in the order you tap.') : t('제일 마음에 드는 한 장을 눌러요.', 'Tap your favorite.')}</p>
            <div className={`mt-4 grid gap-3 ${kind === 'quad' ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
              {shots.map((s, i) => {
                const n = order.indexOf(s.id)
                return (
                  <button key={s.id} type="button" aria-pressed={n >= 0} aria-label={t(`${i + 1}번 사진`, `Photo ${i + 1}`)}
                    onClick={() => setOrder((o) => (o.includes(s.id) ? o.filter((x) => x !== s.id) : cells === 1 ? [s.id] : o.length < cells ? [...o, s.id] : o))}
                    className={`relative overflow-hidden rounded-2xl ${n >= 0 ? 'ring-[3px] ring-primary ring-offset-2' : ''}`}>
                    <img src={s.src} alt="" className="w-full object-cover" style={{ aspectRatio: String(aspect) }} />
                    <span aria-hidden="true" className={`absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[15px] font-extrabold ${n >= 0 ? '' : 'hidden'}`}>{n + 1}</span>
                  </button>
                )
              })}
            </div>
            <DropHint isEn={isEn} many className="mt-3 text-muted" />
            {note}
            <div className="mt-6 flex gap-2">
              <Button size="lg" variant="secondary" className="flex-1 !px-4" onClick={() => go('people')}>{t('다시 찍기', 'Start over')}</Button>
              <Button size="lg" className="flex-1 !px-4" disabled={more > 0 || busy} onClick={toBg}>{more > 0 ? t(`${more}장 더 골라요`, `Pick ${more} more`) : t('배경 고르기', 'Choose background')}</Button>
            </div>
            <div className="mt-1 flex justify-center gap-6">
              <Button variant="ghost" onClick={() => viaAlbum(false)}>{t('사진첩에서 더 넣기', 'Add from album')}</Button>
              <Button variant="ghost" onClick={() => viaOneShot(false)}>{t('한 장 더 찍기', 'Take one more')}</Button>
            </div>
          </section>
        )}

        {/* ── 배경 · 꾸미기 (왼쪽 미리보기 공용) ── */}
        {(step === 'bg' || step === 'deco') && (
          <section className="rd-container max-w-[1040px] pb-16">
            <StepHead title={step === 'bg' ? t('배경', 'Background') : t('꾸미기', 'Decorate')} onBack={back} isEn={isEn} />
            <div className="mt-2 grid gap-5 md:grid-cols-2 [&>*]:min-w-0 md:gap-12">
              <div className="relative -mx-5 flex items-center justify-center bg-[#f7f4f6] p-4 md:mx-0 md:rounded-card md:p-8">
                <DecoCanvas base={base} items={items} sel={step === 'deco' ? sel : null} label={t('스티커 사진 미리보기', 'Photo strip preview')} className={canvasCls}
                  onSel={step === 'deco' ? setSel : undefined} onMove={step === 'deco' ? (id, x, y) => setItems((l) => l.map((i) => (i.id === id ? { ...i, x, y } : i))) : undefined} />
                <p role="status" className={`absolute inset-x-0 bottom-1/2 text-center ${cutting ? '' : 'hidden'}`}><span className="rounded-full bg-ink px-5 py-3 text-[15px] font-bold text-white">{cutting}</span></p>
              </div>

              {step === 'bg' ? (
                <div>
                  <div className={cells > 1 ? '' : 'hidden'}>
                    <Seg label={t('배경 적용', 'Apply to')} cols={2} value={each ? 'each' : 'same'} onPick={setMode} items={[{ id: 'same', label: t('모두 똑같이', 'Same for all') }, { id: 'each', label: t('칸마다 다르게', 'Different each') }]} />
                    <div className={`mt-2 ${each ? '' : 'hidden'}`}>
                      <Seg label={t('바꿀 칸', 'Photo to change')} cols={cells} value={String(cell)} onPick={(v) => setCell(+v)} items={Array.from({ length: cells }, (_, i) => ({ id: String(i), label: t(`${i + 1}번 칸`, `Photo ${i + 1}`) }))} />
                    </div>
                  </div>
                  <div role="tablist" className="mt-3 flex">
                    {([['plain', t('단색·커튼', 'Plain')], ['scene', t('공간·계절', 'Places')], ['orig', t('원래 배경', 'Original')]] as const).map(([id, l]) => (
                      <button key={id} type="button" role="tab" aria-selected={bgTab === id} onClick={() => { setBgTab(id); if (id === 'orig') pickBg(ORIG) }} className={tabBtn(bgTab === id)}>{l}</button>
                    ))}
                  </div>
                  <div className="mt-4 grid grid-cols-4 gap-x-3 gap-y-3">
                    {BOOTH_BGS.filter((b) => b.group === bgTab).map((b) => (
                      <button key={b.id} type="button" aria-pressed={now === b.id} disabled={!!cutting} onClick={() => { if (msg === 'model') return; pickBg(b.id) }} className="text-center text-[13px] font-semibold">
                        <img src={bgSrc(b.id)} alt="" loading="lazy" className={swatch(now === b.id)} />
                        <span className="mt-1.5 block">{t(b.ko, b.en)}</span>
                      </button>
                    ))}
                  </div>
                  <p className={`text-[15px] text-muted ${bgTab === 'orig' ? '' : 'hidden'}`}>{t('찍은 배경을 그대로 써요.', 'Keeps the background you shot.')}</p>
                  {note}
                  <Button size="lg" className="mt-5 w-full" disabled={!!cutting || !base} onClick={() => go('deco')}>{t('꾸미러 가기', 'Decorate it')}</Button>
                </div>
              ) : (
                <div>
                  <div className={`mb-2 flex items-center gap-2 ${sel === null ? 'hidden' : ''}`} role="group" aria-label={t('고른 스티커', 'Selected sticker')}>
                    {([[t('작게', 'Smaller'), 'remove', () => edit((i) => ({ ...i, s: Math.max(0.07, i.s * 0.85) }))], [t('크게', 'Bigger'), 'add', () => edit((i) => ({ ...i, s: Math.min(0.7, i.s * 1.18) }))], [t('돌리기', 'Rotate'), 'rotate_right', () => edit((i) => ({ ...i, r: (i.r + 15) % 360 }))], [t('지우기', 'Delete'), 'delete', () => { setItems((l) => l.filter((i) => i.id !== sel)); setSel(null) }]] as [string, string, () => void][]).map(([l, icon, f]) => (
                      <button key={icon} type="button" onClick={f} className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-accent-soft text-[14px] font-bold hover:bg-[#f9dfec]"><span className="material-symbols-outlined !text-[18px]" aria-hidden="true">{icon}</span>{l}</button>
                    ))}
                  </div>
                  <div role="tablist" className="flex">
                    {([['frame', t('프레임', 'Frame')], ['sticker', t('스티커', 'Stickers')], ['text', t('글씨', 'Text')], ['emo', t('내 표정', 'My faces')]] as [Tab, string][]).map(([id, l]) => (
                      <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={tabBtn(tab === id)}>{l}</button>
                    ))}
                  </div>
                  <div className="mt-4 min-h-[180px]">
                    <div className={`grid grid-cols-4 gap-3 ${tab === 'frame' ? '' : 'hidden'}`}>
                      {FRAMES.map((f) => (
                        <button key={f.id} type="button" aria-pressed={frame.id === f.id} onClick={() => setFrame(f)} className="text-center text-[13px] font-semibold">
                          <span className={swatch(frame.id === f.id)} style={{ background: f.bg }} /><span className="mt-1.5 block">{t(f.ko, f.en)}</span>
                        </button>
                      ))}
                    </div>
                    <div className={`grid grid-cols-4 gap-3 ${tab === 'sticker' ? '' : 'hidden'}`}>
                      {VEC_IDS.map((id) => (
                        <button key={id} type="button" aria-label={t(VEC[id].ko, VEC[id].en)} onClick={() => add('vec', id)} className="flex aspect-square items-center justify-center rounded-2xl bg-[#f7f4f6] hover:bg-accent-soft">
                          <svg viewBox="0 0 100 100" className="h-[62%] w-[62%]" aria-hidden="true">{VEC[id].paths.map((p, i) => <path key={i} d={p.d} fill={p.fill} />)}</svg>
                        </button>
                      ))}
                    </div>
                    <div className={tab === 'text' ? '' : 'hidden'}>
                      <div className="flex flex-wrap gap-2">
                        {PHRASES[isEn ? 'en' : 'ko'].map((p) => <button key={p} type="button" onClick={() => add('text', p)} className="min-h-11 rounded-full border border-[#cfc6cc] px-4 text-[15px] font-bold text-accent-ink hover:bg-accent-soft">{p}</button>)}
                      </div>
                      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = text.trim(); if (v) { add('text', v); setText('') } }}>
                        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={16} aria-label={t('넣을 글씨', 'Your text')} placeholder={t('직접 쓰기 (16자까지)', 'Write your own (16 max)')} className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#8d848b] px-3 text-[16px]" />
                        <Button type="submit" variant="secondary">{t('넣기', 'Add')}</Button>
                      </form>
                    </div>
                    <div className={tab === 'emo' ? '' : 'hidden'}>
                      <div className={`grid grid-cols-4 gap-3 ${emo.length ? '' : 'hidden'}`}>
                        {emo.map((e, i) => <button key={i} type="button" aria-label={t(`표정 ${i + 1}`, `Face ${i + 1}`)} onClick={() => add('img', e)} className="aspect-square rounded-2xl bg-[#f7f4f6] p-1 hover:bg-accent-soft"><img src={e} alt="" className="h-full w-full object-contain" /></button>)}
                      </div>
                      <div className={emo.length ? 'hidden' : 'flex items-center gap-4'}>
                        <img src="/caricature/ex/emo/golden-photo-1.webp" alt="" loading="lazy" className="h-24 w-24 rounded-2xl bg-[#e6dafc] object-contain" />
                        <div><p className="text-[15px] font-bold break-keep">{t('내 얼굴로 만든 이모티콘을 붙여요.', 'Stick on cartoon faces of you.')}</p>
                          <Button className="mt-2" variant="secondary" onClick={() => void leaveForEmo()}>{t('이모티콘 16개 만들기', 'Make 16 stickers')} <PriceBadge kind="credit" credits={2} isEn={isEn} /></Button></div>
                      </div>
                    </div>
                  </div>
                  <p className={`mt-2 text-[13px] text-muted ${items.length ? '' : 'hidden'}`}>{t('스티커는 끌어서 옮겨요.', 'Drag stickers to move them.')}</p>
                  {note}
                  <Button size="lg" className="mt-4 w-full" disabled={!base || !!cutting} onClick={() => void finish()}>{t('완성하기', 'Finish')}</Button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ── 완성 ── */}
        {step === 'done' && result && (
          <section className="rd-container max-w-[1040px] pb-16">
            <StepHead title={t('완성', 'All done')} onBack={back} isEn={isEn} />
            <div className="mt-2 grid gap-6 md:grid-cols-2 [&>*]:min-w-0 md:gap-12">
              <div className="-mx-5 flex items-center justify-center bg-[#fbd9ea] p-5 md:mx-0 md:rounded-card md:p-8">
                <img src={result} alt={t('완성한 스티커 사진', 'Your finished photo strip')} className={`shadow-[0_10px_28px_rgba(24,20,26,0.2)] ${canvasCls}`} />
              </div>
              <div>
                <div className="flex gap-2">
                  <Button size="lg" className="flex-1 !px-4" onClick={() => void save()}>{t('저장하기', 'Save')}</Button>
                  <Button size="lg" variant="secondary" className="flex-1 !px-4" onClick={() => void share()}>{t('공유하기', 'Share')}</Button>
                </div>
                {note}
                {invite && (
                  <div ref={inviteRef} className="mt-4 flex items-center gap-4 rounded-card bg-accent-soft p-4">
                    <img src="/caricature/ex/golden-toon-fun.webp" alt={t('AI 모델 캐리커처 예시', 'Caricature example of an AI model')} className="h-[104px] w-[78px] shrink-0 rounded-xl bg-white object-cover object-top" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[17px] font-extrabold leading-snug break-keep">{face ? t('이 얼굴로 캐리커처도 만들어 보세요', 'Now turn this face into a caricature') : t('내 얼굴 캐리커처도 만들어 보세요', 'Now try a caricature of you')}</p>
                      <p className="mt-1 text-[14px] text-muted break-keep">{t('가입하면 크레딧 2개를 무료로 드려요.', 'Sign up and get 2 free credits.')}</p>
                      <Button className="mt-3 w-full !px-3" onClick={() => void goSignup()}>{t('무료로 가입하기', 'Sign up free')}</Button>
                    </div>
                  </div>
                )}
                <h2 className="mt-7 text-[21px] font-extrabold">{t('더 해볼까요?', 'Try one more?')}</h2>
                <div className="mt-3 grid gap-3">{NEXT.map((n) => <NextCard key={n.to} n={n} isEn={isEn} />)}</div>
                <button type="button" className={buttonClass('ghost', 'md', 'mt-3')} onClick={() => { setShots([]); setOrder([]); setItems([]); setImported(undefined); setLayout('quad'); cuts.current.clear(); go('people') }}>{t('새로 찍기', 'Take new photos')}</button>
              </div>
            </div>
          </section>
        )}
      </main>
      {camera && <CameraShoot shots={maxShots} aspect={aspect} poses={POSES[kind]} isEn={isEn} onCancel={() => setCamera(false)} onFail={() => { setCamera(false); setMsg('camera') }} onDone={(p) => { setCamera(false); addPhotos(p, true); go('pick') }} />}
      <SaveViewer images={viewer} isEn={isEn} onClose={() => setViewer(null)} />
      <ToolsFooter />
    </div>
  )
}

function NextCard({ n, isEn }: { n: { to: string; href: string; img: string; title: string; desc: string; c: number }; isEn: boolean }) {
  return (
    <a href={n.href} onClick={() => trackEvent('booth_next', { to: n.to })} className="flex items-center gap-4 rounded-card border border-line p-3 hover:border-ink">
      <img src={n.img} alt="" loading="lazy" className="h-24 w-16 shrink-0 rounded-xl bg-accent-soft object-cover" />
      <span className="min-w-0 flex-1"><strong className="block text-[16px] font-bold">{n.title}</strong><span className="block text-[14px] text-muted">{n.desc}</span></span>
      <PriceBadge kind="credit" credits={n.c} isEn={isEn} className="shrink-0" />
    </a>
  )
}
