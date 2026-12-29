// 이상형 옆에 선 나 — 셀카 상태(사진 칸은 페이지 맨 위, 만들기 버튼은 아래라 둘이 나눠 쓴다) (2026-12-29)
import { useEffect, useState } from 'react'
import { pickImage } from '../../lib/nativePicker'
import { fitPreserveAspect } from '../../lib/makeup/compose'
import { carriedPhoto, forgetMyPhoto, keepPendingSelfie, rememberMyPhoto, takePendingSelfie } from '../../lib/makeup/pendingSelfie'

export function useIdealSelfie() {
  const [photo, setPhoto] = useState<string | null>(null)
  const [agree, setAgree] = useState(false)
  // 로그인·결제 복귀면 맡겨 둔 셀카, 아니면 다른 AI 화면에서 올린 사진
  useEffect(() => { const t = window.setTimeout(() => {
    const q = new URLSearchParams(window.location.search)
    if (q.get('side') === '1' || q.get('paid') === '1') {
      const p = takePendingSelfie()
      if (p) { setPhoto(p); setAgree(true); keepPendingSelfie(p) }
      return
    }
    const ph = carriedPhoto()
    if (ph) setPhoto((p) => p ?? ph)
  }, 0); return () => window.clearTimeout(t) }, [])

  const read = (f: File) => {
    const url = URL.createObjectURL(f)
    const img = new Image()
    img.onload = () => { const ph = fitPreserveAspect(img).canvas.toDataURL('image/jpeg', 0.9); URL.revokeObjectURL(url); rememberMyPhoto(ph); setPhoto(ph) }
    img.src = url
  }
  /** 'camera'·'gallery' = 고르기 창(클릭 안에서 부를 것), File = 끌어다 놓은 사진 */
  const pick = async (from: 'camera' | 'gallery' | File) => { const f = typeof from === 'string' ? await pickImage(from) : from; if (f) read(f) }
  const clear = () => { setPhoto(null); forgetMyPhoto() }
  return { photo, agree, setAgree, pick, clear }
}
export type IdealSelfie = ReturnType<typeof useIdealSelfie>
