// <head> — /face-paint/ · /hair-color/ (2026-11-11)
// 검색어: "페이스 페인팅"·"페이스페인팅 도안"·"얼굴 페인팅" / "헤어 컬러 시뮬레이션"·"염색 미리보기"·"어울리는 머리색"
// EN: "face paint ideas", "face paint filter" / "hair color try on", "hair color simulator"
const ORIGIN = 'https://kissinskin.net'

export function Base({ path, title, desc, keywords, image, isEn, schemaName }: { path: string; title: string; desc: string; keywords: string; image: string; isEn: boolean; schemaName: string }) {
  const url = `${ORIGIN}${isEn ? '/en' : ''}${path}`
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={desc} />
      <meta name="keywords" content={keywords} />
      <link rel="canonical" href={url} />
      <link rel="alternate" hrefLang="ko" href={`${ORIGIN}${path}`} />
      <link rel="alternate" hrefLang="en" href={`${ORIGIN}/en${path}`} />
      <link rel="alternate" hrefLang="x-default" href={`${ORIGIN}${path}`} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={desc} />
      <meta property="og:image" content={`${ORIGIN}${image}`} />
      <meta property="og:site_name" content="kissinskin" />
      <meta property="og:locale" content={isEn ? 'en_US' : 'ko_KR'} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={desc} />
      <meta name="twitter:image" content={`${ORIGIN}${image}`} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org', '@type': 'WebApplication', name: schemaName, url,
        applicationCategory: 'LifestyleApplication', operatingSystem: 'Web', inLanguage: isEn ? 'en' : 'ko',
        description: desc, isAccessibleForFree: true,
      }) }} />
    </>
  )
}

export function FacePaintHead({ isEn }: { isEn: boolean }) {
  return isEn ? (
    <Base path="/face-paint/" isEn image="/paint/og.jpg" schemaName="Face Painting"
      title="Face Paint Ideas — Try Face Painting on Your Selfie, Free | kissinskin"
      desc="46 face paint designs: pearls, chrome stars, lace and gems to full-face Van Gogh, Klimt and Hokusai, plus a look for every month. They snap to your face; drag, resize and save free. AI finish makes it look real."
      keywords="face paint ideas, face painting, face paint filter, faux freckles, face gems, cheek face paint, halloween face paint, christmas face paint" />
  ) : (
    <Base path="/face-paint/" isEn={false} image="/paint/og.jpg" schemaName="페이스 페인팅"
      title="페이스 페인팅 — 내 셀카에 무료로 붙여 보기 · 도안 46종 | 키스인스킨"
      desc="진주·크롬 별·레이스 스티커부터 고흐·클림트·호쿠사이 명화 얼굴, 열두 달 시즌 페인팅까지 46종. 얼굴에 자동으로 붙고, 옮기고 키워서 무료 저장. AI 완성본은 진짜 칠한 것처럼."
      keywords="페이스 페인팅, 페이스페인팅 도안, 얼굴 페인팅, 가짜 주근깨, 페이스 큐빅, 할로윈 페이스 페인팅, 크리스마스 메이크업, 키스인스킨" />
  )
}

export function HairColorHead({ isEn }: { isEn: boolean }) {
  return isEn ? (
    <Base path="/hair-color/" isEn image="/hair/og.jpg" schemaName="Find Your Hair Color"
      title="Hair Color Try-On — See 16 Hair Colors on Your Selfie, Free | kissinskin"
      desc="Change only your hair colour on your own photo, instantly and free. 16 shades with AI examples from three angles, sorted by personal-colour season, from chocolate brown to pastel pink. AI dye makes it look salon-real."
      keywords="hair color try on, hair color simulator, hair color changer, what hair color suits me, virtual hair color, personal color hair" />
  ) : (
    <Base path="/hair-color/" isEn={false} image="/hair/og.jpg" schemaName="나만의 헤어 컬러 찾기"
      title="헤어 컬러 시뮬레이션 — 염색 전에 내 사진으로 무료 미리보기 | 키스인스킨"
      desc="내 사진에서 머리색만 바꿔 보세요. 초코 브라운부터 베이비 핑크까지 16가지를 모델이 3각도로 먼저 AI 염색, 퍼스널컬러 계절별 추천. 무료로 바로 보고, AI 염색으로 진짜처럼."
      keywords="헤어 컬러 시뮬레이션, 염색 미리보기, 어울리는 머리색, 머리색 바꾸기, 퍼스널컬러 염색, 염색 색 추천, 키스인스킨" />
  )
}

// /color-finder/ (2026-11-29) — 검색어: "립 색 추천"·"코랄 립 추천"·"립스틱 색 찾기" / "lipstick color finder", "find lipstick by color"
export function ColorFinderHead({ isEn }: { isEn: boolean }) {
  return isEn ? (
    <Base path="/color-finder/" isEn image="/styles/looks/date-soft-after.webp" schemaName="Color Pick"
      title="Color Pick — Pick a Colour, Get a Lip, Blush & Eye Set | kissinskin"
      desc="Pick any colour from a 40-shade makeup chart or from a photo, and get matching K-beauty lip, blush and eyeshadow as one set. Try it on your selfie free, or make the full AI makeup."
      keywords="lipstick color finder, find lipstick by color, lip color picker, makeup color matcher, blush color finder, k-beauty lip tint" />
  ) : (
    <Base path="/color-finder/" isEn={false} image="/styles/looks/date-soft-after.webp" schemaName="컬러 픽"
      title="컬러 픽 — 립 색 고르면 볼·눈까지 한 세트 추천 | 키스인스킨"
      desc="40가지 메이크업 색상표나 사진에서 원하는 색을 고르면 그 색의 립·블러셔·아이섀도를 한 세트로 찾아 드려요. 내 셀카에 무료로 발라 보고, AI로 풀 메이크업까지."
      keywords="립 색 추천, 립스틱 색 찾기, 코랄 립 추천, 립틴트 색, 블러셔 색 추천, 메이크업 색상표, 키스인스킨" />
  )
}

// /makeup-finder/ (2026-12-25) — 검색어: "나에게 어울리는 메이크업"·"얼굴형 메이크업"·"퍼스널컬러 메이크업" / "makeup for my face shape", "what makeup suits me"
export function MakeupFinderHead({ isEn }: { isEn: boolean }) {
  return isEn ? (
    <Base path="/makeup-finder/" isEn image="/finder/og.jpg" schemaName="Find My Makeup"
      title="What Makeup Suits Me? Find Your Look by Face Shape & Color | kissinskin"
      desc="Measure your face shape from a selfie, compare warm and cool colors under your face, and get one makeup look for the occasion. Free, no sign-up, and the measuring happens on your device."
      keywords="what makeup suits me, makeup for my face shape, makeup finder, personal color makeup, color draping online, wedding guest makeup" />
  ) : (
    <Base path="/makeup-finder/" isEn={false} image="/finder/og.jpg" schemaName="내 얼굴 메이크업 찾기"
      title="나에게 어울리는 메이크업 찾기 — 얼굴형·퍼스널컬러 한 번에 | 키스인스킨"
      desc="셀카로 얼굴형을 재고 따뜻한 색과 차가운 색을 얼굴 아래에 대 보세요. 매일, 하객, 데이트, 면접까지 자리에 맞는 메이크업 하나를 무료로 추천해요. 가입 없이, 측정은 내 기기 안에서."
      keywords="나에게 어울리는 메이크업, 얼굴형 메이크업, 퍼스널컬러 메이크업, 메이크업 추천, 하객 메이크업, 면접 메이크업, 키스인스킨" />
  )
}
