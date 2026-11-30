// 홈 — "이렇게 받아요" 시연 영상 (2026-10-12)
// ────────────────────────────────────────────────────────────────────
// 운영자: "사용자들이 사용법과 결과물을 모른다." → 9룩 컬렉션 실제 화면을 처음부터 끝까지
// 녹화한 영상(셀카 고르기 → $4.99 → 9룩 생성 → 모아보기 → 낱장)을 홈 한가운데 둔다.
// 영상은 실제 사이트 화면을 Playwright 로 녹화한 것. 얼굴은 9룩 카드와 같은 AI 생성 모델이고,
// 결과는 그 사진에 도구를 실제로 돌린 출력(LOOK_IMAGES)이다 — 꾸민 결과가 아니다. 결제창 화면만 잘랐다.
// 다시 만들 때: scripts/rec-collection-demo.mjs(가짜 세션 + makeup-edit 를 룩 애프터로 응답) → ffmpeg 로
// 흰 로딩 구간을 잘라 public/demo/collection-{ko,en}.mp4.
//
// 화면에 들어올 때만 받아서 재생(preload=none) — 홈 첫 로딩에 330KB 를 얹지 않는다.
import { useEffect, useRef } from 'react'

function gtagEvent(name: string, params?: Record<string, unknown>) {
  const w = window as unknown as { gtag?: (...a: unknown[]) => void }
  if (typeof w.gtag === 'function') w.gtag('event', name, params)
}

export default function CollectionDemo({ isEn }: { isEn: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const lang = isEn ? 'en' : 'ko'

  useEffect(() => {
    const v = ref.current
    if (!v || typeof IntersectionObserver === 'undefined') return
    let started = false
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!v.src) v.src = `/demo/collection-${lang}.mp4?v=20261102`
        v.play().catch(() => {})
        if (!started) { started = true; gtagEvent('home_demo_view', { lang }) }
      } else v.pause()
    }, { threshold: 0.4 })
    io.observe(v)
    return () => io.disconnect()
  }, [lang])

  // 11/30 운영자: 오른쪽은 '사용법' + '처음으로'(영상 처음부터) 두 개만 — 제목·3단계 삭제
  const restart = () => {
    const v = ref.current; if (!v) return
    if (!v.src) v.src = `/demo/collection-${lang}.mp4?v=20261102`
    v.currentTime = 0
    v.play().catch(() => {})
    gtagEvent('home_demo_restart', { lang })
  }
  // 11/30 운영자: '사용법'과 '처음으로' 같은 크기
  const pill = 'inline-flex h-11 w-[132px] items-center justify-center gap-1.5 rounded-full border-[1.5px] text-sm font-extrabold md:h-12 md:w-[160px] md:text-base'
  return (
    <section id="demo" className="bg-cream scroll-mt-16 text-navy" aria-labelledby="demo-title">
      <div className="mx-auto flex max-w-[1120px] items-center gap-3.5 px-5 py-6 md:gap-16 md:px-4 md:py-11">
        <figure className="w-[132px] shrink-0 md:w-[250px]">
          <div className="rounded-[28px] bg-navy p-1.5">
            <video ref={ref} poster={`/demo/collection-${lang}.webp?v=20261102`} muted loop playsInline controls preload="none" width={390} height={844}
              aria-label={isEn ? 'Screen recording: creating a 9-look collection from one selfie' : '화면 녹화: 셀카 한 장으로 9룩 컬렉션 만들기'}
              className="block aspect-[390/844] w-full rounded-[22px] bg-navy object-cover" />
          </div>
          <figcaption className="mt-2 text-center text-[11.5px] leading-snug break-keep">
            {isEn ? 'AI-generated model' : 'AI 생성 모델'}
          </figcaption>
        </figure>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-3 md:gap-4">
          <h2 id="demo-title" className={`${pill} border-primary bg-primary`}>{isEn ? 'How it works' : '사용법'}</h2>
          <button type="button" onClick={restart} className={`${pill} border-navy bg-white`}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">replay</span>
            {isEn ? 'Watch from the start' : '처음으로'}
          </button>
        </div>
      </div>
    </section>
  )
}
