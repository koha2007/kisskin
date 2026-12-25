import { lookForGuide } from '../lib/makeup/lookFor'
import ArticleShell, { type RelatedItem } from '../components/ArticleShell'
import { renderBody } from '../components/ArticleBlocks'
import TryLookCard from '../components/TryLookCard'
import GuideProductBox from '../components/GuideProductBox'
import { ToolsNav, ToolsFooter } from '../components/ToolsLayout'
import { GUIDE_POSTS, getGuideBySlug } from '../lib/guides/posts'
import { GUIDE_POSTS_EN, getGuideBySlugEn } from '../lib/guides/posts.en'
import { getGuideCategoryMeta } from '../lib/guides/types'
import { useI18n } from '../i18n/I18nContext'
import { pickRelated } from '../lib/seo/pickRelated'

interface Props {
  slug: string
}

export default function GuidesArticle({ slug }: Props) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const posts = isEn ? GUIDE_POSTS_EN : GUIDE_POSTS
  const post = isEn ? getGuideBySlugEn(slug) : getGuideBySlug(slug)
  const hubPath = isEn ? '/en/guides/' : '/guides/'
  const hubBase = isEn ? '/en/guides' : '/guides'
  const siteBase = isEn ? 'https://kissinskin.net/en/guides' : 'https://kissinskin.net/guides'

  if (!post) {
    return (
      <div className="font-display bg-white min-h-screen">
        <ToolsNav />
        <main className="max-w-3xl mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold text-navy mb-4">
            {isEn ? 'Guide not found' : '가이드를 찾을 수 없습니다'}
          </h1>
          <a
            href={hubPath}
            className="inline-flex items-center gap-2 bg-navy text-white px-6 py-3 rounded-full font-semibold"
          >
            {isEn ? 'Back to guides' : '가이드 홈으로'}
            <span className="material-symbols-outlined">arrow_forward</span>
          </a>
        </main>
        <ToolsFooter />
      </div>
    )
  }

  const blocks = renderBody(post.body)
  const mid = Math.ceil(blocks.length / 2)
  const meta = getGuideCategoryMeta(post.category)
  const categoryLabel = isEn ? meta.enLabel : meta.koLabel
  const related: RelatedItem[] = pickRelated(posts, post, 3).map((r) => {
    const rm = getGuideCategoryMeta(r.category)
    return {
      slug: r.slug,
      title: r.title,
      date: r.date,
      categoryLabel: isEn ? rm.enLabel : rm.koLabel,
      categoryColor: rm.color,
    }
  })

  return (
    <ArticleShell
      tryLook={{ look: lookForGuide(slug), page: 'guide', slug }}
      byline
      hubLabel={isEn ? 'Guides home' : '가이드 홈'}
      hubPath={hubPath}
      categoryLabel={categoryLabel}
      categoryColor={meta.color}
      date={post.date}
      readMinutes={post.readMinutes}
      title={post.title}
      summary={post.summary}
      tags={post.tags}
      related={related}
      relatedLabel={isEn ? `More in ${categoryLabel}` : `${meta.koLabel} 카테고리 다른 가이드`}
      relatedBasePath={hubBase}
    >
      <article className="article-body prose prose-slate max-w-none text-slate-700 leading-[1.8] text-[16px] md:text-[17px] space-y-6">
        {blocks.slice(0, mid)}
        <TryLookCard look={lookForGuide(slug)} page="guide" slug={slug} slot="mid" titleKo={post.ctaHook} titleEn={post.ctaHook} />
        {blocks.slice(mid)}
      </article>

      <GuideProductBox category={post.category} slug={post.slug} accentColor={meta.color} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'HowTo',
            name: post.title,
            description: post.summary,
            inLanguage: isEn ? 'en' : 'ko',
            datePublished: post.date,
            dateModified: post.date,
            totalTime: `PT${post.readMinutes}M`,
            author: { '@type': 'Person', name: 'koha', url: isEn ? 'https://kissinskin.net/en/about/' : 'https://kissinskin.net/about/' },
            publisher: {
              '@type': 'Organization',
              name: 'kissinskin',
              logo: { '@type': 'ImageObject', url: 'https://kissinskin.net/logo.png' },
            },
            mainEntityOfPage: {
              '@type': 'WebPage',
              '@id': `${siteBase}/${post.slug}/`,
            },
            keywords: post.tags.join(', '),
          }),
        }}
      />
    </ArticleShell>
  )
}
