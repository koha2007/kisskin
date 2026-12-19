import vikeReact from 'vike-react/config'

export default {
  extends: [vikeReact],
  prerender: true,
  lang: 'ko',
  htmlAttributes: { class: 'light', dir: 'ltr', style: 'scroll-behavior: smooth' },
  bodyHtmlEnd: `
    <style>.material-symbols-outlined{font-variation-settings:'FILL' 0,'wght' 300,'GRAD' 0,'opsz' 24;}</style>
    <script src="/pwa-register.js" defer></script>
    <!-- Polar 임베드 체크아웃 SDK 는 2026-07-31 에 걷어냈다.
         ① 라이브 결제(MakeupTopUp → /api/checkout)는 **호스티드 리다이렉트**라
            window.Polar 를 쓰지 않는다. 임베드 SDK 를 참조하던 곳은 AnalysisApp.tsx
            하나였는데 그 파일은 아무 데서도 import 되지 않는 죽은 코드다.
            → 이 태그는 전 페이지에서 아무 일도 하지 않으면서 요청만 하나 늘리고 있었다.
         ② 무료 CDN(unpkg) 단일 장애점이기도 했다. 결제 스크립트를 남의 무료 CDN 에
            매달아 두면 안 된다.
         임베드 체크아웃을 되살릴 일이 생기면 전역 태그로 되돌리지 말고, 결제를 여는
         그 지점에서 동적으로 주입할 것(자체 호스팅 사본 권장). -->
    <script>
      (function() {
        function loadAnalytics() {
          var h = location.hostname;
          var isProd = h === 'kissinskin.net' || h === 'www.kissinskin.net';
          if (!isProd) return;
          // 2026-10-10: 자동화·봇 브라우저 제외. GA4 28일 활성 702명 중 싱가포르 194명이 참여율 1%·체류 0초였다
          // (Microsoft 데이터센터 — 화면을 실제로 그려 보는 크롤러). 사람의 브라우저는 webdriver=false 이고
          // UA 에 이런 단어가 없다. 대시보드가 사람 숫자만 보이게 GA4·Clarity 를 아예 켜지 않는다.
          try {
            if (navigator.webdriver || /bot|crawl|spider|headless|lighthouse|slurp|facebookexternalhit|bingpreview/i.test(navigator.userAgent)) return;
          } catch (e) {}
          // Internal/family-traffic exclusion. The operator opens the site once per
          // device with ?internal=1; family logins set the same flag from React
          // (src/lib/internalTraffic.ts). Either way we skip GA4 + Clarity entirely
          // so dashboards reflect only real external visitors (no fake $ from free
          // codes, no operator pageviews).
          try {
            if (new URLSearchParams(location.search).get('internal') === '1') {
              localStorage.setItem('kisskin_internal', '1');
            }
          } catch (e) {}
          var internal = false;
          try { internal = localStorage.getItem('kisskin_internal') === '1'; } catch (e) {}
          // (2026-12-19 해제 — 아래 appPlatform 참고) 예전엔 Expo 앱 WebView 안이면 무조건 제외했다. 그땐 스토어 출시 전이라
          // 앱 유입 = 100% 운영자·테스터인데, 위 localStorage 플래그는 앱 WebView 의
          // 분리된 저장소에는 없어서 그동안 전부 외부 트래픽으로 잡혔다(GA4 28일치
          // 주요이벤트의 80%). 판별은 앱만 주입하는 브릿지 전역 하나로만 한다 —
          // ⚠️ UA 의 'wv' 로 거르면 네이버·카카오 인앱 브라우저(우리 최대 유입원)까지
          // 함께 지워진다. 자세한 배경·해제 시점은 src/lib/internalTraffic.ts 참조.
          // 2026-12-19 Play 공개 뒤로는 앱 사용자도 진짜 사용자라 제외하지 않는다(src/lib/internalTraffic.ts APP_TRAFFIC='measure').
          // 대신 app_platform 으로 웹/앱을 가른다.
          var appPlatform = window.ReactNativeWebView ? 'android_app' : 'web';
          if (internal) {
            window['ga-disable-G-JJ7G39W5T3'] = true; // official GA4 kill switch
            return;
          }
          // GA4 — Consent Mode v2 (initialized in <head>) gates cookie storage until user accepts.
          var gs = document.createElement('script');
          gs.src = 'https://www.googletagmanager.com/gtag/js?id=G-JJ7G39W5T3';
          gs.async = true;
          document.head.appendChild(gs);
          gs.onload = function() {
            window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('set','user_properties',{app_platform:appPlatform});gtag('config','G-JJ7G39W5T3');
          };
          // Microsoft Clarity
          (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "w5fx3z4rfg");
          try { window.clarity("set", "app_platform", appPlatform); } catch (e) {}
        }
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', loadAnalytics);
        } else {
          loadAnalytics();
        }
      })();
    </script>
  `,
}
