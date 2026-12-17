// Unified landing primitives for the 4 free-tool quizzes (intro phase only).
// Design language (2026-07-22 개편): 중성 배경 + 사각 단색 버튼 + 6단계 타입 스케일
// (.t-display / .t-h1 / .t-h2 / .t-body / .t-caption / .t-label — src/index.css).
// 도구별 색은 옅은 틴트 '액센트 1점'으로만 쓰고 면을 가득 칠하지 않는다(docs/DESIGN_SYSTEM.md).
// 퀴즈 화면은 QuizScreen, 결과 화면은 IdentityCard + ResultGrid 가 같은 언어를 공유한다.

import type { ReactNode } from 'react'

export type HeroChip = { icon: string; label: string }

/** 히어로 수치 스트립 한 칸 — 값이 먼저, 라벨이 뒤. */
export type HeroStat = { value: string; label: string }

/** 히어로 안에서 바로 답하는 1번 문항. */
export type HeroFirstQuestion = {
  tag: string
  text: string
  options: { key: string | number; label: string; emoji?: string; onSelect: () => void }[]
}

/**
 * 도구 랜딩 히어로 (2026-07-22 구조 개편).
 *
 * 이전 구조: 제목 → 설명 → [테스트 시작] 버튼 → 아이콘 칩 3개.
 * 문제 ① 시작하려면 버튼을 한 번 눌러 화면을 갈아엎어야 했다. 진단 도구에서
 *        이 한 단계가 통째로 이탈 지점이다.
 *      ② 아이콘 칩("약 2분", "무료")은 장식에 가까웠고, 정작 사람이 알고 싶은
 *        "몇 문항이고 결과가 몇 가지냐"는 어디에도 없었다.
 *
 * 바꾼 것:
 * · YouCam 이 업로드존을 히어로에 박아 "시작" 단계를 없앤 것처럼,
 *   **1번 문항을 히어로 안에 그대로 노출**한다. 보기를 누르면 곧바로 2번 문항이다.
 * · 16Personalities 가 규모("10억 회 응시")를 앞세우듯 **수치 스트립**을 올린다.
 *   단, 지어낸 숫자는 쓰지 않는다 — 문항 수·소요 시간·유형 수는 전부 사실이다.
 */
export function ToolHero({
  badge,
  badgeIcon,
  title,
  subtitle,
  startLabel,
  onStart,
  previewHref,
  previewLabel,
  stats,
  firstQuestion,
  heroImages,
  heroImagesNote,
}: {
  badge: string
  badgeIcon: string
  title: ReactNode
  subtitle: ReactNode
  startLabel: string
  onStart: () => void
  previewHref?: string
  previewLabel?: string
  stats: HeroStat[]
  firstQuestion?: HeroFirstQuestion
  /**
   * 히어로 오른쪽에 깔 사진 2~4장 (2026-09-22).
   *
   * 왜: 뷰티 도구인데 첫 화면에 **이미지가 한 장도 없었다.** 1440px 화면에서는 가운데
   * 768px 기둥 하나만 서고 좌우가 통째로 비어, 글만 빽빽한 설문지처럼 보였다(운영자 지적).
   * 우리가 가진 가장 강한 자산은 결과물 사진이므로 그걸 히어로로 끌어올린다.
   * 넘기지 않으면 예전처럼 한 컬럼으로 렌더된다 — 다른 도구를 건드리지 않는다.
   * ⚠ 모바일에선 숨긴다(CSS). 결과·랜딩이 이미 길다는 지적을 받은 상태라 세로를 더 늘리지 않는다.
   */
  heroImages?: string[]
  /** 사진이 사람이면 AI 생성 고지가 필요하다(EU AI Act 2026-08-02). */
  heroImagesNote?: string
}) {
  const hasVisual = Boolean(heroImages && heroImages.length)
  return (
    <section className="relative bg-white py-14 md:py-20">
      <div
        className={`relative mx-auto px-4 sm:px-6 text-center ${
          hasVisual
            ? 'max-w-6xl md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] md:items-center md:gap-12 md:text-left'
            : 'max-w-3xl'
        }`}
      >
        <div>
        <p className="t-eyebrow mb-5 inline-flex items-center gap-2 text-primary-dark">
          <span className="material-symbols-outlined text-sm">{badgeIcon}</span>
          {badge}
        </p>
        <h1 className="t-display mb-5 text-navy text-balance">{title}</h1>
        <p className={`t-body mb-8 max-w-2xl text-slate-600 ${hasVisual ? 'mx-auto md:mx-0' : 'mx-auto'}`}>{subtitle}</p>

        {/* 수치 스트립 — 값이 크고 라벨이 작다. 전부 실제 값이다. */}
        <dl className={`mb-10 flex max-w-lg justify-center divide-x divide-slate-200 border-y border-slate-200 ${hasVisual ? 'mx-auto md:mx-0' : 'mx-auto'}`}>
          {stats.map((s) => (
            <div key={s.label} className="flex-1 px-3 py-4">
              <dd className="t-h2 tabular-nums text-navy">{s.value}</dd>
              <dt className="t-label mt-1 text-slate-500">{s.label}</dt>
            </div>
          ))}
        </dl>

        {firstQuestion ? (
          /* 첫 문항을 여기서 바로 받는다 — "시작" 버튼 단계가 사라진다 */
          <div className={`max-w-xl border border-navy/20 bg-cream p-5 text-left md:p-7 ${hasVisual ? 'mx-auto md:mx-0' : 'mx-auto'}`}>
            <p className="t-eyebrow mb-2 text-primary-dark">{firstQuestion.tag}</p>
            <p className="t-h2 mb-5 text-navy">{firstQuestion.text}</p>
            <div className="flex flex-col gap-2.5">
              {firstQuestion.options.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  onClick={o.onSelect}
                  className="flex w-full items-center gap-3 border border-slate-300 bg-white px-4 py-3.5 text-left transition-colors hover:border-navy"
                >
                  {o.emoji && <span className="shrink-0 text-xl">{o.emoji}</span>}
                  <span className="t-body flex-1 font-semibold text-navy">{o.label}</span>
                  <span className="material-symbols-outlined shrink-0 text-slate-400">arrow_forward</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <button
            onClick={onStart}
            className="rounded-full bg-primary-dark px-10 py-4 text-lg font-bold text-white transition-[filter] hover:brightness-90"
          >
            {startLabel}
          </button>
        )}

        {previewHref && previewLabel && (
          <p className="mt-6">
            <a href={previewHref} className="t-caption font-bold text-navy underline underline-offset-4 hover:text-primary">
              {previewLabel}
            </a>
          </p>
        )}
        </div>

        {hasVisual && (
          <div className="hidden md:block">
            <div className={`grid gap-2 ${heroImages!.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {heroImages!.slice(0, 4).map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  /* 첫 장만 즉시 — 나머지는 접힌 아래일 수 있다 */
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className="aspect-[4/5] w-full rounded-lg object-cover"
                />
              ))}
            </div>
            {heroImagesNote && <p className="t-label mt-2.5 text-slate-500">{heroImagesNote}</p>}
          </div>
        )}
      </div>
    </section>
  )
}

/** "Why it matters" prose section — serif headline, neutral surface. Body is
 * content-specific so callers pass it as children (untouched copy). */
export function ToolWhySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="py-14 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <h2 className="t-h1 text-navy text-center mb-8">
          {title}
        </h2>
        <div className="prose max-w-none t-body text-slate-600 space-y-4">{children}</div>
      </div>
    </section>
  )
}

// Deterministic per-type header height → brick rhythm in the preview masonry.
// 2026-07-22: 그라디언트 색면일 땐 세로로 긴 벽돌이 보기 좋았지만, 단색 옅은 틴트로 바꾸니
// 같은 높이가 '텅 빈 회색 상자'로 읽혔다 → 전체적으로 낮춰 여백을 줄인다.
const TYPE_ASPECTS = ['aspect-[5/4]', 'aspect-square', 'aspect-[4/3]', 'aspect-square']
function typeAspect(key: string) {
  let h = 0
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0
  return TYPE_ASPECTS[Math.abs(h) % TYPE_ASPECTS.length]
}

/** One type-preview card — gradient+emoji header (accent = single point), links
 * to the type result page. Href is preserved verbatim by the caller. */
export function TypePreviewCard({
  href,
  emoji,
  name,
  sub,
  accent,
  image,
  note,
  current = false,
  aspectClass,
  compact = false,
}: {
  href: string
  emoji: string
  name: string
  sub: string
  accent: string
  /** 유형 사진(무드/결과). 없으면 기존 이모지 + 틴트 면으로 폴백한다. */
  image?: string
  /** 사진이 무엇을 가리키는지 한 줄 — 예: 추천 룩 이름. 없으면 표시하지 않는다. */
  note?: string
  /** 지금 보고 있는 유형 — 결과 페이지의 '전체 보기'에서 내 유형을 표시한다. */
  current?: boolean
  /** 높이 고정용 aspect 클래스. 없으면 이름 해시로 벽돌 리듬을 만든다(마소니 전용). */
  aspectClass?: string
  /**
   * 촘촘 모드 — 결과 페이지 하단의 '전체 유형' 그리드처럼 **탐색이 목적**인 자리에 쓴다.
   * 2026-09-22 실측: 16장을 4:5 · 2열로 깔면 모바일에서만 2,682px(화면 3.2개분)를 먹었다.
   * 그 자리는 페이지 끝이라 어차피 대부분 도달하지 못하는데 길이만 잡아먹는다.
   * 정사각 + 3열로 줄이면 같은 16개 링크가 약 1/3 높이에 들어간다(내부링크는 그대로 유지).
   */
  compact?: boolean
}) {
  return (
    <a
      href={href}
      aria-current={current ? 'page' : undefined}
      className={`group block break-inside-avoid overflow-hidden rounded-lg border bg-white transition-colors ${compact ? '' : 'mb-3'} ${
        current ? 'border-navy ring-2 ring-navy/25' : 'border-slate-200 hover:border-navy'
      }`}
    >
      {/* 2026-07-22: 2색 그라디언트 패널 + 그림자 이모지 → 단색 틴트 면.
          그라디언트는 면을 가득 칠해 '액센트 1점' 원칙(docs/DESIGN_SYSTEM.md)을 깨고 있었고,
          카드 16장이 나란히 놓이면 색면 16개가 서로 싸워 목록 전체가 시끄러웠다. */}
      {/* 2026-07-22: 이모지 + 색면이던 자리에 **실제 결과 사진**을 넣는다.
          유형 16개가 전부 이모지 하나로 구분되던 상태라, 목록을 훑어도 무엇이
          어떻게 다른지 보이지 않았다. 우리 최대 자산은 결과물 사진이다. */}
      <div
        className={`relative ${aspectClass ?? typeAspect(name)} flex items-center justify-center overflow-hidden`}
        style={{ background: `color-mix(in srgb, ${accent} 10%, white)` }}
      >
        {image ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <span className="text-6xl md:text-7xl select-none" aria-hidden="true">
            {emoji}
          </span>
        )}
      </div>
      <div className={`border-t border-slate-100 text-center ${compact ? 'px-1.5 py-2' : 'p-3.5'}`}>
        <div className={`font-bold text-navy group-hover:text-primary transition-colors ${compact ? 'text-[11px] leading-tight' : 't-caption'}`}>
          {name}
        </div>
        <div className={`text-slate-400 ${compact ? 'text-[10px] font-bold tracking-wider mt-0.5' : 't-eyebrow mt-1'}`}>{sub}</div>
        {/* 사진이 무엇인지 밝힌다. 유형이 다른데 추천 룩이 같을 수 있으므로,
            적어 두지 않으면 겹치는 게 실수처럼 보인다. */}
        {note && <div className="t-label mt-1.5 text-slate-500">{note}</div>}
      </div>
    </a>
  )
}

/** Section wrapping the Pinterest-style type-preview masonry + a bottom CTA. */
export function TypePreviewSection({
  id,
  title,
  subtitle,
  columnsClass = 'columns-2 md:columns-4',
  children,
  startLabel,
  onStart,
  toolbar,
}: {
  id?: string
  title: string
  subtitle: string
  columnsClass?: string
  /** 제목과 카드 사이(예: 여성/남성 전환) */
  toolbar?: ReactNode
  children: ReactNode
  startLabel: string
  onStart: () => void
}) {
  return (
    <section id={id} className="py-14 bg-background-light">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <h2 className="t-h1 text-navy mb-2">
            {title}
          </h2>
          <p className="t-caption text-slate-500">{subtitle}</p>
          {toolbar && <div className="mt-5 flex justify-center">{toolbar}</div>}
        </div>
        <div className={`${columnsClass} gap-3 [column-fill:_balance]`}>{children}</div>
        <div className="text-center mt-10">
          <button
            onClick={onStart}
            className="rounded-full bg-primary-dark hover:brightness-90 text-white px-10 py-4 text-lg font-bold inline-flex items-center gap-2 transition-[filter]"
          >
            {startLabel}
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
        </div>
      </div>
    </section>
  )
}
