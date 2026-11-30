import { usePageContext } from 'vike-react/usePageContext'
import { isExactRoute } from '../../src/lib/seo/isExactRoute'
import { hubListSchema } from '../../src/lib/seo/hubSchema'
import { NEWS_ITEMS } from '../../src/lib/news/items'

export default function Head() {
  const ctx = usePageContext()
  if (!isExactRoute(ctx.urlPathname, '/news/')) return null
  const list = hubListSchema({
    url: 'https://kissinskin.net/news/',
    name: 'kissinskin 뉴스',
    description: 'K-뷰티·글로벌 화장품 산업 뉴스',
    locale: 'ko',
    items: NEWS_ITEMS.map((n) => ({
      url: `https://kissinskin.net/news/${n.slug}/`,
      name: n.title,
    })),
  })
  return (
    <>
      <title>뉴스 · K-뷰티 글로벌 화장품 트렌드 — kissinskin</title>
      <meta
        name="description"
        content="K-뷰티, 글로벌 화장품, 메이크업·스킨케어 트렌드를 카테고리별로 정리한 산업 인사이트. 매주 업데이트되는 뷰티 뉴스를 한 곳에서 확인하세요."
      />
      <meta property="og:title" content="kissinskin 뉴스 · K-뷰티 글로벌 트렌드" />
      <meta
        property="og:description"
        content="립·아이·베이스·스킨케어·향수·헤어·트렌드. 카테고리별 화장품 산업 인사이트와 신제품 소식."
      />
      <meta property="og:type" content="website" />
      <meta property="og:url" content="https://kissinskin.net/news/" />
      <meta property="og:image" content="https://kissinskin.net/og-kissinskin.png" />
      <link rel="canonical" href="https://kissinskin.net/news/" />
      <link rel="alternate" hrefLang="ko" href="https://kissinskin.net/news/" />
      <link rel="alternate" hrefLang="en" href="https://kissinskin.net/en/news/" />
      <link rel="alternate" hrefLang="x-default" href="https://kissinskin.net/news/" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(list) }} />
    </>
  )
}
