import { PERSONAL_COLOR_TYPES, SEASON_ORDER, type SeasonCode } from '../lib/personal-color/types'
import { SEASON_MOOD } from '../lib/personal-color/moodImages'
import { ToolsNav, ToolsFooter } from '../components/ToolsLayout'
import { PC_RECOMMENDATIONS } from '../lib/recommendations/personal-color'
import { AFFILIATE_ENABLED } from '../lib/recommendations/types'
import RegionToggle from '../components/RegionToggle'
import { useRegion } from '../hooks/useRegion'
import ShareBar from '../components/ShareBar'
import IdentityCard from '../components/IdentityCard'
import { localizeCard } from '../lib/identityCard/types'
import RelatedTools from '../components/RelatedTools'
import DnaTracker from '../components/beauty-dna/DnaTracker'
import { SaveToAccount } from '../components/beauty-dna/SaveToAccount'
import ToolLongform from '../components/tools/ToolLongform'
import BentoGrid, {
  BentoFacts,
  BentoNote,
  BentoChips,
  BentoBanner,
  insertScattered,
  scatterSlot,
} from '../components/result-grid/BentoGrid'
import { ProductGridCard } from '../components/result-grid/ProductGridCard'
import { useI18n } from '../i18n/I18nContext'
import { TypePreviewCard } from '../components/tools/ToolLanding'
import { EmailSubscribe } from '../components/EmailSubscribe'
import { trackToolPromotion } from '../lib/analytics'
import { styleById, type MakeupStyleId } from '../lib/makeup/styles'

// 시즌 → 결과 화면에서 바로 입혀 볼 추천 룩(2026-10-17, 얼굴형과 같은 방식).
//   2026-11-02: 계절 룩 도입 — 진단 계절과 같은 계절 룩으로 바로 잇는다. (옛 주석) 겨울 쿨=버건디/레드 립.
const SEASON_LOOK: Record<SeasonCode, MakeupStyleId> = {
  spring: 'date-soft',
  summer: 'wedding-bride',
  autumn: 'wedding-guest',
  winter: 'smoky-berry',
}

interface Props { code: SeasonCode }

export default function PersonalColorResult({ code }: Props) {
  const t = PERSONAL_COLOR_TYPES[code]
  const mood = SEASON_MOOD[code]
  const { t: i18n, locale } = useI18n()
  const [region] = useRegion()
  const isEn = locale === 'en'

  const name = isEn ? t.enName : t.koName
  const tagline = isEn && t.taglineEn ? t.taglineEn : t.tagline
  const keywords = isEn && t.keywordsEn ? t.keywordsEn : t.keywords
  const traits = isEn && t.traitsEn ? t.traitsEn : t.traits
  const bestColors = isEn && t.bestColorsEn ? t.bestColorsEn : t.bestColors
  const avoidColors = isEn && t.avoidColorsEn ? t.avoidColorsEn : t.avoidColors
  const detailParagraphs = isEn && t.detailParagraphsEn ? t.detailParagraphsEn : t.detailParagraphs
  const LF_EYEBROW = isEn ? 'Personal Color · In depth' : '퍼스널 컬러 · 자세히'
  const shoppingTips = isEn && t.shoppingTipsEn ? t.shoppingTipsEn : t.shoppingTips
  const basePath = isEn ? '/en/tools/personal-color' : '/tools/personal-color'
  const accent = t.primaryColor
  // 히어로 CTA·아래 배너 공용. 예전엔 히어로에 메이크업 버튼이 아예 없었고(배너만, 페이지 맨 아래),
  // EN 은 홈(/en/)으로 갔다 → 시즌별 룩을 골라 둔 /analysis/ 로, 클릭 때 언어를 맞춘다.
  const look = styleById(SEASON_LOOK[t.code])
  const lookName = (isEn ? look.subEn.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : look.nameKo).split(' & ')[0].replace(/ (메이크업|Makeup)$/, '')
  const makeupHref = `/analysis/?style=${look.id}`
  const keepLocale = () => { if (isEn) { try { localStorage.setItem('kisskin_locale', 'en') } catch { /* 없으면 브라우저 언어 */ } } }

  // 카드 본문(닉네임·한 줄 문장·해시태그)을 로케일에 맞춰 한 번만 갈아끼운다.
  // 화면 미리보기와 저장되는 1080×1920 PNG 가 같은 객체를 읽으므로 자동으로 같이 맞는다.
  const card = localizeCard(t.card, isEn)

  // ④ 제품 카드는 시즌 코드 해시로 격자 안에 흩는다(결정적 분산).
  // 늘 마지막 자리라 20장 중 18번째였고 affiliate_click 이 28일간 0건이었다.
  const recs = PC_RECOMMENDATIONS[t.code] ?? []

  const L = isEn
    ? {
        palette: 'Signature palette', best: 'Best colors', avoid: 'Colors to avoid',
        makeup: 'Makeup match', traits: 'Your coloring', tips: 'Shopping tips',
        products: 'Recommended products', more: 'Read the full analysis',
        bannerTitle: 'See this look on your own face', bannerDesc: 'Try AI makeup on your selfie — your face stays exactly the same.',
        bannerCta: 'Try AI makeup', retake: 'Retake', save: 'Save image', allSeasons: 'Browse all four seasons', me: 'You',
        skin: 'Skin', hair: 'Hair', eye: 'Eyes', vibe: 'Vibe', base: 'Base', lip: 'Lip', eyeMk: 'Eye', blush: 'Blush', accessory: 'Accessory', hairColor: 'Hair color',
      }
    : {
        palette: '핵심 팔레트', best: '어울리는 컬러', avoid: '피해야 할 컬러',
        makeup: '메이크업 매치', traits: '나의 컬러링', tips: '쇼핑 팁',
        products: '추천 제품', more: '더 알아보기 (상세 분석)',
        bannerTitle: '이 룩, 내 얼굴에 직접', bannerDesc: 'AI로 어울리는 메이크업을 내 셀카에 입혀보세요. 얼굴은 그대로예요.',
        bannerCta: 'AI 메이크업 체험', retake: '다시 진단', save: '이미지 저장하기', allSeasons: '4가지 시즌 전체 보기', me: '나',
        skin: '피부', hair: '모발', eye: '눈동자', vibe: '인상', base: '베이스', lip: '립', eyeMk: '아이', blush: '블러쉬', accessory: '액세서리', hairColor: '헤어',
      }

  // ⑤ 벤토 타일 — 퍼스널컬러는 **색 자체가 진단 내용**이라 팔레트가 히어로다.
  // 무드 사진은 바로 위 롱폼이 이미 크게 쓰고 있어 여기서 또 쓰면 같은 사진이 두 번 나온다.
  // 예전엔 `메이크업 · 립/베이스/아이/블러쉬` 4장 + 컬러링 4장이 전부 따로 박스였다.
  // 2026-09-22: `BentoPalette` 타일을 여기서 뺐다 — 같은 팔레트가 히어로로 올라갔고,
  // 한 페이지에 색 견본을 두 번 깔 이유가 없다.
  const baseTiles = [
    <BentoFacts
      key="coloring"
      title={L.traits}
      accent={accent}
      rows={[
        { label: L.skin, text: traits.skin },
        { label: L.eye, text: traits.eye },
        { label: L.hair, text: traits.hair },
        { label: L.vibe, text: traits.vibe },
      ]}
    />,
    <BentoFacts
      key="makeup"
      title={L.makeup}
      accent={accent}
      rows={[
        { label: L.lip, text: bestColors.makeup.lip },
        { label: L.base, text: bestColors.makeup.foundation },
        { label: L.eyeMk, text: bestColors.makeup.eye },
        { label: L.blush, text: bestColors.makeup.blush },
      ]}
    />,
    <BentoChips key="best" title={L.best} chips={bestColors.clothing} accent={accent} />,
    <BentoChips key="avoid" title={L.avoid} chips={avoidColors} strike accent={accent} />,
    <BentoFacts
      key="styling"
      accent={accent}
      rows={[
        { label: L.accessory, text: bestColors.accessory },
        { label: L.hairColor, text: bestColors.hair },
      ]}
    />,
    ...shoppingTips.map((tip, i) => (
      <BentoNote key={`tip-${i}`} icon="lightbulb" label={L.tips} text={tip} accent={accent} />
    )),
  ]

  const tiles = insertScattered(
    baseTiles,
    recs.map((item, i) => (
      <ProductGridCard
        key={`prod-${i}`}
        item={item}
        accent={accent}
        pageType="personal_color"
        pageSlug={t.code}
        span="sm"
        slot={scatterSlot(t.code, i, recs.length, baseTiles.length)}
      />
    )),
    t.code,
  )

  return (
    <div className="font-display bg-background-light min-h-screen">
      <ToolsNav />

      <main>
        {/* Hero — 2026-09-22 재설계. 메이크업 MBTI 에 먼저 적용한 구조를 4종 전체에 맞춘다.
            전: 코드·이름·해시태그·9:16 카드·다시진단을 한 줄로 세로로 쌓아 모바일 세로를
                크게 먹었고, 데스크톱에선 넓은 화면 한가운데 좁은 기둥 하나만 섰다.
            후: 데스크톱은 **왼쪽 정보 / 오른쪽 카드** 2단. 중복 CTA(다시 진단)를 걷어내고,
                "왜 내가 이 유형인가"의 근거를 이름 바로 아래로 끌어올렸다. */}
        <section className="relative pt-10 pb-8 md:pt-16 md:pb-12 overflow-hidden" style={{ background: `linear-gradient(135deg, ${t.primaryColor}10 0%, ${t.accentColor}18 100%)` }}>
          <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center md:text-left md:grid md:grid-cols-[minmax(0,1fr)_300px] md:items-center md:gap-12">
            <div className="md:order-1">
              <p className="font-mono text-xs md:text-sm tracking-[0.3em] text-slate-500 mb-2">{t.enName.toUpperCase()}</p>
              <h1 className="font-serif text-4xl md:text-6xl font-semibold text-navy tracking-tight mb-3 leading-[1.02]">{name}</h1>
              <p className="text-base md:text-xl text-slate-700 max-w-xl mx-auto md:mx-0 leading-relaxed font-medium mb-5">{tagline}</p>
              <div className="flex flex-wrap gap-2 justify-center md:justify-start mb-7">
                {keywords.map(k => (
                  <span key={k} className="px-3 py-1 bg-white/70 backdrop-blur-sm rounded-full text-xs font-bold text-slate-700 border" style={{ borderColor: `${t.primaryColor}40` }}>#{k}</span>
                ))}
              </div>

              {/* 핵심 팔레트 — 벤토 맨 위 타일(y≈2,000px)에 있던 걸 히어로로 끌어올렸다.
                  퍼스널컬러는 **색 자체가 진단 결과**인데, 정작 그 색을 보려면 롱폼과 구독 폼을
                  지나 한참 내려가야 했다. MBTI 의 4가지 축과 같은 자리다 — 이름 바로 아래가
                  근거 자리고, 2단으로 바꾼 왼쪽 칸도 이걸로 채워진다.
                  벤토의 흰 패널 대신 색면만 쓴다(히어로 위에 카드가 또 얹히면 무거워진다). */}
              <div className="mx-auto md:mx-0 max-w-sm mb-2">
                <p className="t-label text-navy/55 mb-2">{L.palette}</p>
                <div className="grid grid-cols-5 gap-2">
                  {mood.palette.map(s => (
                    <div key={s.label} className="flex flex-col items-center gap-1.5">
                      <span className="w-full aspect-square rounded-md border border-black/10" style={{ background: s.hex }} />
                      <span className="t-label text-slate-500 text-center leading-tight">{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 결과 → AI 메이크업 다리(2026-10-17). 퍼스널컬러 진입 2위(KO 106 + EN 99/30일)인데
                  히어로에 갈 곳이 없었다. 얼굴형과 같은 자리·같은 모양. */}
              <div className="mt-7">
                <a
                  href={makeupHref}
                  onClick={() => { keepLocale(); trackToolPromotion('personal_color', t.code, 'hero_primary') }}
                  className="group inline-flex w-full sm:w-auto items-center justify-center gap-2.5 break-keep bg-primary rounded-full text-ink px-8 py-4 font-bold text-base md:text-lg tracking-tight transition-colors shadow-lg shadow-primary/25"
                >
                  <span className="material-symbols-outlined text-xl">auto_awesome</span>
                  {isEn ? `Try ${lookName} on my face` : `'${lookName}' 내 얼굴로 보기`}
                  <span className="material-symbols-outlined text-lg transition-transform group-hover:translate-x-0.5">arrow_forward</span>
                </a>
                <p className="mt-3 text-xs text-slate-500 leading-relaxed">
                  {isEn
                    ? `Picked for ${t.enName}. One selfie — free preview, no sign-up.`
                    : `${t.koName}에 어울리는 룩 · 셀카 한 장 · 가입 없이 미리보기`}
                </p>
                <a href={`${isEn ? '/en' : ''}/color-finder/`} onClick={() => trackToolPromotion('personal_color', t.code, 'hero_color_pick')} className="mt-2 inline-flex min-h-11 items-center gap-1 text-[15px] font-semibold text-accent-ink underline underline-offset-4">
                  {isEn ? 'Try my colors on my lips and cheeks' : '맞는 색 발라 보기'}
                </a>
              </div>
            </div>

            <div className="md:order-2 mt-7 md:mt-0">
            <IdentityCard
              label={isEn ? 'Personal Color' : '퍼스널컬러'}
              emoji={t.emoji}
              card={card}
              fileSlug={`personal-color-${t.code}`}
              saveLabel={L.save}
              isEn={isEn}
              share={{
                url: `https://kissinskin.net${basePath}/${t.slug}/`,
                text: isEn
                  ? `My personal color is "${t.enName}" ${t.emoji}\n${t.taglineEn ?? t.tagline}\n\n`
                  : `나의 퍼스널 컬러는 "${t.koName}" ${t.emoji}\n${t.tagline}\n\n`,
                title: isEn ? `Personal Color: ${t.enName}` : `퍼스널 컬러: ${t.koName}`,
              }}
              shareLabel={isEn ? 'Share' : '공유하기'}
            />
            {/* '다시 진단' 을 여기서 뺐다 — 아래 공유 섹션에 '다시 하기'가 이미 있어
                같은 동작을 한 페이지에서 두 번 권하고 있었다(2026-09-22). */}
            </div>
          </div>
        </section>

        {/* 다른 진단 2~3개 끝난 사람에게 "완성까지 N개" 넛지 — 히어로 바로 아래(2026-09-10) */}
        <DnaTracker field="personalColor" code={code} />
        {/* 진단 직후 = 저장 의향이 가장 높은 자리. 무로그인 결과는 이 브라우저에만 남으므로
            "잃지 않으려면"이라는 납득되는 이유로만 로그인을 권한다(도구 자체는 계속 무로그인).
            로그인 상태거나 저장할 게 없으면 SaveToAccount 가 스스로 숨는다.
            ⚠ 여태 이 띠는 /tools/beauty-dna/ 에만 있었다. 4종을 다 끝내고 그 페이지까지
              가야 처음 나오니, 1개만 하고 떠나는 대다수에게선 아무것도 못 남겼다. */}
        <SaveToAccount />

        {/* 유형별 롱폼 본문 — 아코디언 안 마소니 한 칸에 갇혀 있던 고유 콘텐츠를 꺼냈다.
            이 글이 각 유형을 다른 유형과 구별해 주는 유일한 자산인데, 접혀 있는 데다
            정보 한 조각 취급을 받아 유형 페이지들이 서로 85% 유사해졌었다(2026-07-14
            색인 이탈 62건). 16Personalities 처럼 긴 단일 컬럼으로 낸다. */}
        <ToolLongform
          eyebrow={LF_EYEBROW}
          title={L.more}
          moreLabel={isEn ? 'Keep reading' : '이어서 읽기'}
          paragraphs={detailParagraphs}
          image={mood.image}
          imageAlt={tagline}
        />

        {/* 주간 레터 — 2026-09-22 에 **페이지 끝에서 여기로 올렸다.**
            사람은 페이지 길이와 무관하게 위 40% 에서 시간의 65% 를 쓴다. 맨 아래(86~96% 지점)에
            있던 구독 폼은 사실상 아무에게도 보이지 않았다. 글을 다 읽은 직후에 둔다. */}
        <section className="pt-2 pb-10 md:pb-14">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <EmailSubscribe
              source="personal-color"
              resultName={name}
              result={{
                tool: 'personal-color',
                code: t.code,
                label: isEn ? 'Personal Color' : '퍼스널컬러',
                name,
                tagline,
                emoji: t.emoji,
                path: `${basePath}/${t.slug}/`,
                image: mood.image,
                swatches: mood.palette,
              }}
            />
          </div>
        </section>

        {/* 결과 벤토 — 팔레트가 히어로, 한 줄 팩트는 한 타일에 묶어서 */}
        <section className="py-8 md:py-12">
          <div className="max-w-5xl mx-auto px-3 sm:px-6">
            {/* 구매 지역 토글 — 쿠팡/클리오(한국) ↔ Amazon/YesStyle(글로벌) */}
            {AFFILIATE_ENABLED && <RegionToggle pageType="personal_color" className="mb-7" />}
            <BentoGrid>
              {tiles}
              <BentoBanner
                title={L.bannerTitle}
                desc={L.bannerDesc}
                ctaLabel={L.bannerCta}
                href={makeupHref}
                tool="personal_color"
                slug={t.code}
                gradient={t.card.gradient}
              />
            </BentoGrid>
            {AFFILIATE_ENABLED && (
              <p className="mt-7 text-center text-[11px] text-slate-400 max-w-2xl mx-auto leading-relaxed">
                {i18n(region === 'global' ? 'recProducts.disclosureGlobal' : 'recProducts.disclosure')}
              </p>
            )}
          </div>
        </section>

        {/* FAQ — SEO 보존 */}
        {/* FAQ 는 **도구 랜딩에만** 둔다 (2026-07-23).
            같은 FAQ 5개가 유형 페이지 16장에 그대로 복제되면서 페이지 간 문장 중복률이
            54~67% 까지 올라갔고, 구글이 "사실상 같은 페이지"로 보고 유형별로 1~2개만
            색인했다(크롤링됨-색인 미생성 24건 중 15건이 도구 결과 페이지였다).
            FAQ 는 "이 도구가 뭔가"에 답하므로 진단 **전** 사용자를 위한 것이고,
            그 자리는 랜딩이다. 결과 페이지는 이미 진단을 받은 사람이 본다. */
        }

        {/* Share */}
        <ShareBar
          url={`https://kissinskin.net${basePath}/${t.slug}/`}
          shareText={
            isEn
              ? `My personal color is "${t.enName}" ${t.emoji}\n${t.taglineEn ?? t.tagline}\n\n`
              : `나의 퍼스널 컬러는 "${t.koName}" ${t.emoji}\n${t.tagline}\n\n`
          }
          shareTitle={isEn ? `Personal Color: ${t.enName}` : `퍼스널 컬러: ${t.koName}`}
          retakeUrl={`${basePath}/`}
        />

        {/* Cross-promo — 다른 진단 3종 */}
        <RelatedTools exclude="personal-color" />

        {/* Other seasons */}
        <section className="py-14 bg-gradient-to-b from-white to-background-light">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <h2 className="font-serif text-2xl md:text-3xl font-semibold text-navy text-center mb-8 tracking-tight leading-tight">
              {L.allSeasons}
            </h2>
            {/* 2026-09-22: 4:5 → 정사각 + compact. 이 그리드는 '읽을 것'이 아니라
                '고를 것'이라 카드가 클 필요가 없다. 같은 4개 내부링크는 그대로. */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
              {SEASON_ORDER.map(c => {
                const s = PERSONAL_COLOR_TYPES[c]
                const isMe = s.code === t.code
                const tone = isEn && s.toneEn ? s.toneEn : s.tone
                return (
                  <TypePreviewCard
                    key={c}
                    href={`${basePath}/${s.slug}/`}
                    emoji={s.emoji}
                    name={isEn ? s.enName : s.koName}
                    sub={`${tone}${isMe ? ` · ${L.me}` : ''}`}
                    accent={s.primaryColor}
                    image={SEASON_MOOD[c].image}
                    current={isMe}
                    aspectClass="aspect-square"
                    compact
                  />
                )
              })}
            </div>
          </div>
        </section>

      </main>
      <ToolsFooter />
    </div>
  )
}
