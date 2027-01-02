// 무료 스티커 사진 홍보 영상 13초(1080×1920·30fps·무음) — 과금 0, 로컬 렌더 (2027-01-02)
// 인물 = 사이트 예시와 같은 AI 모델(배경 지운 포즈 4장), 배경·스티커 = 실제 /sticker-photo/ 에 있는 것만 쓴다.
//   node scripts/gen-booth-promo.mjs [ko|en]  → _archive/originals/booth-promo/booth-<lang>.mp4 + cover
// 포즈 원본은 tmp-caricature-samples/cut/ (git 제외) — 지우면 다시 못 만든다.
// 음악은 앱에서 상업용 음원을 얹는다. 컷이 0.5초(120BPM)마다 바뀐다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'

const LANG = process.argv[2] === 'en' ? 'en' : 'ko', OUT = '_archive/originals/booth-promo', FPS = 30, DUR = 13
mkdirSync(OUT, { recursive: true })
const b64 = (p, m) => `data:${m};base64,` + readFileSync(p).toString('base64')
const webp = (p) => b64(p, 'image/webp')
const src = readFileSync('src/lib/photo-booth/stickers.ts', 'utf8')
const circle = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}Z`
const vec = Object.fromEntries(['heart', 'star', 'sparkle', 'ribbon', 'cherry', 'smile'].map((id) => {
  const body = src.match(new RegExp(`^  ${id}: \\{.*?paths: (\\[.*\\]) \\},?$`, 'm'))[1]
  return [id, new Function('circle', `return ${body}`)(circle)]
}))
const DATA = {
  lang: LANG, vec,
  pose: [1, 2, 3, 4].map((i) => webp(`tmp-caricature-samples/cut/sbob${i}.webp`)),
  bg: Object.fromEntries(['sky', 'curtain-red', 'plane', 'sakura', 'snow'].map((b) => [b, webp(`public/sticker-photo/bg/${b}.webp`)])),
  T: LANG === 'en'
    ? { hook: ['Free Korean', 'photo booth', 'at home'], s1: ['1. Strike', '4 poses'], s2: ['2. Swap the', 'background'], s3: ['3. Add', 'stickers'], end: ['Free.', 'No sign-up.'], note: 'Your photos stay on your device', ai: 'AI-generated model', url: 'kissinskin.net/en/sticker-photo' }
    : { hook: ['집에서 찍는', '공짜 네컷 사진'], s1: ['1. 포즈', '네 번 찍고'], s2: ['2. 배경', '바꾸고'], s3: ['3. 스티커로', '꾸미면 끝'], end: ['무료예요', '가입도 필요 없어요'], note: '사진은 내 기기에만 남아요', ai: 'AI로 만든 모델', url: 'kissinskin.net/sticker-photo' },
}

const html = `<style>@font-face{font-family:P;font-weight:800;src:url(${b64('scripts/assets/fonts/Pretendard-ExtraBold.otf', 'font/otf')})}@font-face{font-family:P;font-weight:500;src:url(${b64('scripts/assets/fonts/Pretendard-Medium.otf', 'font/otf')})}body{margin:0}</style><canvas id=c width=1080 height=1920></canvas>`
function setup(D) {
  const g = document.getElementById('c').getContext('2d'), W = 1080, H = 1920, PINK = '#ef4da0', INK = '#18141a'
  const load = (s) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = s })
  const cl = (x) => Math.max(0, Math.min(1, x)), out = (x) => 1 - (1 - cl(x)) ** 3
  const pop = (x) => { x = cl(x); return x === 0 ? 0 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2 }
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
  let pose, bg, outline
  const cover = (im, x, y, w, h) => { const k = Math.max(w / im.width, h / im.height); g.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) / 2, im.width * k, im.height * k) }
  const wall = (x, y, w, h) => { const l = g.createLinearGradient(x, y, x + w, y + h); l.addColorStop(0, '#dcd8d3'); l.addColorStop(1, '#c3beb8'); g.fillStyle = l; g.fillRect(x, y, w, h) }
  const text = (lines, y, size, a, color, edge) => {
    g.textAlign = 'center'; g.font = '800 ' + size + 'px P'; g.lineJoin = 'round'
    lines.forEach((t, i) => { const p = out((a - i * 0.07) / 0.22); g.globalAlpha = p; const yy = y + i * size * 1.14 + (1 - p) * 40
      if (edge) { g.strokeStyle = edge; g.lineWidth = size * 0.2; g.strokeText(t, 520, yy) } g.fillStyle = color; g.fillText(t, 520, yy) })
    g.globalAlpha = 1
  }
  const sticker = (id, x, y, size, deg, p) => {
    if (p <= 0) return
    g.save(); g.translate(x, y); g.rotate((deg * Math.PI) / 180); const k = (size / 100) * pop(p); g.scale(k, k); g.translate(-50, -50); g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 11
    for (const q of D.vec[id]) g.stroke(new Path2D(q.d)); for (const q of D.vec[id]) { g.fillStyle = q.fill; g.fill(new Path2D(q.d)) } g.restore()
  }
  // 네컷 종이: 왼쪽 위 (0,0), 784×1010
  const PW = 784, PH = 1010, CW = 354, CH = 440, BGS = ['sky', 'curtain-red', 'plane', 'sakura']
  const FR = [[7.5, '#ffd23f'], [8, '#a9d5f2'], [8.5, PINK]]
  const paper = (t) => {
    let col = '#ffffff'; for (const [at, c] of FR) if (t >= at) col = c
    g.shadowColor = 'rgba(24,20,26,.28)'; g.shadowBlur = 50; g.shadowOffsetY = 22; g.fillStyle = col; g.fillRect(0, 0, PW, PH); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0
    for (let i = 0; i < 4; i++) {
      const x = 30 + (i % 2) * (CW + 16), y = 30 + Math.floor(i / 2) * (CH + 16), shot = 2.5 + i * 0.5, sw = 5 + i * 0.5
      g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip()
      if (t < shot) { g.fillStyle = '#efe9ec'; g.fillRect(x, y, CW, CH); g.fillStyle = '#b9aeb5'; g.textAlign = 'center'; g.font = '800 130px P'; g.fillText(i + 1, x + CW / 2, y + CH / 2 + 46) }
      else {
        wall(x, y, CW, CH)
        const p = out((t - sw) / 0.3)
        if (p > 0) { g.save(); g.beginPath(); g.rect(x, y, CW * p, CH); g.clip(); cover(bg[BGS[i]], x, y, CW, CH); g.restore() }
        const k = 0.79 * (1 + 0.05 * (1 - out((t - shot) / 0.3))), im = p > 0 ? outline[i] : pose[i], pad = p > 0 ? 12 : 0
        g.drawImage(im, x + CW / 2 - (im.width * k) / 2, y + CH - (im.height - pad) * k, im.width * k, im.height * k)
        const f = 1 - cl((t - shot) / 0.22); if (f > 0) { g.fillStyle = 'rgba(255,255,255,' + f + ')'; g.fillRect(x, y, CW, CH) }
      }
      g.restore()
    }
    g.fillStyle = INK; g.font = '800 32px P'; g.textAlign = 'left'; g.fillText('kissinskin', 32, PH - 32); g.textAlign = 'right'; g.font = '500 26px P'; g.fillText('2027.01.02', PW - 32, PH - 32)
    const st = [['heart', 372, 70, 120, -14, 8], ['ribbon', 590, 530, 110, 10, 8.25], ['star', 60, 470, 110, -12, 8.5], ['cherry', 730, 320, 110, 12, 8.75], ['sparkle', 350, 560, 110, 0, 9], ['smile', 740, 880, 110, 14, 9.25]]
    for (const [id, x, y, s, d, at] of st) sticker(id, x, y, s, d, (t - at) / 0.25)
  }
  window.ready = Promise.all([Promise.all(D.pose.map(load)), Promise.all(Object.entries(D.bg).map(async ([k, v]) => [k, await load(v)])), document.fonts.load('800 40px P', '가A'), document.fonts.load('500 40px P', '가A')]).then(([p, b]) => {
    bg = Object.fromEntries(b); pose = p
    outline = p.map((im) => { // 흰 테두리(사이트의 "사람 테두리")
      const o = 12, c = document.createElement('canvas'); c.width = im.width + o * 2; c.height = im.height + o * 2; const q = c.getContext('2d')
      for (let a = 0; a < 24; a++) q.drawImage(im, o + Math.cos(a * Math.PI / 12) * 7, o + Math.sin(a * Math.PI / 12) * 7)
      q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = 'source-over'; q.drawImage(im, o, o); return c })
  })
  window.frame = (t) => {
    const T = D.T
    if (t < 2) { // 첫 1초에 결과부터: 반 박자마다 배경이 바뀐다
      const i = Math.floor(t / 0.5), u = (t % 0.5) / 0.5, z = 1.06 - 0.06 * out(u)
      g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2); cover(bg[['sakura', 'plane', 'curtain-red', 'snow'][i]], 0, 0, W, H)
      const im = outline[[3, 0, 2, 1][i]], k = 2.3; g.drawImage(im, 540 - (im.width * k) / 2, 1925 - (im.height - 12) * k, im.width * k, im.height * k); g.restore()
      if (t >= 0.5) { const f = 1 - cl(u / 0.3); g.fillStyle = 'rgba(255,255,255,' + 0.75 * f + ')'; g.fillRect(0, 0, W, H) }
      const s = T.hook.length > 2 ? 124 : 132; text(T.hook, 290, s, 1, '#fff', INK)
    } else {
      g.fillStyle = t < 9.75 ? '#fff0f6' : '#ffd23f'; g.fillRect(0, 0, W, H)
      const up = out((t - 2) / 0.35), e = out((t - 9.75) / 0.4)
      g.save(); g.translate(520, 1000 + (1 - up) * 900 - e * 10); g.rotate(((-2 * up + e * 5) * Math.PI) / 180); const k = 1 - 0.06 * e; g.scale(k, k); g.translate(-PW / 2, -PH / 2); paper(t); g.restore()
      if (t < 4.95) text(T.s1, 280, 112, t - 2.1, INK); else if (t < 7.45) text(T.s2, 280, 112, t - 4.95, INK); else if (t < 9.75) text(T.s3, 280, 112, t - 7.45, INK)
      else {
        text(T.end, 270, 112, t - 9.85, INK)
        const p = out((t - 10.6) / 0.3); g.globalAlpha = p; g.fillStyle = INK; rr(110, 1560, 820, 104, 52); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 42px P'; g.fillText(T.url, 520, 1627)
        g.fillStyle = INK; g.font = '500 36px P'; g.fillText(T.note, 520, 1722); g.globalAlpha = 1
      }
    }
    g.textAlign = 'left'; g.font = '500 26px P'; const w = g.measureText(T.ai).width; g.fillStyle = 'rgba(24,20,26,.72)'; rr(40, 130, w + 32, 46, 8); g.fill(); g.fillStyle = '#fff'; g.fillText(T.ai, 56, 162)
    return document.getElementById('c').toDataURL('image/jpeg', 0.93)
  }
}
const b = await chromium.launch(), N = FPS * DUR
const mk = async () => { const p = await b.newPage(); await p.setContent(html); await p.evaluate(setup, DATA); await p.evaluate(() => window.ready); return p }
const pages = await Promise.all([mk(), mk()])
const buf = (s) => Buffer.from(s.split(',')[1], 'base64')
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-vf', 'scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', `${OUT}/booth-${LANG}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })
for (let i = 0; i < N; i += 2) for (const s of await Promise.all(pages.map((p, k) => p.evaluate((t) => window.frame(t), (i + k) / FPS)))) if (!ff.stdin.write(buf(s))) await new Promise((r) => ff.stdin.once('drain', r))
ff.stdin.end(); await new Promise((r, j) => ff.on('close', (c) => (c ? j(new Error('ffmpeg ' + c)) : r())))
writeFileSync(`${OUT}/booth-${LANG}-cover.jpg`, buf(await pages[0].evaluate(() => window.frame(0.3))))
await b.close(); console.log('완성', `${OUT}/booth-${LANG}.mp4`)
