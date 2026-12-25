// 결과 저장용 카드(1080×1350) — 기기 안에서 그린다. 룩 사진은 AI 생성 모델이라 카드에도 밝힌다.
const load = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('image')); im.src = src })

export async function buildResultCard(o: { img: string; title: string; look: string; tip: string; note: string }): Promise<File> {
  await document.fonts?.ready
  const im = await load(o.img)
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350
  const x = c.getContext('2d')!
  x.fillStyle = '#fdf2f8'; x.fillRect(0, 0, 1080, 1350)
  const s = Math.max(1080 / im.naturalWidth, 850 / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s
  x.save(); x.beginPath(); x.rect(0, 0, 1080, 850); x.clip(); x.drawImage(im, (1080 - w) / 2, (850 - h) * 0.22, w, h); x.restore()
  const family = getComputedStyle(document.body).fontFamily || 'sans-serif'
  const text = (t: string, y: number, size: number, weight: number, color: string, max: number) => {
    x.font = `${weight} ${size}px ${family}`; x.fillStyle = color; x.textBaseline = 'top'
    let line = '', yy = y, n = 0
    for (const word of t.split(' ')) {
      const next = line ? `${line} ${word}` : word
      if (x.measureText(next).width > 960 && line) { x.fillText(line, 60, yy); yy += size * 1.36; line = word; if (++n >= max) return yy } else line = next
    }
    x.fillText(line, 60, yy); return yy + size * 1.36
  }
  let y = text(o.title, 900, 44, 600, '#6e6670', 2)
  y = text(o.look, y + 4, 68, 800, '#18141a', 2)
  text(o.tip, y + 14, 36, 500, '#18141a', 3)
  text(`kissinskin.net · ${o.note}`, 1284, 28, 600, '#c4177c', 1)
  const blob = await new Promise<Blob>((r, j) => c.toBlob((b) => (b ? r(b) : j(new Error('blob'))), 'image/jpeg', 0.92))
  return new File([blob], 'kissinskin-my-makeup.jpg', { type: 'image/jpeg' })
}
