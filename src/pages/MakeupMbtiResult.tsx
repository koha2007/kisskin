import { useEffect, useState } from 'react'
import { MAKEUP_MBTI_TYPES, MBTI_ORDER, type MbtiCode } from '../lib/makeup-mbti/types'
import { computeTypeConfidence, type QuizOption } from '../lib/makeup-mbti/questions'
import { MAKEUP_MBTI_EN } from '../lib/makeup-mbti/types.en'
import { MBTI_MOOD } from '../lib/makeup-mbti/moodImages'
import { liveLook } from '../lib/makeup/styles'
import { LOOK_NAME_TO_ID, mbtiGroupColor } from '../lib/makeup-mbti/groupColors'
import { LOOK_IMAGES } from '../lib/makeup/lookImages'
import type { MakeupStyleId } from '../lib/makeup/styles'
import { MBTI_RECOMMENDATIONS } from '../lib/recommendations/makeup-mbti'
import { AFFILIATE_ENABLED } from '../lib/recommendations/types'
import RegionToggle from '../components/RegionToggle'
import { useRegion } from '../hooks/useRegion'
import { ToolsNav, ToolsFooter } from '../components/ToolsLayout'
import ShareBar from '../components/ShareBar'
import IdentityCard from '../components/IdentityCard'
import { localizeCard } from '../lib/identityCard/types'
import RelatedTools from '../components/RelatedTools'
import DnaTracker from '../components/beauty-dna/DnaTracker'
import { SaveToAccount } from '../components/beauty-dna/SaveToAccount'
import ToolLongform from '../components/tools/ToolLongform'
import BentoGrid, {
  BentoPhoto,
  BentoFacts,
  BentoNote,
  BentoBanner,
  insertScattered,
  scatterSlot,
} from '../components/result-grid/BentoGrid'
import { ProductGridCard } from '../components/result-grid/ProductGridCard'
import { useI18n } from '../i18n/I18nContext'
import { TypePreviewCard } from '../components/tools/ToolLanding'
import { EmailSubscribe } from '../components/EmailSubscribe'
import { readableInk } from '../lib/a11y/readableInk'

interface Props {
  code: MbtiCode
}

// 유형의 추천 룩 → 실제 결과 사진. moodImages 가 채워지면 그쪽이 우선한다.
function lookPhoto(name: string): string | undefined {
  const id = LOOK_NAME_TO_ID[name] as MakeupStyleId | undefined
  return id ? LOOK_IMAGES[id]?.after : undefined
}

export default function MakeupMbtiResult({ code }: Props) {
  const { t: i18n, locale } = useI18n()
  const [region] = useRegion()
  const isEn = locale === 'en'
  const type = MAKEUP_MBTI_TYPES[code]
  const en = MAKEUP_MBTI_EN[code]
  const good = MAKEUP_MBTI_TYPES[type.goodMatch]
  const goodEn = MAKEUP_MBTI_EN[type.goodMatch]
  const opp = MAKEUP_MBTI_TYPES[type.opposite]
  const oppEn = MAKEUP_MBTI_EN[type.opposite]
  const mood = MBTI_MOOD[code]
  const [confetti, setConfetti] = useState(false)
  const basePath = isEn ? '/en/tools/makeup-mbti' : '/tools/makeup-mbti'

  const displayName = isEn ? en.enPersona : type.koName
  const tagline = isEn ? en.tagline : type.tagline
  const detailParagraphs = isEn ? en.detailParagraphs : type.detailParagraphs
  const LF_EYEBROW = isEn ? 'Makeup MBTI · In depth' : '메이크업 MBTI · 자세히'
  const traits = isEn ? en.traits : type.traits
  const signature = isEn ? en.signature : type.signature
  const recWomenReason = isEn ? en.recommended.women.reason : type.recommended.women.reason
  const recMenReason = isEn ? en.recommended.men.reason : type.recommended.men.reason
  const avoidTip = isEn ? en.avoidTip : type.avoidTip
  const boostTip = isEn ? en.boostTip : type.boostTip

  // 카드 본문(닉네임·한 줄 문장·해시태그)을 로케일에 맞춰 한 번만 갈아끼운다.
  // 화면 미리보기와 저장되는 1080×1920 PNG 가 같은 객체를 읽으므로 자동으로 같이 맞는다.
  const card = localizeCard(type.card, isEn)

  // 응답 일치도 — 퀴즈를 방금 푼 사람에게만 뜬다(검색으로 바로 들어오면 근거가 없어 안 뜬다).
  const [confidence, setConfidence] = useState<number | null>(null)

  useEffect(() => {
    // Light celebration on first landing (not re-entry)
    if (typeof window === 'undefined') return
    const flag = sessionStorage.getItem('makeup-mbti-answers')
    if (!flag) return
    // 지우기 전에 실제 응답으로 일치도를 계산한다. 숫자를 만들어 내지 않는다.
    try {
      const parsed = JSON.parse(flag) as QuizOption['letter'][]
      // sessionStorage 는 서버에 없다. 렌더 중(lazy initializer)에 읽으면 SSR 결과와
      // 하이드레이션이 어긋나므로, 마운트 후 effect 에서 읽어 상태로 올리는 게 정답이다.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(parsed)) setConfidence(computeTypeConfidence(parsed))
    } catch { /* 형식이 깨졌으면 그냥 안 보여준다 */ }
    sessionStorage.removeItem('makeup-mbti-answers')
    const raf = requestAnimationFrame(() => setConfetti(true))
    const hide = window.setTimeout(() => setConfetti(false), 1800)
    return () => { cancelAnimationFrame(raf); window.clearTimeout(hide) }
  }, [])

  const accent = type.primaryColor

  // ④ 제품 카드는 맨 뒤에 몰아두지 않고 유형 코드 해시로 격자 안에 흩는다.
  // 늘 마지막 자리에 두었더니 affiliate_click 이 28일간 0건이었다(마소니 18/20번째).
  // 순수 랜덤이 아니라 결정적 분산이라 같은 페이지는 항상 같은 자리 → CLS 0, GA4 측정 가능.
  const recs = MBTI_RECOMMENDATIONS[type.code] ?? []

  const L = isEn
    ? {
        axisTitle: 'Your axes', sigTitle: 'Signature look', match: 'Compatible', contrast: 'Contrast',
        traitsTitle: 'What defines you', matchTitle: 'Type chemistry',
        avoid: 'Pitfall to avoid', boost: 'Play to your strength', look: 'Recommended look',
        more: 'My story', allTypes: 'All 16 Makeup MBTI types', me: i18n('tools.common.me'),
        retake: 'Retake', save: 'Save image', female: i18n('tools.common.female'), male: i18n('tools.common.male'),
        lip: 'Lip', eye: 'Eye', base: 'Base', blush: 'Blush',
        bannerTitle: 'See this look on your own face', bannerDesc: 'Try AI makeup on your selfie — your face stays exactly the same.',
        bannerCta: 'Try AI makeup',
      }
    : {
        axisTitle: '나의 4가지 축', sigTitle: '시그니처 룩', match: '잘 맞는 유형', contrast: '대조되는 유형',
        traitsTitle: '나를 설명하는 것', matchTitle: '유형 궁합',
        avoid: '피해야 할 함정', boost: '강점을 살리는 법', look: '추천 룩',
        more: '나에 대한 이야기', allTypes: '16가지 메이크업 MBTI 전체 보기', me: i18n('tools.common.me'),
        retake: '다시 진단', save: '이미지 저장하기', female: i18n('tools.common.female'), male: i18n('tools.common.male'),
        lip: '립', eye: '아이', base: '베이스', blush: '블러쉬',
        bannerTitle: '이 룩, 내 얼굴에 직접', bannerDesc: 'AI로 어울리는 메이크업을 내 셀카에 입혀보세요. 얼굴은 그대로예요.',
        bannerCta: 'AI 메이크업 체험',
      }

  const axes = isEn
    ? [
        { label: 'Expression', left: 'Intimate', right: 'Expressive', value: type.axisScores.e },
        { label: 'Source', left: 'Signature', right: 'Novel', value: type.axisScores.n },
        { label: 'Feel', left: 'Structure', right: 'Feel', value: type.axisScores.f },
        { label: 'Routine', left: 'Journal', right: 'Playful', value: type.axisScores.p },
      ]
    : [
        { label: '표현', left: '내면 I', right: '외현 E', value: type.axisScores.e },
        { label: '영감', left: '검증 S', right: '실험 N', value: type.axisScores.n },
        { label: '무드', left: '구조 T', right: '감성 F', value: type.axisScores.f },
        { label: '루틴', left: '일관 J', right: '즉흥 P', value: type.axisScores.p },
      ]

  // ⑤ 벤토 타일 — 정보의 종류가 칸 크기를 정한다.
  // 예전엔 `시그니처 · 립/아이/베이스/블러쉬` 가 카드 4장, `추천 룩 · 여성/남성` 이 2장,
  // 특징이 3~4장이라 한 줄짜리 회색 박스만 10개 넘게 깔렸다. 전부 BentoFacts 한 장에
  // 행으로 접어 타일 수를 절반 이하로 줄인다.
  const baseTiles = [
    <BentoPhoto
      key="photo"
      // 롱폼 본문이 이미 mood.image 를 크게 쓰고 있다. 여기까지 같은 사진을 또 쓰면
      // 한 페이지에 동일 이미지가 두 번 나오므로 추천 룩 실제 결과 사진을 우선한다.
      image={lookPhoto(type.recommended.women.primary) ?? mood.image}
      caption={tagline}
      emoji={type.emoji}
      gradient={type.card.gradient}
    />,
    <BentoFacts
      key="signature"
      title={L.sigTitle}
      accent={accent}
      rows={[
        { label: L.lip, text: signature.lip },
        { label: L.eye, text: signature.eye },
        { label: L.base, text: signature.base },
        { label: L.blush, text: signature.blush },
      ]}
    />,
    <BentoFacts
      key="traits"
      title={L.traitsTitle}
      accent={accent}
      rows={traits.map((tr) => ({ label: tr.title, text: tr.desc }))}
    />,
    <BentoNote key="avoid" icon="warning" label={L.avoid} text={avoidTip} accent={accent} />,
    <BentoNote key="boost" icon="lightbulb" label={L.boost} text={boostTip} accent={accent} />,
    <BentoFacts
      key="look"
      title={L.look}
      accent={accent}
      rows={[
        { label: L.female, text: `${type.recommended.women.primary} — ${recWomenReason}` },
        { label: L.male, text: `${type.recommended.men.primary} — ${recMenReason}` },
      ]}
    />,
    <BentoFacts
      key="match"
      title={L.matchTitle}
      accent={accent}
      rows={[
        { label: L.match, text: `${isEn ? goodEn.enPersona : good.koName} (${good.code})` },
        { label: L.contrast, text: `${isEn ? oppEn.enPersona : opp.koName} (${opp.code})` },
      ]}
    />,
  ]

  const tiles = insertScattered(
    baseTiles,
    recs.map((item, i) => (
      <ProductGridCard
        key={`prod-${i}`}
        item={item}
        accent={accent}
        pageType="mbti"
        pageSlug={type.code}
        span="sm"
        slot={scatterSlot(type.code, i, recs.length, baseTiles.length)}
      />
    )),
    type.code,
  )

  return (
    <div className="font-display bg-background-light min-h-screen">
      <style>{styles}</style>
      {confetti && <ConfettiBurst />}

      <ToolsNav />

      <main>
        {/* Hero — 2026-09-22 재설계.
            전: 모든 요소(코드·이름·일치도·해시태그·9:16 카드·다시진단)를 한 줄로 세로로 쌓아
                모바일에서만 978px 을 먹었고, 데스크톱에선 넓은 화면 한가운데 좁은 기둥 하나만 섰다.
            후: 데스크톱은 **왼쪽 정보 / 오른쪽 카드** 2단. 모바일은 그대로 세로지만 중복 CTA
                (다시 진단 — 아래 공유 섹션에 '다시 하기'로 이미 있다)를 걷어냈다.
            ⚠ 유형 코드(INFP)는 이 페이지에서 사람들이 가장 먼저 찾는 글자인데 18px 칩에 갇혀
              있었다. 이름 다음으로 큰 글자로 올린다(운영자 지시). */}
        <section className="relative pt-10 pb-8 md:pt-16 md:pb-12 overflow-hidden" style={{ background: `linear-gradient(135deg, ${type.primaryColor}12 0%, ${type.accentColor}20 100%)` }}>
          <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center md:text-left md:grid md:grid-cols-[minmax(0,1fr)_300px] md:items-center md:gap-12">
            <div className="md:order-1">
            <span
              className="inline-flex items-center rounded-full border px-5 py-1.5 mb-4 font-mono text-2xl md:text-4xl font-extrabold tracking-[0.2em]"
              style={{ borderColor: `${type.primaryColor}55`, background: `${type.primaryColor}14`, color: readableInk(type.primaryColor, '#ffffff', 3) }}
            >
              {type.code}
            </span>
            <h1 className="font-serif text-4xl md:text-6xl font-semibold text-navy tracking-tight mb-3 leading-[1.02]">{displayName}</h1>
            <p className="text-base md:text-xl text-slate-700 max-w-xl mx-auto md:mx-0 leading-relaxed font-medium mb-5">{tagline}</p>

            {/* 응답 일치도 — BeautySpark 가 결과에 "94% Match" 를 붙여 공유 동기를 만드는 장치를
                가져왔다. 다만 저쪽 숫자가 무엇을 재는지는 알 수 없으므로 그대로 흉내내지 않고,
                **사용자의 실제 8문항 응답이 이 유형 쪽으로 얼마나 일관되게 기울었는지**를 계산해
                쓴다. 퀴즈를 풀지 않고 검색으로 바로 들어온 방문자에겐 근거가 없으므로 뜨지 않는다.
                (가짜 평점 4.8/150 을 올렸다가 정책 위반으로 내린 전례를 반복하지 않는다.) */}
            {confidence !== null && (
              <div className="mb-6 inline-flex flex-col items-center md:items-start gap-1">
                <span
                  className="inline-flex items-baseline gap-1.5 border px-4 py-2"
                  style={{ borderColor: `${type.primaryColor}55`, background: `${type.primaryColor}0f` }}
                >
                  <b className="t-h2 tabular-nums" style={{ color: type.primaryColor }}>{confidence}%</b>
                  <span className="t-caption font-bold text-navy">
                    {isEn ? 'answer consistency' : '응답 일치도'}
                  </span>
                </span>
                <span className="t-label text-slate-500">
                  {isEn
                    ? 'How consistently your 8 answers pointed to this type'
                    : '8문항 응답이 이 유형 쪽으로 기운 정도'}
                </span>
              </div>
            )}

            <div className="flex flex-wrap gap-2 justify-center md:justify-start mb-7">
              {/* 영문 페이지에 한글 해시태그(#ESTJ메이크업 …)가 그대로 노출되고 있었다.
                  칩과 카드가 같은 배열을 읽도록 `card.hashtags` 하나로 통일했다 —
                  전에는 칩이 types.en.ts, 카드가 types.ts 를 읽어 출처가 둘이었다. */}
              {card.hashtags.map(k => (
                <span key={k} className="px-3 py-1 bg-white/70 backdrop-blur-sm rounded-full text-xs font-bold text-slate-700 border" style={{ borderColor: `${type.primaryColor}40` }}>{k}</span>
              ))}
            </div>

            {/* 4가지 축 — 벤토 한가운데(y≈3,700px)에 있던 걸 히어로로 끌어올렸다(2026-09-22).
                ① 이게 "왜 내가 이 유형인가"의 **유일한 근거**인데 한참 내려가야 나왔고
                ② 2단으로 바꾼 히어로의 왼쪽 칸이 비어 보였다. 근거를 이름 바로 아래 둔다.
                벤토의 흰 패널 대신 옅은 선만 쓴다 — 히어로 위에 카드가 또 얹히면 무거워진다. */}
            <dl className="mx-auto md:mx-0 max-w-sm space-y-2.5 mb-2">
              {axes.map(x => (
                <div key={x.label}>
                  <div className="flex items-center justify-between t-label text-navy/55 mb-1">
                    <dt>{x.left}</dt>
                    <dd>{x.right}</dd>
                  </div>
                  <div className="h-1.5 rounded-full bg-navy/10 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${x.value}%`, background: accent }} />
                  </div>
                </div>
              ))}
            </dl>
            </div>

            <div className="md:order-2 mt-2 md:mt-0">
            <IdentityCard
              label={isEn ? 'Makeup MBTI' : '메이크업 MBTI'}
              emoji={type.emoji}
              card={card}
              fileSlug={`makeup-mbti-${type.slug}`}
              saveLabel={L.save}
              isEn={isEn}
              share={{
                url: `https://kissinskin.net${basePath}/${type.slug}/`,
                text: isEn
                  ? `My Makeup MBTI is "${en.enPersona}" (${type.code}) 💄\n${en.tagline}\n\n`
                  : `나의 메이크업 MBTI는 "${type.koName}" (${type.code}) 💄\n${type.tagline}\n\n`,
                title: isEn ? `Makeup MBTI: ${en.enPersona}` : `메이크업 MBTI: ${type.koName}`,
              }}
              shareLabel={isEn ? 'Share' : '공유하기'}
            />
            {/* '다시 진단' 을 여기서 뺐다 — 아래 공유 섹션에 '다시 하기'가 이미 있어
                같은 동작을 한 페이지에서 두 번 권하고 있었다(2026-09-22). */}
            </div>
          </div>
        </section>

        {/* 다른 진단 2~3개 끝난 사람에게 "완성까지 N개" 넛지 — 히어로 바로 아래(2026-09-10) */}
        <DnaTracker field="mbti" code={code} />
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
            전에는 11,023px 지점(모바일 화면 13개분 아래)에 있었다. 사람은 페이지 길이와
            무관하게 **위 40% 에서 시간의 65%** 를 쓴다(실측 기반 UX 통계) — 즉 그 자리의
            구독 폼은 사실상 아무도 못 봤다.
            글을 다 읽은 직후이자 제품 그리드 앞, 지금 페이지에서 가장 관심이 높은 지점에 둔다.
            제목은 방금 나온 유형 이름을 부른다(resultName). */}
        <section className="pt-2 pb-10 md:pb-14">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <EmailSubscribe
              source="makeup-mbti"
              resultName={isEn ? `${en.enPersona} (${type.code})` : `${displayName}(${type.code})`}
              result={{
                tool: 'makeup-mbti',
                code: type.code,
                label: isEn ? 'Makeup MBTI' : '메이크업 MBTI',
                name: `${displayName} (${type.code})`,
                tagline,
                emoji: type.emoji,
                path: `${basePath}/${type.slug}/`,
                image: mood.image,
                bars: axes.map(x => ({ left: x.left, right: x.right, value: x.value })),
              }}
            />
          </div>
        </section>

        {/* 결과 벤토 — 사진·데이터 패널은 넓게, 한 줄 팩트는 한 타일에 묶어서 */}
        <section className="py-8 md:py-12">
          <div className="max-w-5xl mx-auto px-3 sm:px-6">
            {AFFILIATE_ENABLED && <RegionToggle pageType="mbti" className="mb-7" />}
            <BentoGrid>
              {tiles}
              <BentoBanner
                title={L.bannerTitle}
                desc={L.bannerDesc}
                ctaLabel={L.bannerCta}
                href={`/analysis/?style=${liveLook((LOOK_NAME_TO_ID[type.recommended.women.primary] ?? 'natural-glow') as MakeupStyleId)}`}
                tool="mbti"
                slug={type.code}
                gradient={type.card.gradient}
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

        {/* Related tools — drive cross-tool retention */}
        <RelatedTools exclude="makeup-mbti" />

        {/* Share */}
        <ShareBar
          url={`https://kissinskin.net${basePath}/${type.slug}/`}
          shareText={
            isEn
              ? `My Makeup MBTI is "${en.enPersona}" (${type.code}) 💄\n${en.tagline}\n\n`
              : `나의 메이크업 MBTI는 "${type.koName}" (${type.code}) 💄\n${type.tagline}\n\n`
          }
          shareTitle={isEn ? `Makeup MBTI: ${en.enPersona}` : `메이크업 MBTI: ${type.koName}`}
          retakeUrl={`${basePath}/`}
        />

        {/* All 16 types grid (SEO internal linking) */}
        <section className="py-14 bg-gradient-to-b from-white to-background-light">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <h2 className="font-serif text-2xl md:text-3xl font-semibold text-navy text-center mb-2 tracking-tight leading-tight">
              {L.allTypes}
            </h2>
            <p className="text-center text-slate-500 text-sm mb-8">
              {isEn ? 'Read the other types — useful when you want to compare with friends or family.' : '다른 유형의 설명도 확인해 보세요. 주변 사람의 MBTI로 스타일을 탐색할 수 있어요.'}
            </p>
            {/* 2026-09-22: 4:5 · 2열 → 정사각 · 3열(모바일). 같은 16개 내부링크를 유지한 채
                높이를 1/3 로 줄인다. 이 그리드는 '읽을 것'이 아니라 '고를 것'이라 카드가 클 필요가 없다. */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3">
              {MBTI_ORDER.map(c => {
                const mt = MAKEUP_MBTI_TYPES[c]
                const mtEn = MAKEUP_MBTI_EN[c]
                const isMe = c === type.code
                return (
                  <TypePreviewCard
                    key={c}
                    href={`${basePath}/${mt.slug}/`}
                    emoji={mt.emoji}
                    name={isEn ? mtEn.enPersona : mt.koName}
                    sub={`${mt.code}${isMe ? ` · ${L.me}` : ''}`}
                    accent={mbtiGroupColor(c)}
                    image={MBTI_MOOD[c].image}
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

type ConfettiBit = { left: number; delay: number; dur: number; color: string }

function ConfettiBurst() {
  const [bits, setBits] = useState<ConfettiBit[]>([])
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const colors = ['#ef4da0', '#c79340', '#4e9fa6', '#8e6e9e', '#7e9b6a']
      setBits(Array.from({ length: 24 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.3,
        dur: 1.2 + Math.random() * 0.8,
        color: colors[i % colors.length],
      })))
    })
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
      {bits.map((b, i) => (
        <span
          key={i}
          className="absolute top-[-20px] w-2.5 h-2.5 rounded-sm"
          style={{
            left: `${b.left}%`,
            background: b.color,
            animation: `mbti-confetti ${b.dur}s linear ${b.delay}s forwards`,
          }}
        />
      ))}
    </div>
  )
}

const styles = `
  @keyframes mbti-confetti {
    0% { transform: translateY(0) rotate(0deg); opacity: 1; }
    100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
  }
`
