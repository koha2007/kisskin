import { usePageContext } from 'vike-react/usePageContext'
import { isExactRoute } from '../../../src/lib/seo/isExactRoute'

export default function Head() {
  const ctx = usePageContext()
  if (!isExactRoute(ctx.urlPathname, '/tools/job-card/')) return null
  const title = '나에게 맞는 직업은? — 셀카 + MBTI로 내 얼굴 직업 카드 | 키스인스킨'
  const desc = '셀카 한 장과 MBTI로 직업 32종 중 어울리는 TOP 3를 찾고, 내 얼굴 그대로 직업 카드로 받아 보세요. 탐정·K-pop 퍼포머·대마법사·셰프… 직업 결과 무료, 내 얼굴 카드 1장 맛보기 무료, 고화질 크레딧 1개.'
  const url = 'https://kissinskin.net/tools/job-card/'
  const og = 'https://kissinskin.net/job-card/og.png'
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={url} />
      <link rel="alternate" hrefLang="ko" href="https://kissinskin.net/tools/job-card/" />
      <link rel="alternate" hrefLang="en" href="https://kissinskin.net/en/tools/job-card/" />
      <link rel="alternate" hrefLang="x-default" href="https://kissinskin.net/tools/job-card/" />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={desc} />
      <meta property="og:image" content={og} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:site_name" content="kissinskin" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={desc} />
      <meta name="twitter:image" content={og} />
    </>
  )
}
