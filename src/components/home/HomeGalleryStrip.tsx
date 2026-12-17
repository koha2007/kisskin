// 홈 "오늘의 하트" (2026-11-02 → 11-11 네 문 바로 아래로 · 11-17 이름 "오늘의 하트 룩"→"오늘의 하트")
// 2026-11-17 운영자: "제일 마지막에 올린 이미지가 메인에" → 하트순 대신 최신순. "카드만 보이게" — 기능 탭·기능 배지·예시 표시를 빼고 4:5 카드 전체를 보여 준다(하트 수는 카드 아래).
// 운영자 11/11: "메이크업 밑에 사용자 결과 이미지 올리고 하트 많이 받은 사람 기프트 — 기프트는 아직, 참가 데이터부터."
// 하트순 · 기능 탭(전체/9가지/럭키/페인팅/헤어). 승인 사진이 HOME_MIN_POSTS 장 미만이면 사진 띠 대신
// 참여 안내 한 줄(빈 띠로 메인이 비어 보이지 않게). 선물·순위 문구는 아직 넣지 않는다.
// 2026-12-17 리디자인: HomeHearts 안으로 들어감 — 바깥 여백·큰 제목은 부모가 맡는다.
// 2026-12-17 운영자: "직업군 카드도 배치, 다양하게 테스트한 걸 사용자들이 보면 좋겠다" → 가로 띠를 모아보기로.
//   갤러리 카드 + 직업 카드 12장 + 이상형 사진 6장을 섞어서. PC 6칸×2줄(더 보기로 나머지), 모바일은 2줄을 옆으로 넘긴다.
//   갤러리 카드 = 하트 수·크게 보기, 시험 이미지 = 기능 이름·그 기능으로 이동(하트 없음 — 고객이 올린 것처럼 보이지 않게).
import { useEffect, useState } from 'react'
import { trackEvent } from '../../lib/analytics'
import { fetchGallery, galleryAction, lookLabel, SOURCE_LABEL, thumbFallback, type GalleryPost } from '../../lib/gallery'
import { JOB_EXAMPLES, jobExampleSrc } from '../../lib/job-card/examples'
import { smImg } from '../../lib/smImage'
import GalleryLightbox from '../gallery/GalleryLightbox'

interface Test { key: string; img: string; ko: string; en: string; kind: 'job' | 'ideal' }
const JOB_NAMES: Record<string, [string, string]> = {
  firefighter: ['소방관', 'Firefighter'], 'white-hacker': ['화이트 해커', 'White Hacker'], 'makeup-artist': ['메이크업 아티스트', 'Makeup Artist'], surgeon: ['외과 의사', 'Surgeon'],
  'kpop-performer': ['K-pop 퍼포머', 'K-pop Performer'], archmage: ['대마법사', 'Archmage'], pilot: ['파일럿', 'Pilot'], chef: ['셰프', 'Chef'],
  detective: ['탐정', 'Detective'], racer: ['레이싱 드라이버', 'Racing Driver'], 'tarot-master': ['타로 마스터', 'Tarot Master'], astronaut: ['우주비행사', 'Astronaut'],
}
// JOB_NAMES 순서 = 보이는 순서. 위쪽 탭에서 크게 나오지 않는 4장이 앞.
const JOBS: Test[] = Object.keys(JOB_NAMES).flatMap((id) => {
  const x = JOB_EXAMPLES.find((j) => j.id === id)
  return x ? [{ key: `job:${id}`, img: jobExampleSrc(x.file), ko: JOB_NAMES[id][0], en: JOB_NAMES[id][1], kind: 'job' as const }] : []
})
const IDEALS: Test[] = ([
  ['f-wolf-hongdae', '홍대 밤거리', 'Hongdae at night'], ['m-bunny-popup', '팝업 스토어', 'Pop-up store'], ['f-blackcat-amusement', '놀이공원', 'Amusement park'],
  ['m-fox-hanbok', '한복 나들이', 'Hanbok date'], ['m-deer-winter', '겨울 데이트', 'Winter date'], ['f-golden-photobooth', '포토부스', 'Photo booth'],
] as const).map(([f, ko, en]) => ({ key: `ideal:${f}`, img: `/ideal-type/samples/ex-${f}.webp?v=20261126`, ko, en, kind: 'ideal' as const }))
const KIND = { job: { ko: '직업 카드', en: 'Job Card', path: '/tools/job-card/' }, ideal: { ko: '이상형 옆에 선 나', en: 'Me & My Ideal Type', path: '/tools/ideal-type/photo/' } }

/** 갤러리 · 직업 · 갤러리 · 이상형 · 갤러리 · 직업 … 순으로 섞는다(비슷한 얼굴이 붙어 나오지 않게) */
function mix(posts: GalleryPost[]): (GalleryPost | Test)[] {
  const q = { g: [...posts], j: [...JOBS], i: [...IDEALS] }
  const out: (GalleryPost | Test)[] = []
  while (q.g.length + q.j.length + q.i.length) for (const k of ['g', 'j', 'g', 'i', 'g', 'j'] as const) { const x = q[k].shift(); if (x) out.push(x) }
  return out
}
const PC_FIRST = 12
const FRAME = 'aspect-[4/5] w-full rounded-xl object-cover'
const AI = <span className="absolute right-1.5 top-1.5 rounded-full bg-black/55 px-1.5 py-0.5 text-[10px] font-bold text-white">AI</span>

export default function HomeGalleryStrip({ isEn }: { isEn: boolean }) {
  const [all, setAll] = useState<GalleryPost[] | null>(null)
  // 2026-11-17 누르면 크게 보기(갤러리로 이동하지 않고 그 자리에서) + 하트
  const [hearted, setHearted] = useState<string[]>([])
  const [openIdx, setOpenIdx] = useState<number | null>(null)
  const [more, setMore] = useState(false)
  useEffect(() => {
    let off = false
    void fetchGallery({ sort: 'new' }).then((d) => { if (!off) { setAll(d?.posts ?? []); setHearted(d?.hearted ?? []) } })
    return () => { off = true }
  }, [])
  const href = isEn ? '/en/gallery/' : '/gallery/'
  const heart = async (id: string) => {
    const r = await galleryAction(id, 'heart')
    if (r === 'login') { window.location.href = '/auth?next=' + encodeURIComponent(window.location.pathname); return }
    if (!r || typeof r.hearted !== 'boolean') return
    setHearted((h) => (r.hearted ? [...h, id] : h.filter((x) => x !== id)))
    setAll((a) => a && a.map((p) => (p.id === id ? { ...p, hearts: r.hearts ?? p.hearts } : p)))
    if (r.hearted) trackEvent('gallery_heart', { id, from: 'home' })
  }
  const posts = (all ?? []).slice(0, 15)
  // 불러오는 동안 같은 크기의 빈 칸으로 자리를 잡는다(아래가 밀리지 않게)
  const items: (GalleryPost | Test | null)[] = all === null ? Array.from({ length: PC_FIRST }, () => null) : mix(posts)
  return (
    <section aria-label={isEn ? 'Results we tested' : '다양하게 해 본 결과'} className="text-ink">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h3 className="rd-h3 break-keep md:!text-2xl">{isEn ? 'Different faces, different results' : '이렇게 다양하게 해 봤어요'}</h3>
        <a href={href} className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold underline underline-offset-4">{isEn ? 'Gallery →' : '갤러리 →'}</a>
      </div>
      <ul aria-busy={all === null} className="mt-3 grid auto-cols-[128px] grid-flow-col grid-rows-2 gap-x-2.5 gap-y-3 overflow-x-auto pb-2 -mx-5 px-5 md:mx-0 md:grid-flow-row md:auto-cols-auto md:grid-cols-6 md:grid-rows-none md:gap-x-4 md:gap-y-5 md:overflow-visible md:px-0">
        {items.map((p, i) => {
          const hide = !more && i >= PC_FIRST ? 'md:hidden' : ''
          if (!p) return <li key={i} aria-hidden="true"><div className={`${FRAME} bg-white`} /><div className="mt-1.5 h-[34px]" /></li>
          if ('kind' in p) {
            const k = KIND[p.kind]
            const name = isEn ? p.en : p.ko
            return (
              <li key={p.key} className={hide}>
                <a href={`${isEn ? '/en' : ''}${k.path}`} onClick={() => trackEvent('select_promotion', { creative_slot: 'home_gallery', promotion_id: p.key })} className="group block">
                  <span className="relative block overflow-hidden rounded-xl">
                    <img {...smImg(p.img)} alt={isEn ? `${k.en}: ${name}, AI-generated example` : `${k.ko} ${name}, AI 생성 예시`} width={176} height={220} loading="lazy" decoding="async" className={`${FRAME} object-[50%_15%] transition-transform duration-500 group-hover:scale-[1.03]`} />
                    {AI}
                  </span>
                  <Caption name={name} tool={isEn ? k.en : k.ko} />
                </a>
              </li>
            )
          }
          const tool = isEn ? SOURCE_LABEL[p.source].en : SOURCE_LABEL[p.source].ko
          const look = lookLabel(p.source, p.lookId, isEn)
          const idx = posts.indexOf(p)
          return (
            <li key={p.id} className={hide}>
              <button type="button" onClick={() => { trackEvent('select_promotion', { creative_slot: 'home_gallery', promotion_id: p.source }); setOpenIdx(idx) }} className="block w-full cursor-zoom-in text-left">
                <span className="relative block">
                  <img src={p.thumb ?? p.image} onError={thumbFallback(p)} width={176} height={220} loading="lazy" decoding="async" alt={p.sample ? (isEn ? `${tool} ${look}, sample on an AI-generated model` : `${tool} ${look}, AI 생성 모델 예시`) : isEn ? `${tool} ${look}, AI result on a real selfie` : `${tool} ${look}, 실제 셀카로 만든 AI 결과`} className={FRAME} />
                  {AI}
                </span>
                <Caption name={look || tool} tool={look ? tool : ''} hearts={p.hearts} />
              </button>
            </li>
          )
        })}
      </ul>
      {!more && items.length > PC_FIRST && (
        <button type="button" onClick={() => { setMore(true); trackEvent('select_promotion', { creative_slot: 'home_gallery', promotion_id: 'more' }) }} className="mx-auto mt-6 hidden min-h-11 items-center rounded-full border border-ink bg-white px-6 text-[15px] font-semibold hover:bg-accent-soft md:flex">
          {isEn ? `Show ${items.length - PC_FIRST} more` : `${items.length - PC_FIRST}장 더 보기`}
        </button>
      )}
      {openIdx !== null && (
        <GalleryLightbox
          posts={posts}
          index={openIdx}
          hearted={hearted}
          isEn={isEn}
          onIndex={setOpenIdx}
          onClose={() => setOpenIdx(null)}
          onHeart={(id) => void heart(id)}
          footerLink={{ href, label: isEn ? 'See the whole gallery →' : '하트 갤러리 전체 보기 →' }}
        />
      )}
    </section>
  )
}

function Caption({ name, tool, hearts }: { name: string; tool: string; hearts?: number }) {
  return (
    <span className="mt-1.5 flex min-h-[34px] items-start justify-between gap-1">
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-bold leading-tight">{name}</span>
        <span className="block truncate text-xs leading-tight text-muted">{tool}</span>
      </span>
      {hearts !== undefined && <span className="flex shrink-0 items-center gap-0.5 text-xs font-bold"><span className="material-symbols-outlined !text-[13px] text-primary-dark" aria-hidden="true" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>{hearts}</span>}
    </span>
  )
}
