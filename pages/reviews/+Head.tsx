import { usePageContext } from 'vike-react/usePageContext'
import { isExactRoute } from '../../src/lib/seo/isExactRoute'

export default function Head() {
  const ctx = usePageContext()
  if (!isExactRoute(ctx.urlPathname, '/reviews/')) return null
  return (
    <>
      <title>리뷰 · 글로벌 베스트셀러 화장품 비교 — kissinskin</title>
      <meta
        name="description"
        content="Sephora, Olive Young, 아마존 데이터 통합. 립·베이스·아이·스킨케어 카테고리별 글로벌 베스트셀러 비교 리뷰."
      />
      <meta property="og:title" content="kissinskin 리뷰 · 글로벌 베스트셀러 비교" />
      <meta property="og:description" content="화장품 카테고리별 글로벌 베스트셀러 비교 분석." />
      <meta property="og:type" content="website" />
      <meta property="og:url" content="https://kissinskin.net/reviews/" />
      <meta property="og:image" content="https://kissinskin.net/og-kissinskin.png" />
      <link rel="canonical" href="https://kissinskin.net/reviews/" />
      <link rel="alternate" hrefLang="ko" href="https://kissinskin.net/reviews/" />
      <link rel="alternate" hrefLang="en" href="https://kissinskin.net/en/reviews/" />
      <link rel="alternate" hrefLang="x-default" href="https://kissinskin.net/reviews/" />
    </>
  )
}
