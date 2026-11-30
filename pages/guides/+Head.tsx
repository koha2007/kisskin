import { usePageContext } from 'vike-react/usePageContext'
import { isExactRoute } from '../../src/lib/seo/isExactRoute'

export default function Head() {
  const ctx = usePageContext()
  if (!isExactRoute(ctx.urlPathname, '/guides/')) return null
  return (
    <>
      <title>가이드 · 메이크업 실전 비법 — kissinskin</title>
      <meta
        name="description"
        content="립스틱 지속력, 마스카라 번짐 방지, 안경 메이크업, TPO별 가이드. 글로벌 메이크업 아티스트들이 매일 쓰는 검증된 기술과 비법."
      />
      <meta property="og:title" content="kissinskin 가이드 · 메이크업 실전 비법" />
      <meta property="og:description" content="바로 따라할 수 있는 메이크업 실전 가이드 모음." />
      <meta property="og:type" content="website" />
      <meta property="og:url" content="https://kissinskin.net/guides/" />
      <meta property="og:image" content="https://kissinskin.net/og-kissinskin.png" />
      <link rel="canonical" href="https://kissinskin.net/guides/" />
      <link rel="alternate" hrefLang="ko" href="https://kissinskin.net/guides/" />
      <link rel="alternate" hrefLang="en" href="https://kissinskin.net/en/guides/" />
      <link rel="alternate" hrefLang="x-default" href="https://kissinskin.net/guides/" />
    </>
  )
}
