// 스티커 사진 — /sticker-photo/ · /en/sticker-photo/ (2026-12-26)
// 무료. 사진은 이 기기를 떠나지 않는다(배경 지우기·합성·저장 모두 브라우저 안).
// 흐름: 시작 → 몇 명 → 연속 촬영(웹 카메라) 또는 사진첩 → 고르기 → 배경 → 꾸미기 → 완성
// 화면 단계는 주소의 #해시로 둔다 — 휴대폰 뒤로 가기를 눌러도 찍은 사진이 사라지지 않게.
// 앱(웹뷰)은 연속 촬영 권한이 없어 기존 카메라 다리로 한 장씩 찍는다.
// GA4: booth_start{people,via} · booth_shots{n} · booth_bg{bg,mode} · booth_fill{n,cells} · booth_done{layout,frame,items,tone,edge,pens} · booth_save{via} · booth_next{to} · booth_signup_view
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import CameraShoot from '../components/booth/CameraShoot'
import DecoCanvas from '../components/booth/DecoCanvas'
import DecoPanel, { type Pen, type Tab } from '../components/booth/DecoPanel'
import { StepBar } from '../components/booth/StepBar'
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
import { fileToPhoto, loadImg, pickPhotos, saveImages, shareImage } from '../lib/photo-booth/image'
import { getBooth, putBooth, takeBooth } from '../lib/photo-booth/store'
import { onBeforeLocaleSwitch } from '../i18n/beforeSwitch'
import { FRAMES } from '../lib/photo-booth/frames'
import { TONES, applyTone } from '../lib/photo-booth/tone'
import { supabase } from '../lib/supabase'
import { EDGES, LAYOUT, drawStrip, renderBase, type Edge, type EdgeSize, type Item, type Layout, type Shot, type Stroke } from '../lib/photo-booth/strip'

type Step = 'home' | 'people' | 'pick' | 'bg' | 'deco' | 'done'
const STEPS: Step[] = ['home', 'people', 'pick', 'bg', 'deco', 'done']
interface Draft { layout: Layout; shots: { id: number; src: string }[]; order: number[]; bgs: string[]; frame: string; items: Item[]; imported?: string
  step?: Step; each?: boolean; cell?: number; tab?: Tab; tone?: string; edge?: Edge; edgeSize?: EdgeSize; zoom?: number; round?: boolean; showDate?: boolean; pens?: Stroke[]; result?: string | null }
const RESUME = 'kisskin_booth_resume' // 언어를 바꿔 새로 열린 화면이라는 표시(이 탭에서만)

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
  const [tone, setTone] = useState('none')
  const [toneThumbs, setToneThumbs] = useState<Record<string, string>>({})
  const [edge, setEdge] = useState<Edge>('none')
  const [edgeSize, setEdgeSize] = useState<EdgeSize>('m')
  const [zoom, setZoom] = useState(1)
  const [round, setRound] = useState(false)
  const [showDate, setShowDate] = useState(true)
  const [pens, setPens] = useState<Stroke[]>([])
  const [pen, setPen] = useState<Pen>({ c: '#ff5fae', w: 0.011, glow: true })
  const [past, setPast] = useState<{ items: Item[]; pens: Stroke[] }[]>([])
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
  useEffect(() => { ready.current = { shots: shots.length > 0 || !!imported, picked: !!imported || order.length > 0 } }, [shots, order, imported])

  /** 칸 순서대로 들어갈 사진. 고른 장수가 모자라면 고른 사진을 되풀이해 채운다 */
  const slots = useMemo(() => (order.length ? Array.from({ length: cells }, (_, i) => order[i % order.length]) : []), [order, cells])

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
    // 앞 단계들을 뒤로 가기 기록에 깔아 둔다 — 뒤로 눌러도 하던 화면 안에서 움직이게
    const enter = (to: Step, from: Step = 'people') => {
      const path = window.location.pathname
      window.history.replaceState(window.history.state, '', path)
      for (const s of STEPS.slice(STEPS.indexOf(from), STEPS.indexOf(to) + 1)) window.history.pushState(window.history.state, '', `${path}#${s}`)
      setStep(to)
    }
    const restore = async (d: Draft, to: Step) => {
      const list: Shot[] = d.shots
      nextId.current = Math.max(0, ...d.shots.map((s) => s.id), ...d.items.map((i) => i.id)) + 1
      setLayout(d.layout); setShots(list); setOrder(d.order); setBgs(d.bgs); setItems(d.items); setImported(d.imported)
      setEach(d.each ?? new Set(d.bgs.slice(0, LAYOUT[d.layout === 'import' ? 'one' : d.layout].cells)).size > 1); setCell(d.cell ?? 0)
      setFrame(FRAMES.find((f) => f.id === d.frame) ?? FRAMES[0]); setTab(d.tab ?? 'frame')
      setTone(d.tone ?? 'none'); setEdge(d.edge ?? 'none'); setEdgeSize(d.edgeSize ?? 'm'); setZoom(d.zoom ?? 1); setRound(!!d.round); setShowDate(d.showDate ?? true); setPens(d.pens ?? []); setResult(d.result ?? null)
      ready.current = { shots: list.length > 0 || !!d.imported, picked: !!d.imported || d.order.length > 0 }
      enter(to, d.imported ? 'deco' : 'people')
      if (!d.imported && STEPS.indexOf(to) >= STEPS.indexOf('bg')) await cutAll(list, d.order)
      if (to === 'done') setStale(true) // 저장본의 글자도 새 언어로 다시 그린다
    }
    let resume = false
    try { resume = sessionStorage.getItem(RESUME) === '1'; sessionStorage.removeItem(RESUME) } catch { /* 없음 */ }
    if (resume) { void takeBooth<Draft>('resume').then((d) => { if (d) void restore(d, d.step ?? 'people') }); return }
    if (q.get('import') === '1') {
      void takeBooth<string>('import').then((img) => {
        if (!img) return
        setImported(img); setLayout('import'); setItems([]); ready.current = { shots: true, picked: true }
        enter('deco', 'deco')
      })
    } else if (q.get('emo') === '1') {
      void takeBooth<Draft>('draft').then(async (d) => {
        if (!d) { setMsg('emo'); window.history.replaceState(window.history.state, '', window.location.pathname); return }
        await restore({ ...d, tab: 'emo' }, 'deco')
      })
    } else if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 들어올 때 한 번만
  }, [])

  // ── 언어를 바꿔도 하던 데서 이어지게 — 이 기기 안에만 잠깐 두고, 새 화면이 열리면 꺼내고 지운다 ──
  const draft = (): Draft => ({ layout, shots: shots.map(({ id, src }) => ({ id, src })), order, bgs, frame: frame.id, items, imported, step, each, cell, tab, tone, edge, edgeSize, zoom, round, showDate, pens, result })
  const latest = useRef(draft)
  useEffect(() => { latest.current = draft })
  useEffect(() => onBeforeLocaleSwitch(async () => {
    const d = latest.current()
    if (d.step === 'home') return
    if (await putBooth('resume', d)) { try { sessionStorage.setItem(RESUME, '1') } catch { /* 없음 */ } }
  }), [])

  // ── 사진 넣기 ──
  const addPhotos = (srcs: string[], fresh = false) => {
    const add = srcs.map((src) => ({ id: nextId.current++, src }))
    const all = fresh ? add : [...shots, ...add]
    if (fresh) { cuts.current.clear(); setItems([]); setPens([]); setPast([]); setImported(undefined) }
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
    const todo = [...new Set(ids)].filter((id) => !cuts.current.has(id))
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
  const toBg = () => {
    if (order.length < cells) {
      trackEvent('booth_fill', { n: order.length, cells })
      // 같은 사진이 되풀이되니 배경이라도 칸마다 다르게
      if (new Set(bgs).size === 1) { setEach(true); setBgs(MIX) }
      setZoom(0.82) // 얼굴이 크게 나온 사진이 많다 → 배경이 보이게
    }
    go('bg'); void cutAll(shots, order)
  }
  const retryCut = () => { setMsg(null); setBgs((b) => b.map(() => 'sky')); setBgTab('plain'); void cutAll(shots, order) }

  // ── 바탕 다시 그리기 ──
  const drawing = useRef(0)
  const [stale, setStale] = useState(false)
  const hasImg = items.some((i) => i.kind === 'img')
  useEffect(() => {
    if (step !== 'bg' && step !== 'deco' && step !== 'done') return
    const my = ++drawing.current
    const picked = slots.map((id) => shots.find((s) => s.id === id)!).filter(Boolean)
    void renderBase({ layout, shots: picked, bgs, frame, date: today(), isEn, imported, aiSticker: hasImg, tone, edge, edgeSize, zoom, round, showDate })
      .then((c) => { if (my === drawing.current) setBase(c) }).catch(() => setMsg('draw'))
  }, [step, layout, slots, shots, bgs, frame, isEn, imported, hasImg, tone, edge, edgeSize, zoom, round, showDate])
  useEffect(() => {
    if (!stale || !base || cutting) return
    const c = document.createElement('canvas')
    let off = false
    void drawStrip(c, base, items, pens).then(() => { if (!off) setResult(c.toDataURL('image/jpeg', 0.93)) })
    return () => { off = true }
  }, [stale, base, cutting, items, pens])
  // 톤 고르기 견본 — 내 첫 사진으로
  const first = imported ?? shots.find((s) => s.id === order[0])?.src
  useEffect(() => {
    if (step !== 'deco' || !first) return
    let off = false
    void loadImg(first).then((im) => {
      const out: Record<string, string> = {}, side = Math.min(im.naturalWidth, im.naturalHeight)
      for (const x of TONES) {
        const c = document.createElement('canvas'); c.width = c.height = 132
        c.getContext('2d')!.drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) * 0.2, side, side, 0, 0, 132, 132)
        applyTone(c, x.id); out[x.id] = c.toDataURL('image/jpeg', 0.85)
      }
      if (!off) setToneThumbs(out)
    }).catch(() => { /* 견본만 빈다 */ })
    return () => { off = true }
  }, [step, first])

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
  const keep = () => setPast((p) => [...p.slice(-29), { items, pens }])
  const undo = () => { const last = past[past.length - 1]; if (!last) return; setItems(last.items); setPens(last.pens); setPast(past.slice(0, -1)); setSel(null) }
  const add = (k: Item['kind'], ref: string, more: Partial<Item> = {}) => {
    keep()
    const id = nextId.current++, [x, y] = SPOTS[items.length % SPOTS.length]
    setItems((l) => [...l, { id, kind: k, ref, x: k === 'text' ? Math.max(0.24, Math.min(0.76, x)) : x, y, s: k === 'text' ? 0.36 : k === 'img' ? 0.26 : 0.15, r: k === 'text' ? -5 : k === 'vec' ? -10 : 0, ...more }])
    setSel(id)
  }
  const editItem = (id: number, p: Partial<Item>) => setItems((l) => l.map((i) => (i.id === id ? { ...i, ...p } : i)))
  const leaveForEmo = async () => {
    trackEvent('booth_next', { to: 'emotion' })
    if (shots.length || imported) await putBooth('draft', draft())
    window.location.assign(`${prefix}/face-stickers/`)
  }
  const finish = async () => {
    if (!base) return
    setSel(null); setStale(false)
    const c = document.createElement('canvas')
    await drawStrip(c, base, items, pens)
    setResult(c.toDataURL('image/jpeg', 0.93))
    trackEvent('booth_done', { layout, frame: frame.id, items: items.length, tone, edge, pens: pens.length })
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
            <StepBar step={step} isEn={isEn} imported={!!imported} onGo={go} />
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
                <p className={`mt-3 text-[15px] font-bold break-keep ${cells > 1 ? '' : 'hidden'}`}>{t('사진이 한 장뿐이어도 만들 수 있어요.', 'One photo is enough to make a strip.')}</p>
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
            <StepBar step={step} isEn={isEn} imported={!!imported} onGo={go} />
            <p className="mt-1 text-[15px] text-muted">{cells > 1 ? (more > 0 && order.length ? t(`${more}장을 더 넣거나, 고른 사진으로 나머지 칸을 채워요.`, `Add ${more} more, or repeat what you picked to fill the strip.`) : t('누른 순서대로 칸에 들어가요.', 'They go in the order you tap.')) : t('제일 마음에 드는 한 장을 눌러요.', 'Tap your favorite.')}</p>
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
              {more > 0 && order.length > 0
                ? <Button size="lg" variant="secondary" className="flex-1 !px-3" disabled={busy} onClick={() => viaAlbum(false)}>{t('사진 더 넣기', 'Add photos')}</Button>
                : <Button size="lg" variant="secondary" className="flex-1 !px-3" onClick={() => go('people')}>{t('다시 찍기', 'Start over')}</Button>}
              <Button size="lg" className="flex-1 !px-3" disabled={!order.length || busy} onClick={toBg}>{!order.length ? t('사진을 골라 주세요', 'Pick a photo') : more > 0 ? t(`이 사진으로 ${cells}칸 채우기`, `Fill all ${cells}`) : t('배경 고르기', 'Choose background')}</Button>
            </div>
            <div className="mt-1 flex justify-center gap-6">
              {more > 0 && order.length > 0
                ? <Button variant="ghost" onClick={() => go('people')}>{t('다시 찍기', 'Start over')}</Button>
                : <Button variant="ghost" onClick={() => viaAlbum(false)}>{t('사진첩에서 더 넣기', 'Add from album')}</Button>}
              <Button variant="ghost" onClick={() => viaOneShot(false)}>{t('한 장 더 찍기', 'Take one more')}</Button>
            </div>
          </section>
        )}

        {/* ── 배경 · 꾸미기 (왼쪽 미리보기 공용) ── */}
        {(step === 'bg' || step === 'deco') && (
          <section className="rd-container max-w-[1040px] pb-16">
            <StepHead title={step === 'bg' ? t('배경', 'Background') : t('꾸미기', 'Decorate')} onBack={back} isEn={isEn} />
            <StepBar step={step} isEn={isEn} imported={!!imported} onGo={go} />
            <div className="mt-2 grid gap-5 md:grid-cols-2 [&>*]:min-w-0 md:gap-12">
              <div className="relative -mx-5 flex items-center justify-center bg-[#f7f4f6] p-4 md:mx-0 md:rounded-card md:p-8">
                <DecoCanvas base={base} items={items} pens={pens} sel={step === 'deco' ? sel : null} pen={step === 'deco' && tab === 'pen' ? pen : null} label={t('스티커 사진 미리보기', 'Photo strip preview')} className={canvasCls}
                  onSel={step === 'deco' ? setSel : undefined} onGrab={keep} onEdit={step === 'deco' ? editItem : undefined} onStroke={(s) => { keep(); setPens((l) => [...l, s]) }} />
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
                  <h2 className="mt-5 text-[16px] font-extrabold">{t('사람 크기', 'Your size')}</h2>
                  <div className="mt-2"><Seg label={t('사람 크기', 'Your size')} cols={3} value={zoom < 0.75 ? 's' : zoom < 0.95 ? 'm' : 'l'} onPick={(v) => setZoom({ s: 0.68, m: 0.82, l: 1 }[v])} items={[{ id: 's', label: t('작게', 'Small') }, { id: 'm', label: t('조금 작게', 'Medium') }, { id: 'l', label: t('꽉 차게', 'Full') }]} /></div>
                  <h2 className="mt-5 text-[16px] font-extrabold">{t('사람 테두리', 'Outline around you')}</h2>
                  <div role="group" aria-label={t('사람 테두리', 'Outline around you')} className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {EDGES.map((e) => (
                      <button key={e.id} type="button" aria-pressed={edge === e.id} disabled={!!cutting} onClick={() => setEdge(e.id)}
                        className={`min-h-11 whitespace-nowrap rounded-xl border px-1 text-[14px] font-bold ${edge === e.id ? 'border-ink bg-ink text-white' : 'border-[#cfc6cc] bg-white text-ink hover:bg-accent-soft'}`}>{t(e.ko, e.en)}</button>
                    ))}
                  </div>
                  <div className={`mt-2 ${edge === 'none' ? 'hidden' : ''}`}>
                    <Seg label={t('테두리 굵기', 'Outline size')} cols={3} value={edgeSize} onPick={setEdgeSize} items={[{ id: 's', label: t('얇게', 'Thin') }, { id: 'm', label: t('보통', 'Medium') }, { id: 'l', label: t('두껍게', 'Thick') }]} />
                  </div>
                  {note}
                  <Button size="lg" className="mt-5 w-full" disabled={!!cutting || !base} onClick={() => go('deco')}>{t('꾸미러 가기', 'Decorate it')}</Button>
                </div>
              ) : (
                <div>
                  <DecoPanel isEn={isEn} tab={tab} setTab={(x) => { setTab(x); if (x === 'pen') setSel(null) }} frame={frame} setFrame={setFrame} round={round} setRound={setRound} showDate={showDate} setShowDate={setShowDate}
                    tone={tone} setTone={setTone} toneThumbs={toneThumbs} sel={items.find((i) => i.id === sel)} add={add} edit={(p) => { if (sel !== null) { keep(); editItem(sel, p) } }} remove={() => { keep(); setItems((l) => l.filter((i) => i.id !== sel)); setSel(null) }}
                    pen={pen} setPen={setPen} pens={pens.length} clearPens={() => { keep(); setPens([]) }} canUndo={past.length > 0} undo={undo} emo={emo} onMakeEmo={() => void leaveForEmo()} />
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
            <StepBar step={step} isEn={isEn} imported={!!imported} onGo={go} />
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
                <button type="button" className={buttonClass('ghost', 'md', 'mt-3')} onClick={() => { setShots([]); setOrder([]); setItems([]); setPens([]); setPast([]); setTone('none'); setEdge('none'); setZoom(1); setEach(false); setBgs(['sky', 'sky', 'sky', 'sky']); setImported(undefined); setLayout('quad'); cuts.current.clear(); go('people') }}>{t('새로 찍기', 'Take new photos')}</button>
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
