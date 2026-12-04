import { usePageContext } from 'vike-react/usePageContext'
import { isExactRoute } from '../../../../src/lib/seo/isExactRoute'

export default function Head() {
  const ctx = usePageContext()
  if (!isExactRoute(ctx.urlPathname, '/en/tools/job-card/')) return null
  const title = 'What Job Suits Me? — Your Face as a Job Card from a Selfie + MBTI | kissinskin'
  const desc = 'One selfie and your MBTI: find your top 3 of 32 jobs and get them as job cards with your own face — detective, K-pop performer, archmage, chef and more. Results free, one preview card free, HD 1 credit.'
  const url = 'https://kissinskin.net/en/tools/job-card/'
  const og = 'https://kissinskin.net/job-card/og-en.png'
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
