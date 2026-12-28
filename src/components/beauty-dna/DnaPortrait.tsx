import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n/I18nContext'
import { useAuth } from '../../hooks/useAuth'
import type { BeautyDna } from '../../lib/beauty-dna/types'
import { writeDnaPortrait, encodeDnaCode } from '../../lib/beauty-dna/types'
import { generateDnaPortrait } from '../../lib/beauty-dna/generate'
import { getFreeStatus, type PayChoice } from '../../lib/freeStatus'
import { topupMsg } from '../../lib/appPurchase'
import { resultCardUrl } from '../../lib/makeup/composite'
import { dataUrlToFile, saveFailText, saveOneImage } from '../../lib/makeup/collectionSave'

// 새 생성 작업의 차감 멱등 키
function newJobId(dna: BeautyDna): string {
  return `dna:${encodeDnaCode(dna) ?? 'x'}:${Date.now().toString(36)}`
}

type Phase = 'idle' | 'loading' | 'done' | 'error'
type ErrKind = 'login' | 'topup' | 'unconfigured' | 'retry' | 'free_used' | 'choose'

// 서버는 PNG(1024×1536, 수 MB)를 돌려준다. localStorage 에 그대로 넣으면 쿼터 위험 →
// 캔버스로 폭 768 · webp 0.85 로 줄여 저장/표시한다(실패 시 원본 유지).
async function shrinkToWebp(dataUrl: string, maxW = 768): Promise<string> {
  try {
    if (typeof document === 'undefined') return dataUrl
    const img = new Image()
    await new Promise<void>((res, rej) => {
      img.onload = () => res()
      img.onerror = () => rej(new Error('decode'))
      img.src = dataUrl
    })
    const scale = Math.min(1, maxW / (img.naturalWidth || maxW))
    const c = document.createElement('canvas')
    c.width = Math.round((img.naturalWidth || maxW) * scale)
    c.height = Math.round((img.naturalHeight || maxW * 1.5) * scale)
    const ctx = c.getContext('2d')
    if (!ctx) return dataUrl
    ctx.drawImage(img, 0, 0, c.width, c.height)
    const out = c.toDataURL('image/webp', 0.85)
    return out.startsWith('data:image/webp') ? out : dataUrl
  } catch {
    return dataUrl
  }
}

interface Props {
  dna: BeautyDna
  /** localStorage 에 캐시된 이전 결과 (있으면 바로 done) */
  cached?: string
  /** 공유(?c=)로 열린 남의 조합이면 생성 버튼을 숨긴다 */
  readOnly?: boolean
}

export default function DnaPortrait({ dna, cached, readOnly = false }: Props) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const { user, loading: authLoading } = useAuth()
  const [phase, setPhase] = useState<Phase>(cached ? 'done' : 'idle')
  const [img, setImg] = useState<string | null>(cached ?? null)
  const [card, setCard] = useState<string | null>(null) // 저장용 공통 카드(로고·AI 표시) — 예전엔 원본이 그대로 저장됐다(12/27)
  useEffect(() => {
    if (!img) return
    let off = false
    void resultCardUrl({ kind: 'dna', afterSrc: img, styleName: isEn ? 'My Beauty DNA' : '나의 뷰티 DNA', styleDesc: isEn ? 'A model made from my type combination' : '내 유형 조합으로 만든 모델', isEn }).then((v) => { if (!off) setCard(v) })
    return () => { off = true }
  }, [img, isEn])
  const [err, setErr] = useState<ErrKind | null>(null)
  const [saveFail, setSaveFail] = useState(false)
  const [tier, setTier] = useState<'free' | 'credit' | null>(null)
  // 새 생성마다 새 jobId(차감), 에러 재시도는 같은 jobId(멱등) — makeup-edit 패턴
  const jobIdRef = useRef<string | null>(null)
  const payRef = useRef<PayChoice | undefined>(undefined)   // 재시도는 같은 결제수단
  // 무료권(tool 풀 — 2026-10-24부터 0장, 가입 무료권은 메이크업·럭키로)·크레딧 남은 수 — 둘 중 무엇을 쓸지는 사용자가 고른다(우선순위 없음).
  const [counts, setCounts] = useState<{ free: number; credits: number } | null>(null)
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    if (!user?.id) return
    let cancelled = false
    getFreeStatus().then((st) => { if (!cancelled) setCounts(st ? { free: st.tool.left, credits: st.balance } : null) })
    return () => { cancelled = true }
  }, [user?.id, tier, refresh])

  if (readOnly && phase !== 'done') return null

  const L = isEn
    ? {
        title: 'See it on a model',
        desc: 'We put your combination on a model face — an illustration, not a real person.',
        needLogin: 'Generating the model needs a login and 1 credit (the 4 quizzes stay free, no login).',
        cta: 'Make my makeup model',
        loginCta: 'Log in to make it',
        loading: 'Creating your model… (up to ~1 min)',
        again: 'Make another',
        label: 'Illustration · not a real person · example of the type combination',
        save: 'Press and hold the image to save',
        errLogin: 'Log in to make your model with 1 credit.',
        errTopup: 'Not enough credits. Top up to make another.',
        errUnconfigured: 'This feature is not live yet. Please check back soon.',
        errRetry: 'Generation failed. Please try again.',
        tierFree: '1 free pass used', tierCredit: '1 credit used',
        errFreeUsed: 'Your free pass is already used. You can make it with a credit.',
        errChoose: 'Choose whether to use your free pass or a credit.',
      }
    : {
        title: '모델로 보기',
        desc: '내 조합을 모델 얼굴에 입혀봤어요. 실제 인물이 아닌 일러스트예요.',
        needLogin: '모델 생성에는 로그인과 크레딧 1개가 필요해요(진단 4가지는 로그인 없이 무료).',
        cta: '내 메이크업 모델 만들기',
        loginCta: '로그인하고 만들기',
        loading: '모델 생성 중… (최대 1분)',
        again: '다시 만들기',
        label: '일러스트 · 실제 인물 아님 · 유형 조합 예시',
        save: '이미지를 길게 눌러 저장하세요',
        errLogin: '로그인하면 크레딧 1개로 만들 수 있어요.',
        errTopup: '크레딧이 부족해요. 충전하면 다시 만들 수 있어요.',
        errUnconfigured: '아직 준비 중인 기능이에요. 곧 열릴 예정이에요.',
        errRetry: '생성에 실패했어요. 다시 시도해 주세요.',
        tierFree: '무료권 1장 사용', tierCredit: '크레딧 1개 사용',
        errFreeUsed: '무료권을 이미 사용했어요. 크레딧으로 만들 수 있어요.',
        errChoose: '무료권과 크레딧 중 무엇을 쓸지 골라 주세요.',
      }

  const run = async (retry = false, pay?: PayChoice) => {
    if (!retry || !jobIdRef.current) {
      jobIdRef.current = newJobId(dna)
      payRef.current = pay
    }
    setPhase('loading'); setErr(null)
    const r = await generateDnaPortrait(dna, jobIdRef.current, payRef.current)
    if (r.ok) {
      const small = await shrinkToWebp(r.image)
      setImg(small)
      setTier(r.tier)
      writeDnaPortrait(small)
      setPhase('done')
    } else {
      setErr(r.kind)
      setPhase('error')
    }
  }

  // 생성 버튼 — 무료권·크레딧 둘 다 있으면 두 개(사용자 선택), 하나뿐이면 그것으로.
  const countLine = counts && (
    <p className="mt-2 text-[11px] font-semibold text-primary-dark">
      {counts.free > 0
        ? (isEn ? `Free pass ${counts.free} · Credits ${counts.credits} left` : `남은 무료권 ${counts.free}장 · 크레딧 ${counts.credits}개`)
        : (isEn ? `Credits ${counts.credits} left` : `남은 크레딧 ${counts.credits}개`)}
    </p>
  )
  const genButtons = (cls: string, label: string, icon: string) => {
    const one = (pay: PayChoice | undefined, text: string) => (
      <button key={pay ?? 'x'} type="button" onClick={() => run(false, pay)} className={cls}>
        {text}
        <span className="material-symbols-outlined text-base">{icon}</span>
      </button>
    )
    if (counts && counts.free > 0 && counts.credits > 0) {
      return (
        <div className="flex flex-wrap justify-center gap-2">
          {one('free', isEn ? 'Use free pass' : '무료권으로')}
          {one('credit', isEn ? 'Use 1 credit' : '크레딧 1개로')}
        </div>
      )
    }
    if (!counts) return one(undefined, label)
    return one(counts.free > 0 ? 'free' : 'credit', counts.free > 0 ? (isEn ? `${label} · free pass` : `${label} · 무료권`) : (isEn ? `${label} · 1 credit` : `${label} · 크레딧 1개`))
  }

  const nextParam = typeof window !== 'undefined' ? encodeURIComponent(window.location.pathname) : ''
  const loginHref = isEn ? `/auth/?next=${nextParam}` : `/auth/?next=${nextParam}`

  return (
    <section className="py-8 md:py-12">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        {phase === 'done' && img ? (
          <figure className="text-center">
            <img
              src={card ?? img}
              alt={L.label}
              className="mx-auto w-full max-w-sm rounded-2xl border border-slate-200"
              width={1080}
              height={1920}
            />
            <figcaption className="mt-2 text-[11px] text-slate-400">{L.label}</figcaption>
            <p className="mt-1 text-xs text-slate-500">{L.save}</p>
            <button type="button" disabled={!card} onClick={() => { if (card) void saveOneImage(dataUrlToFile(card, 'kissinskin-beauty-dna.jpg')).then((ok) => setSaveFail(!ok)) }} className="mt-3 min-h-11 rounded-full bg-navy px-6 text-sm font-bold text-white disabled:opacity-50">{isEn ? 'Save image' : '이미지 저장하기'}</button>
            {saveFail && <p role="alert" className="mt-2 text-[13px] font-semibold text-ink break-keep">{saveFailText(isEn)}</p>}
            {tier && (
              <p className="mt-1 text-[11px] text-slate-400">{tier === 'free' ? L.tierFree : L.tierCredit}</p>
            )}
            {!readOnly && (
              <div className="mt-4">
                {genButtons('inline-flex items-center gap-1.5 border border-navy/25 hover:border-navy text-navy px-6 py-2.5 text-sm font-bold transition-colors', L.again, 'refresh')}
                {countLine}
              </div>
            )}
          </figure>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 text-center">
            <h2 className="font-serif text-xl md:text-2xl font-semibold text-navy tracking-tight">{L.title}</h2>
            <p className="text-sm text-slate-600 leading-relaxed mt-2 max-w-md mx-auto">{L.desc}</p>

            {phase === 'loading' ? (
              <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary-dark">
                <span className="material-symbols-outlined animate-spin text-base">progress_activity</span>
                {L.loading}
              </p>
            ) : phase === 'error' ? (
              <div className="mt-5">
                <p className="text-sm text-slate-600">
                  {err === 'login' ? L.errLogin : err === 'topup' ? topupMsg(isEn, L.errTopup) : err === 'unconfigured' ? L.errUnconfigured : err === 'free_used' ? L.errFreeUsed : err === 'choose' ? L.errChoose : L.errRetry}
                </p>
                {err === 'login' ? (
                  <a href={loginHref} className="mt-3 inline-flex items-center gap-2 bg-navy text-white px-6 py-3 text-sm font-bold hover:bg-navy-mid transition-colors">
                    {L.loginCta}
                  </a>
                ) : err === 'topup' ? (
                  <a href="/analysis/?topup=1" className="app-hide mt-3 inline-flex items-center gap-2 bg-navy text-white px-6 py-3 text-sm font-bold hover:bg-navy-mid transition-colors">
                    {isEn ? 'Top up' : '충전하기'}
                  </a>
                ) : err === 'retry' ? (
                  <button type="button" onClick={() => run(true)} className="mt-3 inline-flex items-center gap-2 bg-navy text-white px-6 py-3 text-sm font-bold hover:bg-navy-mid transition-colors">
                    {isEn ? 'Try again' : '다시 시도'}
                  </button>
                ) : err === 'free_used' || err === 'choose' ? (
                  <button type="button" onClick={() => { setPhase('idle'); setErr(null); setRefresh((n) => n + 1) }} className="mt-3 inline-flex items-center gap-2 bg-navy text-white px-6 py-3 text-sm font-bold hover:bg-navy-mid transition-colors">
                    {isEn ? 'Choose again' : '다시 고르기'}
                  </button>
                ) : null}
              </div>
            ) : authLoading ? (
              <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-400">
                <span className="material-symbols-outlined animate-spin text-base">progress_activity</span>
                {isEn ? 'Checking…' : '확인 중…'}
              </p>
            ) : user ? (
              <>
                <div className="mt-5">
                  {genButtons('inline-flex items-center gap-2 bg-navy text-white px-7 py-3.5 text-sm font-bold hover:bg-navy-mid transition-colors', L.cta, 'auto_awesome')}
                </div>
                {countLine}
              </>
            ) : (
              <>
                <a
                  href={loginHref}
                  className="mt-5 inline-flex items-center gap-2 bg-navy text-white px-7 py-3.5 text-sm font-bold hover:bg-navy-mid transition-colors"
                >
                  {L.loginCta}
                  <span className="material-symbols-outlined text-base">auto_awesome</span>
                </a>
                <p className="mt-2.5 text-xs text-slate-500 leading-relaxed max-w-md mx-auto">{L.needLogin}</p>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
