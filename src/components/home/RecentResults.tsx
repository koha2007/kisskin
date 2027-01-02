// 홈 "지난 결과" — 이 기기에 남은 결과를 다시 열고 저장 (2027-01-02). 없으면 아무것도 그리지 않는다.
import { useEffect, useState } from 'react'
import { trackEvent } from '../../lib/analytics'
import { saveFailText } from '../../lib/makeup/collectionSave'
import { saveImages } from '../../lib/photo-booth/image'
import { dropRecent, listRecent, type Recent, type RecentKind } from '../../lib/recent'
import { Button } from '../ui'

const NAME: Record<RecentKind, [string, string]> = {
  makeup: ['AI 메이크업', 'AI makeup'], lucky: ['럭키 메이크업', 'Lucky makeup'], paint: ['페이스 페인팅', 'Face paint'], hair: ['헤어 컬러', 'Hair color'],
  color: ['컬러 픽', 'Color pick'], caricature: ['캐리커처', 'Caricature'], emotion: ['이모티콘 16개', '16 stickers'], cells: ['칸마다 메이크업', 'Makeup strip'],
  crew: ['단체 사진', 'Group shot'], job: ['직업 카드', 'Job card'], ideal: ['이상형', 'Ideal type'],
}

export default function RecentResults({ isEn }: { isEn: boolean }) {
  const [items, setItems] = useState<Recent[]>([])
  const [open, setOpen] = useState<Recent | null>(null)
  const [msg, setMsg] = useState<'ok' | 'failed' | 'viewer' | null>(null)
  const t = (ko: string, en: string) => (isEn ? en : ko)
  useEffect(() => { void listRecent().then(setItems) }, [])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null) }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [open])
  if (!items.length) return null

  const name = (r: Recent) => NAME[r.kind][isEn ? 1 : 0]
  const show = (r: Recent) => {
    trackEvent('recent_open', { kind: r.kind })
    if (r.href) { window.location.assign(`${isEn ? '/en' : ''}${r.href}`); return }
    setMsg(null); setOpen(r)
  }
  const remove = async (r: Recent) => { await dropRecent(r.id); setItems((v) => v.filter((x) => x.id !== r.id)); setOpen(null) }
  const save = async (r: Recent) => {
    const how = await saveImages([r.image!], `kissinskin-${r.kind}`, name(r))
    trackEvent('recent_save', { kind: r.kind, via: how })
    if (how !== 'cancel') setMsg(how === 'failed' || how === 'viewer' ? how : 'ok')
  }
  return (
    <section aria-labelledby="home-recent" className="bg-white pb-10 md:pb-16">
      <div className="rd-container">
        <h2 id="home-recent" className="text-[20px] font-extrabold text-ink">{t('지난 결과', 'Your recent results')}</h2>
        <p className="mt-1 text-[13px] text-muted break-keep">{t('이 기기에만 30일 동안 보관해요.', 'Kept on this device only, for 30 days.')}</p>
        <div className="-mx-5 mt-3 flex gap-3 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0">
          {items.map((r) => (
            <button key={r.id} type="button" onClick={() => show(r)} className="w-[104px] shrink-0 text-left">
              <img src={r.thumb} alt="" width={104} height={132} className={`h-[132px] w-[104px] rounded-xl bg-accent-soft ${r.kind === 'emotion' ? 'object-contain' : 'object-cover object-top'}`} />
              <span className="mt-1.5 block truncate text-[13px] font-semibold text-ink">{name(r)}</span>
              <span className="block text-[12px] text-muted">{new Date(r.at).toLocaleDateString(isEn ? 'en-US' : 'ko-KR', { month: 'short', day: 'numeric' })}</span>
            </button>
          ))}
        </div>
      </div>
      {open && (
        <div role="dialog" aria-modal="true" aria-label={name(open)} className="fixed inset-0 z-[70] overflow-y-auto bg-ink/90 p-5">
          <div className="mx-auto max-w-[440px]">
            <div className="flex items-center justify-between py-2 text-white">
              <p className="text-[16px] font-bold">{name(open)}</p>
              <Button autoFocus variant="secondary" onClick={() => setOpen(null)}>{t('닫기', 'Close')}</Button>
            </div>
            <img src={open.image} alt={t(`${name(open)} 결과, AI 생성`, `${name(open)} result, AI-generated`)} className="mx-auto mt-2 max-h-[68dvh] rounded-card" />
            <div className="mt-4 flex gap-2">
              <Button size="lg" className="flex-1 !px-4" onClick={() => void save(open)}>{t('저장하기', 'Save')}</Button>
              <Button size="lg" variant="secondary" className="!px-5" onClick={() => void remove(open)}>{t('지우기', 'Delete')}</Button>
            </div>
            <p role="status" className="mt-3 text-center text-[14px] text-white break-keep">{msg === 'ok' ? t('저장했어요.', 'Saved.') : msg === 'failed' ? saveFailText(isEn) : msg === 'viewer' ? t('그림을 꾹 눌러 저장하세요.', 'Press and hold the picture to save it.') : ''}</p>
          </div>
        </div>
      )}
    </section>
  )
}
