import './policy.css'
import { useI18n } from '../i18n/I18nContext'

/**
 * 계정 삭제 안내 — Google Play "계정 삭제 URL" 요구사항용(로그인 없이 열려야 함).
 * 앱 이름·개발자 이름, 삭제 방법(단계), 지워지는 것 / 남는 것과 보관 기간을 적는다.
 * 내용은 privacy.tsx 15항·functions/api/delete-account.ts 와 맞출 것.
 */
export default function AccountDeletion() {
  const { locale, setLocale } = useI18n()
  const isKo = locale === 'ko'

  return (
    <div className="legal-page">
      <div className="legal-header">
        <button className="legal-back" onClick={() => { window.location.href = isKo ? '/' : '/en/' }}>
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1>{isKo ? '계정 삭제 안내' : 'Delete Your Account'}</h1>
        <button
          className="legal-lang"
          onClick={() => setLocale(isKo ? 'en' : 'ko')}
          aria-label="Switch language"
        >
          {isKo ? 'EN' : '한국어'}
        </button>
      </div>
      <div className="legal-content">
        {isKo ? <Ko /> : <En />}
      </div>
    </div>
  )
}

function Ko() {
  return (
    <>
      <p className="legal-date">게시일: 2026년 12월 6일</p>
      <p>이 페이지는 <strong>kissinskin</strong>(웹사이트 kissinskin.net 및 Android 앱 <strong>kissinskin</strong>, 개발자 <strong>KOHA</strong>) 계정과 데이터를 삭제하는 방법을 안내합니다.</p>

      <h2>1. 앱·웹에서 직접 삭제하기</h2>
      <ol>
        <li>앱 또는 <a href="/auth/">kissinskin.net</a>에서 로그인합니다.</li>
        <li>메뉴에서 <a href="/mypage/"><strong>마이페이지</strong></a>로 이동합니다.</li>
        <li>맨 아래 <strong>회원 탈퇴</strong>에서 <strong>회원 탈퇴하기</strong>를 누르고, "정말 탈퇴하시겠습니까?"에서 <strong>탈퇴</strong>를 누릅니다.</li>
      </ol>
      <p>확인을 누르는 즉시 계정과 아래 3번 목록의 데이터가 삭제됩니다.</p>

      <h2>2. 앱에 들어갈 수 없을 때 — 메일로 요청</h2>
      <p>가입한 이메일 주소로 <a href="mailto:support@kissinskin.net?subject=%EA%B3%84%EC%A0%95%20%EC%82%AD%EC%A0%9C%20%EC%9A%94%EC%B2%AD"><strong>support@kissinskin.net</strong></a>에 "계정 삭제 요청"이라고 보내 주세요. 본인 확인 후 <strong>영업일 기준 3일 이내</strong>에 삭제하고 회신드립니다.</p>

      <h2>3. 삭제되는 데이터</h2>
      <ul>
        <li>회원 계정(이메일, 구글 로그인 시 받은 이름·프로필 사진 주소)</li>
        <li>남은 크레딧과 크레딧 사용 내역 (복구되지 않습니다)</li>
        <li>계정에 저장한 진단 결과(내 뷰티 기록), AI 메이크업 룩과 그 결과 이미지, 저장한 메이크업 방법</li>
        <li>고객 갤러리에 올린 이미지, 하트·신고 기록</li>
        <li>메일 수신 동의 기록, 친구 초대 코드</li>
      </ul>
      <p>업로드한 원본 셀카는 처음부터 저장하지 않으며, AI 처리가 끝나면 바로 파기됩니다.</p>

      <h2>4. 남는 데이터와 보관 기간</h2>
      <ul>
        <li><strong>무료 크레딧·초대 보상 중복 방지 기록:</strong> 이메일·계정 고유번호를 되돌릴 수 없게 바꾼 값(해시)과 횟수만 남습니다. 원래 이메일은 알아낼 수 없으며, 메일로 요청하시면 이것도 지워 드립니다.</li>
        <li><strong>거래 참조:</strong> 고객 지원·세무 확인을 위해 최대 12개월 보관 후 삭제합니다.</li>
        <li><strong>결제 정보:</strong> 결제 대행사 Polar가 자체 보관 정책과 금융 법령에 따라 보관합니다.</li>
        <li><strong>공유 링크로 만든 결과 이미지:</strong> 계정에 저장하지 않고 공유 링크(<code>/result/…</code>)만 만든 이미지는 계정과 연결되어 있지 않아 자동으로 지워지지 않습니다. 링크를 메일로 보내 주시면 3일 이내에 삭제합니다.</li>
        <li><strong>뉴스레터:</strong> 회원 탈퇴와 별개입니다. 메일 하단 링크로 해지할 수 있고, 해지 후에는 다시 보내지 않도록 수신거부 목록에 주소만 남습니다(요청 시 삭제).</li>
      </ul>

      <h2>5. 계정은 두고 일부 데이터만 지우기</h2>
      <p>마이페이지에서 저장한 기록을 하나씩 지울 수 있고, 갤러리 사진은 갤러리의 "내 사진"에서 직접 삭제할 수 있습니다. 그 밖의 데이터는 <strong>support@kissinskin.net</strong>으로 요청해 주세요.</p>

      <p>자세한 내용은 <a href="/privacy/">개인정보처리방침</a>을 참고해 주세요.</p>
    </>
  )
}

function En() {
  return (
    <>
      <p className="legal-date">Published: December 6, 2026</p>
      <p>This page explains how to delete your <strong>kissinskin</strong> account and data (website kissinskin.net and the Android app <strong>kissinskin</strong>, developer <strong>KOHA</strong>).</p>

      <h2>1. Delete it yourself in the app or on the web</h2>
      <ol>
        <li>Sign in to the app or at <a href="/auth/">kissinskin.net</a>.</li>
        <li>Open <a href="/mypage/"><strong>My Page</strong></a> from the menu.</li>
        <li>At the bottom, tap <strong>Delete Account</strong>, then tap <strong>Delete</strong> to confirm.</li>
      </ol>
      <p>Your account and the data listed in section 3 are deleted immediately when you confirm.</p>

      <h2>2. Can't sign in? Request by email</h2>
      <p>Email <a href="mailto:support@kissinskin.net?subject=Account%20deletion%20request"><strong>support@kissinskin.net</strong></a> from the address you signed up with, with the subject "Account deletion request". After verifying it's you, we delete your account <strong>within 3 business days</strong> and reply to confirm.</p>

      <h2>3. Data that is deleted</h2>
      <ul>
        <li>Your account (email, and the name and profile picture URL from Google if you signed in with Google)</li>
        <li>Remaining credits and credit history (cannot be restored)</li>
        <li>Saved results (My Beauty Records), saved AI makeup looks and their images, saved makeup tutorials</li>
        <li>Images you posted to the customer gallery, and your hearts and reports</li>
        <li>Your email-consent record and your invite code</li>
      </ul>
      <p>We never store the original selfies you upload; they are discarded as soon as AI processing finishes.</p>

      <h2>4. Data we keep, and for how long</h2>
      <ul>
        <li><strong>Free-credit and invite abuse prevention:</strong> only a one-way hash of your email and account ID, plus a count. Your email cannot be recovered from it. Email us and we'll delete this too.</li>
        <li><strong>Transaction references:</strong> kept up to 12 months for support and tax compliance, then deleted.</li>
        <li><strong>Payment data:</strong> held by our payment provider Polar under its retention policy and financial regulations.</li>
        <li><strong>Result images shared by link only:</strong> images you shared via a link (<code>/result/…</code>) without saving them to your account aren't tied to your account and aren't deleted automatically. Email us the link and we'll delete it within 3 business days.</li>
        <li><strong>Newsletter:</strong> separate from your account. Unsubscribe via the link in any email; afterwards we keep only your address on a do-not-send list (deleted on request).</li>
      </ul>

      <h2>5. Delete some data but keep your account</h2>
      <p>You can delete saved records one by one in My Page, and gallery photos under "My photos" in the gallery. For anything else, email <strong>support@kissinskin.net</strong>.</p>

      <p>See our <a href="/en/privacy/">Privacy Policy</a> for details.</p>
    </>
  )
}
