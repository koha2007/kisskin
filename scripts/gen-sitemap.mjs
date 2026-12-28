#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════
// sitemap.xml 자동 생성 — 뉴스·가이드·리뷰 "상세" URL 을 데이터에서 동기화
// ────────────────────────────────────────────────────────────────────
// 왜: 지금까지 public/sitemap.xml 을 손으로 관리해 코드와 어긋났다(예: 뉴스
//     30편인데 사이트맵엔 28편만). 자동 발행하려면 새 글이 반드시 사이트맵에
//     들어가야 색인되므로, 콘텐츠 상세 URL 을 데이터 기준으로 재생성한다.
//
// 방식(파일 수술 — SEO 회귀 위험 최소화):
//   1) 기존 sitemap.xml 을 읽어 정적/도구/허브 <url> 블록은 "그대로" 보존
//   2) 콘텐츠 상세( /news|guides|reviews/{slug}/ , /en/... )블록만 제거
//   3) items.ts / posts.ts + en 슬러그셋에서 {slug,date,featured} 추출해 재생성
//   4) </urlset> 앞에 삽입
//
// 순수 Node(정규식 파싱) — TS 런타임 불필요라 어떤 Node 버전/CF 빌드에서도 동작.
// 데이터가 기계 생성으로 바뀌어도 `slug: '...'` / `date: '...'` 형식만 지키면 됨.
// 빌드 첫 단계로 실행(package.json) → public/ 이 dist 로 복사되기 전에 최신화.
// ════════════════════════════════════════════════════════════════════
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SITE = 'https://kissinskin.net'
const SITEMAP = resolve('public/sitemap.xml')

// ⭐ 얕은 클론에서는 **아무것도 하지 않고 끝낸다.**
//
// 왜: 이 스크립트의 lastmod 는 전부 `git log -1 --format=%cs -- <소스>` 에 기댄다.
// 그런데 깊이 1 클론에는 커밋이 하나뿐이고 그 커밋에 부모가 없어서, git 은 **모든
// 파일이 그 커밋에서 바뀐 것으로** 취급한다 → 어떤 파일을 물어도 배포 커밋 날짜
// (=오늘)를 돌려준다. 그 결과 사이트맵 291개 URL 이 전부 "오늘 수정됨"이 된다.
//
// 실제로 2026-08-15 에 이 일이 일어났다. 로컬·CI 가 만들어 커밋한 올바른 사이트맵
// (privacy 2026-08-09 등)을 **Cloudflare Pages 빌드가 매번 덮어쓰며** 전부 오늘로
// 바꾸고 있었다. 고치지도 않은 페이지가 매일 "오늘 수정됨"이라 주장하면 구글은
// 이 신호를 통째로 무시한다 — 미색인 90개를 붙들고 있는 마당에 재크롤 신호를
// 스스로 태우는 짓이다. (33ebcce 가 GitHub Actions 쪽에서 고친 것과 같은 병인데,
// Cloudflare 빌드에는 fetch-depth 를 지정할 방법이 없어 여기서 막는다.)
//
// 커밋된 sitemap.xml 을 그대로 두는 게 항상 옳다: daily-news.yml 이 fetch-depth: 0
// 으로 매일 재생성해 커밋하고, 로컬 빌드(전체 히스토리)도 마찬가지다. 얕은 클론은
// 그 파일을 개선할 정보가 없고 망가뜨릴 수만 있다.
function historyUsable() {
  try {
    return execFileSync('git', ['rev-parse', '--is-shallow-repository'], { encoding: 'utf8' }).trim() !== 'true'
  } catch {
    return false // git 이 없는 빌드 환경 — 역시 커밋된 파일을 신뢰한다
  }
}
if (!historyUsable()) {
  console.log('[gen-sitemap] 얕은 클론(또는 git 없음) — 커밋된 sitemap.xml 을 그대로 사용합니다.')
  console.log('  (git 히스토리가 없으면 모든 lastmod 가 오늘로 찍혀 사이트맵이 거짓말을 합니다.)')
  process.exit(0)
}

// content type → { 데이터 파일, en 슬러그 파일+상수, URL base }
// enOnly* 는 "한국어 원본이 없는 영문 오리지널" 이 있는 타입만 채운다 — 아래 EN-ONLY 블록 참고.
//
// ⭐ enabled: 이 섹션을 사이트맵에 넣을지 — **다시 켜려면 false 를 true 로 바꾸기만 하면 된다.**
// ────────────────────────────────────────────────────────────────────
// 2026-07-28. 가이드·리뷰는 상단 네비에서 내린 뒤로 사실상 운영을 쉬고 있다. 링크 그래프를
// 실측하니 두 섹션(한글 34 + 영문 10 = 44개)이 **사이트의 나머지와 완전히 끊긴 섬**이었다 —
// /guides/ 로 향하는 링크 24개가 전부 가이드 글 자신, /reviews/ 10개도 전부 리뷰 글 자신.
// 반면 /news/·/products/·/tools/ 는 각각 155개 페이지에서 링크를 받는다.
// 색인될 가망이 없는 URL 44개를 사이트맵에 남겨 두면 그 자체가 품질 신호를 깎으므로 뺀다.
//
// ⚠️ 페이지를 지우는 게 아니다. 라우트·데이터·프리렌더는 전부 그대로라 URL 은 계속 200 을
//    준다. 이미 색인된 글도 색인에서 사라지지 않는다 — 재크롤 우선순위만 내려간다.
//    (blog 처럼 410 으로 죽인 것과는 전혀 다른 조치. 되돌리는 데 드는 비용이 0 이다.)
// 다시 켤 때: enabled 를 true 로 → 빌드하면 허브·상세 URL 이 전부 되살아난다. 그 다음
//    서치콘솔에서 사이트맵 재제출 + 네비/푸터에 링크를 붙여 섬 상태를 먼저 풀 것.
// 2026-12-25: 다시 켰다. 서치콘솔에서 노출이 가장 많은 글이 여기 있었다(립스틱 비교·쿠션 비교·노메이크업 가이드).
//    /concerns/ 허브와 푸터가 세 허브를 모두 잇고 있어 더 이상 섬이 아니다.
const TYPES = [
  { base: 'news',     enabled: true,  hubFreq: 'monthly', data: 'src/lib/news/items.ts',       enFile: 'src/lib/news/enSlugs.ts',       enConst: 'EN_NEWS_SLUGS' },
  { base: 'products', enabled: true,  hubFreq: 'monthly',  data: 'src/lib/products/items.ts',    enFile: 'src/lib/products/enSlugs.ts',    enConst: 'EN_PRODUCT_SLUGS' },
  { base: 'guides',   enabled: true, hubFreq: 'monthly', data: 'src/lib/guides/posts.ts',     enFile: 'src/lib/guides/enSlugs.ts',     enConst: 'EN_GUIDE_SLUGS',
    enData: 'src/lib/guides/posts.en.ts', enOnlyFile: 'src/lib/guides/enOnlySlugs.ts', enOnlyConst: 'EN_ONLY_GUIDE_SLUGS' },
  { base: 'reviews',  enabled: true, hubFreq: 'monthly', data: 'src/lib/reviews/posts.ts',    enFile: 'src/lib/reviews/enSlugs.ts',     enConst: 'EN_REVIEW_SLUGS' },
]

// 데이터 TS 에서 각 아이템의 {slug,date,featured} 추출.
// slug 는 아이템의 시작점 — 다음 slug 전까지를 한 아이템 슬라이스로 보고 date/featured 를 읽는다.
function parseContent(file) {
  const s = readFileSync(resolve(file), 'utf8')
  const marks = [...s.matchAll(/slug:\s*'([^']+)'/g)].map((m) => ({ slug: m[1], idx: m.index }))
  return marks.map((mk, i) => {
    const chunk = s.slice(mk.idx, i + 1 < marks.length ? marks[i + 1].idx : s.length)
    const d = chunk.match(/date:\s*'([^']+)'/)
    return { slug: mk.slug, date: d ? d[1] : null, featured: /featured:\s*true/.test(chunk) }
  })
}

// export const NAME = [ '...', '...' ] → Set<slug>
function parseSlugSet(file, name) {
  const s = readFileSync(resolve(file), 'utf8')
  const m = s.match(new RegExp(name + '\\s*=\\s*\\[([\\s\\S]*?)\\]'))
  if (!m) return new Set()
  return new Set([...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]))
}

const alt = (koLoc, enLoc) =>
  `<xhtml:link rel="alternate" hreflang="ko" href="${koLoc}" />` +
  `<xhtml:link rel="alternate" hreflang="en" href="${enLoc}" />` +
  `<xhtml:link rel="alternate" hreflang="x-default" href="${koLoc}" />`

function urlBlock(loc, lastmod, priority, alternates = '') {
  return `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod><changefreq>monthly</changefreq><priority>${priority}</priority>${alternates}</url>`
}

// gitDate 는 상세 블록(아래 DETAIL_TEMPLATES)과 정적/도구 lastmod 양쪽이 쓴다.
// 상세 블록이 먼저 만들어지므로 정의가 그 뒤에 있으면 gitDateCache 가 TDZ 에 걸린다
// — 그래서 여기로 올렸다.
const gitDateCache = new Map()
function gitDate(files) {
  const key = files.join('|')
  if (gitDateCache.has(key)) return gitDateCache.get(key)
  let out = null
  try {
    const r = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...files], { encoding: 'utf8' }).trim()
    if (/^\d{4}-\d{2}-\d{2}$/.test(r)) out = r
  } catch { /* 파일이 아직 없거나 git 이 없는 환경 — 기존 날짜를 그대로 둔다 */ }
  gitDateCache.set(key, out)
  return out
}

// 상세 페이지를 렌더하는 템플릿. 상세의 lastmod 는 **콘텐츠 날짜와 템플릿 커밋일 중
// 더 나중 것**이어야 한다.
//
// 왜: 예전엔 `it.date`(콘텐츠 발행일)만 썼다. 그래서 2026-08-15 에 제품 상세를
// 크게 고쳤는데도(히어로 축소·구매 섹션 이동·Product 스키마에서 image 제거)
// 사이트맵의 제품 90개는 7/08·8/07 같은 옛 날짜 그대로였다 — 구글에겐 "안 바뀐
// 페이지"였다. 이 파일이 정적·도구 URL 에 이미 쓰는 원칙(소스의 마지막 커밋일)을
// 상세에도 그대로 적용하는 것이고, 새 규칙이 아니라 빠져 있던 곳을 맞추는 것이다.
//
// ⚠️ 네이버·Bing 은 IndexNow 로 직접 알릴 수 있지만 **구글은 IndexNow 를 지원하지
//    않는다.** 구글이 재크롤링을 판단하는 신호가 사실상 이 lastmod 하나뿐이라,
//    여기가 안 움직이면 템플릿 수정은 구글에 영영 전달되지 않는다.
const DETAIL_TEMPLATES = {
  news: ['src/pages/NewsArticle.tsx'],
  products: ['src/pages/ProductShowcase.tsx'],
  guides: ['src/pages/GuidesArticle.tsx'],
  reviews: ['src/pages/ReviewsArticle.tsx'],
}

/** 콘텐츠 날짜와 템플릿 커밋일 중 더 나중 것(둘 다 YYYY-MM-DD 라 문자열 비교로 충분). */
function detailLastmod(base, contentDate) {
  const t = gitDate(DETAIL_TEMPLATES[base] ?? [])
  return t && t > contentDate ? t : contentDate
}

// ── 콘텐츠 블록 생성 ──
const blocks = []
const summary = {}
for (const t of TYPES) {
  // 꺼진 섹션은 상세도 허브도 만들지 않는다. 기존 블록은 아래 제거 패스가 걷어내므로
  // "안 만든다" 만으로 사이트맵에서 완전히 빠진다(파일에 흔적이 남지 않는다).
  if (!t.enabled) { summary[t.base] = { ko: 0, en: 0, off: true }; continue }

  const items = parseContent(t.data).filter((it) => it.slug && it.date)
  const enSet = parseSlugSet(t.enFile, t.enConst)
  items.sort((a, b) => (a.date < b.date ? 1 : -1)) // 최신순
  let ko = 0, en = 0
  for (const it of items) {
    const koLoc = `${SITE}/${t.base}/${it.slug}/`
    const hasEn = enSet.has(it.slug)
    if (hasEn) {
      const enLoc = `${SITE}/en/${t.base}/${it.slug}/`
      blocks.push(urlBlock(koLoc, detailLastmod(t.base, it.date), it.featured ? '0.8' : '0.7', alt(koLoc, enLoc)))
      blocks.push(urlBlock(enLoc, detailLastmod(t.base, it.date), '0.7', alt(koLoc, enLoc)))
      ko++; en++
    } else {
      blocks.push(urlBlock(koLoc, detailLastmod(t.base, it.date), it.featured ? '0.8' : '0.7'))
      ko++
    }
  }

  // ── EN-ONLY: 한국어 원본이 없는 영문 오리지널 ──
  // 위 루프는 한국어 데이터(t.data)를 기준으로 돌기 때문에, 한국어 짝이 없는 글은 여기에
  // 아예 등장하지 않는다 → 따로 훑지 않으면 사이트맵에서 통째로 빠진다(실제로 빠져 있었다).
  // hreflang 은 붙이지 않는다 — 짝이 없으므로 ko/x-default 를 쓰면 404 를 가리키게 된다.
  if (t.enOnlyFile) {
    const enOnly = parseSlugSet(t.enOnlyFile, t.enOnlyConst)
    const bySlug = new Map(parseContent(t.enData).map((it) => [it.slug, it]))
    for (const slug of [...enOnly].sort()) {
      const it = bySlug.get(slug)
      if (!it || !it.date) {
        console.error(`[gen-sitemap] ${t.enOnlyConst} 의 '${slug}' 를 ${t.enData} 에서 찾지 못했습니다 — 중단`)
        process.exit(1)
      }
      blocks.push(urlBlock(`${SITE}/en/${t.base}/${slug}/`, detailLastmod(t.base, it.date), it.featured ? '0.8' : '0.7'))
      en++
    }
  }

  summary[t.base] = { ko, en }
}

// ── 메이크업 클래스(/class/) — 2026-10-10 ──
// 데이터가 TS 가 아니라 JSON(src/lib/class/lessons.json, gen-class.mjs 가 매주 덧붙임)이라
// TYPES 와 따로 처리한다. 모든 편이 KO+EN 짝으로 발행된다.
{
  const lessons = JSON.parse(readFileSync(resolve('src/lib/class/lessons.json'), 'utf8'))
  const tpl = gitDate(['src/pages/ClassLesson.tsx', 'src/pages/LookHowTo.tsx'])
  let n = 0
  for (const l of lessons) {
    const koLoc = `${SITE}/class/${l.slug}/`
    const enLoc = `${SITE}/en/class/${l.slug}/`
    const own = gitDate([`public/class/charts/${l.slug}.webp`])
    const lastmod = [l.publishedAt, tpl, own].filter(Boolean).sort().pop()
    blocks.push(urlBlock(koLoc, lastmod, '0.8', alt(koLoc, enLoc)))
    blocks.push(urlBlock(enLoc, lastmod, '0.7', alt(koLoc, enLoc)))
    n++
  }
  summary.class = { ko: n, en: n }
}

// ── 기존 sitemap 에서 콘텐츠 상세 + 허브 블록을 제거하고 새 블록 삽입 ──
// 허브(/news/ 등)까지 이 스크립트가 소유하게 된 건 2026-07-28 부터다. 그래야 섹션을
// 껐다 켜는 게 enabled 한 줄로 끝난다 — 손으로 관리하면 끄는 건 되지만 켜는 쪽에서
// 지워진 허브 블록을 사람이 기억해 되살려야 한다.
const DETAIL = /^\/(en\/)?(news|products|guides|reviews|class)\/[^/]+\/$/
const HUB = /^\/(en\/)?(news|products|guides|reviews|class)\/$/
let xml = readFileSync(SITEMAP, 'utf8')

let removed = 0
xml = xml.replace(/^[ \t]*<url>[\s\S]*?<\/url>[ \t]*\n?/gm, (block) => {
  const loc = (block.match(/<loc>([^<]+)<\/loc>/) || [])[1] || ''
  const path = loc.replace(SITE, '')
  if (DETAIL.test(path) || HUB.test(path)) { removed++; return '' }
  return block
})
// 허브 블록을 걷어내면 그 위의 손으로 적은 주석만 남는다 — 같이 지운다.
xml = xml.replace(/^[ \t]*<!--\s*(EN\s+)?(News|Makeup Products|Guides|Reviews)\s+(Hub|Articles)\s*-->[ \t]*\n?/gm, '')

// ── 정적/도구 URL 의 <lastmod> 를 git 커밋 날짜로 갱신 ──
// 왜: 이 블록들은 위에서 "그대로 보존"되기 때문에 손으로 적은 날짜가 그대로 굳는다.
//     2026-07-20 기준 홈이 2026-05-15, 도구 결과 31개가 5월 날짜였다 — 그날 실제로
//     레이아웃을 바꿨는데도 구글엔 "안 바뀐 페이지"로 보인다. lastmod 가 안 움직이면
//     사이트맵 재제출은 아무 일도 하지 않는다.
// 방식: URL → 그 라우트를 실제로 렌더하는 소스 경로들 → 그중 최신 커밋 날짜(%cs).
//     매 빌드마다 오늘 날짜를 찍지 않는다 — 그러면 lastmod 가 거짓말이 되고
//     구글이 이 신호를 통째로 무시하게 된다. 실제로 코드가 바뀐 날만 움직인다.
// 제외: pages/+Head.tsx · pages/+config.ts 같은 전역 파일은 매핑에 넣지 않는다.
//     넣으면 head 한 줄만 고쳐도 236개 URL 이 전부 오늘로 바뀌어 의미가 사라진다.
const TOOL_SOURCES = {
  'personal-color': ['src/pages/PersonalColorQuiz.tsx', 'src/pages/PersonalColorResult.tsx', 'src/lib/personal-color', 'src/lib/recommendations/personal-color.ts'],
  'face-shape':     ['src/pages/FaceShapeQuiz.tsx', 'src/pages/FaceShapeResult.tsx', 'src/lib/face-shape', 'src/lib/recommendations/face-shape.ts'],
  'makeup-mbti':    ['src/pages/MakeupMbtiQuiz.tsx', 'src/pages/MakeupMbtiResult.tsx', 'src/lib/makeup-mbti', 'src/lib/recommendations/makeup-mbti.ts'],
  'perfume-type':   ['src/pages/PerfumeTypeQuiz.tsx', 'src/pages/PerfumeTypeResult.tsx', 'src/lib/perfume-type', 'src/lib/recommendations/perfume-type.ts'],
  'job-card':       ['src/pages/JobCardPage.tsx', 'src/lib/job-card', 'public/job-card'],
  'ideal-type':     ['src/pages/IdealTypeQuiz.tsx', 'src/pages/IdealTypeResult.tsx', 'src/lib/ideal-type', 'src/components/ideal', 'public/ideal-type'],
}
// 도구 결과 카드(제품 카드 포함)는 이 공용 컴포넌트들이 만든다 → 4개 도구 전부에 물린다.
const RESULT_SHARED = ['src/components/result-grid']
const PATH_SOURCES = [
  // 홈 본문은 pages/index 가 아니라 src/HomePage.tsx 에 있다. 예전엔 pages/index 만
  // 봐서 홈을 아무리 고쳐도 lastmod 가 안 움직였고(2026-07-27 빌드에서 07-26 → 07-13 로
  // 되레 후퇴), 구글엔 "안 바뀐 페이지"로 보였다.
  { test: (p) => p === '/',                    files: ['pages/index', 'src/HomePage.tsx'] },
  { test: (p) => p === '/analysis/',           files: ['pages/analysis', 'src/components/makeup'] },
  { test: (p) => p === '/tools/',              files: ['pages/tools/+Page.tsx', 'src/pages/ToolsHub.tsx'] },
  { test: (p) => p === '/lucky-makeup/',      files: ['pages/lucky-makeup/+Page.tsx', 'src/pages/FortuneMakeup.tsx', 'src/lib/fortune', 'public/fortune'] },
  { test: (p) => /^\/lucky-makeup\/[a-z]+\/$/.test(p), files: ['pages/lucky-makeup/@id', 'src/pages/LuckyLookHowTo.tsx', 'src/lib/fortune/howto.ts', 'src/lib/fortune/looks.ts', 'public/fortune/looks'] },
  { test: (p) => p === '/face-paint/',        files: ['pages/face-paint', 'src/pages/FacePaint.tsx', 'src/lib/paint', 'public/paint'] },
  { test: (p) => p === '/hair-color/',        files: ['pages/hair-color', 'src/pages/HairColor.tsx', 'src/lib/hair', 'public/hair'] },
  { test: (p) => p === '/color-finder/',      files: ['pages/color-finder', 'src/pages/ColorFinder.tsx', 'src/lib/color-finder'] },
  { test: (p) => p === '/tools/beauty-dna/',   files: ['pages/tools/beauty-dna', 'src/pages/BeautyDna.tsx', 'src/lib/beauty-dna', 'src/components/beauty-dna'] },
  { test: (p) => p === '/looks/',              files: ['pages/looks/+Page.tsx', 'src/pages/LooksHub.tsx', 'src/lib/looks', 'public/looks/charts'] },
  { test: (p) => /^\/looks\/[a-z-]+\/$/.test(p),   files: ['pages/looks/@id', 'src/pages/LookHowTo.tsx', 'src/lib/looks', 'public/looks/charts'] },
  { test: (p) => p === '/sticker-photo/',     files: ['pages/sticker-photo/+Page.tsx', 'src/pages/StickerPhoto.tsx', 'src/lib/photo-booth', 'src/components/booth'] },
  { test: (p) => p === '/sticker-photo/friends/', files: ['pages/sticker-photo/friends', 'src/pages/CrewPhoto.tsx'] },
  { test: (p) => p === '/sticker-photo/makeup/', files: ['pages/sticker-photo/makeup', 'src/pages/CellMakeup.tsx'] },
  { test: (p) => p === '/face-stickers/',     files: ['pages/face-stickers', 'src/pages/FaceStickers.tsx', 'src/lib/photo-booth/motion.ts'] },
  { test: (p) => p === '/caricature/',        files: ['pages/caricature', 'src/pages/Caricature.tsx', 'public/caricature'] },
  { test: (p) => p === '/makeup-finder/',     files: ['pages/makeup-finder', 'src/pages/MakeupFinder.tsx', 'src/lib/finder', 'src/components/finder'] },
  { test: (p) => /^\/concerns\/([a-z-]+\/)?$/.test(p), files: ['pages/concerns', 'src/pages/Concerns.tsx', 'src/lib/concerns'] },
  { test: (p) => p === '/news/',               files: ['src/pages/NewsHub.tsx'] },
  { test: (p) => p === '/guides/',             files: ['src/pages/GuidesHub.tsx'] },
  { test: (p) => p === '/reviews/',            files: ['src/pages/ReviewsHub.tsx'] },
  { test: (p) => p === '/products/',           files: ['src/pages/ProductsHub.tsx'] },
  { test: (p) => p === '/about/',              files: ['pages/about', 'src/pages/AboutPage.tsx'] },
  { test: (p) => p === '/about-makeup-ai/',    files: ['pages/about-makeup-ai', 'src/pages/AboutMakeupAi.tsx'] },
  { test: (p) => p === '/contact/',            files: ['src/pages/contact.tsx'] },
  { test: (p) => p === '/privacy/',            files: ['src/pages/privacy.tsx'] },
  { test: (p) => p === '/terms/',              files: ['src/pages/terms.tsx'] },
  { test: (p) => p === '/refund/',             files: ['src/pages/refund.tsx'] },
  { test: (p) => p === '/account-deletion/',   files: ['src/pages/accountDeletion.tsx'] },
]

/** URL 경로 → 소스 파일 목록. 매핑이 없으면 null(=기존 lastmod 유지). */
function sourcesFor(path) {
  const p = path.startsWith('/en/') ? path.slice(3) : path === '/en/' ? '/' : path
  const tool = p.match(/^\/tools\/([a-z-]+)\/(?:[a-z0-9-]+\/)?$/)
  if (tool && TOOL_SOURCES[tool[1]]) return [...TOOL_SOURCES[tool[1]], ...RESULT_SHARED]
  const hit = PATH_SOURCES.find((e) => e.test(p))
  return hit ? hit.files : null
}

let bumped = 0
xml = xml.replace(/<loc>([^<]+)<\/loc>(\s*)<lastmod>([^<]+)<\/lastmod>/g, (m, loc, gap, old) => {
  const files = sourcesFor(loc.replace(SITE, ''))
  if (!files) return m
  const d = gitDate(files)
  if (!d || d === old) return m
  bumped++
  return `<loc>${loc}</loc>${gap}<lastmod>${d}</lastmod>`
})
console.log(`[gen-sitemap] 정적/도구 lastmod 갱신: ${bumped}개`)

// ── 켜져 있는 섹션의 허브 URL 생성 ──
// lastmod 는 상세와 달리 데이터 날짜가 없으므로 정적 페이지와 같은 규칙(허브를 렌더하는
// 소스의 마지막 커밋일)을 쓴다. gitDate 가 정의된 뒤라야 해서 여기에 둔다.
const hubBlocks = []
for (const t of TYPES) {
  if (!t.enabled) continue
  const koLoc = `${SITE}/${t.base}/`
  const enLoc = `${SITE}/en/${t.base}/`
  const files = sourcesFor(`/${t.base}/`)
  const lastmod = (files && gitDate(files)) || new Date().toISOString().slice(0, 10)
  const hub = (loc, priority, alternates) =>
    `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod><changefreq>${t.hubFreq}</changefreq><priority>${priority}</priority>${alternates}</url>`
  hubBlocks.push(hub(koLoc, '0.9', ''))
  hubBlocks.push(hub(enLoc, '0.8', alt(koLoc, enLoc)))
}

{
  const koLoc = `${SITE}/class/`
  const enLoc = `${SITE}/en/class/`
  const lastmod = gitDate(['pages/class', 'src/pages/ClassHub.tsx', 'src/lib/class']) || new Date().toISOString().slice(0, 10)
  hubBlocks.push(`  <url><loc>${koLoc}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`)
  hubBlocks.push(`  <url><loc>${enLoc}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority>${alt(koLoc, enLoc)}</url>`)
}

if (!xml.includes('</urlset>')) {
  console.error('[gen-sitemap] </urlset> 를 찾지 못했습니다 — 중단'); process.exit(1)
}
xml = xml.replace('</urlset>', [...hubBlocks, ...blocks].join('\n') + '\n</urlset>')
xml = xml.replace(/\n{3,}/g, '\n\n') // 제거 후 남은 빈 줄 정리

writeFileSync(SITEMAP, xml)

const total = hubBlocks.length + blocks.length
console.log(`[gen-sitemap] 콘텐츠 허브+상세 재생성: 제거 ${removed} → 추가 ${total}`)
for (const [k, v] of Object.entries(summary)) {
  console.log(v.off ? `  ${k}: OFF (enabled:false — 사이트맵 제외, 페이지는 그대로 살아 있음)` : `  ${k}: ko ${v.ko} + en ${v.en}`)
}
const totalUrls = (xml.match(/<loc>/g) || []).length
console.log(`  전체 <url>: ${totalUrls}`)
