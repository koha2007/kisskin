import { usePageContext } from 'vike-react/usePageContext'
import { ICON_NAMES } from '../src/lib/iconNames.generated'

export default function Head() {
  // Localize the language-specific global meta for /en/* routes so prerendered
  // English pages don't carry Korean subject/classification/Content-Language.
  const ctx = usePageContext()
  const isEn = ctx.urlPathname?.startsWith('/en') ?? false
  return (
    <>
      <meta name="google-site-verification" content="pjnJhImk95zvFQwAUOK8YLAAL4kCuMQGc71-C0Hg2ZE" />
      <meta name="naver-site-verification" content="efbca87df560d16f2ce20199b681b86319b65e56" />
      {/* Commission Factory 퍼블리셔 계정 소유 확인 (2026-07-13 재발급).
          이전 값(a9cdb379…)은 완결되지 않은 옛 시도의 코드라 교체했다. 태그를 두 개 두면
          검증기가 앞의 것만 읽고 실패할 수 있으므로 반드시 하나만 남긴다. */}
      <meta name="commission-factory-verification" content="f1d19eec63034cf0877b6adf7fc2e9a4" />
      <meta name="google-adsense-account" content="ca-pub-5109067049933124" />
      {/* Google Consent Mode v2.
          분석 쿠키는 EEA·영국·스위스만 동의 전 차단, 그 밖은 기본 허용(배너 "필수만 허용"으로 끌 수 있음).
          광고 쿠키는 광고가 없으니 전 지역 차단.
          2026-09-26: 예전엔 전 세계를 동의 전 차단해서 GA4 가 "모두 동의"를 누른 사람만 셌다
          — Clarity 30일 고유 960명 vs GA4 171명(약 18%). 배너·개인정보처리방침은 처음부터
          "EU·영국만"이라고 적고 있었으니 코드가 방침과 어긋나 있던 것.
          region 을 지정한 default 가 지정 안 한 default 보다 우선한다. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted',functionality_storage:'granted',security_storage:'granted'});gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500,region:['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH']});`,
        }}
      />
      {/* AdSense 로더는 2026-07-31 에 뺐다. 소유 확인 메타(위 google-adsense-account)는
          그대로 두므로 재신청 절차에는 영향이 없다.
          이유: ① 광고 슬롯(<ins class="adsbygoogle">)이 코드 전체에 하나도 없고
                ② 계정은 3차 거절 뒤 재신청을 무기한 보류한 상태라 승인되지 않았다.
                → 273개 전 페이지가 <head> 에서 서드파티 광고 스크립트를 받아오면서
                  화면에는 아무것도 그리지 않고 있었다. INP 만 축낸다.
          재신청해서 승인되면 이 한 줄을 되살리고 실제 슬롯을 함께 넣을 것.
          <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5109067049933124" crossOrigin="anonymous" /> */}
      {/* 상단 네비가 bg-navy 라 모바일 브라우저 크롬을 같은 색으로 이어 붙인다.
          2026-07-23: 브랜드 네이비로 통일 → 2026-12-13 리디자인에서 잉크 #18141a
          (힐다 크림/버밀리언은 /tools/* 본문 전용 — src/index.css 팔레트 2층 구조 참고). */}
      {/* 앱(Expo 웹뷰) 안이면 <html> 에 in-app 을 붙인다 — 결제 버튼을 CSS(.app-hide)로 숨기는 기준.
          Play 결제 정책: 앱에서는 웹에서 산 크레딧을 쓰기만 한다(src/lib/appPurchase.ts 참고).
          ReactNativeWebView 는 안드로이드 JS 인터페이스라 첫 스크립트 전에 이미 있다. 그려지기 전에 붙여 깜빡임이 없다. */}
      <script dangerouslySetInnerHTML={{ __html: `try{if(window.ReactNativeWebView)document.documentElement.classList.add('in-app')}catch(e){}` }} />
      <meta name="theme-color" content="#18141a" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      <meta name="apple-mobile-web-app-title" content="Kissinskin" />
      <link rel="manifest" href="/manifest.json" />
      <link rel="icon" href="/favicon.ico" sizes="any" />
      <link rel="icon" type="image/png" sizes="32x32" href="/icons/icon-32x32-v2.png" />
      <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192x192-v2.png" />
      <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      <meta name="format-detection" content="telephone=no" />
      <meta name="author" content="koha" />
      <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
      <meta name="NaverBot" content="All" />
      <meta name="Yeti" content="All" />
      <meta name="subject" content={isEn ? 'AI Virtual Makeup Try-On · Free Personal Color Analysis' : '키스인스킨 — AI 가상 메이크업 · 퍼스널컬러 진단 무료'} />
      <meta name="classification" content={isEn ? 'Beauty, Makeup, AI, Personal Color, K-Beauty' : '뷰티, 메이크업, AI, 퍼스널컬러, 키스인스킨, K-뷰티'} />
      <meta name="copyright" content="kissinskin" />
      <meta httpEquiv="Content-Language" content={isEn ? 'en' : 'ko'} />
      <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
      {/* 2026-12-13 리디자인 — 본문 Pretendard Variable(동적 서브셋: 쓰는 글자 조각만 받는다, Paperlogy 3벌 470KB 대체)
          + 영문 제목 Cormorant Garamond. 토큰은 src/index.css @theme --font-body / --font-heading */}
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&display=swap" />
      {/* 카카오 SDK 는 공유 버튼이 있는 화면에서만 받는다 — src/lib/kakaoSdk.ts (2026-11-26) */}
      {/*
        아이콘 폰트는 <head> 에서 동기 로드한다. 예전엔 bodyHtmlEnd 에서 media="print"
        트릭으로 비동기 주입했는데, 그러면 CSS 가 붙기 전까지 @font-face 자체가 없어서
        <span class="material-symbols-outlined">menu</span> 가 글자 "menu" 로 그대로
        보인다. 첫 화면이 "face 얼굴형 자가 진단 / 진단 시작하기 arrow_forward" 처럼
        깨져 보였고, 네이버 인앱 웹뷰 유입이 1~14초 만에 튕기던 유력 원인이다.
        display=block 이면 폰트 대기 중 글자가 '투명'으로 잡혀 리거처 텍스트가 새지 않는다.
        2026-11-26 icon_names= 로 쓰는 아이콘만(2.3MB → ≈124KB). 목록은 빌드 때 scripts/gen-icon-names.mjs 가 만든다.
      */}
      <link
        rel="stylesheet"
        href={`https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL@20..48,100..700,0..1${ICON_NAMES ? `&icon_names=${ICON_NAMES}` : ''}&display=block`}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "kissinskin",
        // 구조화 데이터의 alternateName 만으로는 한글 브랜드 검색에 잡히지 않는다.
        // 실제 본문(푸터·소개·히어로)에도 "키스인스킨"을 노출해 둔 상태다.
        "alternateName": ["키스인스킨", "키스인 스킨", "키스인스킨 kissinskin"],
        "url": "https://kissinskin.net",
        "logo": "https://kissinskin.net/logo.png",
        "description": "셀카 한 장으로 AI가 9가지 K-뷰티 메이크업 룩과 헤어 컬러를 입혀주고, 퍼스널 컬러 진단과 맞춤 화장품을 추천하는 서비스. AI-powered K-beauty makeup simulator with personal color analysis and Korean cosmetics recommendations.",
        "sameAs": [],
        "contactPoint": {
          "@type": "ContactPoint",
          "contactType": "customer service",
          "url": "https://kissinskin.net/contact/",
          "availableLanguage": ["Korean", "English"]
        }
      }) }} />
      {/* ⚠ potentialAction(SearchAction)을 넣지 말 것 — **우리 사이트에는 검색 기능이 없다.**
          예전에 `target: "https://kissinskin.net/?q={search_term_string}"` 를 선언해 뒀는데,
          구글이 그 템플릿을 실제 URL 로 알고 긁어가서 서치콘솔에 "적절한 표준 태그가 포함된
          대체 페이지"로 잡혔다(2026-07-14 제거). 사이트 검색 페이지를 실제로 만들기 전까지는
          다시 넣지 않는다. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": "kissinskin",
        "alternateName": ["키스인스킨", "K-beauty AI Makeup Simulator", "K-뷰티 AI 메이크업"],
        "url": "https://kissinskin.net",
        "inLanguage": ["en", "ko"]
      }) }} />
    </>
  )
}
