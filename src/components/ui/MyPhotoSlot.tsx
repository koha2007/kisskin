// "내 사진" 칸 — 사진이 필요한 모든 AI 화면의 같은 자리(제목 바로 아래)·같은 모양 (2026-12-29)
// 운영자: "사용자 사진 어디에 올리는 거야?" "공통된 장소에 넣을 수 있게" "어디에 올렸는지 알기 쉽게"
// 비었을 때 = 얼굴 가이드 그림 + 버튼 2개, 올린 뒤 = 그 사진 + 체크 + 다음 할 일.
// 끌어다 놓기는 각 화면의 PhotoDrop 이 받고, 이 칸으로 데려온다(DropHint 의 부모로 스크롤).
import type { ReactNode } from 'react'
import { DropHint } from './PhotoDrop'


export function MyPhotoSlot({ photo, isEn, onPick, onClear, clearLabel, busy = false, slim = false, note, filled, next, children, className = '' }: {
  photo: string | null | undefined
  isEn: boolean
  /** 누른 즉시 파일 창을 열어야 한다(클릭 안에서 pickImage) */
  onPick: (mode: 'camera' | 'gallery') => void
  onClear?: () => void
  /** 빼기 대신 쓸 말(예: 예시 모델로) */
  clearLabel?: string
  busy?: boolean
  /** 올린 뒤에는 작게 — 바로 아래 큰 얼굴 화면이 있는 컬러 픽용 */
  slim?: boolean
  /** 비었을 때 한 줄 */
  note?: string
  /** 올린 뒤 한 줄 */
  filled?: string
  /** 올린 뒤 다음 할 일 */
  next?: { label: string; href: string }
  /** 동의 체크·오류 안내 */
  children?: ReactNode
  className?: string
}) {
  const btn = 'inline-flex min-h-11 items-center justify-center rounded-full px-4 text-[14px] font-bold disabled:opacity-50'
  const small = slim && !!photo
  return (
    <section id="my-photo" aria-label={isEn ? 'My photo' : '내 사진'}
      className={`scroll-mt-24 rounded-2xl border-2 bg-white p-3 text-left text-ink md:p-4 ${photo ? 'border-primary' : 'border-dashed border-primary'} ${className}`}>
      <div className="flex items-center gap-3.5 md:gap-5">
        <button type="button" disabled={busy} onClick={() => onPick('gallery')} aria-label={photo ? (isEn ? 'Change my photo' : '내 사진 바꾸기') : (isEn ? 'Choose my photo' : '내 사진 고르기')}
          className={`relative block shrink-0 overflow-hidden rounded-xl bg-accent-soft ${small ? 'h-[72px] w-[54px]' : 'h-[116px] w-[87px] md:h-[136px] md:w-[102px]'}`}>
          {photo ? (
            <>
              <img src={photo} alt={isEn ? 'The photo you added' : '올린 내 사진'} className="h-full w-full object-cover object-[50%_25%]" />
              <span aria-hidden="true" className={`absolute flex items-center justify-center rounded-full bg-primary text-ink ring-2 ring-white ${small ? 'bottom-1 right-1 h-[18px] w-[18px]' : 'bottom-1.5 right-1.5 h-6 w-6'}`}>
                <svg viewBox="0 0 24 24" className="h-2/3 w-2/3" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
              </span>
            </>
          ) : (
            // 얼굴 가이드 — 얼굴이 이 자리에 이만큼 크게
            <svg viewBox="0 0 87 116" aria-hidden="true" className="h-full w-full" fill="none" stroke="#c4177c" strokeWidth="1.8" strokeLinecap="round">
              <ellipse cx="43.5" cy="47" rx="21" ry="28" strokeDasharray="4 4.5" />
              <path d="M10 114c3-19 15-27 33.5-27s30.5 8 33.5 27" strokeDasharray="4 4.5" />
              <path d="M33 44h5M49 44h5M39 61c3 2.2 6 2.2 9 0" />
            </svg>
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p role="status" className="text-[17px] font-extrabold leading-tight md:text-[19px] break-keep">{photo ? (isEn ? 'Your photo is in' : '내 사진이 여기 올라갔어요') : (isEn ? 'Put your photo here' : '내 사진을 여기에 올려요')}</p>
          <p className={`mt-1 text-[13px] leading-snug text-muted md:text-[14px] break-keep ${small ? 'hidden' : ''}`}>{photo ? filled ?? (isEn ? 'Everything below is made with this photo.' : '아래에서 이 사진으로 만들어요.') : note ?? (isEn ? 'One bright, front-facing selfie.' : '밝은 곳에서 찍은 정면 셀카 한 장이면 돼요.')}</p>
          {photo ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1">
              {next && <a href={next.href} className={`${btn} bg-primary text-ink`}>{next.label}</a>}
              <span className="flex gap-x-3.5 whitespace-nowrap">
                <button type="button" disabled={busy} onClick={() => onPick('gallery')} className="min-h-10 text-[14px] font-bold underline underline-offset-4 disabled:opacity-50">{isEn ? 'Change' : '바꾸기'}</button>
                {onClear && <button type="button" disabled={busy} onClick={onClear} className="min-h-10 text-[14px] font-bold text-muted underline underline-offset-4 disabled:opacity-50">{clearLabel ?? (isEn ? 'Remove' : '빼기')}</button>}
              </span>
            </div>
          ) : (
            <>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <button type="button" disabled={busy} onClick={() => onPick('gallery')} className={`${btn} bg-primary text-ink`}>{isEn ? 'Choose photo' : '사진 고르기'}</button>
                <button type="button" disabled={busy} onClick={() => onPick('camera')} className={`${btn} border border-ink bg-white`}>{isEn ? 'Take selfie' : '셀카 찍기'}</button>
              </div>
              <DropHint isEn={isEn} className="mt-2 !text-left text-muted" />
            </>
          )}
        </div>
      </div>
      {children}
    </section>
  )
}
