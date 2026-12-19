// "Google Play 에서 앱 받기" 버튼 — 푸터(어두운 바탕)·모바일 메뉴(흰 바탕) 공용.
// 앱 안에서는 .app-hide 로 숨는다. 공식 배지 이미지 대신 글자 버튼(브랜드 색과 맞추고, 배지 사용 규정 부담 없이).
import { playStoreUrl, trackPlayClick } from '../lib/playStore'

export default function PlayStoreLink({ isEn, where, tone, full }: { isEn: boolean; where: string; tone: 'dark' | 'light'; full?: boolean }) {
  const cls =
    tone === 'dark'
      ? 'border-white/25 text-white hover:border-white/60'
      : 'border-slate-300 text-slate-700 hover:text-navy'
  return (
    <a
      href={playStoreUrl(where, isEn)}
      target="_blank"
      rel="noopener"
      onClick={() => trackPlayClick(where)}
      className={`app-hide inline-flex min-h-11 items-center gap-2.5 rounded-lg border px-3.5 py-2 transition-colors ${full ? 'w-full justify-center' : 'self-start'} ${cls}`}
    >
      <span className="material-symbols-outlined text-[22px]" aria-hidden="true">android</span>
      <span className="flex flex-col leading-tight text-left">
        <span className="text-[11px] opacity-75">{isEn ? 'Android app' : '안드로이드 앱'}</span>
        <span className="text-sm font-bold">{isEn ? 'Get it on Google Play' : 'Google Play 에서 받기'}</span>
      </span>
    </a>
  )
}
