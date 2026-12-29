// 나만의 헤어 컬러 찾기 — /hair-color/ · /en/hair-color/ (2026-11-11)
// ─────────────────────────────────────────────────────────────────
// 운영자 11/11: "머리 헤어 염색만 바꿔주는 나만의 헤어 컬러 찾기."
// 무료: MediaPipe 머리카락 영역만 16색으로 즉시 바꿔 보기(기기 안, 서버 0원). 퍼스널컬러 4계절로 거르기.
// AI(크레딧 1개): 같은 색을 진짜 염색처럼 — 밝은 색(탈색이 필요한 색)은 무료 미리보기가 어색해서 AI 를 권한다.
// 모자·두건이면(이마 위가 머리카락 아님) 보이는 머리만 바뀐다고 알린다(looksEngine crownHairFraction).
import { useCallback, useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { ToolsNav, ToolsFooter } from '../components/ToolsLayout'
import AiFinish from '../components/edit/AiFinish'
import ResultSaveEmail from '../components/makeup/ResultSaveEmail'
import { pickImage } from '../lib/nativePicker'
import { PhotoDrop } from '../components/ui/PhotoDrop'
import { MyPhotoSlot } from '../components/ui/MyPhotoSlot'
import { trackEvent } from '../lib/analytics'
import { savePendingSelfieFromSrc, takePendingSelfie, keepPendingSelfie, carriedPhoto, forgetMyPhoto, rememberMyPhoto } from '../lib/makeup/pendingSelfie'
import { initEngine, buildHairMask, recolorHair, fadeHair, type Engine, type HairMask } from '../lib/makeup/looksEngine'
import { HAIR_COLORS, SEASON_LABEL, hairById, promptHair, type Season } from '../lib/hair/colors'
import { trackCheckoutReturn } from '../lib/purchaseTracking'

// 헤어 전용 모델 JJ(11/11 — 9가지·럭키·페인팅과 다른 사람). 정면 사진으로 무료 미리보기
const DEMO = '/hair/model/front.webp'
const PENDING = 'hair:pending'

const KO = {
  kicker: 'HAIR COLOR · 헤어 컬러', title1: '나만의 헤어 컬러', title2: '염색 전에 먼저 보기',
  lead: '16가지 색, 내 사진에 먼저 대 보기.',
  strip: [['16가지 색', '무료'], ['계절 추천', '무료'], ['AI 염색', '크레딧 1']],
  step1: '색 고르기', step2: '내 사진으로 무료 미리보기',
  galleryTitle: (n: string) => `${n} · AI 염색 예시`, gallerySub: '색을 누르면 바뀌어요.', original: '원래 머리', angle: { front: '정면', three: '45도', profile: '옆모습' } as Record<'front' | 'three' | 'profile', string>, all: '전체', seasonQ: '내 계절을 모르면',
  seasonLink: '퍼스널컬러 무료 진단 →',
  demo: '위 AI 염색 예시(정면)예요. 내 사진으로 바꾸면 바로 대 볼 수 있어요.', camera: '셀카 찍기', gallery: '사진 고르기', change: '사진 바꾸기', backDemo: '예시 모델로 돌아가기',
  loading: '머리카락 찾는 중… (처음 한 번 10초 안팎)', noHair: '머리카락을 찾지 못했어요. 머리가 보이는 사진으로 바꿔 주세요.', hat: '모자·두건을 쓴 사진 같아요. 보이는 머리만 바뀌어요.', engineErr: '인식 도구를 불러오지 못했어요. 새로고침해 주세요.', badFile: '사진을 읽지 못했어요. 다른 사진으로 해 주세요.',
  strength: '진하기', compare: '누르고 있으면 원래 머리', bleach: '밝은 색이라 검은 머리는 실제로 탈색이 필요할 수 있어요. AI 염색으로 더 진짜처럼 볼 수 있어요.',
  save: '이 색으로 저장하기(무료)', saveTitle: '헤어 컬러',
  needOwn: '내 사진을 넣으면 AI 염색을 만들 수 있어요.',
  aiNote: '예시는 AI 생성 모델이에요. 무료 미리보기는 간단 합성이라 AI보다 덜 자연스러워요.',
  privacy: '머리카락 인식은 이 기기 안에서만 해요. 사진은 AI 염색을 만들 때만 보내고 저장하지 않아요.',
  tip: '팁: 머리 전체가 보이고 밝은 곳에서 찍은 사진일수록 정확해요.',
}
const EN: typeof KO = {
  kicker: 'HAIR COLOR', title1: 'Find Your Hair Color', title2: 'see it before you dye',
  lead: 'Try 16 colours on your own photo first.',
  strip: [['16 colours', 'Free'], ['By season', 'Free'], ['AI dye', '1 credit']],
  step1: 'Pick a colour', step2: 'Free instant preview on your photo',
  galleryTitle: (n: string) => `${n} · AI dye examples`, gallerySub: 'Tap a colour to switch.', original: 'Original', angle: { front: 'Front', three: '45°', profile: 'Profile' }, all: 'All', seasonQ: 'Don’t know your season?',
  seasonLink: 'Free personal colour test →',
  demo: 'This is the AI dye example (front) above. Add your photo to try it on yourself.', camera: 'Take a selfie', gallery: 'Choose a photo', change: 'Change photo', backDemo: 'Back to the sample model',
  loading: 'Finding your hair… (about 10s the first time)', noHair: 'We couldn’t find hair. Try a photo where your hair shows.', hat: 'Looks like a hat or scarf — only visible hair will change.', engineErr: 'The tool failed to load. Please refresh.', badFile: 'Couldn’t read that photo. Please try another.',
  strength: 'Strength', compare: 'Hold to see the original', bleach: 'This is a light shade — dark hair may need bleaching in real life. The AI dye shows it more realistically.',
  save: 'Save this colour (free)', saveTitle: 'Hair Color',
  needOwn: 'Add your own photo to make an AI dye.',
  aiNote: 'Examples use an AI-generated model. The free preview is a quick overlay, less natural than AI.',
  privacy: 'Hair detection runs on this device. Your photo is sent only to make an AI dye and is not stored.',
  tip: 'Tip: a bright photo that shows all of your hair works best.',
}

const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const im = new Image(); im.crossOrigin = 'anonymous'
  im.onload = () => res(im); im.onerror = () => rej(new Error('img')); im.src = src
})

export default function HairColor() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const T = isEn ? EN : KO
  const base = isEn ? '/en/hair-color/' : '/hair-color/'
  const [season, setSeason] = useState<Season | 'all'>('all')
  const [color, setColor] = useState('rose-brown')
  const [strength, setStrength] = useState(0.85)
  const [photo, setPhoto] = useState<string | null>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [mask, setMask] = useState<HairMask | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'nohair' | 'error'>('loading')
  const [err, setErr] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [peek, setPeek] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const engRef = useRef<Promise<Engine> | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const makeRef = useRef<HTMLDivElement>(null)

  useEffect(() => { const t = window.setTimeout(() => {
    const q = new URLSearchParams(window.location.search)
    if (q.get('paid') === '1') { trackCheckoutReturn(); setRefresh((n) => n + 1) }
    const qc = q.get('c'); if (qc && hairById(qc)) setColor(qc)
    const qs = q.get('season') as Season | null; if (qs && SEASON_LABEL[qs]) setSeason(qs)
    if (q.get('resume') === '1' || q.get('paid') === '1') {
      const ph = takePendingSelfie(); if (ph) { setPhoto(ph); keepPendingSelfie(ph) }
      try { const st = JSON.parse(sessionStorage.getItem(PENDING) || 'null') as { color: string; strength: number } | null; if (st && hairById(st.color)) { setColor(st.color); setStrength(st.strength) } } catch { /* noop */ }
      setTimeout(() => makeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400)
    }
  }, 0); return () => window.clearTimeout(t) }, [])

  // 예시 모델(내 사진 없음)일 땐 간단 합성 대신 위 AI 염색 정면 사진을 그대로 보여 준다(11/12 운영자).
  const [demoLoaded, setDemoLoaded] = useState<{ id: string; im: HTMLImageElement } | null>(null)
  const demoAi = demoLoaded?.id === color ? demoLoaded.im : null
  useEffect(() => {
    if (photo) return
    let off = false
    loadImg(`/hair/jj/${color}-front.webp?v=20261111b`).then((im) => { if (!off) setDemoLoaded({ id: color, im }) }).catch(() => { /* 합성으로 대체 */ })
    return () => { off = true }
  }, [photo, color])
  // AI 예시에도 진하기가 먹도록 그 사진의 머리카락 영역을 따로 찾는다(11/13 운영자: 진하기 조절 안 됨).
  const [demoMaskSt, setDemoMaskSt] = useState<{ id: string; m: HairMask } | null>(null)
  const demoMask = demoMaskSt?.id === color ? demoMaskSt.m : null
  useEffect(() => {
    if (photo || !demoAi) return
    let off = false
    ;(async () => {
      try {
        if (!engRef.current) engRef.current = initEngine()
        const eng = await engRef.current
        if (off) return
        const m = buildHairMask(eng, demoAi)
        if (!off && m) setDemoMaskSt({ id: color, m })
      } catch { /* 마스크 없으면 그대로 보여 준다 */ }
    })()
    return () => { off = true }
  }, [photo, demoAi, color])

  useEffect(() => {
    let off = false
    ;(async () => {
      try {
        const im = await loadImg(photo ?? DEMO)
        if (off) return
        setImg(im); setMask(null); setStatus('loading')
        if (!engRef.current) engRef.current = initEngine()
        const eng = await engRef.current
        if (off) return
        const m = buildHairMask(eng, im)
        setMask(m); setStatus(m && m.pct > 0.5 ? 'ready' : 'nohair')
      } catch { if (!off) setStatus('error') }
    })()
    return () => { off = true }
  }, [photo])

  useEffect(() => {
    const c = canvasRef.current; if (!c || !img) return
    if (!photo && demoAi && !peek) {
      if (demoMask) { fadeHair(c, demoAi, demoMask, strength); return }
      c.width = demoAi.naturalWidth; c.height = demoAi.naturalHeight
      c.getContext('2d')!.drawImage(demoAi, 0, 0)
      return
    }
    if (!mask || peek) {
      c.width = img.naturalWidth; c.height = img.naturalHeight
      c.getContext('2d')!.drawImage(img, 0, 0)
      return
    }
    recolorHair(c, img, mask, hairById(color)!.hex, strength)
  }, [img, mask, color, strength, peek, photo, demoAi, demoMask])

  // 같은 탭에서 이미 올린 사진이 있으면 이어 쓴다
  useEffect(() => { const t = window.setTimeout(() => { const ph = carriedPhoto(); if (ph) setPhoto((p) => p ?? ph) }, 0); return () => window.clearTimeout(t) }, [])

  const choosePhoto = async (mode: 'camera' | 'gallery') => { const f = await pickImage(mode); if (f) await takePhoto(f, mode) }
  const takePhoto = async (file: File, mode: 'camera' | 'gallery' | 'drop') => {
    const url = URL.createObjectURL(file)
    const ok = await savePendingSelfieFromSrc(url)
    const small = ok ? takePendingSelfie() : null
    URL.revokeObjectURL(url)
    if (!small) { setErr(T.badFile); return }
    keepPendingSelfie(small); rememberMyPhoto(small); setStatus('loading'); setPhoto(small); setErr(null); setSaved(null)
    trackEvent('makeup_photo', { mode, store: 'hair' })
  }
  const stash = useCallback(() => {
    if (photo) keepPendingSelfie(photo)
    try { sessionStorage.setItem(PENDING, JSON.stringify({ color, strength })) } catch { /* noop */ }
  }, [photo, color, strength])
  const choose = (id: string) => { setColor(id); setSaved(null); trackEvent('style_selected', { style: `hair:${id}` }) }
  const saveFree = () => {
    const c = canvasRef.current; if (!c) return
    try { setSaved(c.toDataURL('image/jpeg', 0.92)); trackEvent('hair_saved', { color }) } catch { setErr(T.badFile) }
  }

  const cur = hairById(color)!
  const demoShown = !photo && !!demoAi
  const canUse = status === 'ready' || demoShown
  const name = isEn ? cur.en : cur.ko
  // 카드 설명 — 어울리는 계절(기능 이름은 카드 배지 HAIR COLOR 가 맡는다)
  const cardDesc = (isEn ? 'Suits ' : '') + cur.seasons.map((s) => (isEn ? SEASON_LABEL[s].en : SEASON_LABEL[s].ko)).join(' · ') + (isEn ? '' : ' 추천')
  const list = HAIR_COLORS.filter((c) => season === 'all' || c.seasons.includes(season))
  const ptc = isEn ? '/en/tools/personal-color/' : '/tools/personal-color/'
  return (
    <div className="font-display bg-background-light min-h-screen text-navy">
      <ToolsNav />
      <PhotoDrop isEn={isEn} disabled={false} onFiles={([f]) => void takePhoto(f, 'drop')} />
      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <section className="pt-10 md:pt-14">
          <div className="grid gap-8 md:grid-cols-2 md:items-end">
            <div className="min-w-0">
              <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight md:text-6xl break-keep">{T.title1}<br /><span className="text-primary-dark">{T.title2}</span></h1>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600 md:text-lg break-keep">{T.lead}</p>
              <MyPhotoSlot className="mt-5" photo={photo} isEn={isEn} onPick={(m) => void choosePhoto(m)} onClear={() => { setStatus('loading'); setPhoto(null); forgetMyPhoto(); setSaved(null) }} clearLabel={isEn ? 'Use the sample' : '예시 모델로'}
                next={{ label: isEn ? 'See the colors on me' : '머리색 입혀 보기', href: '#make' }}>{err && <p role="alert" className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-[13px] font-bold">{err}</p>}</MyPhotoSlot>
            </div>
            <div className="min-w-0 md:w-full md:max-w-sm md:justify-self-end">
              <ul className="grid grid-cols-3 divide-x divide-slate-200 border border-slate-200 bg-white text-center">
                {T.strip.map(([n, p]) => <li key={n} className="px-2 py-3"><span className="block text-[11px] font-semibold text-slate-500">{n}</span><span className="block text-lg font-extrabold">{p}</span></li>)}
              </ul>
            </div>
          </div>

          <div ref={makeRef} id="make" className="mt-12 grid scroll-mt-20 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,400px)] md:items-start">
            {/* AI 염색 예시 — JJ 3각도(정면·45도·옆) × 16색, 실제 AI 생성 결과(11/11 운영자: "모델이 먼저 다 해 보기") */}
            <div className="order-1 min-w-0 md:col-start-1 md:row-start-1">
              <h2 className="text-xl font-extrabold md:text-3xl">{T.galleryTitle(name)}</h2>
              <p className="mt-1 text-[13px] text-slate-600 break-keep">{T.gallerySub}</p>
              <div className="mt-3 grid grid-cols-4 gap-1.5">
                <figure className="min-w-0"><img src="/hair/model/front.webp" alt={isEn ? 'Original hair, AI-generated model' : '원래 머리, AI 생성 모델'} className="aspect-[2/3] w-full object-cover" /><figcaption className="mt-1 text-center text-[11px] font-bold text-slate-500">{T.original}</figcaption></figure>
                {(['front', 'three', 'profile'] as const).map((a) => (
                  <figure key={a} className="min-w-0"><img src={`/hair/jj/${color}-${a}.webp?v=20261111b`} alt={isEn ? `${name} AI hair dye, ${T.angle[a]}, AI-generated model` : `${name} AI 염색, ${T.angle[a]}, AI 생성 모델`} className="aspect-[2/3] w-full object-cover" /><figcaption className="mt-1 text-center text-[11px] font-bold">{T.angle[a]}</figcaption></figure>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">{T.aiNote}</p>
            </div>
            <div className="order-3 min-w-0 md:col-start-1 md:row-start-2">
              <h2 className="text-lg font-extrabold md:text-2xl">{T.step2}</h2>
              <div className="relative mx-auto mt-4 max-w-md overflow-hidden bg-slate-200">
                <canvas ref={canvasRef} className="block h-auto w-full select-none" />
                {status === 'loading' && !demoShown && <p className="absolute inset-x-0 bottom-0 bg-navy/80 py-2 text-center text-sm font-bold text-white">{T.loading}</p>}
                {status === 'nohair' && !demoShown && <p className="absolute inset-x-0 bottom-0 bg-primary py-2 text-center text-sm font-bold text-ink">{T.noHair}</p>}
                {status === 'error' && !demoShown && <p className="absolute inset-x-0 bottom-0 bg-primary py-2 text-center text-sm font-bold text-ink">{T.engineErr}</p>}
                {status === 'ready' && mask?.hat && <p className="absolute inset-x-0 top-0 bg-primary/90 py-1.5 text-center text-[12px] font-bold text-navy">{T.hat}</p>}
              </div>
              {canUse && (
                <button type="button" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} onContextMenu={(e) => e.preventDefault()}
                  className="mx-auto mt-2 block w-full max-w-md select-none border border-slate-300 bg-white py-2 text-[13px] font-bold touch-none">{T.compare}</button>
              )}
              {!photo && <p className="mx-auto mt-2 max-w-md text-center text-[12px] font-semibold text-slate-600">{T.demo}</p>}
              {!photo && <button type="button" onClick={() => void choosePhoto('gallery')} className="mx-auto mt-2 block w-full max-w-md bg-navy py-3 text-sm font-bold text-white">{isEn ? 'Try it on my photo' : '내 사진으로 해 보기'}</button>}
              <p className="mx-auto mt-2 max-w-md text-center text-[11px] text-slate-500">{T.tip}</p>
              {err && <p className="mx-auto mt-2 max-w-md bg-primary/20 px-3 py-2 text-[13px] font-bold">{err}</p>}
            </div>

            {/* 오른쪽 기둥 — 모바일은 contents 로 풀려 예시→색→미리보기→AI 순서, PC 는 색·AI 를 한 기둥에(빈칸 방지 11/13) */}
            <div className="contents md:col-start-2 md:row-span-2 md:row-start-1 md:block md:space-y-6">
            <div className="order-2 min-w-0">
              <div className="border border-slate-200 bg-white p-4">
                <p className="text-base font-extrabold">{T.step1}</p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[12px] font-bold">
                  {(['all', 'spring', 'summer', 'autumn', 'winter'] as const).map((s) => (
                    <button key={s} type="button" aria-pressed={season === s} onClick={() => setSeason(s)} className={`border px-2.5 py-1.5 ${season === s ? 'border-navy bg-navy text-white' : 'border-slate-300'}`}>{s === 'all' ? T.all : isEn ? SEASON_LABEL[s].en : SEASON_LABEL[s].ko}</button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-slate-500">{T.seasonQ} <a href={ptc} className="font-bold text-primary-dark underline underline-offset-2">{T.seasonLink}</a></p>
                <div className="mt-3 grid grid-cols-4 gap-2" role="radiogroup" aria-label={T.step1}>
                  {list.map((c) => (
                    <button key={c.id} type="button" role="radio" aria-checked={c.id === color} onClick={() => choose(c.id)} className="flex flex-col items-center gap-1 text-center">
                      <span className={`block h-11 w-11 rounded-full border-2 ${c.id === color ? 'border-navy ring-2 ring-primary ring-offset-2' : 'border-white ring-1 ring-slate-300'}`} style={{ background: `radial-gradient(circle at 35% 30%, #ffffff55, transparent 45%), ${c.hex}` }} />
                      <span className={`text-[11px] font-bold leading-tight break-keep ${c.id === color ? 'text-primary-dark' : ''}`}>{isEn ? c.en : c.ko}</span>
                    </button>
                  ))}
                </div>
                <label className="mt-4 block text-[13px] font-bold">{T.strength} <span className="tabular-nums text-slate-500">{Math.round(strength * 100)}%</span>
                  <input type="range" min={0.3} max={1} step={0.02} value={strength} onChange={(e) => { setStrength(+e.target.value); setSaved(null) }} className="w-full accent-[#d6247f]" /></label>
                {cur.bleach && <p className="mt-2 bg-cream px-3 py-2 text-[12px] font-semibold text-slate-700 break-keep">{T.bleach}</p>}
                {canUse && (
                  <div className="mt-4">
                    {saved
                      ? <div className="bg-navy p-3"><ResultSaveEmail image={saved} name={name} desc={cardDesc} fileName={`kissinskin-hair-${color}.jpg`} tag="hair:free" isEn={isEn} gallery={photo ? { source: 'hair', lookId: color } : undefined} galleryNeedsOwnPhoto={!photo} /></div>
                      : <button type="button" onClick={saveFree} className="w-full bg-primary py-3 text-sm font-extrabold text-ink">{T.save}</button>}
                  </div>
                )}
              </div>
            </div>
            <div className="order-4 min-w-0 space-y-4">
              <AiFinish isEn={isEn} base={base} pool="hair" ready={!!photo && !!img}
                blockedHint={!photo ? T.needOwn : undefined}
                build={() => (img ? { source: img, prompt: promptHair(cur), styleId: cur.id } : null)}
                before={photo} name={name} desc={cardDesc} onStash={stash} resetKey={`${photo?.length}:${color}`} refreshKey={refresh} galleryLook={color} />
              <p className="text-xs text-slate-500 break-keep">{T.privacy}</p>
            </div>
            </div>
          </div>
        </section>
      </main>
      <ToolsFooter />
    </div>
  )
}
