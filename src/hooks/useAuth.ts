import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { syncUserLocale } from '../lib/userLocale'
import { trackSignUp, trackLogin } from '../lib/analytics'
import { startDnaSync } from '../lib/beauty-dna/sync'
import { claimStoredRef, ensureMyCode, forgetMyCode } from '../lib/referral'
import { isInternalEmail, markInternal } from '../lib/internalTraffic'

// 가입/로그인 완료를 **여기 한 곳에서만** 집계한다. AuthPage 에서 잡으면 구글
// 로그인(리다이렉트로 나갔다 돌아옴)이 통째로 빠진다.
//
// 신규 가입 / 재로그인 구분: Supabase 가 둘 다 SIGNED_IN 으로 주므로
// created_at 이 방금이면 가입으로 센다.
const NEW_USER_WINDOW_MS = 2 * 60 * 1000
const SIGNUP_COUNTED_KEY = 'kisskin_signup_counted'
export const CONSENT_ASK_KEY = 'kissinskin_consent_ask'
const counted = new Set<string>()

function methodOf(u: { app_metadata?: { provider?: string } }): string {
  return u.app_metadata?.provider === 'google' ? 'google' : 'email'
}

function isNewUser(user: { created_at?: string }): boolean {
  const created = user.created_at ? Date.parse(user.created_at) : NaN
  return Number.isFinite(created) && Date.now() - created < NEW_USER_WINDOW_MS
}

// 2분 안에 페이지를 옮겨도 가입을 두 번 세지 않게 기기에 적어 둔다.
function countSignUp(user: { id: string; app_metadata?: { provider?: string } }): void {
  try {
    if (localStorage.getItem(SIGNUP_COUNTED_KEY) === user.id) return
    localStorage.setItem(SIGNUP_COUNTED_KEY, user.id)
  } catch { /* 저장소를 못 쓰면 이 페이지 안에서만 중복을 막는다 */ }
  trackSignUp(methodOf(user))
  // 가입 직후 화면에 "주간 메일 받으실래요?"(광고 수신 동의)를 한 번 묻는다 — SignupConsentSheet 가 읽는다.
  // 이메일 확인 링크는 새 탭으로 열리므로 sessionStorage 가 아니라 localStorage 에 둔다.
  try { localStorage.setItem(CONSENT_ASK_KEY, user.id) } catch { /* 못 쓰면 결과 화면의 동의 카드만 남는다 */ }
  window.dispatchEvent(new Event('kissinskin-signed-up'))
}

function countAuth(user: { id: string; created_at?: string; app_metadata?: { provider?: string } } | null): void {
  if (!user || counted.has(user.id)) return
  counted.add(user.id)
  if (isNewUser(user)) countSignUp(user)
  else trackLogin(methodOf(user))
}

let authTrackingStarted = false

/**
 * 전 페이지 공통 레이아웃에서 한 번 켠다.
 * ⚠ 2026-11-05: useAuth 안에서 세던 때는 useAuth 가 없는 /analysis/ 로 돌아오는 가입이 빠졌다.
 * 메이크업을 만들려고 가입하는 주 경로가 여기다. 리스너가 늦게 붙으면 SIGNED_IN 대신
 * INITIAL_SESSION 만 오므로, 방금 만든 계정이면 그때도 가입으로 센다(재로그인은 세지 않는다).
 */
export function startAuthTracking(): void {
  if (authTrackingStarted) return
  authTrackingStarted = true
  supabase.auth.onAuthStateChange((event, session) => {
    const user = session?.user ?? null
    const count = event === 'SIGNED_IN' || (event === 'INITIAL_SESSION' && user && isNewUser(user))
    if (!user?.email) { if (count) countAuth(user); return }
    // 2026-11-26 가족·운영자 계정은 로그인하는 순간 이 기기를 내부 트래픽으로 표시(GA4·Clarity 제외).
    // 예전엔 미사용 AnalysisApp 에만 있어 결제할 때만 빠졌다. 가족이면 가입·로그인 집계도 보내지 않는다.
    void isInternalEmail(user.email).then((family) => {
      if (family) { markInternal(); return }
      if (count) countAuth(user)
    })
  })
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    // 내 뷰티 기록 동기화 — 로그인 동안에만 돌고, 로그아웃/언마운트 때 멈춘다.
    let stopDnaSync: (() => void) | undefined
    let syncedUserId: string | null = null
    const syncDna = (u: User | null) => {
      if (u?.id === syncedUserId) return
      stopDnaSync?.()
      stopDnaSync = undefined
      syncedUserId = u?.id ?? null
      if (u) {
        stopDnaSync = startDnaSync(u)
        // 친구 초대 — 링크로 들어왔으면 묶고, 내 공유 링크에 붙일 코드를 받아 둔다
        void claimStoredRef()
        void ensureMyCode(u.id)
      }
    }
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return
      setUser(session?.user ?? null)
      setLoading(false)
      syncDna(session?.user ?? null)
      // 회원의 언어를 user_metadata 에 남긴다 — 주간 다이제스트 메일이 이 값으로
      // 한/영을 가른다. 값이 없던 기존 회원은 여기서 백필된다(lib/userLocale.ts).
      void syncUserLocale(session?.user ?? null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return
      setUser(session?.user ?? null)
      syncDna(session?.user ?? null)
      void syncUserLocale(session?.user ?? null)
    })
    return () => {
      mounted = false
      stopDnaSync?.()
      subscription.unsubscribe()
    }
  }, [])

  const signOut = async () => {
    // scope:'local' — 이 기기만 로그아웃한다 (2026-09-22).
    //   Supabase 기본값은 'global' 이라 **모든 기기의 세션이 함께 끊긴다.** 폰에서
    //   로그아웃했다고 데스크톱까지 튕기는 건 아무도 기대하지 않는 동작이고,
    //   같은 파일 안 탈퇴 경로(MyPage)는 이미 'local' 을 쓰고 있어 서로 달랐다.
    //   "모든 기기에서 로그아웃"이 필요해지면 그건 별도 버튼으로 둔다.
    // 실패해도(네트워크 끊김 등) 로컬 상태는 반드시 비운다 — 안 그러면 화면만
    //   로그인 상태로 남아 "로그아웃이 안 된다"가 된다.
    try {
      await supabase.auth.signOut({ scope: 'local' })
    } finally {
      forgetMyCode()
      setUser(null)
    }
  }

  return { user, loading, signOut }
}
