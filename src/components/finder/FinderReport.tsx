// 내 얼굴 메이크업 리포트 — 산 사람에게만 (2026-12-25)
// 룩 3장 = 리포트에 든 크레딧 3개로 만든다(같은 jobId 재시도는 추가 차감 없음). 작업은 이 기기(IndexedDB)에만 보관.
import { useEffect, useRef, useState } from 'react'
import { FACE_SHAPE_TYPES } from '../../lib/face-shape/types'
import { PERSONAL_COLOR_TYPES } from '../../lib/personal-color/types'
import { matchLooks, type FinderResult } from '../../lib/finder/match'
import { AREA_LABEL, LOOK_HOWTO, SEASON_SHADES } from '../../lib/looks/howto'
import { ShopDisclosure, ShopLinks, Swatches } from '../../pages/LookHowTo'
import { lookLabel } from '../../lib/makeup/lookLink'
import { newJobId } from '../../lib/makeup/jobId'
import { generateMakeupLook } from '../../lib/makeup/generateLook'
import { loadFive, saveFive, type FiveRun } from '../../lib/makeup/fiveStore'
import { resultCardUrl } from '../../lib/makeup/composite'
import { dataUrlToFile, saveFailText, saveOneImage, toJpegDataUrl } from '../../lib/makeup/collectionSave'
import { LOOK_HERO } from '../../lib/makeup/lookImages'
import type { MakeupStyleId } from '../../lib/makeup/styles'
import { smImg } from '../../lib/smImage'
import { trackEvent } from '../../lib/analytics'
import RegionToggle from '../RegionToggle'
import { Button } from '../ui'

export default function FinderReport({ r, isEn, photo, autoStart, onNeedPhoto }: { r: FinderResult; isEn: boolean; photo: string | null; autoStart: boolean; onNeedPhoto: () => void }) {
  const ids = matchLooks(r.occasion, r.season)
  const [run, setRun] = useState<FiveRun | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const runRef = useRef<FiveRun | null>(null)
  const busyRef = useRef(false)
  const commit = (v: FiveRun) => { runRef.current = v; setRun(v); return saveFive('report', v) }

  const make = async () => {
    const cur = runRef.current
    if (!cur || busyRef.current) return
    busyRef.current = true; setMsg(null)
    for (const id of cur.ids) {
      const item = runRef.current!.items[id]
      if (item?.image) continue
      const jobId = item?.jobId || newJobId('report')
      await commit({ ...runRef.current!, armedAt: undefined, items: { ...runRef.current!.items, [id]: { jobId } } })
      setBusy(id)
      const out = await generateMakeupLook({ photo: cur.selfie, styleId: id as MakeupStyleId, jobId, pay: 'credit' })
      if (out.ok) {
        const image = await toJpegDataUrl(out.image).catch(() => out.image)
        await commit({ ...runRef.current!, items: { ...runRef.current!.items, [id]: { jobId, image } } })
        trackEvent('finder_report_look', { look: id })
        continue
      }
      if (out.error === 'topup') await commit({ ...runRef.current!, items: { ...runRef.current!.items, [id]: undefined } })
      setMsg(out.error === 'login' ? (isEn ? 'Please log in again to continue.' : '다시 로그인하면 이어서 만들어요.')
        : out.error === 'topup' ? (isEn ? 'Not enough credits for the remaining looks.' : '남은 룩을 만들 크레딧이 모자라요.')
        : (isEn ? 'One look failed. Tap below to carry on; a failed look is not charged.' : '한 장을 만들지 못했어요. 아래 버튼을 누르면 이어서 만들어요. 실패한 장은 차감되지 않아요.'))
      break
    }
    setBusy(null); busyRef.current = false
  }

  useEffect(() => {
    let off = false
    void loadFive('report').then((saved) => {
      if (off) return
      // 저장된 작업이 지금 결과와 같을 때만 잇는다. 새로 진단했으면 새 작업(크레딧은 누를 때만 쓴다)
      if (saved && saved.ids.join() === ids.join()) { void commit(saved).then(() => { if (autoStart && !ids.every((id) => saved.items[id]?.image)) void make() }); return }
      if (photo) void commit({ selfie: photo, ids, items: {} })
    })
    return () => { off = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(), photo, autoStart])

  const left = ids.filter((id) => !run?.items[id]?.image).length
  const need = ids.filter((id) => !run?.items[id]?.jobId).length
  const how = LOOK_HOWTO[ids[0]]
  const steps = how.steps.map((s, i) => ({ s, n: i + 1 })).filter(({ s }) => ['eyes', 'cheeks', 'lips'].includes(s.area)).slice(0, 3)
  const shades = Object.values(SEASON_SHADES[r.season]).flatMap((v) => v.hex.slice(0, 2)).filter((h, i, a) => a.indexOf(h) === i).slice(0, 10)
  const names = Object.values(SEASON_SHADES[r.season]).slice(0, 5).map((v) => (isEn ? v.en : v.ko)).join(', ')
  const shape = FACE_SHAPE_TYPES[r.shape], season = PERSONAL_COLOR_TYPES[r.season]
  const h2 = 'text-[22px] font-bold leading-snug tracking-[-0.02em] text-ink md:text-[28px]'

  return (
    <div className="space-y-12">
      <section>
        <h2 className={h2}>{isEn ? 'Three looks on your face' : '내 얼굴로 보는 룩 3장'}</h2>
        <ul className="mt-4 grid grid-cols-3 gap-2 md:gap-4">
          {ids.map((id) => {
            const image = run?.items[id]?.image
            return (
              <li key={id}>
                <button type="button" disabled={!image} onClick={() => { if (image) void resultCardUrl({ kind: 'finder', afterSrc: image, styleName: lookLabel(id, isEn), styleDesc: `${isEn ? shape.enName : shape.koName} · ${isEn ? season.enName : season.koName}`, isEn }).then((v) => saveOneImage(dataUrlToFile(v, `kissinskin-report-${id}.jpg`))).then((ok) => setMsg(ok ? null : saveFailText(isEn))) }} className="relative block w-full overflow-hidden rounded-card bg-accent-soft text-left" aria-label={image ? (isEn ? `Save ${lookLabel(id, isEn)}` : `${lookLabel(id, isEn)} 저장`) : lookLabel(id, isEn)}>
                  <img {...(image ? { src: image } : smImg(LOOK_HERO[id].after))} alt="" className={`aspect-[3/4] w-full object-cover object-[50%_25%] ${image ? '' : 'opacity-40'}`} />
                  {busy === id && <span className="absolute inset-0 flex items-center justify-center"><span className="h-8 w-8 animate-spin rounded-full border-[3px] border-ink/20 border-t-ink" /></span>}
                  {image && <span className="material-symbols-outlined absolute right-2 top-2 rounded-full bg-white p-1.5 text-lg text-ink" aria-hidden="true">download</span>}
                </button>
                <p className="mt-2 text-sm font-bold leading-tight text-ink break-keep">{lookLabel(id, isEn)}</p>
              </li>
            )
          })}
        </ul>
        {msg && <p role="alert" className="mt-4 rounded-card bg-accent-soft p-3 text-sm font-semibold text-ink break-keep">{msg}</p>}
        {busy ? (
          <p className="mt-4 text-center text-[15px] font-semibold text-ink">{isEn ? 'Making your looks… about a minute each. Keep this page open.' : '만드는 중이에요. 한 장에 1분쯤 걸려요. 이 화면을 열어 두세요.'}</p>
        ) : left > 0 ? (
          <div className="mt-4 text-center">
            {run ? (
              <Button size="lg" onClick={() => void make()} className="w-full md:w-auto">{isEn ? `Make ${left} look${left > 1 ? 's' : ''}` : `룩 ${left}장 만들기`}</Button>
            ) : (
              <Button size="lg" onClick={onNeedPhoto} className="w-full md:w-auto">{isEn ? 'Add a selfie to make them' : '셀카 넣고 만들기'}</Button>
            )}
            <p className="mt-2 text-[13px] text-muted break-keep">{need > 0 ? (isEn ? `Uses ${need} of your credits. Your selfie is sent to our AI server to make them.` : `가진 크레딧 ${need}개를 써요. 만들 때 셀카를 AI 서버로 보내요.`) : (isEn ? 'No extra charge.' : '추가 차감은 없어요.')}</p>
          </div>
        ) : (
          <p className="mt-3 text-center text-[13px] text-muted">{isEn ? 'Tap a photo to save it. AI-generated images.' : '사진을 누르면 저장돼요. AI로 만든 이미지예요.'}</p>
        )}
      </section>

      <section>
        <h2 className={h2}>{isEn ? 'Where to put it' : '이 자리에 바르세요'}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink break-keep">{isEn ? `Blush for your ${shape.enName.toLowerCase()} face: ${shape.recommendedStyleEn?.blush ?? ''}` : `${shape.koName}의 볼 위치: ${shape.recommendedStyle.blush}`}</p>
        <div className="mt-4 grid gap-6 md:grid-cols-[300px_minmax(0,1fr)] md:gap-10">
          <img src={`/looks/charts/${ids[0]}.webp`} alt={isEn ? `${lookLabel(ids[0], isEn)} face chart (AI illustration)` : `${lookLabel(ids[0], isEn)} 페이스 차트 (AI 일러스트)`} width={1024} height={1536} loading="lazy" className="mx-auto w-full max-w-[260px] rounded-card border border-line md:max-w-none" />
          <div>
            <RegionToggle pageType="finder" className="mb-3" />
            <ShopDisclosure isEn={isEn} />
            <ol className="mt-4 space-y-6">
              {steps.map(({ s, n }) => (
                <li key={n}>
                  <p className="text-[13px] font-semibold text-accent-ink">{isEn ? AREA_LABEL[s.area].en : AREA_LABEL[s.area].ko}</p>
                  <h3 className="mt-0.5 text-lg font-bold leading-snug text-ink">{isEn ? s.titleEn : s.titleKo}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted break-keep">{isEn ? s.bodyEn : s.bodyKo}</p>
                  <div className="mt-2"><Swatches colors={s.swatches} /></div>
                  <ShopLinks step={s} look={ids[0]} n={n} isEn={isEn} pageType="finder" />
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section>
        <h2 className={h2}>{isEn ? 'Colors to pick, colors to skip' : '고를 색, 피할 색'}</h2>
        <ul className="mt-4 grid grid-cols-5 gap-2 md:grid-cols-10">
          {shades.map((h) => <li key={h} className="aspect-square rounded-xl border border-black/5" style={{ background: h }}><span className="sr-only">{h}</span></li>)}
        </ul>
        <p className="mt-3 text-[15px] leading-relaxed text-ink break-keep"><b>{isEn ? 'Pick: ' : '고를 색 '}</b>{names}</p>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted break-keep"><b>{isEn ? 'Skip: ' : '피할 색 '}</b>{((isEn ? season.avoidColorsEn : season.avoidColors) ?? season.avoidColors).join(', ')}</p>
      </section>
    </div>
  )
}
