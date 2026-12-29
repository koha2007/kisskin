// 내 얼굴 메이크업 찾기 — /makeup-finder/ · /en/makeup-finder/ (2026-12-25)
// 흐름: 셀카(기기 안에서만 잼) → 색 천 대 보기 3~4번 → 어디 갈 때 → 무료 결과(룩 1개) → 리포트 $4.99(상품 등록 뒤에만 보임)
// 얼굴형·퍼스널 컬러 도구(/tools/…)는 그대로 두고 여기서는 둘을 이어 "룩 하나"까지 정해 준다.
// SSR: 첫 렌더는 항상 시작 화면(저장된 결과·로그인은 effect 에서만 읽는다).
// GA4: finder_start{via} · finder_drape{round,side} · finder_occasion · finder_result{shape,season,occasion,look} · finder_retest{same} · finder_report_view/buy
import { MyPhotoSlot } from '../components/ui/MyPhotoSlot'
import { useEffect, useRef, useState } from 'react'
import { ToolsFooter, ToolsNav } from '../components/ToolsLayout'
import { Button, buttonClass } from '../components/ui'
import DrapeCard from '../components/finder/DrapeCard'
import FinderReport from '../components/finder/FinderReport'
import { PACKS, usd } from '../config/pricing'
import { useI18n } from '../i18n/I18nContext'
import { trackEvent } from '../lib/analytics'
import { writeDnaField } from '../lib/beauty-dna/types'
import { FACE_SHAPE_ORDER, FACE_SHAPE_TYPES, type FaceShapeCode } from '../lib/face-shape/types'
import { scanPhoto, toPhoto, type FaceScan } from '../lib/finder/engine'
import { matchLooks, nextRound, OCCASIONS, readFinder, ROUNDS, saveFinder, SEASON_TIP, seasonOf, SHAPE_TIP, type FinderResult, type Occasion, type Side } from '../lib/finder/match'
import { resultCardUrl } from '../lib/makeup/composite'
import { LOOK_HERO } from '../lib/makeup/lookImages'
import { keepLocale, lookLabel } from '../lib/makeup/lookLink'
import { dataUrlToFile, saveFailText, saveOneImage } from '../lib/makeup/collectionSave'
import { loadFive, saveFive } from '../lib/makeup/fiveStore'
import { startPackCheckout } from '../lib/makeup/packCheckout'
import { savePendingSelfieFromSrc } from '../lib/makeup/pendingSelfie'
import { pickImage } from '../lib/nativePicker'
import { PhotoDrop } from '../components/ui/PhotoDrop'
import { PC_QUESTIONS } from '../lib/personal-color/questions'
import { PERSONAL_COLOR_TYPES } from '../lib/personal-color/types'
import { trackCheckoutReturn } from '../lib/purchaseTracking'
import { smImg } from '../lib/smImage'
import { supabase } from '../lib/supabase'

type Step = 'start' | 'shape' | 'drape' | 'ask' | 'occasion' | 'result' | 'report'
const ASK = [1, 3, 6].map((id) => PC_QUESTIONS.find((q) => q.id === id)!)
const RESUME_MS = 60 * 60 * 1000

const ERR: Record<string, [string, string]> = {
  'no-face': ['얼굴을 찾지 못했어요. 더 밝은 정면 사진으로 해 주세요.', 'We couldn’t find a face. Try a brighter, front-facing photo.'],
  'many-faces': ['얼굴이 둘 이상 있어요. 혼자 나온 사진으로 해 주세요.', 'There’s more than one face. Use a photo with just you.'],
  tilted: ['고개가 돌아가 있어요. 카메라를 정면으로 보고 다시 찍어 주세요.', 'Your head is turned. Face the camera straight on and try again.'],
  'load-failed': ['측정 도구를 불러오지 못했어요. 인터넷 연결을 확인하거나, 사진 없이 해 보세요.', 'The measuring tool didn’t load. Check your connection, or continue without a photo.'],
  'bad-file': ['이 사진은 열 수 없어요. JPG나 PNG 사진으로 해 주세요.', 'That file couldn’t be opened. Try a JPG or PNG photo.'],
}

async function reportStatus(): Promise<{ available: boolean; owned: boolean } | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    const r = await fetch('/api/face-report', { headers: session ? { Authorization: `Bearer ${session.access_token}` } : {}, cache: 'no-store' })
    return r.ok ? ((await r.json()) as { available: boolean; owned: boolean }) : null
  } catch { return null }
}

export default function MakeupFinder() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const t = (ko: string, en: string) => (isEn ? en : ko)
  const base = isEn ? '/en/makeup-finder/' : '/makeup-finder/'
  const prefix = isEn ? '/en' : ''

  const [step, setStep] = useState<Step>('start')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [scan, setScan] = useState<FaceScan | null>(null)
  const [photo, setPhoto] = useState<string | null>(null)
  const [seen, setSeen] = useState<string | null>(null) // 재는 동안 '올린 사진' 칸에 보여 줄 사진
  const [shape, setShape] = useState<FaceShapeCode | null>(null)
  const [answers, setAnswers] = useState<(Side | null)[]>([])
  const [result, setResult] = useState<FinderResult | null>(null)
  const [last, setLast] = useState<FinderResult | null>(null)
  const [report, setReport] = useState<{ available: boolean; owned: boolean } | null>(null)
  const [paying, setPaying] = useState<'idle' | 'opening' | 'waiting' | 'late' | 'error' | 'external'>('idle')
  const [autoStart, setAutoStart] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const stepRef = useRef<Step>('start')

  const go = (s: Step) => { setStep(s); setErr(null) }
  // 단계가 바뀌면 화면 위로 — 시작 화면(첫 진입)에서는 움직이지 않는다
  useEffect(() => {
    if (stepRef.current !== step) { stepRef.current = step; topRef.current?.scrollIntoView({ block: 'start' }) }
  }, [step])

  // 저장된 결과 · 로그인/결제 복귀
  useEffect(() => {
    const saved = readFinder()
    const q = new URLSearchParams(window.location.search)
    const paid = q.get('paid') === '1', resume = q.get('resume') === '1'
    void trackCheckoutReturn()
    let off = false
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 저장된 결과는 기기에서만 읽을 수 있다
    if (saved) setLast(saved)
    void reportStatus().then((s) => { if (!off && s) setReport((cur) => (cur?.owned ? cur : s)) })
    if (saved && (paid || resume)) {
      setResult(saved); setStep('result')
      void loadFive('report').then((r) => { if (!off && r) { setPhoto(r.selfie); if (paid && r.armedAt && Date.now() - r.armedAt < RESUME_MS) setAutoStart(true) } })
      if (paid) setPaying('waiting')
    }
    return () => { off = true }
  }, [])

  // 결제 확인 — 웹훅이 몇 초 늦을 수 있어 장부에 찍힐 때까지 기다린다. 앱·다른 창 결제는 돌아올 때 확인.
  useEffect(() => {
    if (paying !== 'waiting' && paying !== 'external') return
    let n = 0
    const tick = async () => {
      const s = await reportStatus()
      if (s?.owned) { setReport(s); setPaying('idle'); setStep('report'); return }
      if (++n >= 30 && paying === 'waiting') setPaying('late')
    }
    void tick()
    const id = setInterval(() => void tick(), 3000)
    return () => clearInterval(id)
  }, [paying])

  const start = (mode: 'camera' | 'gallery', then: 'drape' | 'report' = 'drape') => {
    const p = pickImage(mode) // 클릭 안에서 바로 불러야 선택창이 열린다
    trackEvent('finder_start', { via: mode })
    void p.then((file) => { if (file) void take(file, then) })
  }
  const take = async (file: File, then: 'drape' | 'report') => {
      setBusy(true); setErr(null); setSeen(URL.createObjectURL(file))
      try {
        const ph = await toPhoto(file)
        const labels = { length: t('세로', 'length'), forehead: t('이마', 'forehead'), cheek: t('광대', 'cheekbones'), jaw: t('턱', 'jaw') }
        const r = await scanPhoto(ph, labels)
        if (typeof r === 'string') { trackEvent('finder_error', { reason: r }); setErr(ERR[r][isEn ? 1 : 0]); return }
        setPhoto(r.photo)
        if (then === 'report') { await saveFive('report', { selfie: r.photo, ids: matchLooks(result!.occasion, result!.season), items: {} }); return }
        setScan(r); setShape(r.scan.mix[0].code); setAnswers([]); go('drape')
      } catch { setErr(ERR['bad-file'][isEn ? 1 : 0]) } finally { setBusy(false) }
  }
  useEffect(() => () => { if (seen) URL.revokeObjectURL(seen) }, [seen])

  const round = nextRound(answers)
  const answer = (side: Side | null) => {
    const next = [...answers, side]
    trackEvent('finder_drape', { round: round ?? 'ask', side: side ?? 'unsure' })
    setAnswers(next)
    if (scan ? nextRound(next) === null : next.length === ASK.length) go('occasion')
  }

  const finish = (occasion: Occasion) => {
    const season = seasonOf(answers)
    const r: FinderResult = { shape: shape!, mix: scan?.scan.mix, season, occasion, at: Date.now() }
    if (last) trackEvent('finder_retest', { same_shape: last.shape === r.shape, same_season: last.season === r.season })
    trackEvent('finder_result', { shape: r.shape, season, occasion, look: matchLooks(occasion, season)[0], via: scan ? 'selfie' : 'questions' })
    saveFinder(r); setLast(r); setResult(r)
    writeDnaField('faceShape', r.shape); writeDnaField('personalColor', season)
    go('result')
  }

  const makeLook = async (id: string) => {
    keepLocale(isEn)
    trackEvent('select_promotion', { promotion_id: `finder_look_${id}`, creative_slot: 'finder_result' })
    if (photo) await savePendingSelfieFromSrc(photo)
    // 회원은 크레딧이 나가므로 룩 선택 화면에서 한 번 더 확인하고, 비회원은 미리보기 1장을 바로 만든다
    const { data } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }))
    window.location.href = `/analysis/?${data.session ? 'pick' : 'style'}=${id}`
  }

  const buy = async () => {
    if (!result) return
    if (!photo) { setErr(t('리포트에 쓸 셀카를 먼저 넣어 주세요.', 'Add the selfie for your report first.')); return }
    setPaying('opening')
    trackEvent('paywall_cta', { plan: 'report', from: 'finder' })
    const ids = matchLooks(result.occasion, result.season)
    const cur = await loadFive('report')
    await saveFive('report', { selfie: photo, ids, items: cur && cur.selfie === photo && cur.ids.join() === ids.join() ? cur.items : {}, armedAt: Date.now() })
    window.history.replaceState(window.history.state, '', `${base}?resume=1`)
    const out = await startPackCheckout({ id: 'report', credits: PACKS.report.credits, value: PACKS.report.usd }, base)
    if (out === 'error') setPaying('error')
    if (out === 'external') setPaying('external')
  }

  const looks = result ? matchLooks(result.occasion, result.season) : []
  const title = result ? t(`${FACE_SHAPE_TYPES[result.shape].koName}에 가까운 얼굴, ${PERSONAL_COLOR_TYPES[result.season].koName}`, `Closest to ${FACE_SHAPE_TYPES[result.shape].enName.toLowerCase()}, ${PERSONAL_COLOR_TYPES[result.season].enName}`) : ''
  const saveCard = async () => {
    if (!result) return
    trackEvent('finder_save', { look: looks[0] })
    try {
      const ok = await saveOneImage(dataUrlToFile(await resultCardUrl({ kind: 'finder', afterSrc: LOOK_HERO[looks[0]].after, styleName: lookLabel(looks[0], isEn), styleDesc: `${title}. ${isEn ? SHAPE_TIP[result.shape].en : SHAPE_TIP[result.shape].ko}`, maxLines: 4, isEn, aiLabel: t('AI 모델', 'AI-generated model') }), 'kissinskin-my-makeup.jpg'))
      if (!ok) setToast(saveFailText(isEn))
    } catch { setToast(t('저장하지 못했어요. 다시 눌러 주세요.', 'Couldn’t save. Please try again.')) }
  }
  const share = async () => {
    trackEvent('finder_share', { look: looks[0] })
    const url = `https://kissinskin.net${base}`
    const text = `${title} · ${lookLabel(looks[0], isEn)}`
    if (navigator.share) { try { await navigator.share({ title: 'kissinskin', text, url }) } catch { /* 닫음 */ } return }
    try { await navigator.clipboard.writeText(`${text} ${url}`); setToast(t('링크를 복사했어요.', 'Link copied.')) } catch { setToast(url) }
  }

  const count = (n: number) => <p className="text-sm font-semibold text-accent-ink">{n} / 4</p>
  const h = 'mt-2 text-[26px] font-bold leading-tight tracking-[-0.03em] text-ink break-keep md:text-[38px]'
  const link = 'min-h-11 px-3 text-[15px] font-semibold text-muted underline underline-offset-4 hover:text-ink'
  const wrap = 'mx-auto w-full max-w-[720px] px-5 py-8 md:py-14'
  const errorBox = err && <p role="alert" className="mt-4 rounded-card bg-accent-soft p-3 text-center text-[15px] font-semibold text-ink break-keep">{err}</p>

  return (
    <div className="palette-brand min-h-screen bg-white font-display text-ink">
      <ToolsNav />
      <PhotoDrop isEn={isEn} disabled={busy || !(step === 'start' || (step === 'result' && !photo))} onFiles={([f]) => { trackEvent('finder_start', { via: 'drop' }); void take(f, step === 'result' ? 'report' : 'drape') }} />
      <main>
        <div ref={topRef} className="scroll-mt-16" />

        {/* ── 시작 ── */}
        <section className={step === 'start' ? '' : 'hidden'}>
          <div className="rd-container grid items-center gap-6 pb-10 pt-5 md:grid-cols-2 md:gap-14 md:py-16">
            <div className="md:order-2">
              <img src="/finder/hero.webp?v=20261225" alt={t('얼굴 아래에 따뜻한 코랄 천과 차가운 핑크 천을 나란히 댄 AI 생성 모델', 'AI-generated model with a warm coral cloth and a cool pink cloth held under the face')} width={800} height={1000} className="aspect-[5/4] w-full rounded-card object-cover object-[50%_65%] md:aspect-[4/5]" fetchPriority="high" />
            </div>
            <div>
              <h1 className="rd-display text-balance text-ink">{isEn ? 'Find the makeup that fits your face' : <>내 얼굴에 맞는<br />메이크업 찾기</>}</h1>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted md:mt-5 md:text-lg break-keep">{t('셀카로 얼굴형을 재고 색을 대 보면, 나에게 맞는 룩 하나를 골라 드려요. 무료예요.', 'Measure your face shape from a selfie, compare two colors at a time, and get one matching look. Free.')}</p>
              <MyPhotoSlot className="mt-6 max-w-lg" photo={seen} isEn={isEn} busy={busy} onPick={(m) => start(m)} filled={t('이 사진으로 얼굴형을 재요.', 'We measure your face shape from this photo.')} note={t('셀카를 올리면 얼굴형부터 바로 재요.', 'Add a selfie and we’ll measure your face shape right away.')}>
                {busy && <p role="status" className="mt-3 rounded-xl bg-accent-soft px-3 py-2.5 text-[14px] font-bold">{t('얼굴을 재고 있어요. 몇 초면 끝나요.', 'Measuring your face. Just a few seconds.')}</p>}
                {errorBox}
              </MyPhotoSlot>
              <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted break-keep">{t('얼굴을 재는 동안 셀카는 이 기기를 떠나지 않아요. 밝은 곳에서 정면으로 찍은 사진이 좋아요.', 'Your selfie stays on this device while we measure. A front-facing photo in daylight works best.')}</p>
              <div className="mt-2 -ml-3 flex flex-wrap">
                <button type="button" className={link} onClick={() => { trackEvent('finder_start', { via: 'questions' }); setScan(null); setPhoto(null); setSeen(null); setErr(null); setAnswers([]); go('shape') }}>{t('사진 없이 하기', 'Continue without a photo')}</button>
                <button type="button" className={`${link} ${last ? '' : 'hidden'}`} onClick={() => { setResult(last); go('result') }}>{t('지난 결과 보기', 'See my last result')}</button>
              </div>
            </div>
          </div>
        </section>

        {/* ── 사진 없이: 얼굴형 고르기 ── */}
        {step === 'shape' && (
          <section className={wrap}>
            <h2 className={h}>{t('내 얼굴과 가장 비슷한 모양은?', 'Which shape is closest to yours?')}</h2>
            <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
              {FACE_SHAPE_ORDER.map((c) => (
                <li key={c}>
                  <button type="button" onClick={() => { setShape(c); go('ask') }} className="block w-full overflow-hidden rounded-card border border-line text-left hover:border-ink">
                    <img {...smImg(`/mood/fs-${c}-ill-f.webp`)} alt="" loading="lazy" className="aspect-square w-full object-cover object-top" />
                    <span className="flex min-h-12 items-center justify-center text-[15px] font-bold">{isEn ? FACE_SHAPE_TYPES[c].enName : FACE_SHAPE_TYPES[c].koName}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── 색 천 대 보기 ── */}
        {step === 'drape' && scan && round && (
          <section className={wrap}>
            {count(Math.min(3, answers.length + 1))}
            <h2 className={h}>{round.startsWith('ld') ? t('어느 쪽에서 얼굴이 더 또렷해 보여요?', 'Which side makes your face look clearer?') : t('어느 쪽에서 얼굴이 더 맑아 보여요?', 'Which side makes your skin look fresher?')}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted break-keep">{t('천 색 말고 얼굴을 보고 골라 주세요.', 'Look at the face, not the cloth.')}</p>
            <div className="mt-5 grid grid-cols-2 gap-2.5 md:gap-4">
              {ROUNDS[round].map((d) => <DrapeCard key={d.hex} crop={scan.crop} hex={d.hex} label={isEn ? d.name.en : d.name.ko} alt={t(`${d.name.ko} 천을 댄 내 얼굴`, `Your face with a ${d.name.en.toLowerCase()} cloth`)} onPick={() => answer(d.side)} />)}
            </div>
            <div className="mt-3 flex justify-center">
              {answers.length > 0 && <button type="button" className={link} onClick={() => setAnswers(answers.slice(0, -1))}>{t('이전', 'Back')}</button>}
              <button type="button" className={link} onClick={() => answer(null)}>{t('잘 모르겠어요', 'I can’t tell')}</button>
            </div>
          </section>
        )}

        {/* ── 사진 없이: 색 질문 3개 ── */}
        {step === 'ask' && ASK[answers.length] && (
          <section className={wrap}>
            {count(answers.length + 1)}
            <h2 className={h}>{isEn ? ASK[answers.length].questionEn : ASK[answers.length].question}</h2>
            <div className="mt-6 space-y-2.5">
              {ASK[answers.length].options.map((o) => (
                <button key={o.value} type="button" onClick={() => answer(o.value)} className="flex min-h-14 w-full items-center rounded-card border border-line px-5 py-3 text-left text-base font-semibold hover:border-ink hover:bg-accent-soft">{isEn ? o.textEn : o.text}</button>
              ))}
            </div>
            {answers.length > 0 && <button type="button" className={`${link} mt-3`} onClick={() => setAnswers(answers.slice(0, -1))}>{t('이전', 'Back')}</button>}
          </section>
        )}

        {/* ── 어디 갈 때 ── */}
        {step === 'occasion' && (
          <section className={wrap}>
            {count(4)}
            <h2 className={h}>{t('어디에 갈 때 할 화장이에요?', 'Where are you wearing it?')}</h2>
            <div className="mt-6 space-y-2.5">
              {OCCASIONS.map((o) => (
                <button key={o.id} type="button" onClick={() => { trackEvent('finder_occasion', { occasion: o.id }); finish(o.id) }} className="flex min-h-16 w-full items-center justify-between gap-3 rounded-card border border-line px-5 py-3 text-left hover:border-ink hover:bg-accent-soft">
                  <span className="text-[17px] font-bold">{isEn ? o.name.en : o.name.ko}</span>
                  <span className="text-right text-sm text-muted break-keep">{isEn ? o.desc.en : o.desc.ko}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ── 무료 결과 ── */}
        {step === 'result' && result && (
          <section className="mx-auto w-full max-w-[960px] px-5 py-8 md:py-14">
            <div className="grid gap-6 md:grid-cols-[400px_minmax(0,1fr)] md:gap-12">
              <figure>
                <img src={LOOK_HERO[looks[0]].after} alt={t(`${lookLabel(looks[0], isEn)} 룩을 입힌 AI 생성 모델`, `AI-generated model with the ${lookLabel(looks[0], isEn)} look`)} className="aspect-[4/5] w-full rounded-card object-cover object-[50%_25%]" />
                <figcaption className="mt-2 text-[13px] text-muted">{t('사진 속 인물은 AI로 만든 모델이에요.', 'The person pictured is AI-generated.')}</figcaption>
              </figure>
              <div>
                <p className="text-[17px] font-semibold text-muted break-keep">{title}</p>
                <h2 className="mt-1.5 text-[32px] font-bold leading-tight tracking-[-0.03em] break-keep md:text-[44px]">{t(`추천 룩은 ${lookLabel(looks[0], isEn)}`, `Your look: ${lookLabel(looks[0], isEn)}`)}</h2>
                <p className="mt-4 text-base leading-relaxed break-keep">{isEn ? SHAPE_TIP[result.shape].en : SHAPE_TIP[result.shape].ko}</p>
                <p className="mt-2 text-base leading-relaxed break-keep">{isEn ? SEASON_TIP[result.season].en : SEASON_TIP[result.season].ko}</p>
                {result.mix && result.mix.length > 1 && (
                  <p className="mt-3 text-sm text-muted break-keep">{t('얼굴형 측정 ', 'Face shape reading: ')}{result.mix.filter((m) => m.pct >= 10).slice(0, 3).map((m) => `${isEn ? FACE_SHAPE_TYPES[m.code].enName : FACE_SHAPE_TYPES[m.code].koName} ${m.pct}%`).join(' · ')}</p>
                )}
                <Button size="lg" onClick={() => void makeLook(looks[0])} className="mt-6 w-full">{t('이 룩, 내 얼굴로 보기', 'See this look on my face')}</Button>
                <p className="mt-2 text-center text-[13px] leading-relaxed text-muted break-keep">{t('이때는 셀카를 AI 서버로 보내요. 가입 전 미리보기 1장 무료, 회원은 크레딧 1개.', 'This sends your selfie to our AI server. 1 free preview without an account; members use 1 credit.')}</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Button variant="secondary" onClick={() => void saveCard()}>{t('결과 저장', 'Save result')}</Button>
                  <Button variant="secondary" onClick={() => void share()}>{t('친구에게 보내기', 'Share')}</Button>
                </div>
                {toast && <p role="status" className="mt-2 text-center text-sm font-semibold break-all">{toast}</p>}
              </div>
            </div>

            {/* 리포트 */}
            {report?.owned ? (
              <div className="mt-10 rounded-card bg-accent-soft p-5 text-center md:p-8">
                <p className="text-lg font-bold">{t('내 리포트가 준비돼 있어요', 'Your report is ready')}</p>
                <Button size="lg" onClick={() => go('report')} className="mt-4 w-full md:w-auto">{t('리포트 보기', 'Open my report')}</Button>
              </div>
            ) : report?.available ? (
              <section className="app-hide mt-12 rounded-card bg-accent-soft p-5 md:p-10" aria-labelledby="finder-report">
                <h2 id="finder-report" className="text-[24px] font-bold leading-tight tracking-[-0.03em] break-keep md:text-[32px]">{t('어디에, 무슨 색을 바를지까지', 'Where to put it, and in which color')}</h2>
                <ul className="mt-5 divide-y divide-line border-y border-line">
                  {[
                    [t('3장', '3 looks'), t('내 얼굴로 만든 룩. 추천 순서대로 한 장씩', 'made on your own face, in order of fit')],
                    [t('3곳', '3 places'), t('눈, 볼, 입술에 바르는 위치와 방법', 'where and how to apply eyes, cheeks and lips')],
                    [t('10색', '10 colors'), t('고를 색과 피할 색', 'to pick, plus the ones to skip')],
                    [t('제품', 'Products'), t('눈, 볼, 입술마다 어울리는 제품 찾기 링크', 'a search link for each of eyes, cheeks and lips')],
                  ].map(([a, b]) => <li key={a} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 py-3.5 text-[15px] leading-snug md:grid-cols-[110px_minmax(0,1fr)] md:text-base"><b>{a}</b><span className="break-keep">{b}</span></li>)}
                </ul>
                {!photo && (
                  <div className="mt-5 flex gap-2">
                    <Button variant="secondary" disabled={busy} onClick={() => start('gallery', 'report')} className="flex-1">{busy ? t('확인 중…', 'Checking…') : t('셀카 넣기', 'Add a selfie')}</Button>
                    <Button variant="secondary" disabled={busy} onClick={() => start('camera', 'report')}>{t('촬영', 'Camera')}</Button>
                  </div>
                )}
                {errorBox}
                <Button size="lg" disabled={paying === 'opening' || paying === 'waiting'} onClick={() => void buy()} className="mt-5 w-full">
                  {paying === 'waiting' ? t('결제 확인 중…', 'Confirming payment…') : paying === 'opening' ? t('결제창 여는 중…', 'Opening checkout…') : t(`내 리포트 받기 · ${usd(PACKS.report.usd)}`, `Get my report · ${usd(PACKS.report.usd)}`)}
                </Button>
                <p className="mt-2.5 text-center text-[13px] leading-relaxed text-muted break-keep">{t('한 번 결제, 구독 아니에요. 룩을 만들다 실패하면 그 장은 차감되지 않아요.', 'One-time payment, no subscription. A look that fails to generate isn’t charged.')}</p>
                {paying === 'error' && <p role="alert" className="mt-2 text-center text-sm font-semibold">{t('결제창을 열지 못했어요. 다시 눌러 주세요.', 'Couldn’t open checkout. Please try again.')}</p>}
                {paying === 'late' && <p role="alert" className="mt-2 text-center text-sm font-semibold break-keep">{t('결제 반영이 늦어지고 있어요. 1분 뒤 새로고침해 주세요. 계속 안 되면 support@kissinskin.net 으로 알려 주세요.', 'Your payment is taking longer than usual. Refresh in a minute, or email support@kissinskin.net.')}</p>}
              </section>
            ) : (
              <section className="mt-12">
                <h2 className="text-[22px] font-bold tracking-[-0.02em] md:text-[28px]">{t('이 룩도 잘 어울려요', 'These suit you too')}</h2>
                <ul className="mt-4 grid grid-cols-2 gap-3 md:gap-5">
                  {looks.slice(1).map((id) => (
                    <li key={id}>
                      <button type="button" onClick={() => void makeLook(id)} className="group block w-full text-left">
                        <img {...smImg(LOOK_HERO[id].after)} alt="" loading="lazy" className="aspect-[4/5] w-full rounded-card object-cover object-[50%_25%]" />
                        <span className="mt-2 block text-base font-bold">{lookLabel(id, isEn)}</span>
                        <span className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-ink underline underline-offset-4">{t('내 얼굴로 보기', 'See it on my face')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <ul className="mt-10 divide-y divide-line border-y border-line">
              {[
                [`${prefix}/looks/${looks[0]}/`, t(`${lookLabel(looks[0], isEn)} 따라 하는 방법`, `How to do ${lookLabel(looks[0], isEn)}`)],
                [`${prefix}/color-finder/`, t('맞는 색 발라 보기', 'Try your colors on')],
                [`${prefix}/tools/face-shape/${FACE_SHAPE_TYPES[result.shape].slug}/`, t(`${FACE_SHAPE_TYPES[result.shape].koName} 자세히 보기`, `More on the ${FACE_SHAPE_TYPES[result.shape].enName.toLowerCase()} face`)],
                [`${prefix}/tools/personal-color/${PERSONAL_COLOR_TYPES[result.season].slug}/`, t(`${PERSONAL_COLOR_TYPES[result.season].koName} 자세히 보기`, `More on ${PERSONAL_COLOR_TYPES[result.season].enName}`)],
              ].map(([href, label]) => (
                <li key={href}><a href={href} onClick={() => trackEvent('select_promotion', { promotion_id: href, creative_slot: 'finder_next' })} className="flex min-h-14 items-center justify-between gap-3 text-base font-semibold hover:text-accent-ink">{label}<span className="material-symbols-outlined text-xl" aria-hidden="true">arrow_forward</span></a></li>
              ))}
            </ul>
            <p className="mt-5 text-[13px] leading-relaxed text-muted break-keep">{t('사진 한 장으로 낸 추정이라 조명, 각도, 화장에 따라 달라질 수 있어요. 참고용으로 봐 주세요.', 'An estimate from one photo. Lighting, angle and makeup can change it, so treat it as a starting point.')}</p>
            <button type="button" className={`${link} mt-2 !px-0`} onClick={() => { setScan(null); setPhoto(null); setAnswers([]); go('start') }}>{t('다시 하기', 'Start over')}</button>
          </section>
        )}

        {/* ── 리포트 ── */}
        {step === 'report' && result && report?.owned && (
          <section className="mx-auto w-full max-w-[960px] px-5 py-8 md:py-14">
            <h1 className="text-[28px] font-bold leading-tight tracking-[-0.03em] break-keep md:text-[42px]">{t(`${title} 메이크업 리포트`, `Your makeup report: ${title}`)}</h1>
            <div className="mt-8"><FinderReport r={result} isEn={isEn} photo={photo} autoStart={autoStart} onNeedPhoto={() => start('gallery', 'report')} /></div>
            {errorBox}
            <div className="mt-12 rounded-card bg-accent-soft p-5 text-center md:p-8">
              <h2 className="text-xl font-bold break-keep">{t('다른 룩도 내 얼굴로 볼까요?', 'Want to see more looks on your face?')}</h2>
              <div className="mt-4 flex flex-col justify-center gap-2 md:flex-row">
                <a href="/analysis/" onClick={() => keepLocale(isEn)} className={buttonClass('primary', 'lg')}>{t('룩 하나 더 만들기', 'Make one more look')}</a>
                <a href="/analysis/?collection=new" onClick={() => keepLocale(isEn)} className={buttonClass('secondary', 'lg', 'app-hide')}>{t(`9룩 한 번에 · ${usd(PACKS.collection.usd)}`, `All 9 looks · ${usd(PACKS.collection.usd)}`)}</a>
              </div>
            </div>
            <button type="button" className={`${link} mt-4 !px-0`} onClick={() => go('result')}>{t('무료 결과로 돌아가기', 'Back to my result')}</button>
          </section>
        )}

        {/* ── 읽을거리(검색용 본문 — 언제나 HTML 에 있다) ── */}
        <section className={`border-t border-line bg-white py-10 md:py-16 ${step === 'start' ? '' : 'hidden'}`}>
          <div className="mx-auto max-w-[720px] px-5">
            <h2 className="text-[24px] font-bold tracking-[-0.03em] md:text-[32px]">{t('이렇게 찾아요', 'How it works')}</h2>
            <dl className="mt-5 space-y-6 text-base leading-relaxed">
              <div><dt className="text-lg font-bold">{t('얼굴형은 셀카로 재요', 'Face shape, measured from your selfie')}</dt><dd className="mt-1 text-muted break-keep">{t('얼굴 위 478개 점을 찾아 이마, 광대, 턱의 너비와 얼굴 길이를 비교해요. 두 유형이 섞인 얼굴이 많아서 비율로 알려 드려요.', 'We map 478 points on your face and compare forehead, cheekbone and jaw widths with face length. Many faces are a blend, so you get percentages.')}</dd></div>
              <div><dt className="text-lg font-bold">{t('어울리는 색은 천을 대 보고 직접 골라요', 'Your colors, chosen by comparing cloth')}</dt><dd className="mt-1 text-muted break-keep">{t('퍼스널 컬러 진단에서 색 천을 얼굴 아래에 대 보는 방법을 화면으로 옮겼어요. 따뜻한 색과 차가운 색, 밝은 색과 깊은 색을 두 개씩 나란히 놓고 얼굴이 더 맑아 보이는 쪽을 고르면 돼요. 사진 색은 보정하지 않아요.', 'It works like an in-person color analysis, where cloth is held under the face. You compare warm with cool, then light with deep, and pick the side where your skin looks better. We don’t retouch the photo.')}</dd></div>
              <div><dt className="text-lg font-bold">{t('마지막으로 어디 갈 때인지 물어봐요', 'Then the occasion')}</dt><dd className="mt-1 text-muted break-keep">{t('같은 얼굴이라도 면접과 파티의 화장은 달라요. 얼굴형, 색, 자리를 함께 보고 아홉 가지 룩 중 하나를 추천해요.', 'An interview and a party call for different makeup. We combine face shape, color and occasion to pick one of nine looks.')}</dd></div>
            </dl>
            <h2 className="mt-12 text-[22px] font-bold tracking-[-0.03em] md:text-[28px]">{t('하나만 알아보고 싶다면', 'Only want one of them?')}</h2>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {[[`${prefix}/tools/face-shape/`, t('얼굴형 테스트', 'Face shape test')], [`${prefix}/tools/personal-color/`, t('퍼스널 컬러 테스트', 'Personal color test')], [`${prefix}/concerns/`, t('화장 고민별 추천', 'Help with a makeup problem')]].map(([href, label]) => (
                <li key={href}><a href={href} className="flex min-h-14 items-center justify-between gap-3 text-base font-semibold hover:text-accent-ink">{label}<span className="material-symbols-outlined text-xl" aria-hidden="true">arrow_forward</span></a></li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <ToolsFooter />
    </div>
  )
}
