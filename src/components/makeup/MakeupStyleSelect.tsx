// AI 메이크업 — 9스타일 선택 화면 (2026-07-05: 여성 9룩 복원, 3×3 그리드)
// ────────────────────────────────────────────────────────────────────
// 색·모서리·버튼 언어는 theme.ts 한 곳에서 온다(5개 화면 공용).
// 2026-07-27 브랜드 정렬: 보라 그라데이션·글래스 알약을 걷어내고 네이비 단색 위에
// 사진만 색을 갖게 했다. 선택 표시도 흰 링 → 핑크 링(핑크 = 행동·선택).
//
// 카드 이미지(2026-07-12): 무드 그라데이션만으로는 "이 룩이 실제로 어떤 얼굴이 되는지"를
// 못 보여줘 선택이 어렵다 → 룩별 실제 결과 이미지(LOOK_IMAGES.after)를 깔고 그 위에
// 라벨을 얹는다. 이 애프터들은 라이브와 동일한 파이프라인(gpt-image-2 + promptWholeFace)의
// 실제 출력이라 §8 위반이 아니다(가짜 결과 아님). 이미지 로드 실패 시 무드 그라데이션 폴백.
//
// 1개 선택 = 1크레딧 = 결과 1장.

import { useEffect, useState } from 'react'
import { getFreeStatus, type FreeStatus, type PayChoice } from '../../lib/freeStatus'
import { MAKEUP_STYLES, type MakeupStyleId } from '../../lib/makeup/styles'
import { lookImage } from '../../lib/makeup/lookImages'
import {
  NAVY, PRIMARY, screenBg, surfaceStyle, footerScrim,
  btnPrimary, btnPrimaryStyle, stepBar,
} from './theme'

function gtagEvent(name: string, params?: Record<string, unknown>) {
  const w = window as unknown as { gtag?: (...a: unknown[]) => void }
  if (typeof w.gtag === 'function') w.gtag('event', name, params)
}

interface Props {
  /** "생성하기" → 선택된 스타일 id + 사용자가 고른 결제수단(무료권/크레딧, 모르면 undefined) */
  onConfirm: (styleId: MakeupStyleId, pay?: PayChoice) => void
  onBack: () => void
  isEn?: boolean
  /** 진입 시 미리 선택해 둘 스타일 (없으면 첫 스타일) */
  initialStyle?: MakeupStyleId
  /** 미로그인이면 로그인 링크(?next= 포함). 생성 직전 화면이라 여기서도 못박아 준다. */
  loginHref?: string
  /** 9룩 전부 한 번에(컬렉션) — 고르기 어려운 사람에게 "다 해보기"를 같이 보여준다 */
  onCollection?: () => void
  /** 무료권·크레딧이 모두 0일 때 — 생성 대신 결제 화면으로(402 에러를 거치지 않게) */
  onTopup?: (styleId: MakeupStyleId) => void
}

export default function MakeupStyleSelect({ onConfirm, onBack, isEn = false, initialStyle, loginHref, onCollection, onTopup }: Props) {
  const [selected, setSelected] = useState<MakeupStyleId>(initialStyle ?? MAKEUP_STYLES[0].id)
  // 큰 프리뷰에서 비포/애프터를 직접 비교한다. 룩을 바꾸면 애프터로 되돌린다.
  const [showBefore, setShowBefore] = useState(false)
  const selectedStyle = MAKEUP_STYLES.find((s) => s.id === selected) ?? MAKEUP_STYLES[0]
  const preview = lookImage(selected)

  const pick = (id: MakeupStyleId) => { setSelected(id); setShowBefore(false) }

  // 무료권·크레딧은 사용자가 고른다 — 우선순위 없음(운영자 2026-10-21). 우리는 남은 수만 보여 준다.
  const [freeStatus, setFreeStatus] = useState<FreeStatus | null>(null)
  useEffect(() => {
    if (loginHref) return
    let cancelled = false
    getFreeStatus().then((st) => { if (!cancelled) setFreeStatus(st) })
    return () => { cancelled = true }
  }, [loginHref])
  const freeLeft = freeStatus?.makeup.left ?? 0
  const credits = freeStatus?.balance ?? 0
  const empty = !!freeStatus && freeLeft === 0 && credits === 0 && !!onTopup
  const countLine = empty
    ? (isEn ? 'Credits used up · from $0.47 per look' : '크레딧을 다 썼어요 · 1룩 $0.47부터')
    : loginHref
    ? (isEn ? 'Free preview · no sign-up' : '가입 없이 미리보기 무료')
    : !freeStatus
    ? (isEn ? '1 credit · 1 result image' : '1크레딧 = 결과 1장 생성')
    : (isEn
      ? (freeLeft > 0 ? `Free pass ${freeLeft} · Credits ${credits} left` : `Credits ${credits} left (incl. free credits)`)
      : (freeLeft > 0 ? `남은 무료권 ${freeLeft}장 · 크레딧 ${credits}개` : `크레딧 ${credits}개 (가입 무료 크레딧 포함)`))

  const handleConfirm = (pay?: PayChoice) => {
    gtagEvent('style_selected', { style: selected, pay: pay ?? 'unknown' })
    onConfirm(selected, pay)
  }

  const Card = ({ id }: { id: MakeupStyleId }) => {
    const s = MAKEUP_STYLES.find((x) => x.id === id)!
    const img = lookImage(id)
    const isSel = selected === id
    return (
      <button
        type="button"
        onClick={() => pick(id)}
        aria-pressed={isSel}
        className={`style-card group relative w-full rounded-lg aspect-[4/5] p-2.5 flex flex-col justify-end text-left overflow-hidden transition-all ${
          isSel
            ? 'ring-2 ring-offset-2 opacity-100'
            : 'ring-1 ring-white/15 opacity-85 hover:opacity-100'
        }`}
        style={{
          background: s.mood,
          ...(isSel ? { '--tw-ring-color': PRIMARY, '--tw-ring-offset-color': NAVY } as React.CSSProperties : {}),
        }}
      >
        {/* 실제 룩 결과 이미지 — 없거나 실패하면 아래 무드 그라데이션이 그대로 보인다. */}
        {img && (
          <img
            src={img.after}
            alt=""
            aria-hidden
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
          />
        )}

        {/* 하단 스크림 — 흰 텍스트 가독성 (밝은 사진/그라데이션 대비) */}
        <span className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/75 to-transparent" />

        {/* 선택 체크 (우상단 동그라미 체크) */}
        {isSel && (
          <span className="absolute top-1.5 right-1.5 w-5 h-5 flex items-center justify-center text-ink" style={{ background: PRIMARY }}>
            <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>
              check
            </span>
          </span>
        )}

        <span className="relative">
          {isEn ? (
            <span className="block text-white font-extrabold text-[10.5px] leading-tight tracking-tight drop-shadow-md">
              {s.subEn}
            </span>
          ) : (
            <>
              <span className="block text-white font-extrabold text-[12px] leading-tight drop-shadow-md">
                {s.nameKo}
              </span>
              <span className="block text-white/70 text-[7.5px] font-bold tracking-wide mt-0.5 drop-shadow leading-tight">
                {s.subEn}
              </span>
            </>
          )}
        </span>
      </button>
    )
  }

  return (
    <div className="min-h-[100dvh] flex flex-col font-display text-white" style={screenBg}>
      {/* 상단: 뒤로 + 타이틀 + 진행 점 (스타일→셀카→결과) */}
      <header className="sticky top-0 z-30 bg-[#18141a] px-5 py-3.5 flex items-center gap-3 max-w-xl w-full mx-auto">
        <button
          onClick={onBack}
          aria-label={isEn ? 'Back' : '뒤로'}
          className="shrink-0 -ml-1 p-1 text-white/80 hover:text-white transition-colors"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="flex-1 text-center text-sm font-bold uppercase tracking-[0.18em] text-white/85">
          {isEn ? 'AI Makeup' : 'AI 메이크업'}
        </h1>
        <div className="shrink-0 flex items-center gap-1" aria-hidden>
          <span className={stepBar(true)} />
          <span className={stepBar(false)} />
          <span className={stepBar(false)} />
        </div>
      </header>

      {/* 본문: 큰 프리뷰 + 9카드 그리드 */}
      <main className="flex-1 flex flex-col px-5 pt-5 pb-4 max-w-xl w-full mx-auto">
        <h2 className="text-[24px] md:text-[28px] font-extrabold leading-tight tracking-[-0.02em] mb-4 break-keep">
          {isEn ? 'Which makeup shall we try?' : '어떤 메이크업을 입혀볼까요?'}
        </h2>

        {/* ── 선택한 룩의 애프터를 크게 ──
            3×3 썸네일만으론 룩이 실제로 어떤 얼굴이 되는지 판단이 안 된다(모바일에서 카드 폭 ~110px).
            선택 즉시 큰 프리뷰로 보여주고, 비포와 직접 견줘 볼 수 있게 토글을 단다.
            이 이미지들은 라이브와 같은 파이프라인(gpt-image-2 + promptWholeFace)의 실제 출력이다(§8). */}
        {preview && (
          <figure className="relative mx-auto aspect-[4/5] w-full max-w-[max(240px,38vh)] rounded-2xl overflow-hidden mb-3" style={{ background: selectedStyle.mood }}>
            <img
              key={`${selected}-${showBefore ? 'b' : 'a'}`}
              src={showBefore ? preview.before : preview.after}
              alt={
                isEn
                  ? `${selectedStyle.subEn} — ${showBefore ? 'before (bare face)' : 'after'} example`
                  : `${selectedStyle.nameKo} — ${showBefore ? '비포(민낯)' : '애프터'} 예시`
              }
              className="absolute inset-0 h-full w-full object-cover object-[50%_30%]"
              decoding="async"
            />

            {/* 비포/애프터 토글 */}
            <div className="absolute top-2.5 left-2.5 flex bg-black/55 text-[11px] font-extrabold">
              {[
                { key: 'after', label: isEn ? 'After' : '애프터' },
                { key: 'before', label: isEn ? 'Before' : '비포' },
              ].map((t) => {
                const on = (t.key === 'before') === showBefore
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setShowBefore(t.key === 'before')}
                    aria-pressed={on}
                    className={`px-3 py-1.5 transition-colors ${on ? 'bg-white' : 'text-white/70'}`}
                    style={on ? { color: NAVY } : undefined}
                  >
                    {t.label}
                  </button>
                )
              })}
            </div>

            {/* 이건 "내 결과"가 아니라 모델 예시라는 걸 분명히 한다 — 오인 방지.
                2026-09-22: 모델이 **AI 생성 인물**이라는 사실도 함께 밝힌다(EU AI Act Art.50,
                2026-08-02 시행 — 사람처럼 보이는 AI 이미지는 눈에 보이는 고지가 필요하다).
                두 가지를 한 줄에 담는다: 인물은 AI, 메이크업 결과는 진짜 우리 도구 출력. */}
            <span className="absolute top-3.5 right-3 text-[10px] font-bold text-white/70 drop-shadow">
              {isEn ? 'AI model · real output' : 'AI 모델 · 실제 생성 결과'}
            </span>

            <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent" />
            <figcaption className="absolute inset-x-0 bottom-0 p-4">
              <span className="block text-white font-extrabold text-[17px] leading-tight drop-shadow">
                {isEn ? selectedStyle.subEn : selectedStyle.nameKo}
              </span>
              <span className="block text-white/80 text-[12.5px] leading-snug mt-1 drop-shadow">
                {isEn ? selectedStyle.descEn : selectedStyle.descKo}
              </span>
            </figcaption>
          </figure>
        )}

        <p className="text-[12px] text-white/55 mb-2.5 text-center">
          {isEn ? 'Tap a look to preview it' : '카드를 누르면 위에서 크게 볼 수 있어요'}
        </p>

        <div className="grid grid-cols-3 gap-2.5">
          {MAKEUP_STYLES.map((s) => (
            <Card key={s.id} id={s.id} />
          ))}
        </div>
      </main>

      {/* 하단: "1장 생성" 안내 + CTA (sticky) */}
      <footer
        className="sticky bottom-0 px-5 pt-3 pb-6 max-w-xl w-full mx-auto"
        style={footerScrim}
      >
        {/* 생성 직전 화면 — 2026-11-17 가입 전 미리보기 1장(업로드 화면 배너와 같은 톤). */}
        {loginHref && (
          <a
            href={loginHref}
            className="mb-2.5 flex items-center justify-center gap-1.5 px-3 py-2 text-[12px] font-semibold transition-colors hover:brightness-110"
            style={surfaceStyle}
          >
            <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              visibility
            </span>
            {isEn ? (
              <span><span className="font-extrabold">1 free preview</span> without sign-up · save in HD free</span>
            ) : (
              <span><span className="font-extrabold">가입 없이 미리보기 1장</span> · 고화질 저장은 무료 가입</span>
            )}
            <span className="underline underline-offset-2 opacity-80">{isEn ? 'Log in' : '로그인'}</span>
          </a>
        )}
        <p className="text-center text-xs font-bold text-white/80 mb-2.5 inline-flex w-full items-center justify-center gap-1.5">
          <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
            auto_awesome
          </span>
          {countLine}
        </p>
        {empty ? (
          <button
            onClick={() => { gtagEvent('style_selected', { style: selected, pay: 'paywall' }); onTopup!(selected) }}
            className={btnPrimary}
            style={btnPrimaryStyle}
          >
            {isEn ? 'Make this look on my face' : '이 룩, 내 얼굴로 만들기'}
          </button>
        ) : freeStatus && freeLeft > 0 && credits > 0 ? (
          // 둘 다 있으면 사용자가 고른다(우선순위 없음)
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => handleConfirm('free')} className={btnPrimary} style={btnPrimaryStyle}>
              {isEn ? 'Use free pass' : '무료권으로 생성'}
            </button>
            <button onClick={() => handleConfirm('credit')} className={btnPrimary} style={btnPrimaryStyle}>
              {isEn ? 'Use 1 credit' : '크레딧 1개로 생성'}
            </button>
          </div>
        ) : (
          <button
            onClick={() => handleConfirm(freeStatus ? (freeLeft > 0 ? 'free' : 'credit') : undefined)}
            className={btnPrimary}
            style={btnPrimaryStyle}
          >
            {freeStatus && freeLeft > 0
              ? (isEn ? 'Create with free pass' : '무료권으로 생성하기')
              : freeStatus
                ? (isEn ? 'Create with 1 credit' : '크레딧 1개로 생성하기')
                : loginHref
                  ? (isEn ? 'Preview this look free' : '이 룩 무료로 미리보기')
                  : (isEn ? 'Try this style' : '이 스타일로 생성하기')}
          </button>
        )}
        {onCollection && !empty && (
          <button
            onClick={() => { gtagEvent('collection_entry', { from: 'style_select' }); onCollection() }}
            className="app-hide mt-2.5 w-full py-3 text-[13px] font-bold text-white transition-colors hover:bg-white/5"
            style={surfaceStyle}
          >
            {isEn ? 'Or get all 9 looks + grid image · $4.99' : '또는 9룩 전부 + 모아보기 받기 · $4.99'}
          </button>
        )}
      </footer>
    </div>
  )
}
