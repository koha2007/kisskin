// 연속 촬영 — 3초 세고 찍기를 정해진 장수만큼. 웹 브라우저 전용(앱은 기존 카메라 다리로 한 장씩 — StickerPhoto 에서 가른다).
import { useEffect, useRef, useState } from 'react'
import { Button } from '../ui'

interface Props { shots: number; aspect: number; poses: string[]; isEn: boolean; onDone: (photos: string[]) => void; onCancel: () => void; onFail: () => void }

export default function CameraShoot({ shots, aspect, poses, isEn, onDone, onCancel, onFail }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const taken = useRef<string[]>([])
  const [phase, setPhase] = useState<'wait' | 'ready' | 'run'>('wait')
  const [count, setCount] = useState(3)
  const [photos, setPhotos] = useState<string[]>([])
  const [flash, setFlash] = useState(false)

  useEffect(() => {
    let stream: MediaStream | null = null, off = false
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1440 } } }).then((s) => {
      if (off) { s.getTracks().forEach((t) => t.stop()); return }
      stream = s
      const v = video.current
      if (!v) return
      v.srcObject = s
      v.onloadedmetadata = () => { void v.play().then(() => setPhase('ready')).catch(() => setPhase('ready')) }
    }).catch(() => { if (!off) onFail() })
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { off = true; stream?.getTracks().forEach((t) => t.stop()); document.body.style.overflow = prev }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 화면이 열릴 때 한 번만
  }, [])

  const snap = () => {
    const v = video.current
    if (!v || !v.videoWidth) return null
    // 화면에 보이는 만큼만(가운데) 자르고 거울처럼 뒤집는다 — 본 그대로 찍힌다
    const va = v.videoWidth / v.videoHeight
    const sw = va > aspect ? v.videoHeight * aspect : v.videoWidth, sh = va > aspect ? v.videoHeight : v.videoWidth / aspect
    const k = Math.min(1, 1280 / Math.max(sw, sh)), c = document.createElement('canvas')
    c.width = Math.round(sw * k); c.height = Math.round(sh * k)
    const g = c.getContext('2d')!
    g.translate(c.width, 0); g.scale(-1, 1)
    g.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.92)
  }

  useEffect(() => {
    if (phase !== 'run') return
    const id = setTimeout(() => {
      if (count > 1) { setCount(count - 1); return }
      const p = snap()
      if (p) { taken.current = [...taken.current, p]; setPhotos(taken.current); setFlash(true); setTimeout(() => setFlash(false), 180) }
      if (taken.current.length >= shots) { setPhase('wait'); setTimeout(() => onDone(taken.current), 500); return }
      setCount(3); setPhase('ready'); setTimeout(() => setPhase('run'), 700)
    }, 1000)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, count])

  const no = Math.min(photos.length + 1, shots)
  return (
    <div role="dialog" aria-modal="true" aria-label={isEn ? 'Photo booth camera' : '스티커 사진 촬영'} className="fixed inset-0 z-[60] flex flex-col bg-ink text-white">
      <div className="flex h-14 shrink-0 items-center justify-between pl-5 pr-2">
        <p className="text-[16px] font-bold" aria-live="polite">{isEn ? `Photo ${no} of ${shots}` : `${shots}장 중 ${no}번째`}</p>
        <button type="button" onClick={onCancel} aria-label={isEn ? 'Close camera' : '닫기'} className="flex h-11 w-11 items-center justify-center"><span className="material-symbols-outlined" aria-hidden="true">close</span></button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div className="relative max-h-full w-full overflow-hidden bg-black" style={{ aspectRatio: String(aspect), maxWidth: `calc((100dvh - 260px) * ${aspect})` }}>
          <video ref={video} muted playsInline className="h-full w-full -scale-x-100 object-cover" />
          <p className="absolute inset-x-0 top-4 text-center"><span className="rounded-full bg-ink/85 px-4 py-2 text-[14px] font-bold">{isEn ? 'Step back so more background shows' : '한 걸음 뒤로 가면 배경이 더 보여요'}</span></p>
          {phase === 'run' && <span aria-hidden="true" className="absolute bottom-5 left-1/2 flex h-[88px] w-[88px] -translate-x-1/2 items-center justify-center rounded-full bg-primary text-[50px] font-extrabold text-ink">{count}</span>}
          {flash && <span aria-hidden="true" className="absolute inset-0 bg-white" />}
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <p className="text-center text-[19px] font-extrabold break-keep">{poses[(no - 1) % poses.length]}</p>
        <div className="mx-auto mt-3 grid max-w-[420px] gap-2" style={{ gridTemplateColumns: `repeat(${shots}, minmax(0, 1fr))` }}>
          {Array.from({ length: shots }, (_, i) => photos[i]
            ? <img key={i} src={photos[i]} alt="" className="h-12 w-full rounded-lg object-cover" />
            : <span key={i} className="h-12 rounded-lg bg-[#3a333d]" />)}
        </div>
        <div className="mx-auto mt-3 min-h-12 max-w-[420px]">
          {photos.length === 0 && phase !== 'run' && <Button size="lg" className="w-full" disabled={phase === 'wait'} onClick={() => setPhase('run')}>{phase === 'wait' ? (isEn ? 'Opening the camera…' : '카메라 여는 중…') : (isEn ? 'Start' : '찍기 시작')}</Button>}
        </div>
      </div>
    </div>
  )
}
