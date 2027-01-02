import './policy.css'
import { useI18n } from '../i18n/I18nContext'

type Page = 'home' | 'analysis' | 'terms' | 'privacy' | 'refund' | 'contact'

interface PrivacyProps {
  onNavigate?: (page: Page) => void
}

export default function Privacy({ onNavigate }: PrivacyProps) {
  const { locale, setLocale } = useI18n()

  const nav = (page: string) => {
    const paths: Record<string, string> = { home: '/', analysis: '/analysis/', terms: '/terms/', privacy: '/privacy/', refund: '/refund/', contact: '/contact/', auth: '/auth/', mypage: '/mypage/' }
    if (onNavigate) onNavigate(page as Page)
    else window.location.href = paths[page] || '/'
  }

  return (
    <div className="legal-page">
      <div className="legal-header">
        <button className="legal-back" onClick={() => nav('home')}>
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1>{locale === 'ko' ? '개인정보처리방침' : 'Privacy Policy'}</h1>
        <button
          className="legal-lang"
          onClick={() => setLocale(locale === 'ko' ? 'en' : 'ko')}
          aria-label="Switch language"
        >
          {locale === 'ko' ? 'EN' : '한국어'}
        </button>
      </div>
      <div className="legal-content">
        {locale === 'ko' ? <PrivacyKo /> : <PrivacyEn />}
      </div>
    </div>
  )
}

function PrivacyKo() {
  return (
    <>
      <p className="legal-date">시행일: 2026년 3월 8일 · 최종 개정: 2026년 12월 4일</p>

      <h2>1. 서문</h2>
      <p>kissinskin("당사")은 <a href="https://kissinskin.net" target="_blank" rel="noopener noreferrer">https://kissinskin.net</a> 웹사이트를 운영합니다. 본 개인정보처리방침은 AI 메이크업 분석 서비스("서비스") 이용 시 이용자의 정보를 어떻게 수집, 이용, 보호, 공개하는지 설명합니다.</p>
      <p>당사는 EU 일반개인정보보호법(GDPR), UK GDPR, 미국 캘리포니아 소비자 프라이버시법(CCPA/CPRA), 브라질 LGPD, 대한민국 개인정보 보호법(PIPA), 캐나다 PIPEDA, 일본 개인정보보호법(APPI), 호주 프라이버시법 1988 등 전 세계 데이터 보호법 준수를 약속합니다.</p>

      <h2>2. 개인정보 관리자</h2>
      <p>서비스를 통해 처리되는 개인정보에 대한 관리자는 kissinskin입니다. 결제 관련 데이터는 <strong>Polar</strong>가 독립적인 관리자로서 책임집니다.</p>
      <ul>
        <li>개인정보 관리자: kissinskin</li>
        <li>문의: <strong>support@kissinskin.net</strong></li>
        <li>웹사이트: <a href="https://kissinskin.net" target="_blank" rel="noopener noreferrer">https://kissinskin.net</a></li>
      </ul>

      <h2>3. 수집하는 정보</h2>

      <h3>3.1 업로드한 사진 (생체/얼굴 데이터)</h3>
      <ul>
        <li>서비스 이용 시 AI 분석을 위해 얼굴 사진을 업로드합니다.</li>
        <li>사진은 처리를 위해 <strong>OpenAI API</strong>(메이크업 이미지 생성)와 <strong>Google Gemini API</strong>(톤·제품 분석 리포트)로 전송되며, <strong>당사 서버에 저장되지 않습니다</strong>.</li>
        <li>사진은 실시간 메모리에서 처리되며 결과 생성 후 <strong>즉시 폐기</strong>됩니다.</li>
        <li>당사는 사진을 어떠한 형태로도 보관, 보존, 백업하지 않습니다.</li>
        <li><strong>생체 데이터 고지:</strong> 얼굴 사진은 일부 법률(예: 미국 일리노이 BIPA, 텍사스 CUBI, 워싱턴주 법)상 생체 데이터에 해당할 수 있습니다. 당사는 사진에서 생체 식별자 또는 템플릿을 추출, 저장, 생성하지 않습니다. 사진은 오직 AI 메이크업 시뮬레이션 생성 목적으로만 사용되며 보관되지 않습니다.</li>
      </ul>

      <h3>3.1.1 얼굴형 셀카 측정 (기기 안에서만 처리)</h3>
      <ul>
        <li>얼굴형 진단의 "셀카로 재기"는 사진을 <strong>서버로 보내지 않습니다</strong>. 이용자의 브라우저 안에서 얼굴 윤곽 위치를 찾아 이마 · 광대 · 턱 너비와 얼굴 길이의 비율만 계산합니다.</li>
        <li>측정선을 그린 축소 사진과 결과 비율은 결과 화면에 다시 보여 주기 위해 <strong>해당 브라우저 탭의 세션 저장소에만</strong> 최대 6시간 남고, 탭을 닫으면 사라집니다. 당사는 이를 수집하거나 볼 수 없습니다.</li>
        <li>생체 식별자나 얼굴 템플릿을 만들거나 저장하지 않습니다.</li>
      </ul>

      <h3>3.1.1-2 관상·사주 메이크업 (기기 안에서만 처리)</h3>
      <ul>
        <li>관상 측정은 얼굴형 측정과 같은 방식으로 <strong>브라우저 안에서만</strong> 이뤄지며 사진을 서버로 보내지 않습니다. 눈매 · 이목구비 비율 같은 수치만 계산합니다.</li>
        <li>입력한 <strong>생년월일(과 선택한 태어난 시)</strong>은 사주 계산에만 쓰이며 서버로 보내지 않습니다. 결과 · 생년월일 · 관상 도감은 다시 보여 주기 위해 <strong>이 기기의 브라우저 저장소(localStorage)</strong>에만 남고, 브라우저 데이터를 지우면 사라집니다. 당사는 이를 수집하거나 볼 수 없습니다.</li>
        <li>"친구에게 보내기" 링크에는 동물상 · 운 점수 · 오행 요약만 담기며 <strong>사진과 생년월일은 들어가지 않습니다</strong>.</li>
        <li>처방 메이크업을 내 얼굴에 입혀 보는 경우에만 셀카가 AI 메이크업 생성에 쓰이며, 처리 방식은 3.1항(AI 메이크업)과 같습니다.</li>
        <li><strong>나에게 맞는 직업은? (직업 카드)</strong>: 직접 올린 본인 셀카 1장을 직업 카드 그림을 만드는 데만 OpenAI 로 보내며, 처리 방식은 3.1항과 같습니다(서버 저장 없음, 생성 후 즉시 폐기). MBTI·성별은 화면 안에서 직업 결과를 고르는 데만 쓰고 서버에 저장하지 않습니다. 다른 사람의 사진은 올릴 수 없으며, 결과 이미지에는 "AI 생성" 표시가 들어갑니다. 무료 맛보기 1회 제한을 위해 IP 주소를 기록합니다.</li>
        <li><strong>AI 이상형 테스트 "이상형 옆에 선 나"</strong>: 직접 올린 본인 셀카 1장을 이상형(AI 가상 인물) 옆에 선 사진을 만드는 데만 OpenAI 로 보내며, 처리 방식은 3.1항과 같습니다(서버 저장 없음, 생성 후 즉시 폐기). 다른 사람의 사진은 올릴 수 없으며, 결과 이미지에는 "AI 생성" 표시가 들어갑니다. 무료 맛보기의 하루 1장 제한을 위해 IP 주소를 하루 동안만 기록합니다.</li>
        <li><strong>스티커 사진</strong>: 카메라로 찍거나 고른 사진은 배경 지우기 · 꾸미기 · 저장까지 모두 <strong>이용자의 기기 안에서만</strong> 처리하며 서버로 보내지 않습니다.</li>
        <li><strong>캐리커처 · 표정 이모티콘 · 칸마다 다른 메이크업 · 얼굴 사진으로 모이기</strong>: 올린 사진을 그림을 만드는 데만 OpenAI 로 보내며, 처리 방식은 3.1항과 같습니다(서버 저장 없음, 생성 후 즉시 폐기). 다른 사람의 사진은 만 18세 이상이고 본인이 동의한 경우에만 올릴 수 있습니다. 올린 사진과 결과 이미지는 이어서 만들기 위해 이 기기의 브라우저 저장소에만 남고, 브라우저 데이터를 지우면 사라집니다.</li>
        <li><strong>지난 결과</strong>: 만든 결과는 다시 열 수 있게 <strong>이 기기의 브라우저 저장소에만 최대 30일</strong> 보관하며 서버로 보내지 않습니다. 홈의 &ldquo;지난 결과&rdquo;에서 지울 수 있고, 회원 탈퇴 시 이 기기에서도 함께 지웁니다.</li>
        <li><strong>정밀 풀이</strong>를 요청하면 생년월일 원본이나 사진이 아니라, 이미 계산된 결과(사주 기둥 한자 · 오행 개수 · 동물상 비율 · 관상 수치 · 운 점수)만 AI 풀이 생성을 위해 서버를 거쳐 OpenAI로 전송됩니다. 당사 서버는 이를 저장하지 않으며, 받은 풀이는 이 기기에만 저장됩니다.</li>
      </ul>

      <h3>3.2 생성된 메이크업 결과 이미지 (저장·공유 시)</h3>
      <ul>
        <li>위 3.1항은 <strong>업로드한 원본 사진</strong>에 관한 내용입니다. 이와 별도로 AI가 생성한 <strong>메이크업 결과 이미지</strong>는 다르게 처리됩니다.</li>
        <li>결과 화면에서 <strong>저장</strong> 또는 <strong>공유</strong> 버튼을 누르면(모바일에서는 결과 화면을 여는 시점에 미리 준비되기도 합니다), 생성된 결과 이미지가 클라우드 저장소(<strong>Supabase Storage</strong>)에 업로드되어 고유 링크(<code>/result/&#123;id&#125;</code>)로 보관됩니다. 소셜 공유 시 미리보기(Open Graph 카드)를 표시하고, 링크를 통해 결과를 다시 볼 수 있게 하기 위해서입니다.</li>
        <li>이 이미지는 추측 불가능한 무작위 ID를 알아야만 접근할 수 있는 공개 링크로 보관되며, 별도 요청이 없는 한 <strong>자동으로 만료되지 않습니다</strong>.</li>
        <li>삭제를 원하시면 <strong>support@kissinskin.net</strong>으로 결과 링크(URL)를 보내 주십시오. 영업일 기준 3일 이내에 삭제해 드립니다.</li>
      </ul>

      <h3>3.2.0 고객 갤러리에 직접 올린 이미지 (선택)</h3>
      <ul>
        <li>결과 화면에서 <strong>갤러리에 올리기</strong>를 고르거나, 갤러리 페이지의 <strong>내 사진첩에서 올리기</strong>로 저장해 둔 결과 사진을 직접 골라 공개에 동의한 경우에만, 선택한 <strong>이미지 1장</strong>(긴 변 1024px로 축소)과 룩·기능 이름, 계정 ID, 동의 기록을 저장합니다(<strong>Supabase</strong>). 결과 화면에서 올릴 때 원본 셀카는 올라가지 않으며, 사진첩에서 올린 사진은 키스인스킨 결과 이미지가 아니면 승인하지 않고 삭제합니다.</li>
        <li>운영자가 검토·승인하기 전에는 비공개로 보관하며, 승인되면 갤러리와 메인 페이지에 이름·이메일 없이 공개됩니다. 공개된 이미지는 누구나 볼 수 있고 다른 사람이 저장할 수 있습니다.</li>
        <li>갤러리는 <strong>만 18세 이상 본인 사진</strong>만 올릴 수 있습니다.</li>
        <li>보관 기간: 이용자가 삭제하거나 계정을 탈퇴할 때까지. 갤러리의 "내 사진"에서 언제든 직접 삭제해 동의를 철회할 수 있으며, 거절된 이미지는 바로 삭제합니다.</li>
        <li>하트와 신고 기록은 계정 ID와 함께 저장되며, 공개 화면에는 하트 수만 표시됩니다.</li>
      </ul>

      <h3>3.2.1 계정에 저장하는 기록 (로그인 회원)</h3>
      <ul>
        <li>로그인한 회원이 직접 저장한 <strong>무료 진단 결과(내 뷰티 기록)</strong>, <strong>저장한 AI 메이크업 룩</strong>, <strong>저장한 메이크업 방법(/looks/)</strong> 목록은 마이페이지에서 다시 볼 수 있도록 계정에 연결해 보관합니다(Supabase).</li>
        <li>구글 계정으로 로그인하면 구글이 넘겨주는 <strong>계정 이름·이메일·프로필 사진 주소</strong>가 계정 정보로 저장됩니다. 로그인 표시와 계정 관리에만 쓰입니다.</li>
        <li>업로드한 원본 사진은 저장되지 않습니다. 진단 유형·룩 이름 같은 결과 값을 저장하며, AI 메이크업 룩은 3.2항의 생성 결과 이미지 링크를 함께 기록합니다. 이 기록은 <strong>회원 탈퇴 시 계정과 함께 삭제</strong>되며, 결과 이미지 자체의 삭제는 3.2항에 따라 요청하실 수 있습니다.</li>
      </ul>

      <h3>3.2.2 이메일 구독 · 결과 메일</h3>
      <ul>
        <li>뉴스레터 구독이나 진단 결과 메일을 신청하면 <strong>이메일 주소, 신청 위치, 언어</strong>를 보관합니다. 구독은 확인 메일의 버튼을 눌러야 시작되며(더블 옵트인), 모든 메일 하단의 링크로 언제든 해지할 수 있습니다.</li>
        <li>회원 가입만으로는 주간 메일(광고성 정보)을 보내지 않습니다. 회원에게는 사이트 안에서 <strong>수신 동의(선택)</strong>를 따로 받으며, 동의 여부와 일시를 계정에 기록하고 마이페이지에서 언제든 바꿀 수 있습니다. 동의하지 않아도 서비스 이용에는 제한이 없습니다. 비밀번호 재설정·구매한 결과물 전달 같은 서비스 안내 메일은 동의와 관계없이 발송됩니다.</li>
        <li>메일은 발송 서비스 <strong>Resend</strong>를 통해 보내며, 메일이 열렸는지(메일 속 1×1 투명 이미지)와 어떤 링크를 눌렀는지(<code>links.kissinskin.net</code> 경유)를 측정합니다. 이 정보는 발송 품질과 콘텐츠 개선에만 쓰며, 구독을 해지하면 이후 측정도 중단됩니다.</li>
      </ul>

      <h3>3.3 결제 정보</h3>
      <ul>
        <li>모든 결제 처리는 <strong>Polar</strong>(<a href="https://polar.sh" target="_blank" rel="noopener noreferrer">polar.sh</a>)가 Merchant of Record 자격으로 수행합니다.</li>
        <li>당사는 신용카드 번호, CVV, 전체 청구 세부사항을 <strong>수신·열람·저장하지 않습니다</strong>.</li>
        <li>Polar가 거래 처리에 필요한 결제 정보(카드 정보, 청구 주소, 이메일)를 수집합니다. 해당 데이터는 <a href="https://polar.sh/legal/privacy" target="_blank" rel="noopener noreferrer">Polar의 개인정보처리방침</a>의 적용을 받습니다.</li>
        <li>당사는 Polar로부터 거래 확인, 주문 금액, 고객 지원용 참조 ID를 전달받을 수 있습니다.</li>
      </ul>

      <h3>3.4 자동 수집 데이터 · 쿠키</h3>
      <p>본 사이트는 현재 제3자 디스플레이 광고(배너 광고)를 게재하지 않습니다. 당사는 사이트 운영과 익명 이용 분석을 위해 다음 제3자 서비스의 쿠키와 유사 기술(localStorage, 픽셀)을 사용합니다. EU/EEA·영국 이용자에게는 <strong>Google Consent Mode v2</strong>가 적용되어, 쿠키 배너에서 "모두 동의"를 선택하기 전까지 분석 쿠키는 비활성 상태로 유지됩니다.</p>
      <table className="legal-table">
        <thead>
          <tr><th>서비스</th><th>목적</th><th>쿠키/저장소</th><th>보관 기간</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Google Analytics 4</strong> (G-JJ7G39W5T3)</td>
            <td>익명 트래픽 분석 및 사이트 개선</td>
            <td>자체 쿠키 (`_ga`, `_ga_*`) — kissinskin.net 도메인</td>
            <td>최대 14개월</td>
          </tr>
          <tr>
            <td><strong>Microsoft Clarity</strong> (w5fx3z4rfg)</td>
            <td>익명 사용성 분석 (히트맵·스크롤 패턴). 텍스트는 마스킹되어 전송</td>
            <td>자체 + 제3자 쿠키 (`_clck`, `_clsk`, `MUID` 등)</td>
            <td>최대 1년</td>
          </tr>
          <tr>
            <td><strong>Cloudflare</strong></td>
            <td>호스팅·CDN·보안(봇 방지)</td>
            <td>엄격히 필요한 기술 쿠키 (`__cf_bm` 등)</td>
            <td>세션 또는 30분</td>
          </tr>
          <tr>
            <td><strong>kissinskin (자체)</strong></td>
            <td>쿠키 동의 결정·언어 설정 저장</td>
            <td>localStorage (`kissinskin_cookie_consent`, `kissinskin_locale`)</td>
            <td>이용자가 삭제할 때까지</td>
          </tr>
        </tbody>
      </table>
      <p><strong>디스플레이 광고:</strong> 본 사이트는 현재 Google AdSense를 포함한 어떠한 제3자 디스플레이 광고도 게재하지 않으며, 광고 목적의 쿠키를 사용하지 않습니다. 향후 광고를 도입할 경우 본 방침을 갱신하고 쿠키 배너에서 별도 동의를 받습니다.</p>
      <p><strong>동의 변경:</strong> 쿠키 동의는 브라우저 저장소를 비우거나 사이트 데이터를 삭제하면 다시 표시됩니다.</p>
      <p><strong>쿠팡 파트너스 어필리에이트 링크:</strong> 추천 제품 카드 일부와 메이크업 방법(/looks/) 페이지의 "제품 찾기" 버튼에 쿠팡 어필리에이트 링크가 포함되어 있으며 <code>rel="sponsored"</code>로 표기됩니다. 해당 링크를 <strong>클릭한 시점에만</strong> 쿠팡 도메인(<code>link.coupang.com</code>, <code>coupang.com</code>)이 자체 트래킹 쿠키(예: <code>OVERSEAS_GUEST_COUNTRY</code>, <code>X-CP-PG-NID</code>)를 발행합니다. 이러한 쿠키는 kissinskin.net이 발행하지 않으며 당사는 해당 데이터에 접근할 수 없습니다. 어필리에이트 수익은 추천 선정에 영향을 주지 않습니다. 자세한 내용은 <a href="https://partners.coupang.com" target="_blank" rel="noopener noreferrer">쿠팡 파트너스</a> 정책을 참고하세요.</p>
      <p><strong>링크프라이스(클리오) 어필리에이트 링크:</strong> 일부 추천 카드 및 향수 진단 결과 페이지에는 링크프라이스 제휴마케팅을 통한 클리오(<code>clubclio.co.kr</code>) 공식몰 어필리에이트 링크가 포함되어 있으며 <code>rel="sponsored"</code>로 표기됩니다. 해당 링크를 <strong>클릭한 시점에만</strong> 링크프라이스 도메인(<code>newtip.net</code>) 및 클리오 도메인이 자체 트래킹 쿠키를 발행합니다. 이러한 쿠키는 kissinskin.net이 발행하지 않으며 당사는 해당 데이터에 접근할 수 없습니다. 어필리에이트 수익은 추천 선정에 영향을 주지 않습니다. 자세한 내용은 <a href="https://www.linkprice.com" target="_blank" rel="noopener noreferrer">링크프라이스</a> 정책을 참고하세요.</p>

      <h2>4. 처리의 법적 근거 (GDPR 제6조)</h2>
      <p>EU/EEA 및 영국 이용자에 대해 당사는 다음 법적 근거에 따라 데이터를 처리합니다.</p>
      <table className="legal-table">
        <thead>
          <tr><th>처리 활동</th><th>법적 근거</th><th>GDPR 조항</th></tr>
        </thead>
        <tbody>
          <tr><td>AI 분석을 위한 사진 처리</td><td>이용자의 명시적 동의 (능동 업로드·제출)</td><td>제6조(1)(a), 제9조(2)(a)</td></tr>
          <tr><td>결제 처리</td><td>계약 이행</td><td>제6조(1)(b)</td></tr>
          <tr><td>익명 분석 (Cloudflare)</td><td>정당한 이익 (서비스 개선)</td><td>제6조(1)(f)</td></tr>
          <tr><td>고객 문의 대응</td><td>계약 이행 / 정당한 이익</td><td>제6조(1)(b), 제6조(1)(f)</td></tr>
          <tr><td>법적 준수</td><td>법적 의무</td><td>제6조(1)(c)</td></tr>
        </tbody>
      </table>

      <h2>5. 정보 이용 방식</h2>
      <table className="legal-table">
        <thead>
          <tr><th>데이터</th><th>목적</th><th>보관 기간</th></tr>
        </thead>
        <tbody>
          <tr><td>업로드한 사진</td><td>AI 메이크업 분석 생성</td><td>미보관 (실시간 처리 후 즉시 삭제)</td></tr>
          <tr><td>분석 결과</td><td>브라우저 표시</td><td>브라우저 세션 한정 (서버 미저장)</td></tr>
          <tr><td>결제 정보</td><td>Polar를 통한 결제 처리</td><td>Polar 보관 정책에 따름</td></tr>
          <tr><td>거래 참조</td><td>고객 지원</td><td>최대 12개월 또는 세무/회계법이 요구하는 기간</td></tr>
          <tr><td>익명 분석</td><td>서비스 품질 개선</td><td>집계·개인정보 미포함, Cloudflare 관리</td></tr>
        </tbody>
      </table>

      <h2>6. 자동화된 의사결정 및 프로파일링</h2>
      <p>GDPR 제22조에 따라:</p>
      <ul>
        <li>서비스는 메이크업 시뮬레이션 및 분석 리포트 생성을 위해 <strong>자동화된 처리</strong>(OpenAI 및 Google Gemini 모델)를 사용합니다.</li>
        <li>이 자동 처리는 <strong>예술적/화장적 성격</strong>의 결과를 생성하며, 법적 효과나 이에 준하는 중대한 영향을 발생시키지 않습니다.</li>
        <li>당사는 이용자의 데이터를 프로파일링, 타겟 광고, 신용 평가 또는 법적·중대한 영향을 미치는 의사결정에 <strong>이용하지 않습니다</strong>.</li>
        <li>본 자동 처리의 법적 근거는 사진 업로드 및 분석 개시 시 제공된 이용자의 명시적 동의입니다.</li>
      </ul>

      <h2>7. 제3자 서비스 및 처리자</h2>
      <p>당사는 다음 제3자 서비스를 이용하며, 각 서비스는 자체 개인정보처리방침을 가집니다.</p>
      <table className="legal-table">
        <thead>
          <tr><th>서비스</th><th>역할</th><th>목적</th><th>전송 데이터</th><th>위치</th><th>개인정보처리방침</th></tr>
        </thead>
        <tbody>
          <tr><td><strong>OpenAI</strong></td><td>처리자</td><td>AI 메이크업 이미지 생성, 톤·제품 분석 리포트 생성</td><td>업로드 사진 (일시적)</td><td>미국</td><td><a href="https://openai.com/policies/privacy-policy" target="_blank" rel="noopener noreferrer">openai.com/privacy</a></td></tr>
          <tr><td><strong>Google (Gemini API)</strong></td><td>처리자</td><td>톤·제품 분석 리포트 생성</td><td>업로드 사진 (일시적)</td><td>미국</td><td><a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer">ai.google.dev/terms</a></td></tr>
          <tr><td><strong>Polar</strong></td><td>독립 관리자</td><td>결제 처리 (MoR)</td><td>결제 및 청구 정보</td><td>미국 / EU</td><td><a href="https://polar.sh/legal/privacy" target="_blank" rel="noopener noreferrer">polar.sh/legal/privacy</a></td></tr>
          <tr><td><strong>Cloudflare</strong></td><td>처리자</td><td>웹사이트 호스팅, CDN, 보안, AI 요청 중계(AI Gateway)</td><td>익명 분석, IP (일시적), 중계되는 업로드 사진 (일시적)</td><td>글로벌 (엣지 네트워크)</td><td><a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">cloudflare.com/privacy</a></td></tr>
          <tr><td><strong>Resend</strong></td><td>처리자</td><td>이메일 발송(구독 확인·뉴스레터·결과 메일), 열람·클릭 측정</td><td>이메일 주소, 메일 내용, 열람·클릭 기록</td><td>미국</td><td><a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">resend.com/legal/privacy-policy</a></td></tr>
          <tr><td><strong>Supabase</strong></td><td>처리자</td><td>회원 계정·로그인, 계정에 저장한 기록, 이메일 구독자 목록, 저장·공유한 결과 이미지 보관</td><td>이메일 주소, 계정 정보, 저장한 진단·룩 기록, 결과 이미지</td><td>싱가포르</td><td><a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer">supabase.com/privacy</a></td></tr>
        </tbody>
      </table>
      <p><strong>중요:</strong> 톤·제품 분석 리포트는 <strong>Google Gemini 또는 OpenAI</strong> 로 처리됩니다. 어느 쪽을 쓸지는 서비스 가용성에 따라 요청 시점에 자동으로 정해지며, 두 경우 모두 아래 보호 수준은 동일합니다. OpenAI의 API 데이터 이용 정책에 따르면 API를 통해 전송된 데이터는 <strong>모델 학습에 사용되지 않습니다</strong>. 당사는 Google Gemini API 를 <strong>유료 등급</strong>으로만 이용하며, <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer">Gemini API 약관</a>상 유료 등급에서는 구글이 프롬프트·업로드 파일·응답을 <strong>자사 제품 개선에 사용하지 않습니다</strong>. 당사는 어떠한 경우에도 이용자 사진을 자체 AI 학습에 사용하지 않습니다.</p>

      <h2>8. 국경 간 데이터 이전</h2>
      <p>데이터는 거주 국가 외 국가(미국·싱가포르 포함)로 이전·처리될 수 있습니다. 당사는 적절한 보호 장치를 마련합니다.</p>
      <ul>
        <li><strong>EU/EEA → 미국·싱가포르:</strong> OpenAI, Google, Polar, Resend 및 Supabase로의 이전은 EU 집행위원회가 채택한 표준계약조항(SCC) 및/또는 해당하는 경우 EU-미국 데이터 프라이버시 프레임워크로 보호됩니다.</li>
        <li><strong>영국:</strong> 이전은 UK 국제데이터이전협약(IDTA) 또는 EU SCC에 대한 UK 부록으로 보호됩니다.</li>
        <li><strong>대한민국:</strong> 국경 간 이전은 개인정보 보호법 제17조 요구사항을 준수합니다. 서비스 이용에 대한 동의는 명시된 목적의 국경 간 데이터 이전에 대한 동의에 해당합니다.</li>
        <li><strong>브라질:</strong> LGPD 제33조에 따라 동의 및 적절한 보호 장치 기반으로 이전됩니다.</li>
        <li><strong>일본:</strong> APPI 요구사항을 준수하여 적절한 보호 장치와 함께 이전됩니다.</li>
        <li>업로드한 사진은 저장하지 않으므로 사진의 이전은 일시적이며 AI 처리 시간에 한정됩니다. 회원 계정·저장한 기록·구독 이메일은 Supabase(싱가포르)에 보관되며, 15항의 기준에 따라 파기됩니다.</li>
      </ul>

      <h2>9. 수집하지 않는 데이터</h2>
      <ul>
        <li>전화번호와 주소를 직접 수집하지 않습니다(결제 시 Polar에 제공되는 경우 제외). 이름은 <strong>구글 계정으로 로그인한 경우에만</strong> 구글이 넘겨주는 계정 이름·이메일·프로필 사진 주소가 계정 정보에 저장되며(Supabase), 회원 탈퇴 시 함께 삭제됩니다.</li>
        <li>사용자 계정이나 프로필을 강제 생성하지 않습니다.</li>
        <li>업로드한 사진을 당사의 AI 모델 학습에 이용하지 않습니다 — OpenAI 는 API 데이터 미학습 정책이, Google 은 유료 등급의 데이터 미사용 정책이 적용됩니다.</li>
        <li>생체 식별자(얼굴 임베딩 벡터·해시·템플릿)를 생성하거나 저장하지 않습니다.</li>
        <li>당사는 개인정보를 판매·대여하지 않습니다. 본 사이트는 디스플레이 광고를 게재하지 않으므로 광고 목적의 제3자 데이터 공유도 없습니다.</li>
      </ul>

      <h2>10. 데이터 보안</h2>
      <ul>
        <li>모든 데이터 전송은 <strong>HTTPS/TLS</strong>(TLS 1.2 이상)로 암호화됩니다.</li>
        <li>사진은 브라우저에서 당사의 안전한 서버리스 함수를 거쳐 OpenAI · Google Gemini API로 직접 전송됩니다 — 중간 저장이 없습니다.</li>
        <li>인프라는 <strong>Cloudflare Workers</strong>(서버리스)에서 실행되므로 데이터가 저장되거나 접근될 수 있는 영구 서버가 존재하지 않습니다.</li>
        <li>무단 접근, 변경, 공개 또는 파기로부터 데이터를 보호하기 위한 적절한 기술적·조직적 조치를 구현합니다.</li>
      </ul>

      <h2>11. 데이터 유출 통지</h2>
      <p>개인정보가 관련된 유출 사고 발생 시(가능성은 낮으나):</p>
      <ul>
        <li><strong>EU/EEA (GDPR):</strong> 사실 인지 후 72시간 이내에 감독기관에 통지합니다(제33조). 이용자의 권리와 자유에 높은 위험이 있는 경우 지체 없이 개인에게도 통지합니다(제34조).</li>
        <li><strong>영국:</strong> 72시간 이내에 정보위원회(ICO)에 통지합니다.</li>
        <li><strong>대한민국 (PIPA):</strong> 영향받는 개인 및 개인정보보호위원회(PIPC)에 지체 없이 통지합니다.</li>
        <li><strong>브라질 (LGPD):</strong> 국가데이터보호청(ANPD) 및 영향받는 개인에게 통지합니다.</li>
        <li><strong>캘리포니아 (CCPA):</strong> Cal. Civ. Code § 1798.82 요구에 따라 영향받는 주민에게 통지합니다.</li>
        <li><strong>캐나다 (PIPEDA):</strong> 실질적 피해 위험이 있는 유출의 경우 캐나다 프라이버시 커미셔너 및 영향받는 개인에게 통지합니다.</li>
        <li><strong>호주:</strong> Notifiable Data Breaches scheme에 따라 OAIC 및 영향받는 개인에게 통지합니다.</li>
      </ul>

      <h2>12. 이용자의 권리</h2>

      <h3>12.1 모든 이용자의 권리</h3>
      <p>거주 지역과 무관하게 이용자는 다음 권리를 가집니다.</p>
      <ul>
        <li><strong>열람:</strong> 당사가 보유한 이용자 데이터를 확인할 수 있습니다(상기한 바와 같이 사실상 없음).</li>
        <li><strong>삭제:</strong> 모든 데이터의 삭제를 요청할 수 있습니다. 사진 및 개인정보를 저장하지 않으므로 주로 Polar가 보관하는 결제 기록에 해당합니다.</li>
        <li><strong>이동:</strong> 데이터를 이동 가능한 형식으로 요청할 수 있습니다.</li>
        <li><strong>처리 반대:</strong> 데이터 처리에 반대할 수 있습니다.</li>
        <li><strong>동의 철회:</strong> 언제든 동의를 철회할 수 있습니다. 철회 이전 처리의 적법성에는 영향을 주지 않습니다.</li>
      </ul>

      <h3>12.2 EU/EEA 이용자 (GDPR)</h3>
      <p>위 권리에 더해 다음 권리를 가집니다.</p>
      <ul>
        <li><strong>정정:</strong> 부정확한 개인정보의 수정 (제16조)</li>
        <li><strong>제한:</strong> 특정 상황에서 처리 제한 요청 (제18조)</li>
        <li><strong>정당한 이익 처리 반대:</strong> 정당한 이익 기반 처리에 반대 (제21조)</li>
        <li><strong>자동화된 의사결정 배제:</strong> 자동 처리에 관한 권리 (제22조) — 상기 제6조 참조</li>
        <li><strong>민원 제기:</strong> 거주지 데이터보호당국(DPA)에 민원을 제기할 권리. EU DPA 목록: <a href="https://edpb.europa.eu/about-edpb/about-edpb/members_en" target="_blank" rel="noopener noreferrer">edpb.europa.eu</a></li>
      </ul>

      <h3>12.3 대한민국 이용자 (PIPA)</h3>
      <ul>
        <li>개인정보 보호법에 따라 개인정보 열람, 정정, 삭제 및 처리 정지 요구권을 가집니다.</li>
        <li>당사는 목적 달성 시 개인정보를 파기할 의무를 준수합니다 — 사진은 처리 즉시 파기됩니다.</li>
        <li><strong>개인정보보호위원회(PIPC)</strong>(<a href="https://www.pipc.go.kr" target="_blank" rel="noopener noreferrer">pipc.go.kr</a>)에 민원을 제기할 수 있습니다.</li>
        <li>한국인터넷진흥원(KISA) 개인정보침해신고센터(privacy.kisa.or.kr)를 통해서도 분쟁 해결이 가능합니다.</li>
      </ul>

      <h3>12.4 영국 이용자 (UK GDPR)</h3>
      <ul>
        <li>UK GDPR 및 데이터보호법 2018에 따라 EU 이용자와 동등한 권리를 가집니다.</li>
        <li><strong>정보위원회(ICO)</strong>(<a href="https://ico.org.uk" target="_blank" rel="noopener noreferrer">ico.org.uk</a>)에 민원을 제기할 수 있습니다.</li>
      </ul>

      <h3>12.5 캘리포니아 이용자 (CCPA/CPRA)</h3>
      <ul>
        <li><strong>알 권리:</strong> 지난 12개월 수집된 개인정보 카테고리 및 구체적 항목 공개 요청.</li>
        <li><strong>삭제권:</strong> 개인정보 삭제 요청.</li>
        <li><strong>정정권:</strong> 부정확한 개인정보 정정 요청.</li>
        <li><strong>판매/공유 거부권:</strong> 당사는 CCPA/CPRA 정의상 개인정보를 <strong>판매하거나 공유하지 않습니다</strong>. 별도 거부 요청이 필요하지 않습니다.</li>
        <li><strong>비차별:</strong> CCPA/CPRA 권리 행사로 인한 차별을 받지 않습니다.</li>
        <li><strong>권한 있는 대리인:</strong> 대리인을 지정하여 요청할 수 있습니다.</li>
        <li>당사는 확인 가능한 소비자 요청에 <strong>45일 이내</strong> 대응합니다.</li>
      </ul>

      <h3>12.6 브라질 이용자 (LGPD) / 캐나다 이용자 (PIPEDA) / 일본 이용자 (APPI) / 호주 이용자 (Privacy Act 1988)</h3>
      <ul>
        <li><strong>브라질:</strong> LGPD상 확인, 열람, 정정, 익명화, 이동, 삭제, 공유 정보, 동의 철회 권리. <strong>ANPD</strong>에 민원 가능.</li>
        <li><strong>캐나다:</strong> PIPEDA상 접근, 정확성 이의제기, 동의 철회 권리. <strong>OPC</strong>(<a href="https://www.priv.gc.ca" target="_blank" rel="noopener noreferrer">priv.gc.ca</a>)에 민원 가능.</li>
        <li><strong>일본:</strong> APPI상 공개, 정정, 이용 정지, 삭제 요청 권리. <strong>PPC</strong>에 민원 가능.</li>
        <li><strong>호주:</strong> 호주 프라이버시 원칙(APP)상 접근 및 정정 권리. <strong>OAIC</strong>(<a href="https://www.oaic.gov.au" target="_blank" rel="noopener noreferrer">oaic.gov.au</a>)에 민원 가능.</li>
      </ul>

      <p>권리 행사: <strong>support@kissinskin.net</strong>으로 문의해 주십시오. 관련 법률이 요구하는 기간(일반적으로 30일, CCPA의 경우 45일) 내에 답변드립니다.</p>

      <h2>13. 아동 개인정보</h2>
      <ul>
        <li>본 서비스는 <strong>만 16세 미만</strong>(또는 관할지역의 최소 연령) 아동을 대상으로 하지 않습니다.</li>
        <li>당사는 만 16세 미만(미국 COPPA상 만 13세 미만)의 데이터를 고의로 수집하지 않습니다.</li>
        <li>아동이 서비스를 이용했다고 판단되면 문의해 주시고, 잘못 수집된 데이터를 삭제하는 등 적절한 조치를 취하겠습니다.</li>
        <li>EU/EEA의 최소 연령은 GDPR 제8조에 따라 회원국별로 13~16세 범위입니다.</li>
        <li>대한민국의 최소 연령은 개인정보 보호법상 만 14세입니다.</li>
      </ul>

      <h2>14. Do Not Track (DNT) 신호</h2>
      <p>당사 서비스는 제3자 웹사이트에서 이용자를 추적하지 않으므로 Do Not Track(DNT) 신호에 응답하지 않습니다. 당사는 어떠한 교차 사이트 추적에도 관여하지 않습니다.</p>

      <h2>15. 데이터 보관 및 파기</h2>
      <ul>
        <li><strong>사진:</strong> 미보관. AI 처리 완료 즉시 파기.</li>
        <li><strong>분석 결과:</strong> 기본적으로 브라우저에만 존재. 로그인 회원이 직접 저장한 경우에만 계정에 보관(3.2.1항)하며 <strong>회원 탈퇴 시 함께 삭제</strong>.</li>
        <li><strong>회원 계정:</strong> 탈퇴할 때까지 보관, 탈퇴 즉시 삭제. 남은 크레딧과 크레딧 사용 내역도 함께 삭제되며 복구되지 않습니다.</li>
        <li><strong>가입 무료권·무료 크레딧 기록:</strong> 탈퇴 후 다시 가입해 무료권(2026-11-27부터 가입 무료 크레딧 2개)을 반복해서 받는 것을 막기 위해, 무료권을 쓰거나 무료 크레딧을 받은 경우 <strong>이메일 주소·로그인 계정 고유번호를 되돌릴 수 없게 변환한 값(해시)</strong>과 사용·지급 횟수만 남깁니다. 원래 이메일 주소는 이 기록에서 알아낼 수 없습니다. 삭제를 원하시면 <strong>support@kissinskin.net</strong>으로 요청해 주세요.</li>
        <li><strong>친구 초대 기록:</strong> 초대 링크로 가입한 경우 누가 누구를 초대했는지와 보상 지급 여부를 남깁니다. 탈퇴하면 계정과의 연결은 끊기고, 다시 가입해 초대 보상을 반복해서 받는 것을 막기 위해 위와 같은 <strong>해시</strong>만 남습니다. 초대 코드는 탈퇴 시 함께 삭제됩니다.</li>
        <li><strong>구독 이메일:</strong> 구독 중에는 보관. 해지하면 다시 발송되지 않도록 <strong>수신거부 목록</strong>에 이메일 주소만 남깁니다. 이 주소까지 완전히 지우려면 <strong>support@kissinskin.net</strong>으로 요청해 주세요. 확인 버튼을 누르지 않은 신청은 발송 대상이 아닙니다.</li>
        <li><strong>거래 참조:</strong> 고객 지원 및 법률/세무 준수를 위해 최대 12개월 보관 후 삭제.</li>
        <li><strong>결제 데이터:</strong> Polar의 데이터 보관 정책 및 관련 금융 규정에 따라 Polar가 보관.</li>
        <li>PIPA(대한민국), LGPD(브라질) 및 기타 관련법의 데이터 파기 요구사항을 준수합니다.</li>
      </ul>

      <h2>16. 방침 변경</h2>
      <p>본 개인정보처리방침은 수시로 갱신될 수 있습니다. 중요한 변경 사항은 상단에 갱신된 시행일과 함께 반영됩니다. 법률(GDPR, PIPA 등)이 요구하는 경우 시행 전 중요 변경을 통지합니다. 변경 후에도 서비스를 계속 이용하는 것은 변경에 대한 동의로 간주됩니다.</p>

      <h2>17. 문의</h2>
      <p>개인정보 관련 질문, 데이터 요청 또는 권리 행사:</p>
      <ul>
        <li>이메일: <strong>support@kissinskin.net</strong></li>
        <li>웹사이트: <a href="https://kissinskin.net" target="_blank" rel="noopener noreferrer">https://kissinskin.net</a></li>
      </ul>
      <p>모든 개인정보 관련 문의에 <strong>30일 이내</strong>(또는 관련 지역법이 요구하는 기간 내) 답변드립니다.</p>
    </>
  )
}

function PrivacyEn() {
  return (
    <>
      <p className="legal-date">Effective Date: March 8, 2026 · Last updated: December 4, 2026</p>

      <h2>1. Introduction</h2>
      <p>kissinskin ("we", "our", "us") operates the website <a href="https://kissinskin.net" target="_blank" rel="noopener noreferrer">https://kissinskin.net</a>. This Privacy Policy explains how we collect, use, protect, and disclose your information when you use our AI makeup analysis service ("Service").</p>
      <p>We are committed to protecting your privacy and complying with applicable data protection laws worldwide, including the EU General Data Protection Regulation (GDPR), UK GDPR, California Consumer Privacy Act (CCPA/CPRA), Brazil's Lei Geral de Proteção de Dados (LGPD), South Korea's Personal Information Protection Act (PIPA), Canada's Personal Information Protection and Electronic Documents Act (PIPEDA), Japan's Act on the Protection of Personal Information (APPI), and the Australian Privacy Act 1988.</p>

      <h2>2. Data Controller</h2>
      <p>kissinskin is the data controller responsible for your personal data processed through the Service. For payment-related data, <strong>Polar</strong> acts as an independent data controller.</p>
      <ul>
        <li>Data Controller: kissinskin</li>
        <li>Contact: <strong>support@kissinskin.net</strong></li>
        <li>Website: <a href="https://kissinskin.net" target="_blank" rel="noopener noreferrer">https://kissinskin.net</a></li>
      </ul>

      <h2>3. Information We Collect</h2>

      <h3>3.1 Photos You Upload (Biometric/Facial Data)</h3>
      <ul>
        <li>When you use our Service, you upload a facial photo for AI analysis.</li>
        <li>Your photo is sent to <strong>OpenAI's API</strong> (makeup image generation) and <strong>Google's Gemini API</strong> (tone and product analysis report) for processing, and is <strong>not stored on our servers</strong>.</li>
        <li>Photos are processed in real-time memory and <strong>discarded immediately</strong> after your analysis results are generated.</li>
        <li>We do not keep, archive, or back up your photos in any form.</li>
        <li><strong>Biometric data notice:</strong> Your facial photo may constitute biometric data under certain laws (e.g., Illinois BIPA, Texas CUBI, Washington state law). We do not extract, store, or create biometric identifiers or templates from your photos. The photo is used solely for the purpose of generating AI makeup simulations and is not retained.</li>
      </ul>

      <h3>3.1.1 Records Saved to Your Account (signed-in members)</h3>
      <ul>
        <li>When a signed-in member saves them, we keep your <strong>free quiz results (My Beauty Record)</strong>, <strong>saved AI makeup looks</strong> and <strong>saved makeup how-tos (/looks/)</strong> linked to your account (Supabase) so you can reopen them on My Page.</li>
        <li>Your uploaded photos are never stored. We keep result values such as quiz types and look names; a saved AI makeup look also keeps a link to its generated result image. These records are <strong>deleted together with your account</strong>. To delete a generated result image itself, email its link to <strong>support@kissinskin.net</strong>.</li>
      </ul>

      <h3>3.1.2 Face Shape Selfie Measurement (processed on your device only)</h3>
      <ul>
        <li>The face shape tool's "measure from a selfie" option <strong>never sends your photo to a server</strong>. It runs in your browser, locates the face outline and computes only the ratios of forehead, cheekbone and jaw widths and face length.</li>
        <li>A small copy of the photo with measurement lines and the resulting ratios are kept <strong>only in that browser tab's session storage</strong> (up to 6 hours, cleared when the tab closes) so the result page can show them. We cannot collect or see them.</li>
        <li>We do not create or store biometric identifiers or face templates.</li>
      </ul>

      <h3>3.1.2-2 Face Reading &amp; Five Elements Makeup (processed on your device only)</h3>
      <ul>
        <li>Face reading runs <strong>in your browser only</strong>, like the face shape tool — your photo is not sent to a server. It computes only ratios such as eye shape and feature proportions.</li>
        <li>Your <strong>birth date (and optional birth hour)</strong> is used only to compute your five elements and is not sent to a server. Your result, birth date and Face Dex stay <strong>in this device's browser storage (localStorage)</strong> so they can be shown again, and disappear when you clear your browser data. We cannot collect or see them.</li>
        <li>"Send to friends" links contain only your animal face, fortune scores and element summary — <strong>never your photo or birth date</strong>.</li>
        <li>Only if you choose to try the prescribed makeup on your face is your selfie used for AI makeup generation, handled exactly as in Section 3.1 (AI makeup).</li>
        <li><strong>What Job Suits Me? (job cards)</strong>: the one selfie you upload is sent to OpenAI only to draw your job card, handled exactly as in Section 3.1 (not stored, discarded right after generation). Your MBTI and gender are used only in the page to pick your job results and are not stored on our servers. You may not upload anyone else's photo, and every result carries an "AI-generated" label. To limit the free preview to one, your IP address is recorded.</li>
        <li><strong>AI Ideal Type Test — "Me + my ideal type"</strong>: the one selfie you upload is sent to OpenAI only to create a photo of you beside your ideal type (a fictional AI character), handled exactly as in Section 3.1 (not stored, discarded right after generation). You may not upload anyone else's photo, and every result carries an "AI-generated" label. For the one-free-preview-per-day limit, your IP address is kept for one day only.</li>
        <li><strong>Photo Booth</strong>: photos you take or choose are processed <strong>only on your device</strong>, including background removal, decorating and saving. They are never sent to our server.</li>
        <li><strong>Caricature, face stickers, makeup photo sheet and group shot from selfies</strong>: the photos you upload are sent to OpenAI only to create your picture, handled exactly as in Section 3.1 (not stored, discarded right after generation). You may upload another person's photo only if they are 18 or older and have agreed. Uploaded photos and results stay in this device's browser storage so you can continue, and disappear when you clear your browser data.</li>
        <li><strong>Recent results</strong>: so you can reopen them, finished results are kept <strong>only in this device&rsquo;s browser storage for up to 30 days</strong> and are never sent to our server. Delete them any time under &ldquo;Your recent results&rdquo; on the home page; deleting your account also removes them from this device.</li>
        <li>If you request a <strong>full reading</strong>, we send only your already-computed results (pillar characters, element counts, animal-face percentages, face ratios and fortune scores) — never your raw birth date or photo — through our server to OpenAI to write the reading. Our server does not store them, and the reading is saved only on this device.</li>
      </ul>

      <h3>3.1.3 Email Subscription &amp; Result Emails</h3>
      <ul>
        <li>When you subscribe to our newsletter or ask for your quiz result by email, we keep your <strong>email address, the page you signed up from, and your language</strong>. A subscription only starts after you click the button in the confirmation email (double opt-in), and you can unsubscribe at any time via the link at the bottom of every email.</li>
        <li>Creating an account does not sign you up for the weekly (promotional) email. Members are asked separately, on the site, whether they want it <strong>(optional)</strong>; we record your choice and when you made it, and you can change it any time on My Page. Saying no does not limit the service. Service emails such as password resets and delivery of something you bought are sent regardless.</li>
        <li>Emails are sent through <strong>Resend</strong>, which measures whether an email was opened (a 1×1 transparent image in the email) and which links were clicked (redirected via <code>links.kissinskin.net</code>). We use this only to improve delivery and content, and measurement stops once you unsubscribe.</li>
      </ul>

      <h3>3.1.9 Images You Post to the Customer Gallery (Optional)</h3>
      <ul>
        <li>Only if you choose <strong>Post to the gallery</strong> on a result, or pick a saved result with <strong>Upload from my photos</strong> on the gallery page, and agree to show it publicly, we store the <strong>one image</strong> you selected (resized to 1024px on the long side), its look or feature name, your account ID and a record of your consent (<strong>Supabase</strong>). Posting from a result never sends your original selfie, and photos uploaded from your device that are not kissinskin results are rejected and deleted.</li>
        <li>The image stays private until we review and approve it. Once approved, it appears in the gallery and on the home page without your name or email. Anyone can view public images, and others may save them.</li>
        <li>Only people aged <strong>18 or older</strong> may post, and only photos of themselves.</li>
        <li>Retention: until you delete the image or your account. You can delete it and withdraw consent at any time under "My photos" in the gallery. Rejected images are deleted right away.</li>
        <li>Heart and report records are stored with your account ID. Only the number of hearts is shown publicly.</li>
      </ul>

      <h3>3.2 Payment Information</h3>
      <ul>
        <li>All payment processing is handled by <strong>Polar</strong> (<a href="https://polar.sh" target="_blank" rel="noopener noreferrer">polar.sh</a>), acting as our Merchant of Record.</li>
        <li>We <strong>never</strong> receive, see, or store your credit card number, CVV, or full billing details.</li>
        <li>Polar collects the necessary payment information (card details, billing address, email) to process your transaction. This data is subject to <a href="https://polar.sh/legal/privacy" target="_blank" rel="noopener noreferrer">Polar's Privacy Policy</a>.</li>
        <li>We may receive from Polar: transaction confirmation, order amount, and a reference ID for customer support purposes.</li>
      </ul>

      <h3>3.3 Automatically Collected Data and Cookies</h3>
      <p>This site currently shows no third-party display (banner) ads. We use the following third-party services with cookies and similar technologies (localStorage, pixels) to operate the site and measure anonymous usage. EU/EEA and UK visitors are protected by <strong>Google Consent Mode v2</strong>: analytics cookies remain disabled until you click "Accept all" on the cookie banner.</p>
      <table className="legal-table">
        <thead>
          <tr><th>Service</th><th>Purpose</th><th>Cookies / Storage</th><th>Retention</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Google Analytics 4</strong> (G-JJ7G39W5T3)</td>
            <td>Anonymous traffic analysis to improve the site</td>
            <td>First-party cookies (`_ga`, `_ga_*`) on kissinskin.net</td>
            <td>Up to 14 months</td>
          </tr>
          <tr>
            <td><strong>Microsoft Clarity</strong> (w5fx3z4rfg)</td>
            <td>Anonymous usability analysis (heatmaps, scroll patterns); text content is masked before transmission</td>
            <td>First- and third-party cookies (`_clck`, `_clsk`, `MUID`, etc.)</td>
            <td>Up to 1 year</td>
          </tr>
          <tr>
            <td><strong>Cloudflare</strong></td>
            <td>Hosting, CDN, security (bot protection)</td>
            <td>Strictly necessary technical cookies (`__cf_bm`, etc.)</td>
            <td>Session or 30 minutes</td>
          </tr>
          <tr>
            <td><strong>kissinskin (first-party)</strong></td>
            <td>Stores cookie-consent decision and language preference</td>
            <td>localStorage (`kissinskin_cookie_consent`, `kissinskin_locale`)</td>
            <td>Until you clear it</td>
          </tr>
        </tbody>
      </table>
      <p><strong>Display advertising:</strong> This site currently serves no third-party display ads, including Google AdSense, and uses no advertising cookies. If we introduce advertising in the future, we will update this policy and collect separate consent through the cookie banner.</p>
      <p><strong>Changing your consent:</strong> Clearing your browser storage or site data will re-show the cookie banner.</p>
      <p><strong>Coupang Partners affiliate links:</strong> Some product recommendation cards and the "Find on Coupang" buttons on makeup how-to (/looks/) pages contain Coupang affiliate links, marked with <code>rel="sponsored"</code>. Tracking cookies (e.g. <code>OVERSEAS_GUEST_COUNTRY</code>, <code>X-CP-PG-NID</code>) are set by the Coupang domain (<code>link.coupang.com</code>, <code>coupang.com</code>) <strong>only when you click such a link</strong>. These cookies are not set by kissinskin.net and we have no access to the data they collect. Affiliate revenue does not influence which products we recommend. See <a href="https://partners.coupang.com" target="_blank" rel="noopener noreferrer">Coupang Partners</a> for their policies.</p>
      <p><strong>LinkPrice (CLIO) affiliate links:</strong> Some product recommendation cards and perfume diagnostic result pages contain CLIO official store (<code>clubclio.co.kr</code>) affiliate links served through LinkPrice, marked with <code>rel="sponsored"</code>. Tracking cookies are set by the LinkPrice domain (<code>newtip.net</code>) and the CLIO domain <strong>only when you click such a link</strong>. These cookies are not set by kissinskin.net and we have no access to the data they collect. Affiliate revenue does not influence which products we recommend. See <a href="https://www.linkprice.com" target="_blank" rel="noopener noreferrer">LinkPrice</a> for their policies.</p>

      <h2>4. Legal Basis for Processing (GDPR Article 6)</h2>
      <p>For users in the EU/EEA and UK, we process your data based on the following legal grounds:</p>
      <table className="legal-table">
        <thead>
          <tr><th>Processing Activity</th><th>Legal Basis</th><th>GDPR Article</th></tr>
        </thead>
        <tbody>
          <tr><td>Processing your uploaded photo for AI analysis</td><td>Your explicit consent (you actively upload and submit)</td><td>Art. 6(1)(a), Art. 9(2)(a)</td></tr>
          <tr><td>Processing payment</td><td>Performance of contract</td><td>Art. 6(1)(b)</td></tr>
          <tr><td>Anonymous analytics (Cloudflare)</td><td>Legitimate interest (service improvement)</td><td>Art. 6(1)(f)</td></tr>
          <tr><td>Responding to support requests</td><td>Performance of contract / Legitimate interest</td><td>Art. 6(1)(b), Art. 6(1)(f)</td></tr>
          <tr><td>Legal compliance</td><td>Legal obligation</td><td>Art. 6(1)(c)</td></tr>
        </tbody>
      </table>

      <h2>5. How We Use Your Information</h2>
      <table className="legal-table">
        <thead>
          <tr><th>Data</th><th>Purpose</th><th>Retention</th></tr>
        </thead>
        <tbody>
          <tr><td>Uploaded photo</td><td>Generate AI makeup analysis</td><td>Not retained (real-time processing only, deleted immediately)</td></tr>
          <tr><td>Analysis results</td><td>Display in your browser</td><td>Browser session only (not stored on server)</td></tr>
          <tr><td>Payment info</td><td>Process payment via Polar</td><td>Managed by Polar per their retention policy</td></tr>
          <tr><td>Transaction reference</td><td>Customer support</td><td>Up to 12 months or as required by tax/accounting law</td></tr>
          <tr><td>Anonymous analytics</td><td>Improve service quality</td><td>Aggregated, no PII, managed by Cloudflare</td></tr>
        </tbody>
      </table>

      <h2>6. Automated Decision-Making & Profiling</h2>
      <p>In accordance with GDPR Article 22:</p>
      <ul>
        <li>The Service uses <strong>automated processing</strong> (AI models by OpenAI and Google Gemini) to generate makeup simulations and analysis reports.</li>
        <li>This automated processing produces results that are <strong>artistic/cosmetic in nature</strong> and do not produce legal effects or similarly significantly affect you.</li>
        <li>We do <strong>not</strong> use your data for profiling, targeted advertising, credit scoring, or any automated decision-making that produces legal or similarly significant effects.</li>
        <li>The legal basis for this automated processing is your explicit consent provided when you upload your photo and initiate the analysis.</li>
      </ul>

      <h2>7. Third-Party Services & Data Processors</h2>
      <p>We use the following third-party services. Each has their own privacy policy:</p>
      <table className="legal-table">
        <thead>
          <tr><th>Service</th><th>Role</th><th>Purpose</th><th>Data Transferred</th><th>Location</th><th>Privacy Policy</th></tr>
        </thead>
        <tbody>
          <tr><td><strong>OpenAI</strong></td><td>Data Processor</td><td>AI makeup image generation, tone &amp; product analysis report</td><td>Uploaded photo (transient)</td><td>United States</td><td><a href="https://openai.com/policies/privacy-policy" target="_blank" rel="noopener noreferrer">openai.com/privacy</a></td></tr>
          <tr><td><strong>Google (Gemini API)</strong></td><td>Data Processor</td><td>Tone &amp; product analysis report</td><td>Uploaded photo (transient)</td><td>United States</td><td><a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer">ai.google.dev/terms</a></td></tr>
          <tr><td><strong>Polar</strong></td><td>Independent Controller</td><td>Payment processing (MoR)</td><td>Payment & billing info</td><td>United States / EU</td><td><a href="https://polar.sh/legal/privacy" target="_blank" rel="noopener noreferrer">polar.sh/legal/privacy</a></td></tr>
          <tr><td><strong>Cloudflare</strong></td><td>Data Processor</td><td>Website hosting, CDN, security, AI request relay (AI Gateway)</td><td>Anonymous analytics, IP (transient), relayed uploaded photo (transient)</td><td>Global (edge network)</td><td><a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">cloudflare.com/privacy</a></td></tr>
          <tr><td><strong>Resend</strong></td><td>Data Processor</td><td>Email delivery (confirmation, newsletter, result emails), open &amp; click measurement</td><td>Email address, email content, open &amp; click records</td><td>United States</td><td><a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">resend.com/legal/privacy-policy</a></td></tr>
          <tr><td><strong>Supabase</strong></td><td>Data Processor</td><td>Member accounts &amp; sign-in, records saved to your account, email subscriber list, storage of saved/shared result images</td><td>Email address, account info, saved quiz &amp; look records, result images</td><td>Singapore</td><td><a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer">supabase.com/privacy</a></td></tr>
        </tbody>
      </table>
      <p><strong>Important:</strong> Your tone &amp; product analysis report is processed by <strong>either Google Gemini or OpenAI</strong>. Which one is used is decided automatically at request time based on service availability; the protections below apply either way. OpenAI's API data usage policy states that data sent through the API is <strong>not used to train their models</strong>. We use the Google Gemini API on a <strong>paid tier only</strong>; under the <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer">Gemini API Terms</a>, Google <strong>does not use</strong> prompts, uploaded files, or responses from paid services to improve its products. We never use your photos to train any model of our own.</p>

      <h2>8. International Data Transfers</h2>
      <p>Your data may be transferred to and processed in countries outside your country of residence, including the United States and Singapore. We ensure appropriate safeguards are in place:</p>
      <ul>
        <li><strong>EU/EEA to US &amp; Singapore:</strong> Transfers to OpenAI, Google, Polar, Resend and Supabase are protected by Standard Contractual Clauses (SCCs) as adopted by the European Commission, and/or the EU-U.S. Data Privacy Framework where applicable.</li>
        <li><strong>UK:</strong> Transfers are protected by the UK International Data Transfer Agreement (IDTA) or UK Addendum to EU SCCs.</li>
        <li><strong>South Korea:</strong> Cross-border transfers comply with PIPA Article 17 requirements. Your consent to use the Service constitutes consent to cross-border data transfer for the stated purposes.</li>
        <li><strong>Brazil:</strong> Transfers comply with LGPD Article 33, based on your consent and adequate safeguards.</li>
        <li><strong>Japan:</strong> Transfers comply with APPI requirements, with appropriate safeguards in place.</li>
        <li>We do not store your uploaded photos, so their transfer is transient and limited to the duration of AI processing. Member accounts, records saved to your account and subscription emails are kept in Supabase (Singapore) and deleted as described in Section 15.</li>
      </ul>

      <h2>9. Data We Do NOT Collect</h2>
      <ul>
        <li>We do not directly collect your phone number or address (except information you provide to Polar during payment). Your name is stored <strong>only if you sign in with Google</strong>: the account name, email and profile picture URL that Google provides are saved with your account (Supabase) and deleted when you delete your account.</li>
        <li>We do not force you to create user accounts or profiles.</li>
        <li>We do not use your uploaded photos to train any model of our own — OpenAI's API no-training policy and Google's paid-tier no-improvement policy apply to the photos we send there.</li>
        <li>We do not create or store biometric identifiers (face embeddings, hashes, or templates).</li>
        <li>We do not sell or rent your personal information. Because this site serves no display advertising, there is no ad-related third-party data sharing.</li>
      </ul>

      <h2>10. Data Security</h2>
      <ul>
        <li>All data transmission is encrypted using <strong>HTTPS/TLS</strong> (TLS 1.2 or higher).</li>
        <li>Photos are transmitted directly from your browser to the OpenAI and Google Gemini APIs via our secure serverless function — no intermediate storage.</li>
        <li>Our infrastructure runs on <strong>Cloudflare Workers</strong> (serverless), meaning there is no persistent server where data could be stored or accessed.</li>
        <li>We implement appropriate technical and organizational measures to protect against unauthorized access, alteration, disclosure, or destruction of data.</li>
      </ul>

      <h2>11. Data Breach Notification</h2>
      <p>In the unlikely event of a data breach involving personal data:</p>
      <ul>
        <li><strong>EU/EEA (GDPR):</strong> We will notify the relevant supervisory authority within 72 hours of becoming aware of the breach (Article 33). If the breach poses a high risk to your rights and freedoms, we will also notify affected individuals without undue delay (Article 34).</li>
        <li><strong>UK:</strong> We will notify the Information Commissioner's Office (ICO) within 72 hours.</li>
        <li><strong>South Korea (PIPA):</strong> We will notify affected individuals and the Personal Information Protection Commission (PIPC) without delay.</li>
        <li><strong>Brazil (LGPD):</strong> We will notify the National Data Protection Authority (ANPD) and affected individuals.</li>
        <li><strong>California (CCPA):</strong> We will notify affected California residents as required by Cal. Civ. Code § 1798.82.</li>
        <li><strong>Canada (PIPEDA):</strong> We will notify the Privacy Commissioner of Canada and affected individuals for breaches posing a real risk of significant harm.</li>
        <li><strong>Australia:</strong> We will notify the Office of the Australian Information Commissioner (OAIC) and affected individuals for eligible data breaches under the Notifiable Data Breaches scheme.</li>
      </ul>

      <h2>12. Your Rights</h2>

      <h3>12.1 Rights for All Users</h3>
      <p>Regardless of your location, you have the right to:</p>
      <ul>
        <li><strong>Access:</strong> Know what data we hold about you (effectively none, as described above).</li>
        <li><strong>Deletion:</strong> Request deletion of any data. Since we don't store photos or personal data, this primarily applies to payment records held by Polar.</li>
        <li><strong>Portability:</strong> Request your data in a portable format.</li>
        <li><strong>Objection:</strong> Object to any data processing.</li>
        <li><strong>Withdraw consent:</strong> You may withdraw consent at any time. Withdrawal does not affect the lawfulness of processing performed before withdrawal.</li>
      </ul>

      <h3>12.2 EU/EEA Users (GDPR)</h3>
      <p>In addition to the above, you have the right to:</p>
      <ul>
        <li><strong>Rectification:</strong> Correct inaccurate personal data (Art. 16).</li>
        <li><strong>Restriction:</strong> Request restriction of processing in certain circumstances (Art. 18).</li>
        <li><strong>Object to legitimate interest processing:</strong> You may object to processing based on legitimate interests (Art. 21).</li>
        <li><strong>Not be subject to automated decision-making:</strong> You have rights regarding automated processing (Art. 22). See Section 6 above.</li>
        <li><strong>Lodge a complaint:</strong> You have the right to lodge a complaint with your local Data Protection Authority (DPA). A list of EU DPAs is available at <a href="https://edpb.europa.eu/about-edpb/about-edpb/members_en" target="_blank" rel="noopener noreferrer">edpb.europa.eu</a>.</li>
      </ul>

      <h3>12.3 UK Users (UK GDPR)</h3>
      <ul>
        <li>You have equivalent rights to EU users under the UK GDPR and Data Protection Act 2018.</li>
        <li>You may lodge a complaint with the <strong>Information Commissioner's Office (ICO)</strong> at <a href="https://ico.org.uk" target="_blank" rel="noopener noreferrer">ico.org.uk</a>.</li>
      </ul>

      <h3>12.4 California Users (CCPA/CPRA)</h3>
      <ul>
        <li><strong>Right to Know:</strong> You may request disclosure of the categories and specific pieces of personal information we have collected about you in the past 12 months.</li>
        <li><strong>Right to Delete:</strong> You may request deletion of your personal information.</li>
        <li><strong>Right to Correct:</strong> You may request correction of inaccurate personal information.</li>
        <li><strong>Right to Opt-Out of Sale/Sharing:</strong> We do <strong>not sell or share</strong> your personal information as defined by the CCPA/CPRA. No opt-out is necessary.</li>
        <li><strong>Right to Non-Discrimination:</strong> We will not discriminate against you for exercising any of your CCPA/CPRA rights.</li>
        <li><strong>Authorized Agent:</strong> You may designate an authorized agent to make requests on your behalf.</li>
        <li><strong>Categories of PI collected:</strong> Internet activity (anonymous analytics via Cloudflare), financial information (via Polar, not by us directly). We do not collect sensitive personal information as defined under the CPRA.</li>
        <li>We will respond to verifiable consumer requests within <strong>45 days</strong>.</li>
      </ul>

      <h3>12.5 South Korean Users (PIPA)</h3>
      <ul>
        <li>You have the right to access, correct, delete, and suspend processing of your personal information under PIPA.</li>
        <li>We comply with the duty to destroy personal information when its purpose has been achieved — photos are destroyed immediately after processing.</li>
        <li>You may lodge a complaint with the <strong>Personal Information Protection Commission (PIPC)</strong> at <a href="https://www.pipc.go.kr" target="_blank" rel="noopener noreferrer">pipc.go.kr</a>.</li>
        <li>You may also seek dispute resolution through the <strong>Korea Internet & Security Agency (KISA)</strong> Privacy Center (privacy.kisa.or.kr).</li>
      </ul>

      <h3>12.6 Brazilian Users (LGPD)</h3>
      <ul>
        <li>You have the right to confirmation, access, correction, anonymization, portability, deletion, information about sharing, and revocation of consent under the LGPD.</li>
        <li>You may lodge a complaint with the <strong>Autoridade Nacional de Proteção de Dados (ANPD)</strong>.</li>
      </ul>

      <h3>12.7 Canadian Users (PIPEDA)</h3>
      <ul>
        <li>You have the right to access your personal information, challenge its accuracy, and withdraw consent.</li>
        <li>You may lodge a complaint with the <strong>Office of the Privacy Commissioner of Canada (OPC)</strong> at <a href="https://www.priv.gc.ca" target="_blank" rel="noopener noreferrer">priv.gc.ca</a>.</li>
      </ul>

      <h3>12.8 Japanese Users (APPI)</h3>
      <ul>
        <li>You have the right to request disclosure, correction, cessation of use, and deletion of your personal information under the APPI.</li>
        <li>You may lodge a complaint with the <strong>Personal Information Protection Commission (PPC)</strong> of Japan.</li>
      </ul>

      <h3>12.9 Australian Users (Privacy Act 1988)</h3>
      <ul>
        <li>You have the right to access and correct your personal information under the Australian Privacy Principles (APPs).</li>
        <li>You may lodge a complaint with the <strong>Office of the Australian Information Commissioner (OAIC)</strong> at <a href="https://www.oaic.gov.au" target="_blank" rel="noopener noreferrer">oaic.gov.au</a>.</li>
      </ul>

      <p>To exercise any of these rights, contact <strong>support@kissinskin.net</strong>. We will respond within the timeframe required by applicable law (generally 30 days, or 45 days for CCPA).</p>

      <h2>13. Children's Privacy</h2>
      <ul>
        <li>The Service is not intended for children under <strong>16</strong> (or the applicable minimum age in your jurisdiction).</li>
        <li>We do not knowingly collect data from children under 16 (or 13 under COPPA in the United States).</li>
        <li>If you believe a child has used our Service, contact us and we will take appropriate action, including deleting any data that may have been inadvertently collected.</li>
        <li>In the EU/EEA, the minimum age varies by member state (13–16) per GDPR Article 8.</li>
        <li>In South Korea, the minimum age is 14 under PIPA.</li>
      </ul>

      <h2>14. Do Not Track (DNT) Signals</h2>
      <p>Our Service does not track users across third-party websites and therefore does not respond to Do Not Track (DNT) signals. We do not engage in any cross-site tracking.</p>

      <h2>15. Data Retention & Destruction</h2>
      <ul>
        <li><strong>Photos:</strong> Not retained. Destroyed immediately after AI processing is complete.</li>
        <li><strong>Analysis results:</strong> By default they exist only in your browser. They are kept on your account only if a signed-in member saves them (Section 3.1.1), and are <strong>deleted together with your account</strong>.</li>
        <li><strong>Member account:</strong> Kept until you delete your account, then deleted immediately. Any remaining credits and credit history are deleted with it and cannot be restored.</li>
        <li><strong>Free sign-up pass & free credit records:</strong> To stop free passes (since 2026-11-27: 2 sign-up free credits) from being claimed again by deleting and re-creating an account, if you used a free pass or received free credits we keep only a <strong>one-way converted value (hash) of your email address and sign-in account ID</strong> plus the number of passes used. Your email address cannot be recovered from it. To have it removed, email <strong>support@kissinskin.net</strong>.</li>
        <li><strong>Friend invite records:</strong> If you joined through an invite link, we keep who invited whom and whether the reward was paid. When you delete your account, the link to your account is removed and only the <strong>hash</strong> described above is kept, to stop invite rewards being claimed again by re-registering. Your own invite code is deleted with your account.</li>
        <li><strong>Subscription email:</strong> Kept while you are subscribed. When you unsubscribe, only your email address stays on a <strong>suppression list</strong> so we never email you again. To have that address removed too, email <strong>support@kissinskin.net</strong>. Sign-ups that were never confirmed are not emailed.</li>
        <li><strong>Transaction references:</strong> Retained for up to 12 months for customer support and legal/tax compliance, then deleted.</li>
        <li><strong>Payment data:</strong> Retained by Polar according to their data retention policy and applicable financial regulations.</li>
        <li>We comply with the data destruction requirements under PIPA (South Korea), LGPD (Brazil), and other applicable laws.</li>
      </ul>

      <h2>16. Changes to This Policy</h2>
      <p>We may update this Privacy Policy from time to time. Material changes will be reflected with an updated effective date at the top of this page. Where required by law (e.g., GDPR, PIPA), we will provide notice of material changes before they take effect. Continued use of the Service after changes constitutes acceptance.</p>

      <h2>17. Contact Us</h2>
      <p>For privacy-related questions, data requests, or to exercise any of your rights:</p>
      <ul>
        <li>Email: <strong>support@kissinskin.net</strong></li>
        <li>Website: <a href="https://kissinskin.net" target="_blank" rel="noopener noreferrer">https://kissinskin.net</a></li>
      </ul>
      <p>We aim to respond to all privacy-related inquiries within <strong>30 days</strong> (or within the timeframe required by your applicable local law).</p>
    </>
  )
}
