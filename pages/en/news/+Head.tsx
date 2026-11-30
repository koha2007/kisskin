import { usePageContext } from 'vike-react/usePageContext'
import { isExactRoute } from '../../../src/lib/seo/isExactRoute'
import { hubListSchema } from '../../../src/lib/seo/hubSchema'
import { NEWS_ITEMS_EN } from '../../../src/lib/news/items.en'

export default function Head() {
  const ctx = usePageContext()
  if (!isExactRoute(ctx.urlPathname, '/en/news/')) return null
  const list = hubListSchema({
    url: 'https://kissinskin.net/en/news/',
    name: 'kissinskin News',
    description: 'K-beauty and global cosmetics industry news',
    locale: 'en',
    items: NEWS_ITEMS_EN.map((n) => ({
      url: `https://kissinskin.net/en/news/${n.slug}/`,
      name: n.title,
    })),
  })
  const title = 'K-Beauty News & Global Cosmetics Trends | kissinskin'
  const desc =
    'K-beauty and global cosmetics industry news: market data, new launches, and shifting trends — insight, not advertising.'
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={desc} />
      <meta property="og:title" content="kissinskin News · K-beauty global trends" />
      <meta property="og:description" content={desc} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content="https://kissinskin.net/en/news/" />
      <meta property="og:image" content="https://kissinskin.net/og-kissinskin-en.png" />
      <meta property="og:site_name" content="kissinskin" />
      <meta property="og:locale" content="en_US" />
      <meta property="og:locale:alternate" content="ko_KR" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content="kissinskin News · K-beauty global trends" />
      <meta name="twitter:description" content={desc} />
      <link rel="canonical" href="https://kissinskin.net/en/news/" />
      <link rel="alternate" hrefLang="ko" href="https://kissinskin.net/news/" />
      <link rel="alternate" hrefLang="en" href="https://kissinskin.net/en/news/" />
      <link rel="alternate" hrefLang="x-default" href="https://kissinskin.net/news/" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://kissinskin.net/en/' },
              { '@type': 'ListItem', position: 2, name: 'News', item: 'https://kissinskin.net/en/news/' },
            ],
          }),
        }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(list) }} />
    </>
  )
}
