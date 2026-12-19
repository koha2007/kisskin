// 마이페이지 "안드로이드 앱이 나왔어요" 카드 (2026-12-19, vc5 1.0.1 공개).
// 메일로는 광고 동의 회원(1명)에게만 알릴 수 있어서, 로그인 회원 전원이 보는 마이페이지에 둔다(사이트 안 안내 = 발송 아님).
// 앱(웹뷰) 안에서는 숨김(.app-hide). 닫으면 다시 안 뜬다.
import { useEffect, useState } from 'react'
import { playStoreUrl, trackPlayClick } from '../lib/playStore'
import { trackEvent } from '../lib/analytics'

const KEY = 'kissinskin_app_card_dismissed'

export default function AppLaunchCard({ isEn }: { isEn: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    let dismissed = false
    try {
      dismissed = !!window.localStorage.getItem(KEY)
    } catch {
      /* 저장소 차단 — 그냥 보여 준다 */
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 저장소는 클라이언트에서만 읽을 수 있다
    if (!dismissed) setShow(true)
  }, [])
  if (!show) return null

  const close = () => {
    try {
      window.localStorage.setItem(KEY, String(Date.now()))
    } catch {
      /* 이번 화면에서만 닫힌다 */
    }
    trackEvent('app_card_dismissed')
    setShow(false)
  }

  return (
    <div
      className="app-hide"
      style={{
        width: '100%',
        maxWidth: '440px',
        marginBottom: '16px',
        borderRadius: '16px',
        background: '#1a1626',
        color: '#fff',
        padding: '16px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}
    >
      <img src="/icons/icon-192x192-v2.png" alt="" width={44} height={44} style={{ width: 44, height: 44, borderRadius: 10, background: '#fff', flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{isEn ? 'kissinskin is on Google Play' : '안드로이드 앱이 나왔어요'}</p>
        <p style={{ margin: '2px 0 0', fontSize: 12, lineHeight: 1.45, color: 'rgba(255,255,255,.7)' }}>
          {isEn ? 'Sign in with this account — your credits and looks come with you.' : '이 계정으로 로그인하면 크레딧·기록 그대로 이어져요.'}
        </p>
      </div>
      <a
        href={playStoreUrl('mypage', isEn)}
        target="_blank"
        rel="noopener"
        onClick={() => trackPlayClick('mypage')}
        style={{ flexShrink: 0, background: '#fff', color: '#1a1626', fontSize: 14, fontWeight: 700, padding: '10px 14px', borderRadius: 10, textDecoration: 'none' }}
      >
        {isEn ? 'Get app' : '앱 받기'}
      </a>
      <button
        type="button"
        onClick={close}
        aria-label={isEn ? 'Dismiss' : '닫기'}
        style={{ flexShrink: 0, background: 'none', border: 'none', color: 'rgba(255,255,255,.6)', cursor: 'pointer', padding: 4 }}
      >
        <span className="material-symbols-outlined" style={{ fontSize: 20 }}>close</span>
      </button>
    </div>
  )
}
