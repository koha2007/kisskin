// 사진 끌어다 놓기 공용 (2026-12-29)
// 화면 어디에 놓아도 받는다. 작은 네모를 맞춰 놓지 않아도 되고, 빗나갔을 때
// 브라우저가 사진 파일을 열어 버려 하던 작업이 사라지는 일도 막는다.
// 한 화면에 여러 개면(예: 시트가 열림) 가장 나중에 열린 것이 받는다.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

type Handler = (files: File[], target: Element | null) => void
const stack: object[] = []

const IMG_EXT = /\.(jpe?g|png|webp|gif|heic|heif|avif|bmp)$/i
const isImage = (f: File) => f.type.startsWith('image/') || (!f.type && IMG_EXT.test(f.name))
async function opens(f: File) {
  const url = URL.createObjectURL(f)
  try { const i = new Image(); i.src = url; await i.decode(); return true } catch { return false } finally { URL.revokeObjectURL(url) }
}

export function PhotoDrop({ onFiles, isEn, max = 1, disabled = false, label }: {
  onFiles: Handler; isEn: boolean; max?: number; disabled?: boolean; label?: string
}) {
  const [over, setOver] = useState(false)
  const [bad, setBad] = useState(false)
  const live = useRef({ onFiles, max, disabled })
  useEffect(() => { live.current = { onFiles, max, disabled } })

  useEffect(() => {
    const me = {}
    stack.push(me)
    let inside = false // 페이지 안의 그림을 끄는 중
    let timer = 0
    const mine = (e: DragEvent) => !inside && stack[stack.length - 1] === me && !!e.dataTransfer?.types.includes('Files')
    const hide = () => { window.clearTimeout(timer); setOver(false) }
    const onStart = () => { inside = true }
    const onEnd = () => { inside = false }
    const onOver = (e: DragEvent) => {
      if (!mine(e)) return
      e.preventDefault()
      e.dataTransfer!.dropEffect = live.current.disabled ? 'none' : 'copy'
      if (live.current.disabled) return
      setOver(true); setBad(false)
      window.clearTimeout(timer); timer = window.setTimeout(() => setOver(false), 1000) // Esc 로 취소한 경우
    }
    const onLeave = (e: DragEvent) => { if (!e.relatedTarget) hide() }
    const onDrop = async (e: DragEvent) => {
      if (!mine(e)) return
      e.preventDefault(); hide()
      if (live.current.disabled) return
      const target = e.target instanceof Element ? e.target : null
      const all = [...(e.dataTransfer?.files ?? [])].filter(isImage).slice(0, Math.max(1, live.current.max))
      const ok: File[] = []
      for (const f of all) if (await opens(f)) ok.push(f)
      if (!ok.length || ok.length < all.length) { setBad(true); window.setTimeout(() => setBad(false), 3500) }
      if (!ok.length || live.current.disabled) return
      // 올리는 칸이 화면 밖이면 거기로 데려간다(안내 줄이 늘 그 칸 옆에 있다)
      const hint = [...document.querySelectorAll('[data-drop-hint]')].filter((h) => h.getClientRects().length).pop()
      const slot = stack.length === 1 ? document.getElementById('my-photo') : null // '내 사진' 칸이 있으면 늘 거기로
      const goal = slot?.getClientRects().length ? slot : hint?.parentElement
      const at = goal?.getBoundingClientRect()
      const box = at && (at.top < 0 || at.bottom > window.innerHeight) ? goal : null
      live.current.onFiles(ok, target)
      box?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
    window.addEventListener('dragstart', onStart); window.addEventListener('dragend', onEnd)
    window.addEventListener('dragenter', onOver); window.addEventListener('dragover', onOver)
    window.addEventListener('dragleave', onLeave); window.addEventListener('drop', onDrop)
    return () => {
      stack.splice(stack.indexOf(me), 1); window.clearTimeout(timer)
      window.removeEventListener('dragstart', onStart); window.removeEventListener('dragend', onEnd)
      window.removeEventListener('dragenter', onOver); window.removeEventListener('dragover', onOver)
      window.removeEventListener('dragleave', onLeave); window.removeEventListener('drop', onDrop)
    }
  }, [])

  if (!over && !bad) return null
  return createPortal(
    <div role="status" className={`pointer-events-none fixed inset-0 z-[130] flex justify-center p-3 font-display ${over ? 'items-center bg-[#ef4da0]/15' : 'items-start pt-20'}`}>
      {over && <span className="absolute inset-3 rounded-3xl border-4 border-dashed border-[#ef4da0]" />}
      <span className="relative rounded-full bg-[#18141a] px-6 py-3.5 text-[16px] font-bold text-white shadow-xl break-keep">
        {over ? (label ?? (isEn ? 'Drop your photo here' : '여기에 사진을 놓으세요'))
          : isEn ? 'We couldn’t open that file. Try a JPG or PNG photo.' : '열 수 없는 파일이에요. JPG나 PNG 사진으로 넣어 주세요.'}
      </span>
    </div>, document.body)
}

/** 마우스를 쓰는 기기에서만 보이는 한 줄 안내 */
export function DropHint({ isEn, className = '', many = false }: { isEn: boolean; className?: string; many?: boolean }) {
  return (
    <p data-drop-hint="" className={`hidden text-center text-[13px] break-keep [@media(hover:hover)_and_(pointer:fine)]:block ${className}`}>
      {isEn ? (many ? 'Or drag and drop photos here' : 'Or drag and drop a photo here') : many ? '사진 여러 장을 끌어다 놓아도 돼요' : '사진을 끌어다 놓아도 돼요'}
    </p>
  )
}
