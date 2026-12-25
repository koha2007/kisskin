// <head> — /concerns/ · /concerns/{slug}/ (2026-12-25)
import { concernBySlug } from './data'

const ORIGIN = 'https://kissinskin.net'

export function ConcernHead({ slug, isEn }: { slug?: string; isEn: boolean }) {
  const c = slug ? concernBySlug(slug) : undefined
  if (slug && !c) return <><title>kissinskin</title><meta name="robots" content="noindex" /></>
  const path = c ? `/concerns/${c.slug}/` : '/concerns/'
  const url = `${ORIGIN}${isEn ? '/en' : ''}${path}`
  const title = (c ? (isEn ? c.seoTitle.en : c.seoTitle.ko) : isEn ? 'Makeup Problems, Fixed — Lipstick, Cushion & Blush' : '화장 고민별 추천 — 립 지속력·쿠션 들뜸·블러셔 위치') + (isEn ? ' | kissinskin' : ' | 키스인스킨')
  const desc = c ? (isEn ? c.seoDesc.en : c.seoDesc.ko) : isEn ? 'Why your lipstick fades, why cushion foundation cakes and where blush should go: the cause, the steps to fix it, and three products compared by who they suit.' : '립스틱이 지워질 때, 쿠션이 들뜰 때, 블러셔 위치를 모를 때. 이유와 방법을 먼저 알려 드리고, 누구에게 맞는지로 제품 3가지를 비교해요.'
  const keywords = c ? (isEn ? c.keywords.en : c.keywords.ko) : isEn ? 'makeup problems, makeup tips, long lasting lipstick, cakey foundation, blush placement' : '화장 고민, 메이크업 추천, 립 지속력, 쿠션 들뜸, 블러셔 위치'
  const image = `${ORIGIN}${c ? c.img : '/finder/og.jpg'}`
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={desc} />
      <meta name="keywords" content={keywords} />
      <link rel="canonical" href={url} />
      <link rel="alternate" hrefLang="ko" href={`${ORIGIN}${path}`} />
      <link rel="alternate" hrefLang="en" href={`${ORIGIN}/en${path}`} />
      <link rel="alternate" hrefLang="x-default" href={`${ORIGIN}${path}`} />
      <meta property="og:type" content={c ? 'article' : 'website'} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={desc} />
      <meta property="og:image" content={image} />
      <meta property="og:site_name" content="kissinskin" />
      <meta property="og:locale" content={isEn ? 'en_US' : 'ko_KR'} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={desc} />
      <meta name="twitter:image" content={image} />
    </>
  )
}
