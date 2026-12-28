// AI 단체 사진·칸별 메이크업 결과 — 저장 · 공유 · 스티커 사진으로 가져가 꾸미기
import { useEffect, useState, type ReactNode } from 'react'
import { resultCardUrl } from '../../lib/makeup/composite'
import { saveFailText } from '../../lib/makeup/collectionSave'
import { trackEvent } from '../../lib/analytics'
import { saveImages, shareImage } from '../../lib/photo-booth/image'
import { putBooth } from '../../lib/photo-booth/store'
import { Button } from '../ui'
import { SaveViewer } from './StudioNotice'

export default function StudioResult({ kind, image, isEn, title, name: cardName, desc, children, onAgain }: { kind: 'cells' | 'crew'; image: string; isEn: boolean; title: string; /** 저장 카드에 적는 이름·설명 */ name: string; desc: string; children?: ReactNode; onAgain: () => void }) {
  const [out, setOut] = useState(image)
  const [viewer, setViewer] = useState<string[] | null>(null)
  const [saved, setSaved] = useState<'ok' | 'failed' | null>(null)
  useEffect(() => { let off = false; void resultCardUrl({ kind, afterSrc: image, styleName: cardName, styleDesc: desc, isEn, ratio: 'auto' }).then((s) => { if (!off) setOut(s) }); return () => { off = true } }, [image, isEn, kind, cardName, desc])
  const name = `kissinskin-${kind}`
  const save = async () => {
    const how = await saveImages([out], name, title)
    trackEvent('studio_save', { kind, via: how })
    if (how === 'viewer') setViewer([out]); else if (how !== 'cancel') setSaved(how === 'failed' ? 'failed' : 'ok')
  }
  const deco = async () => {
    trackEvent('booth_next', { to: 'decorate', from: kind })
    if (await putBooth('import', image)) window.location.assign(`${isEn ? '/en' : ''}/sticker-photo/?import=1`)
  }
  return (
    <div className="mt-3 grid gap-6 md:grid-cols-2 [&>*]:min-w-0 md:gap-12">
      <div className="-mx-5 flex items-center justify-center bg-accent-soft p-5 md:mx-0 md:rounded-card md:p-8"><img src={out} alt={title} className="max-h-[64dvh] w-auto max-w-full shadow-[0_10px_28px_rgba(24,20,26,0.18)] md:max-h-[74dvh]" /></div>
      <div className="md:self-center">
        <h2 className="text-[24px] font-extrabold break-keep">{title}</h2>
        {children}
        <div className="mt-5 flex gap-2">
          <Button size="lg" className="flex-1 !px-4" onClick={() => void save()}>{isEn ? 'Save' : '저장하기'}</Button>
          <Button size="lg" variant="secondary" className="flex-1 !px-4" onClick={() => void shareImage(out, name, title).then((ok) => { if (!ok) void save() })}>{isEn ? 'Share' : '공유하기'}</Button>
        </div>
        <p role="status" className={`mt-3 rounded-xl bg-accent-soft px-4 py-3 text-[14px] ${saved ? '' : 'hidden'}`}>{saved === 'failed' ? saveFailText(isEn) : isEn ? 'Saved.' : '저장했어요.'}</p>
        <button type="button" onClick={() => void deco()} className="mt-2 min-h-12 w-full rounded-full bg-accent-soft font-bold text-accent-ink hover:bg-[#f9dfec]">{isEn ? 'Add a frame and stickers · Free' : '프레임·스티커로 꾸미기 · 무료'}</button>
        <Button variant="ghost" className="mt-2" onClick={onAgain}>{isEn ? 'Change photos and make another' : '사진을 바꿔 새로 만들기'}</Button>
        <p className="mt-3 text-[13px] text-muted break-keep">{isEn ? 'Made with AI. The saved picture carries an AI label.' : 'AI로 만든 이미지예요. 저장한 그림에도 표시가 들어가요.'}</p>
      </div>
      <SaveViewer images={viewer} isEn={isEn} onClose={() => setViewer(null)} />
    </div>
  )
}
