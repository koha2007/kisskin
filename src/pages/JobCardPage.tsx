// "나에게 맞는 직업은?" /tools/job-card/ (2026-12-04)
// 시안: claude.ai 캔버스 BWXGMrvnhTw2uVuf25tVeo (① 시작·예시 슬라이드 ② 셀카·성별·MBTI ③ TOP 3 + 맛보기 ④ 내 카드·저장·메이크업)
// 12/4 운영자 결정:
//   · 상반신 카드 · 키 입력 없음 · 시작 화면 예시 = 직업 12종 눌러 넘기는 슬라이드
//   · 무료 = 직업 TOP 3 결과·링크 공유 + 1위 카드 맛보기 1장(가입 X·평생 1회·저화질·PREVIEW 워터마크)
//   · 고화질 = 1장 크레딧 1개(3장 = 3개), 가입 무료 크레딧 2개로 2장. 벤치마크: 16Personalities(결과 무료)·Snapchat Dreams(첫 묶음 무료)·HeyGen(무료 워터마크)
//   · 저장본 = 9:16, 맨 밑에 kissinskin 로고 띠 + "AI 생성"(makeup/composite.ts — 12/27 전 기능 공통 카드)
// 결과는 주소(?m=INTP&g=f)로 남는다 → 결과 링크 공유 = 무료. 로그인·충전 왕복은 셀카를 세션에 맡기고 ?jc=1#result 로 돌아온다.
// GA4: job_card_start · job_card_result · job_card_preview · job_card_hd · job_card_hd_done · job_card_save · job_card_to_makeup · job_card_example
import { DropHint, PhotoDrop } from '../components/ui/PhotoDrop'
import { newJobId } from '../lib/makeup/jobId'
import { useEffect, useRef, useState } from 'react'
import { ToolsNav, ToolsFooter } from '../components/ToolsLayout'
import { supabase } from '../lib/supabase'
import { trackEvent } from '../lib/analytics'
import { useI18n } from '../i18n/I18nContext'
import { fitPreserveAspect } from '../lib/makeup/compose'
import { keepPendingSelfie, takePendingSelfie } from '../lib/makeup/pendingSelfie'
import { startPackCheckout } from '../lib/makeup/packCheckout'
import { resultCardUrl } from '../lib/makeup/composite'
import { JOB_BY_ID, JOB_EXAMPLES, MBTI_JOBS, MBTI_NAME, MBTI_TYPES, QUESTIONS, isMbti, jobExampleSrc, traitGrade, type JobGender, type Letter, type Mbti } from '../lib/job-card/jobs'
import { topupMsg } from '../lib/appPurchase'

const PINK = '#ef4da0'
const NAVY = '#18141a'
const SURFACE = '#262028'
const BORDER = 'rgba(255,255,255,0.13)'
const JOB_KEY = 'kisskin_job_card_job_'
const ALL = '__all'
const PREVIEW_KEY = 'kisskin_job_card_preview_used'

type Gen = { k: 'busy'; hd: boolean } | { k: 'done'; image: string; hd: boolean } | { k: 'error'; msg: string; action?: 'login' | 'topup' }

export default function JobCardPage() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const [ex, setEx] = useState(0)
  const [photo, setPhoto] = useState<string | null>(null)
  const [agree, setAgree] = useState(false)
  const [g, setG] = useState<JobGender>('f')
  const [mbti, setMbti] = useState<Mbti | null>(null)
  const [quiz, setQuiz] = useState<Letter[] | null>(null)
  const [shown, setShown] = useState<Mbti | null>(null)
  const [gen, setGen] = useState<Record<string, Gen>>({})
  const [copied, setCopied] = useState(false)
  // 12/4 운영자: 셀카 없이 결과에서 맛보기를 누르면 말없이 위로 튀던 문제 → 그 자리에서 사진 고르기 → 체크 → 바로 시작
  const [pending, setPending] = useState<{ id: string; hd: boolean } | null>(null)
  const [previewUsed, setPreviewUsed] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const touch = useRef<number | null>(null)

  // 주소(?m=&g=) → 결과 바로 보기(공유 링크) · 로그인/결제 복귀(?jc=1·?paid=1) → 셀카 되살리기
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const m = (q.get('m') || '').toUpperCase(), gg = q.get('g')
    if (gg === 'f' || gg === 'm' || gg === 'n') setG(gg)
    if (isMbti(m)) { setMbti(m); setShown(m) }
    try { if (localStorage.getItem(PREVIEW_KEY)) setPreviewUsed(true) } catch { /* noop */ }
    if (q.get('jc') === '1' || q.get('paid') === '1') {
      const p = takePendingSelfie()
      if (p) { setPhoto(p); setAgree(true); keepPendingSelfie(p) }
      setTimeout(() => document.getElementById('result')?.scrollIntoView({ behavior: 'smooth' }), 400)
    }
  }, [])

  const n = JOB_EXAMPLES.length
  const at = (k: number) => JOB_EXAMPLES[(k + n) % n]
  const go = (d: number) => { setEx((i) => (i + d + n) % n); trackEvent('job_card_example', { dir: d }) }
  const exName = (id: string) => (isEn ? JOB_BY_ID[id].en : JOB_BY_ID[id].ko)

  const pick = (f: File | undefined) => {
    if (!f) return
    const url = URL.createObjectURL(f)
    const img = new Image()
    img.onload = () => { setPhoto(fitPreserveAspect(img).canvas.toDataURL('image/jpeg', 0.9)); URL.revokeObjectURL(url); setGen({}) }
    img.src = url
  }

  const showResult = (m: Mbti) => {
    setMbti(m); setShown(m); setGen({})
    const q = new URLSearchParams(window.location.search); q.set('m', m); q.set('g', g); q.delete('jc'); q.delete('paid')
    window.history.replaceState(null, '', `${window.location.pathname}?${q.toString()}#result`)
    trackEvent('job_card_result', { mbti: m, gender: g, has_photo: !!photo })
    setTimeout(() => document.getElementById('result')?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  const answer = (l: Letter) => {
    const next = [...(quiz || []), l]
    if (next.length < 4) { setQuiz(next); return }
    setQuiz(null)
    showResult(next.join('') as Mbti)
  }

  const backHere = () => {
    const q = new URLSearchParams(window.location.search); q.set('jc', '1')
    if (shown) { q.set('m', shown); q.set('g', g) }
    return `${window.location.pathname}?${q.toString()}#result`
  }

  const run = async (jobIdName: string, hd: boolean): Promise<boolean> => {
    if (!photo || !agree || !shown) { document.getElementById('start')?.scrollIntoView({ behavior: 'smooth' }); return false }
    const job = JOB_BY_ID[jobIdName]
    const set = (v: Gen) => setGen((s) => ({ ...s, [jobIdName]: v }))
    set({ k: 'busy', hd })
    let token: string | undefined
    if (hd) {
      const { data: { session } } = await supabase.auth.getSession()
      token = session?.access_token
      if (!token) { keepPendingSelfie(photo); window.location.assign('/auth?next=' + encodeURIComponent(backHere())); return false }
    }
    // 같은 작업 재시도 = 같은 jobId(이중 차감 X)
    let jobId = ''
    if (hd) { const key = JOB_KEY + jobIdName; try { jobId = sessionStorage.getItem(key) || '' } catch { /* noop */ } if (!jobId) { jobId = newJobId('job'); try { sessionStorage.setItem(key, jobId) } catch { /* noop */ } } }
    trackEvent(hd ? 'job_card_hd' : 'job_card_preview', { job: jobIdName, mbti: shown, gender: g })
    try {
      const res = await fetch('/api/job-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ image: photo, job: jobIdName, g, mode: hd ? 'credit' : 'preview', jobId }),
      })
      const d = (await res.json().catch(() => ({}))) as { image?: string; error?: string; moderation?: boolean }
      if (res.ok && d.image) {
        const image = await resultCardUrl({ kind: 'job', afterSrc: d.image, styleName: isEn ? job.en : job.ko, styleDesc: isEn ? 'What job suits me?' : '나에게 맞는 직업은?', stats: [['TYPE', shown], ...job.traits.map(([ko, en, l]): [string, string] => [isEn ? en : ko, traitGrade(shown, l)])], isEn, preview: !hd })
        if (hd) { try { sessionStorage.removeItem(JOB_KEY + jobIdName) } catch { /* noop */ } trackEvent('job_card_hd_done', { job: jobIdName }) }
        if (!hd) markPreviewUsed()
        set({ k: 'done', image, hd }); return true
      }
      if (res.status === 401) { keepPendingSelfie(photo); set({ k: 'error', msg: isEn ? 'Please log in to get the HD card.' : '고화질은 로그인 후 받을 수 있어요.', action: 'login' }); return false }
      if (res.status === 402) { keepPendingSelfie(photo); set({ k: 'error', msg: topupMsg(isEn, isEn ? 'No credits left. Top up 5 credits ($2.99) and come right back.' : '크레딧이 없어요. 5개($2.99) 충전하면 바로 이어서 만들어요.'), action: 'topup' }); return false }
      if (d.error === 'preview_used') markPreviewUsed()
      if (d.error === 'preview_used' || d.error === 'preview_cap') { set({ k: 'error', msg: isEn ? 'Your free preview is used. Get the HD card for 1 credit — sign-up gives you 2 free credits.' : '무료 맛보기는 이미 썼어요. 고화질은 크레딧 1개 — 가입하면 무료 크레딧 2개를 드려요.' }); return false }
      set({ k: 'error', msg: d.moderation ? (isEn ? 'This photo could not be used. Try a clear, front-facing selfie.' : '이 사진으로는 만들 수 없어요. 정면이 잘 보이는 셀카로 다시 해 주세요.') : (isEn ? 'Generation failed. Tap again — you won\'t be charged twice.' : '만들지 못했어요. 다시 눌러 주세요. 두 번 차감되지 않아요.') })
      return false
    } catch { set({ k: 'error', msg: isEn ? 'Network error. Please try again.' : '연결이 끊겼어요. 다시 시도해 주세요.' }); return false }
  }

  const markPreviewUsed = () => { setPreviewUsed(true); try { localStorage.setItem(PREVIEW_KEY, '1') } catch { /* noop */ } }

  // 결과 칸 버튼 — 셀카·체크가 없으면 그 자리에서 받고 이어서 시작한다
  const start = (id: string, hd: boolean) => {
    if (photo && agree) { if (id === ALL) void runAll(); else void run(id, hd); return }
    setPending({ id, hd })
    if (!photo) fileRef.current?.click()
  }
  useEffect(() => {
    if (!pending || !photo || !agree) return
    const p = pending
    setPending(null)
    if (p.id === ALL) void runAll(); else void run(p.id, p.hd)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, photo, agree])

  const runAll = async () => {
    if (!shown) return
    for (const id of MBTI_JOBS[shown]) {
      const s = gen[id]
      if (s?.k === 'done' && s.hd) continue
      const ok = await run(id, true)
      if (!ok) break
    }
  }

  const save = async (jobIdName: string, image: string, hd: boolean) => {
    trackEvent('job_card_save', { job: jobIdName, hd })
    const blob = await (await fetch(image)).blob()
    const file = new File([blob], `kissinskin-job-${jobIdName}.jpg`, { type: 'image/jpeg' })
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: isEn ? 'What job suits me?' : '나에게 맞는 직업은?' }); return } catch { /* 취소 */ } }
    const a = document.createElement('a'); a.href = image; a.download = file.name; a.click()
  }

  const shareLink = async () => {
    if (!shown) return
    const url = `${window.location.origin}${window.location.pathname}?m=${shown}&g=${g}`
    trackEvent('share', { method: 'link', content_type: 'job_card', item_id: shown })
    if (navigator.share) { try { await navigator.share({ url, title: isEn ? 'What job suits me?' : '나에게 맞는 직업은?' }); return } catch { /* 취소 */ } }
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* noop */ }
  }

  const toMakeup = (look: string, jobIdName: string) => {
    trackEvent('job_card_to_makeup', { job: jobIdName, look })
    if (photo) keepPendingSelfie(photo)
  }

  const btn = 'min-h-[48px] w-full px-5 text-[15px] font-extrabold disabled:opacity-40'
  const chipCls = (on: boolean) => `min-h-[44px] border text-[14px] font-bold ${on ? 'text-white' : 'text-white/85'}`
  const chipStyle = (on: boolean) => ({ borderColor: on ? PINK : BORDER, background: on ? 'rgba(239,77,160,0.18)' : SURFACE })
  const top = shown ? MBTI_JOBS[shown] : null
  const ready = !!photo && agree

  return (
    <div className="font-display min-h-screen text-white" style={{ background: NAVY }}>
      <ToolsNav />
      <PhotoDrop isEn={isEn} disabled={Object.values(gen).some((v) => v?.k === 'busy')} onFiles={([f]) => pick(f)} />
      <main className="mx-auto max-w-[720px] px-5 pb-16 pt-6 md:pt-10" style={{ background: `radial-gradient(95% 30% at 92% 0%, rgba(239,77,160,0.14) 0%, transparent 62%)` }}>
        {/* ① 시작 — 예시 슬라이드 */}
        <p className="text-[11px] font-bold tracking-[0.18em] text-white/70">AI JOB CARD</p>
        <h1 className="mt-2 text-[34px] font-extrabold leading-[1.2] tracking-[-0.03em] md:text-[48px] break-keep">{isEn ? 'What job suits me?' : '나에게 맞는 직업은?'}</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-white/80 md:text-[17px] break-keep">{isEn ? 'One selfie + your MBTI. Your own face, as 3 job cards picked from 32.' : '셀카 한 장 + MBTI면 끝. 내 얼굴 그대로, 직업 32종 중 어울리는 3장.'}</p>

        <section aria-label={isEn ? 'Example job cards' : '직업 카드 예시'} className="mt-5 select-none"
          onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
          onTouchEnd={(e) => { if (touch.current === null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1) }}>
          <div className="relative mx-auto h-[270px] max-w-[360px] md:h-[330px] md:max-w-[440px]">
            <button type="button" onClick={() => go(-1)} aria-label={isEn ? 'Previous job' : '이전 직업'} className="absolute left-[-6px] top-[40px] w-[120px] -rotate-[8deg] md:w-[150px]">
              <img src={jobExampleSrc(at(ex - 1).file)} alt="" width={150} height={225} className="aspect-[2/3] w-full rounded-[10px] object-cover opacity-50" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label={isEn ? 'Next job' : '다음 직업'} className="absolute right-[-6px] top-[40px] w-[120px] rotate-[8deg] md:w-[150px]">
              <img src={jobExampleSrc(at(ex + 1).file)} alt="" width={150} height={225} className="aspect-[2/3] w-full rounded-[10px] object-cover opacity-50" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label={isEn ? 'Next job' : '다음 직업'} className="absolute left-1/2 top-0 w-[170px] -translate-x-1/2 rounded-xl shadow-[0_14px_40px_rgba(0,0,0,0.55)] md:w-[210px]">
              <img src={jobExampleSrc(at(ex).file)} alt={isEn ? `${exName(at(ex).id)} job card example, AI-generated` : `${exName(at(ex).id)} 직업 카드 예시, AI 생성`} width={210} height={315} className="aspect-[2/3] w-full rounded-xl object-cover" />
            </button>
          </div>
          <div className="mx-auto mt-2 flex max-w-[360px] items-center justify-between">
            <button type="button" onClick={() => go(-1)} aria-label={isEn ? 'Previous' : '이전'} className="flex h-11 w-11 items-center justify-center border" style={{ borderColor: 'rgba(255,255,255,0.2)' }}><span className="material-symbols-outlined" aria-hidden="true">chevron_left</span></button>
            <div className="text-center" aria-live="polite">
              <p className="text-[17px] font-extrabold">{exName(at(ex).id)}</p>
              <p className="text-[11px] text-white/60">{ex + 1} / {n} · {at(ex).who === 'op' ? (isEn ? 'operator\'s photo' : '운영자 사진 예시') : (isEn ? 'AI fictional person' : 'AI 가상 인물')} · {isEn ? 'AI-generated' : 'AI 생성'}</p>
            </div>
            <button type="button" onClick={() => go(1)} aria-label={isEn ? 'Next' : '다음'} className="flex h-11 w-11 items-center justify-center border" style={{ borderColor: 'rgba(255,255,255,0.2)' }}><span className="material-symbols-outlined" aria-hidden="true">chevron_right</span></button>
          </div>
          <div className="mt-2 flex justify-center gap-[5px]" aria-hidden="true">
            {JOB_EXAMPLES.map((e, k) => <span key={e.file} className="h-1" style={{ width: k === ex ? 14 : 4, background: k === ex ? PINK : 'rgba(255,255,255,0.3)' }} />)}
          </div>
        </section>

        <a href="#start" onClick={() => trackEvent('job_card_start')} className={`${btn} mt-6 flex items-center justify-center text-[16px]`} style={{ background: PINK, color: '#18141a' }}>{isEn ? 'Start for free' : '무료로 시작하기'}</a>
        <p className="mt-2 text-center text-[12px] leading-relaxed text-white/65 break-keep">{isEn ? 'Job results free · 1 preview card with your face free · HD card = 1 credit' : '직업 결과 무료 · 내 얼굴 카드 1장 맛보기 무료 · 고화질 카드는 크레딧 1개'}</p>

        {/* ② 입력 — 셀카·성별·MBTI */}
        <section id="start" aria-labelledby="jc-start" className="mt-10 scroll-mt-20">
          <h2 id="jc-start" className="text-[22px] font-extrabold tracking-[-0.02em]">{isEn ? '1. Selfie · gender · MBTI' : '1. 셀카 · 성별 · MBTI'}</h2>

          <div className="mt-4 flex items-center gap-4 border p-3" style={{ background: SURFACE, borderColor: BORDER }}>
            <button type="button" onClick={() => fileRef.current?.click()} className="flex h-[100px] w-[80px] shrink-0 items-center justify-center overflow-hidden rounded-md border-2 border-dashed border-white/40 text-[12px] font-bold">
              {photo ? <img src={photo} alt={isEn ? 'Your selfie' : '내 셀카'} className="h-full w-full object-cover" /> : <span className="px-1 text-center">{isEn ? '+ Selfie' : '+ 셀카'}</span>}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
            <div className="min-w-0 text-[13px] leading-snug break-keep">
              <p className="text-[14px] font-extrabold">{isEn ? 'One selfie' : '셀카 1장'}</p>
              <p className="text-white/70">{isEn ? 'Front-facing, bright, face large. No sunglasses or group photos.' : '정면 · 밝은 곳 · 얼굴 크게. 선글라스·여러 명 사진은 피해 주세요.'}</p>
              <DropHint isEn={isEn} className="!text-left text-white/70" />
              <p className="mt-1 text-white/55">{isEn ? 'Needed only for the card — results work without it.' : '카드 만들 때만 필요해요. 직업 결과는 없어도 봐요.'}</p>
            </div>
          </div>
          <label className="mt-3 flex items-start gap-2 text-[13px] leading-snug text-white/85 break-keep">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#ef4da0]" />
            <span>{isEn ? 'This is a photo of me (not someone else), and I am 14 or older.' : '내 사진이에요(다른 사람 사진 X), 만 14세 이상이에요.'}</span>
          </label>

          <h3 className="mt-5 text-[14px] font-extrabold">{isEn ? 'Gender' : '성별'}</h3>
          <div className="mt-2 grid grid-cols-3 gap-1.5" role="group" aria-label={isEn ? 'Gender' : '성별'}>
            {([['f', isEn ? 'Woman' : '여'], ['m', isEn ? 'Man' : '남'], ['n', isEn ? 'Prefer not to say' : '선택 안 함']] as const).map(([v, label]) => (
              <button key={v} type="button" aria-pressed={g === v} onClick={() => setG(v)} className={chipCls(g === v)} style={chipStyle(g === v)}>{label}</button>
            ))}
          </div>

          <div className="mt-5 flex items-baseline justify-between">
            <h3 className="text-[14px] font-extrabold">MBTI</h3>
            <button type="button" onClick={() => { setQuiz([]); setMbti(null) }} className="text-[13px] font-bold" style={{ color: '#ef4da0' }}>{isEn ? 'Don\'t know → 4 quick questions' : '몰라요 → 질문 4개'}</button>
          </div>
          {quiz ? (
            <div className="mt-2 border p-4" style={{ background: SURFACE, borderColor: BORDER }}>
              <p className="text-[12px] text-white/60">{quiz.length + 1} / 4</p>
              <p className="mt-1 text-[17px] font-extrabold break-keep">{isEn ? QUESTIONS[quiz.length].en : QUESTIONS[quiz.length].ko}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[QUESTIONS[quiz.length].a, QUESTIONS[quiz.length].b].map(([ko, en, l]) => (
                  <button key={l} type="button" onClick={() => answer(l)} className="min-h-[64px] border px-3 text-[14px] font-bold break-keep" style={{ borderColor: BORDER, background: NAVY }}>{isEn ? en : ko}</button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-2 grid grid-cols-4 gap-1.5" role="group" aria-label="MBTI">
              {MBTI_TYPES.map((t) => <button key={t} type="button" aria-pressed={mbti === t} onClick={() => setMbti(t)} className={chipCls(mbti === t)} style={chipStyle(mbti === t)}>{t}</button>)}
            </div>
          )}

          <button type="button" disabled={!mbti} onClick={() => mbti && showResult(mbti)} className={`${btn} mt-5 text-[16px]`} style={{ background: PINK, color: '#18141a' }}>{isEn ? 'See my top 3 jobs' : '내 직업 3개 보기'}</button>
          <p className="mt-2 text-center text-[11px] text-white/60 break-keep">{isEn ? 'Your selfie is sent to the AI only to make the card and is not stored.' : '사진은 카드 만들기에만 AI로 보내고 저장하지 않아요.'}</p>
        </section>

        {/* ③ 결과 — TOP 3 + 맛보기/고화질 */}
        {shown && top && (
          <section id="result" aria-labelledby="jc-result" className="mt-12 scroll-mt-20">
            <p className="text-[11px] font-bold tracking-[0.18em]" style={{ color: '#ef4da0' }}>{shown} · {isEn ? MBTI_NAME[shown][1] : MBTI_NAME[shown][0]}</p>
            <h2 id="jc-result" className="mt-1 text-[26px] font-extrabold tracking-[-0.02em]">{isEn ? 'My top 3 jobs' : '나에게 맞는 직업 TOP 3'}</h2>
            {!ready && <p className="mt-2 border p-3 text-[13px] leading-snug break-keep" style={{ borderColor: 'rgba(239,77,160,0.5)', background: SURFACE }}>{isEn ? 'Add a selfie to see these as cards with your face — 1 free preview.' : '셀카를 올리면 이 직업들을 내 얼굴 카드로 만들어요 — 1위는 무료 맛보기.'} <a href="#start" className="font-extrabold underline">{isEn ? 'Add selfie' : '셀카 올리기'}</a></p>}

            <ol className="mt-4 space-y-4">
              {top.map((id, i) => {
                const job = JOB_BY_ID[id]
                const s = gen[id]
                const busy = s?.k === 'busy'
                const makeupHref = `${isEn ? '/en/makeup/' : '/makeup/'}?look=${job.look}`
                return (
                  <li key={id} className="border p-4" style={{ background: SURFACE, borderColor: BORDER }}>
                    <div className="flex items-baseline gap-2">
                      <span className="text-[13px] font-extrabold" style={{ color: '#ef4da0' }}>{isEn ? `#${i + 1}` : `${i + 1}위`}</span>
                      <h3 className="text-[21px] font-extrabold">{isEn ? job.en : job.ko}</h3>
                    </div>
                    <p className="mt-1 text-[14px] leading-relaxed text-white/85 break-keep">{isEn ? job.descEn : job.descKo}</p>
                    <p className="mt-1 text-[13px] text-white/65 break-keep">{isEn ? 'Card makeup: ' : '카드 메이크업: '}{isEn ? job.makeupEn : job.makeupKo}</p>
                    <p className="mt-1 text-[12px] text-white/65">{job.traits.map(([ko, en, l]) => `${isEn ? en : ko} ${traitGrade(shown, l)}`).join(' · ')}</p>

                    {s?.k === 'done' ? (
                      <figure className="mt-4">
                        <img src={s.image} alt={isEn ? `My ${job.en} card, AI-generated` : `내 ${job.ko} 카드, AI 생성`} className="mx-auto w-full max-w-[360px] rounded-xl" />
                        <figcaption className="mx-auto mt-3 grid max-w-[360px] gap-2">
                          <button type="button" onClick={() => void save(id, s.image, s.hd)} className="min-h-[48px] border text-[14px] font-extrabold" style={{ borderColor: 'rgba(255,255,255,0.3)' }}>{isEn ? 'Save / share (9:16)' : '저장 · 공유 (9:16)'}</button>
                          {!s.hd && <button type="button" onClick={() => void run(id, true)} className="min-h-[48px] text-[14px] font-extrabold" style={{ background: PINK, color: '#18141a' }}>{isEn ? 'Get it in HD · 1 credit' : '고화질로 받기 · 크레딧 1개'}</button>}
                          <a href={makeupHref} onClick={() => toMakeup(job.look, id)} className="flex min-h-[48px] items-center justify-center border text-[14px] font-extrabold" style={{ borderColor: 'rgba(239,77,160,0.6)' }}>{isEn ? 'Try this makeup on my real face →' : '이 메이크업 진짜 내 얼굴에 해보기 →'}</a>
                        </figcaption>
                      </figure>
                    ) : (
                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        {i === 0 && <button type="button" disabled={busy || previewUsed} onClick={() => start(id, false)} className="min-h-[48px] border text-[14px] font-extrabold disabled:opacity-40" style={{ borderColor: 'rgba(255,255,255,0.4)' }}>{busy && !s.hd ? (isEn ? 'Making… (up to 1 min)' : '만드는 중… (최대 1분)') : previewUsed ? (isEn ? 'Free preview used' : '무료 맛보기 사용함') : !photo ? (isEn ? 'Add selfie → free preview' : '셀카 올리고 무료 맛보기') : (isEn ? 'Free preview with my face' : '내 얼굴로 무료 맛보기')}</button>}
                        <button type="button" disabled={busy} onClick={() => start(id, true)} className={`min-h-[48px] text-[14px] font-extrabold disabled:opacity-40 ${i === 0 ? '' : 'sm:col-span-2'}`} style={{ background: PINK, color: '#18141a' }}>{busy && s.hd ? (isEn ? 'Making HD… (up to 1 min)' : '고화질 만드는 중… (최대 1분)') : !photo ? (isEn ? 'Add selfie → HD · 1 credit' : '셀카 올리고 고화질 · 크레딧 1개') : (isEn ? 'HD card · 1 credit' : '고화질 카드 · 크레딧 1개')}</button>
                      </div>
                    )}
                    {pending && pending.id !== ALL && pending.id === id && photo && !agree && (
                      <div className="mt-3 flex items-center gap-3 border p-3" style={{ borderColor: 'rgba(239,77,160,0.6)', background: NAVY }}>
                        <img src={photo} alt={isEn ? 'Your selfie' : '내 셀카'} className="h-[60px] w-[48px] shrink-0 rounded object-cover" />
                        <label className="flex items-start gap-2 text-[13px] leading-snug break-keep">
                          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#ef4da0]" />
                          <span>{isEn ? 'This is a photo of me, and I am 14 or older — start now.' : '내 사진이에요, 만 14세 이상이에요 — 체크하면 바로 시작해요.'}</span>
                        </label>
                      </div>
                    )}
                    {i === 0 && previewUsed && s?.k !== 'done' && <p className="mt-2 text-[12px] text-white/65 break-keep">{isEn ? 'Free preview used · sign up for 2 free credits = 2 HD cards.' : '무료 맛보기 사용함 · 가입하면 무료 크레딧 2개 = 고화질 2장'}</p>}
                    {s?.k === 'error' && (
                      <p className="mt-3 text-[13px] leading-snug break-keep" role="alert">
                        {s.msg}
                        {s.action === 'login' && <a href={'/auth?next=' + encodeURIComponent(backHere())} className="ml-2 font-extrabold underline">{isEn ? 'Log in' : '로그인'}</a>}
                        {s.action === 'topup' && <button type="button" onClick={() => { void startPackCheckout({ id: 'starter', credits: 5, value: 2.99 }, window.location.pathname) }} className="app-hide ml-2 font-extrabold underline">{isEn ? 'Top up' : '충전하기'}</button>}
                      </p>
                    )}
                  </li>
                )
              })}
            </ol>

            <div className="mt-5 grid gap-2">
              <button type="button" onClick={() => start(ALL, true)} disabled={Object.values(gen).some((x) => x.k === 'busy')} className={`${btn} text-[16px]`} style={{ background: PINK, color: '#18141a' }}>{isEn ? 'All 3 in HD · 3 credits' : '고화질 3장 모두 · 크레딧 3개'}</button>
              {pending?.id === ALL && photo && !agree && (
                <label className="flex items-start gap-2 border p-3 text-[13px] leading-snug break-keep" style={{ borderColor: 'rgba(239,77,160,0.6)' }}>
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#ef4da0]" />
                  <span>{isEn ? 'This is a photo of me, and I am 14 or older — start now.' : '내 사진이에요, 만 14세 이상이에요 — 체크하면 바로 시작해요.'}</span>
                </label>
              )}
              <button type="button" onClick={() => void shareLink()} className="min-h-[48px] border text-[14px] font-extrabold" style={{ borderColor: 'rgba(255,255,255,0.3)' }}>{copied ? (isEn ? 'Link copied' : '링크 복사됨') : (isEn ? 'Share my result link (free)' : '결과 링크 공유 (무료)')}</button>
              <p className="text-center text-[12px] leading-relaxed text-white/60 break-keep">{isEn ? 'Results & link sharing free · 1 free preview (no sign-up, once) · Sign up for 2 free credits = 2 HD cards' : '직업 결과·링크 공유 무료 · 맛보기 1장 무료(가입 X, 1회) · 가입하면 무료 크레딧 2개 = 고화질 2장'}</p>
              <p className="text-center text-[11px] text-white/50 break-keep">{isEn ? 'Every card carries an "AI-generated" label and the kissinskin logo at the bottom.' : '모든 카드 맨 밑에 "AI 생성" 표시와 kissinskin 로고가 들어가요.'}</p>
            </div>
          </section>
        )}
      </main>
      <ToolsFooter />
    </div>
  )
}
