// 움직이는 미리보기 — GIF 와 같은 장면 함수(drawMotion)를 화면에 그린다. "동작 줄이기"를 켠 사람에게는 멈춘 그림.
import { useEffect, useRef, useState } from 'react'
import { loadImg } from '../../lib/photo-booth/image'
import { drawCaption, stickerFont } from '../../lib/photo-booth/slice'
import { drawMotion, GIF_DELAY, GIF_FRAMES } from '../../lib/photo-booth/motion'

/** 움직임이 준비되기 전에는 멈춘 그림을 그대로 보여 준다(첫 화면이 비지 않게) */
export function MotionStage({ src, index, alt, moving, dim, caption, isEn, mark }: { src: string; index: number; alt: string; moving: boolean; dim: boolean; caption: string | null; isEn: boolean; mark: boolean }) {
  const [ready, setReady] = useState(false)
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let off = false, timer = 0
    const g = ref.current?.getContext('2d')
    if (!moving || !g) return
    void loadImg(src).then((img) => {
      if (off) return
      let f = 0
      const paint = () => { g.clearRect(0, 0, g.canvas.width, g.canvas.height); drawMotion(g, img, index, f / GIF_FRAMES); f = (f + 1) % GIF_FRAMES }
      paint(); setReady(true)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) timer = window.setInterval(paint, GIF_DELAY)
    }).catch(() => { /* 그림을 못 읽으면 빈 칸 */ })
    return () => { off = true; window.clearInterval(timer) }
  }, [src, index, moving])
  // 글씨도 저장 파일과 같은 함수로 그린다(미리보기 = 저장본)
  const words = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let off = false
    void stickerFont().then(() => {
      const g = words.current?.getContext('2d')
      if (off || !g) return
      g.clearRect(0, 0, g.canvas.width, g.canvas.height)
      drawCaption(g, caption, index, isEn, mark)
    })
    return () => { off = true }
  }, [caption, index, isEn, mark])
  const live = moving && ready
  return (
    <>
      <img src={src} alt={alt} width={512} height={512} fetchPriority="high" className={`h-[86%] w-[86%] object-contain ${live ? 'opacity-0' : dim ? 'opacity-30' : ''}`} />
      <canvas ref={ref} width={640} height={640} aria-hidden="true" className={`absolute inset-0 m-auto h-full max-h-full w-auto max-w-full ${live ? (dim ? 'opacity-30' : '') : 'opacity-0'}`} />
      <canvas ref={words} width={640} height={640} aria-hidden="true" className={`absolute inset-0 m-auto h-full max-h-full w-auto max-w-full ${dim ? 'opacity-30' : ''}`} />
    </>
  )
}
