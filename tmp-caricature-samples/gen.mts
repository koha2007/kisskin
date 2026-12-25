// 캐리커처·스티커·메이크업 4컷 샘플 (gpt-image-2 edits). 사용: npx tsx gen.mts <id...>
import sharp from 'sharp'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const ROOT = resolve(import.meta.dirname, '..')
const ME = 'public/real/koha-front-natural-glow.webp'
const SRC_OF: Record<string, string> = {}
for (const f of ['.env', '.dev.vars']) { const p = resolve(ROOT, f); if (existsSync(p)) for (const l of readFileSync(p, 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2] } }
const KEY = process.env.OPENAI_API_KEY; if (!KEY) throw new Error('no key')

const LEVEL = {
  cute: 'EXAGGERATION: gentle and adorable. Large head on a small simplified body (about 1:2), softly rounded features, warm smile. Keep the features that identify this person clearly recognizable.',
  fun: 'EXAGGERATION: medium, like a skilled street caricature artist. Pick the TWO most distinctive features of this specific face and push them clearly; keep the rest close to reality. Big cheerful grin. Head and shoulders, oversized head, narrower shoulders.',
  wild: 'EXAGGERATION: extreme and hilarious, like a prize-winning caricature. Stretch the whole head shape boldly, hugely enlarge the nose, ears and laughing mouth, tiny shoulders and long neck. The distortion must be dramatic at first glance, yet a friend must instantly know who it is.',
} as const
const STYLE = {
  paint: 'STYLE: richly painted digital oil caricature, visible brush strokes, sculpted light and shadow, glossy highlights, plain soft coral-pink background.',
  line: 'STYLE: hand-drawn marker caricature, confident black brush-pen outlines of varying weight, flat bright marker colors with a little hatching, plain white paper background.',
} as const
const BASE = 'Draw an original caricature of the adult man in the reference photo. LIKENESS comes from his own traits: his hairstyle with a center part, eye shape, brows, nose, lips, jaw and real age. Exaggerate what is really there instead of replacing it with a generic handsome or generic cartoon face. The mood is affectionate and funny, never cruel. Fully illustrated, not a photograph. No text, no logo, no watermark, no signature.'
const P: Record<string, string> = {}
for (const [l, lt] of Object.entries(LEVEL)) for (const [s, st] of Object.entries(STYLE)) P[`${l}-${s}`] = `${BASE} ${lt} ${st}`
P['stickers'] = `${BASE} Make ONE sticker sheet: exactly 8 separate stickers in a grid of 2 columns and 4 rows, every one the SAME man as a cute big-head caricature bust, clearly recognizable in all 8. Expressions in order: big laugh, wink, surprised, making a finger heart, crying, angry pout, thumbs up, sleepy. Bold clean outlines, flat bright colors, thick white die-cut border around each sticker, clear gaps with no overlap, plain light lavender background.`
P['makeup4cut'] = 'Create a Korean photo-booth sheet from this photo: exactly 4 equal photos in a 2x2 grid with a clean soft-pink frame and thin gaps. Every photo shows the SAME adult man with identical face shape, features, age and hairstyle, photographed in bright booth light, wearing the same dark shirt. Do not beautify or slim the face. Only the makeup, the pose and the plain background color differ, and the makeup must be easy to see. Top left: fresh natural glow with coral lip, soft smile. Top right: K-pop stage look with smoky eyeliner and shimmer lids, chin resting on hand. Bottom left: berry smoky eyes with deep berry lip, serious look. Bottom right: festival look with silver glitter under the eyes and pink blush, playful wink with a V sign. No text, no logo.'

// 2차(12/25): 다른 인물 + 1차 지적 반영(확 과장 입술 상한 · 스티커 간격·나이 · 4컷 얼굴폭·표정)
const who = (t: string, p: string) => t.replace(/adult man/g, `adult ${p}`).replace(/SAME man/g, `SAME ${p}`).replace("his hairstyle with a center part", 'the hairstyle and hair texture').replace(/from his own/g, 'from their own')
const WOMAN = ' Keep her makeup visible and flattering in the drawing: defined liner, blush and a clear lip color.'
const V2 = (id: string, src: string, p: string) => { SRC_OF[id] = `tmp-caricature-samples/src/${src}.webp`; P[id] = p }
V2('v2-west-f-fun-paint', 'west-f', who(P['fun-paint'], 'woman') + WOMAN)
V2('v2-sea-f-fun-line', 'sea-f', who(P['fun-line'], 'woman') + WOMAN)
V2('v2-black-m-wild-paint', 'black-m', who(P['wild-paint'], 'man'))
V2('v2-west-f-wild-line', 'west-f', who(P['wild-line'], 'woman') + WOMAN + ' Spread the exaggeration over head shape, forehead, eyes, smile and chin. Lips stay natural in thickness; the comedy comes from a wide toothy grin.')
V2('v2-sea-f-stickers', 'sea-f', who(P['stickers'], 'woman') + WOMAN + ' Each sticker is small enough to leave a wide empty margin on all sides, at least one eighth of the sheet height between rows. Keep the real adult age, not a child.')
V2('v2-sea-f-makeup4cut', 'sea-f', who(P['makeup4cut'], 'woman').replace('wearing the same dark shirt', 'wearing the same top as in the reference') + ' Keep the exact face width of the reference. Make it feel like friends playing in a photo booth: head tilts, lively different expressions, a big open laugh in the top left, a cheeky pout in the bottom left.')

const ids = process.argv.slice(2)
await Promise.all(ids.map(async id => {
  const out = resolve(import.meta.dirname, `${id}.webp`)
  if (!P[id]) throw new Error('unknown ' + id)
  if (existsSync(out)) return console.log('skip', id)
  const fd = new FormData()
  fd.append('model', 'gpt-image-2'); fd.append('size', '1024x1536'); fd.append('quality', 'medium'); fd.append('n', '1')
  fd.append('image[]', new Blob([new Uint8Array(await sharp(resolve(ROOT, SRC_OF[id] || ME)).png().toBuffer())], { type: 'image/png' }), 'me.png')
  fd.append('prompt', P[id])
  const r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${KEY}` }, body: fd })
  const t = await r.text(); if (!r.ok) return console.log('FAIL', id, r.status, t.slice(0, 300))
  const j = JSON.parse(t)
  await sharp(Buffer.from(j.data[0].b64_json, 'base64')).webp({ quality: 88 }).toFile(out)
  console.log('ok', id, JSON.stringify(j.usage))
}))
