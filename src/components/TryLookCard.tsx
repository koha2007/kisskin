// "내 얼굴로 보기" — 글·클래스·제품·고민별 추천에서 AI 메이크업으로 잇는 공용 카드 (2026-12-25)
// 왜: 검색으로 들어오는 글(노출 상위)에 AI 메이크업으로 가는 길이 하나도 없거나 맨 아래에만 있었다.
// 위치별 집계: select_promotion · promotion_id=try_{page}_{slug} · creative_slot=mid | end
// 문구 규칙: 가입 없이 1장 미리보기는 사실(makeup-preview, 평생 1장). 가격은 적지 않는다(앱에서 숨겨야 해서).
import { useI18n } from '../i18n/I18nContext'
import { LOOK_HERO } from '../lib/makeup/lookImages'
import { keepEnglish, lookLabel } from '../lib/makeup/lookLink'
import { liveLook, type MakeupStyleId } from '../lib/makeup/styles'
import { smImg } from '../lib/smImage'
import { trackEvent } from '../lib/analytics'

interface Props { look: MakeupStyleId; page: 'class' | 'product' | 'review' | 'guide' | 'news' | 'concern'; slug: string; slot: 'mid' | 'end'; titleKo?: string; titleEn?: string; className?: string }

export default function TryLookCard({ look, page, slug, slot, titleKo, titleEn, className = '' }: Props) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const id = liveLook(look)
  const name = lookLabel(id, isEn)
  const go = () => {
    keepEnglish(isEn)
    trackEvent('select_promotion', { promotion_id: `try_${page}_${slug}`, promotion_name: `${page} → AI makeup (${id})`, creative_slot: slot })
  }
  return (
    <aside className={`not-prose palette-brand ${className}`} aria-label={isEn ? 'Try this look on your face' : '내 얼굴로 보기'}>
      <a href={`/analysis/?style=${id}`} onClick={go} className="group flex items-stretch overflow-hidden rounded-card border border-line bg-accent-soft no-underline transition-colors hover:border-ink">
        <span className="relative block w-[112px] shrink-0 overflow-hidden sm:w-[150px]">
          <img {...smImg(LOOK_HERO[id].after)} alt={isEn ? `AI-generated model with the ${name} look` : `${name} 룩을 입힌 AI 생성 모델`} width={300} height={450} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[50%_28%]" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-center p-4 sm:p-6">
          <span className="text-lg font-bold leading-snug tracking-[-0.02em] text-ink break-keep sm:text-xl">
            {isEn ? (titleEn ?? `See ${name} on your own face`) : (titleKo ?? `${name}, 내 얼굴로 먼저 보기`)}
          </span>
          <span className="mt-1.5 text-sm leading-relaxed text-muted break-keep">{isEn ? 'One selfie. 1 free preview, no sign-up.' : '셀카 한 장이면 돼요. 가입 없이 1장 미리보기'}</span>
          <span className="mt-3 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full bg-primary px-5 text-[15px] font-bold text-ink transition-colors group-hover:bg-ink group-hover:text-white">
            {isEn ? 'See it on my face' : '내 얼굴로 보기'}
            <span className="material-symbols-outlined text-lg" aria-hidden="true">arrow_forward</span>
          </span>
        </span>
      </a>
    </aside>
  )
}
