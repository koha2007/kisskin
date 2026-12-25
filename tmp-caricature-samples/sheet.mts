import sharp from 'sharp'
const D = import.meta.dirname, w = 420, h = 630
const mk = async (ids: string[], cols: number, name: string) => sharp({ create: { width: cols * (w + 10), height: Math.ceil(ids.length / cols) * (h + 10), channels: 3, background: '#fff' } })
  .composite(await Promise.all(ids.map(async (id, i) => ({ input: await sharp(`${D}/${id}.webp`).resize(w, h).toBuffer(), left: (i % cols) * (w + 10), top: Math.floor(i / cols) * (h + 10) })))).jpeg({ quality: 88 }).toFile(`${D}/${name}.jpg`)
await mk(['cute-paint', 'fun-paint', 'wild-paint', 'cute-line', 'fun-line', 'wild-line'], 3, 'sheet-caricature')
