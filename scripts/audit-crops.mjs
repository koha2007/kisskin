// 사진 잘림 점검 — 모든 페이지를 폰·태블릿·PC 폭으로 열어, 사진 속 얼굴이 칸 밖으로 잘리는 곳을 찾는다.
//   npm run build 뒤에:  node scripts/audit-crops.mjs [--filter=/looks/,=/] [--shard=1/2] [--out=파일.json]
//   filter: 쉼표로 여러 개, '=' 를 붙이면 그 주소만. 2코어에서 전체는 --shard=1/2, 2/2 로 나눠 약 8분.
// 1) 각 <img> 의 "실제로 보이는 원본 영역"을 계산하고 2) 원본에서 얼굴을 찾아(MediaPipe) 3) 둘을 비교한다.
// 로그인·업로드 뒤에만 나오는 화면은 여기서 안 보인다 → 그 화면은 따로 열어서 확인할 것.
import { chromium } from 'playwright'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d
const ROOT = path.resolve('dist/client')
const FILTER = arg('filter', ''), OUT = arg('out', ''), [SI, SN] = arg('shard', '1/1').split('/').map(Number)
const WORKERS = Number(arg('workers', '4'))
const VIEWS = [[390, 844], [820, 1180], [1280, 800], [1920, 1000]]
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.woff2': 'font/woff2' }

const server = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]))
  if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end() }
  if (f.endsWith('/')) f += 'index.html'
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r)
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const BASE = `http://127.0.0.1:${server.address().port}`

const routes = fs.readdirSync(ROOT, { recursive: true }).filter((f) => f.endsWith('index.html')).map((f) => '/' + f.slice(0, -10))
  .filter((r) => (FILTER ? FILTER.split(',').some((f) => (f[0] === '=' ? r === f.slice(1) : r.startsWith(f))) : !r.startsWith('/en/'))).sort().filter((_, i) => i % SN === SI - 1)

/** 페이지 안에서: 이미지마다 보이는 원본 영역(0~1) */
const measure = () => [...document.images].flatMap((im) => {
  const b = im.getBoundingClientRect(), cs = getComputedStyle(im)
  if (b.width < 24 || b.height < 24 || !im.naturalWidth || cs.visibility === 'hidden' || /blur/.test(cs.filter)) return []
  let L = b.left, T = b.top, R = b.right, B = b.bottom
  for (let p = im.parentElement; p && p !== document.body; p = p.parentElement) {
    const s = getComputedStyle(p); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
    const q = p.getBoundingClientRect()
    if (/hidden|clip/.test(s.overflowX)) { L = Math.max(L, q.left); R = Math.min(R, q.right) }
    if (/hidden|clip/.test(s.overflowY)) { T = Math.max(T, q.top); B = Math.min(B, q.bottom) }
  }
  if (R - L < 24 || B - T < 24) return []
  const nw = im.naturalWidth, nh = im.naturalHeight, fit = cs.objectFit
  let w = b.width, h = b.height
  if (fit === 'cover' || fit === 'contain') { const k = Math[fit === 'cover' ? 'max' : 'min'](b.width / nw, b.height / nh); w = nw * k; h = nh * k }
  const pos = cs.objectPosition.split(' ').map((v, i) => (v.endsWith('%') ? (parseFloat(v) / 100) * (i ? b.height - h : b.width - w) : parseFloat(v)))
  const x = b.left + pos[0], y = b.top + pos[1], c = (v) => Math.min(1, Math.max(0, v))
  return [{ src: im.currentSrc || im.src, box: `${Math.round(R - L)}x${Math.round(B - T)}`, vis: [c((L - x) / w), c((T - y) / h), c((R - x) / w), c((B - y) / h)].map((v) => +v.toFixed(3)), stretch: +((w / h) / (nw / nh)).toFixed(2) }]
})

const browser = await chromium.launch()
const uses = new Map(); const failed = []
const local = async (page) => page.route('**/*', (r) => ((r.request().url().startsWith(BASE) && r.request().resourceType() !== 'font') || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort()))
let next = 0
await Promise.all(Array.from({ length: WORKERS }, async () => {
  const page = await browser.newPage(); await local(page)
  while (next < routes.length) {
    const route = routes[next++]
    try {
      await page.setViewportSize({ width: VIEWS[0][0], height: VIEWS[0][1] })
      await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 20000 })
      for (const [width, height] of VIEWS) {
        await page.setViewportSize({ width, height })
        await page.evaluate(async () => {
          document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager' })
          const end = Date.now() + 3000 // 새 폭에서 다른 크기의 그림을 받는 시간
          do { await new Promise((r) => setTimeout(r, 60)) } while (Date.now() < end && [...document.images].some((i) => !i.complete && i.getBoundingClientRect().width > 24))
        })
        for (const m of await page.evaluate(measure)) {
          const src = m.src.replace(BASE, ''), key = `${src}|${m.vis.map((v) => v.toFixed(2))}|${m.stretch}`
          const u = uses.get(key) ?? { ...m, src, at: [] }
          u.at.push(`${route}@${width}`); uses.set(key, u)
        }
      }
    } catch (e) { failed.push(`${route} ${String(e.message).split('\n')[0]}`) }
  }
  await page.close()
}))

// 얼굴 찾기 — 원본마다 한 번
const srcs = [...new Set([...uses.values()].filter((u) => Math.min(u.vis[2] - u.vis[0], u.vis[3] - u.vis[1]) < 0.97).map((u) => u.src))].filter((s) => s.startsWith('/') && !s.endsWith('.svg'))
const faces = {}
const fp = await browser.newPage()
await fp.goto(BASE + '/robots.txt')
for (let i = 0; i < srcs.length; i += 40) {
  Object.assign(faces, await fp.evaluate(async (list) => {
    if (!window.det) {
      const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18'
      const m = await import(`${V}/vision_bundle.mjs`)
      window.det = await m.FaceLandmarker.createFromOptions(await m.FilesetResolver.forVisionTasks(`${V}/wasm`), { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task' }, runningMode: 'IMAGE', numFaces: 8 })
    }
    const out = {}
    for (const s of list) {
      try {
        const im = new Image(); im.src = s; await im.decode()
        out[s] = window.det.detect(im).faceLandmarks.map((l) => { const X = l.map((p) => p.x), Y = l.map((p) => p.y); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)].map((v) => +v.toFixed(3)) })
      } catch { out[s] = null }
    }
    return out
  }, srcs.slice(i, i + 40)))
}
await browser.close(); server.close()

const bad = []
for (const u of uses.values()) {
  if (u.src.includes('/charts/') && u.vis[2] - u.vis[0] < 0.75) continue // 눈·입술을 일부러 확대한 단계 그림
  const stretched = Math.abs(u.stretch - 1) > 0.04
  // 가장 큰 얼굴 크기의 절반이 안 되는 얼굴(배경 인물·표 속 작은 그림)은 뺀다
  const fs_ = faces[u.src] ?? [], big = Math.max(0, ...fs_.map((f) => f[3] - f[1]))
  let cut = 0
  for (const f of fs_) {
    if (f[3] - f[1] < big / 2) continue
    const w = Math.min(f[2], u.vis[2]) - Math.max(f[0], u.vis[0]), h = Math.min(f[3], u.vis[3]) - Math.max(f[1], u.vis[1])
    cut = Math.max(cut, 1 - (Math.max(0, w) * Math.max(0, h)) / ((f[2] - f[0]) * (f[3] - f[1])))
  }
  if (cut > 0.04 || stretched) bad.push({ cut: Math.round(cut * 100), stretch: stretched ? u.stretch : undefined, src: u.src, box: u.box, vis: u.vis, n: u.at.length, at: u.at.slice(0, 4) })
}
bad.sort((a, b) => b.cut - a.cut)
if (OUT) fs.writeFileSync(OUT, JSON.stringify(bad, null, 1))
console.log(`페이지 ${routes.length} · 이미지 사용 ${uses.size} · 얼굴 검사 ${srcs.length}(얼굴 있음 ${Object.values(faces).filter((f) => f?.length).length}, 못 연 것 ${Object.values(faces).filter((f) => f === null).length}) · 잘림/늘어남 ${bad.length} · 못 연 페이지 ${failed.length}`)
failed.forEach((f) => console.log('  ✗', f))
for (const b of bad.slice(0, 60)) console.log(`${b.cut}%${b.stretch ? ` 비율x${b.stretch}` : ''}  ${b.src}  ${b.box}  x${b.n}  ${b.at.join(' ')}`)
