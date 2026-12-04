// 나에게 맞는 직업은? — 32종 직업 카드 샘플 (gpt-image-2 edits, 3차 닮음 규칙)
// 사용: npx tsx gen-jobs.mts <id,id,...|all>
import sharp from 'sharp'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const ROOT = '/workspaces/kisskin'
const OUT = resolve(ROOT, 'tmp-character-samples/jobs')
const SRC = resolve(ROOT, process.env.SRC || 'public/real/koha-front-natural-glow.webp')
const G = (process.env.GENDER || 'm') as 'm' | 'f'
const SUFFIX = process.env.SUFFIX || ''
// 12/4 2차: 실사처럼 나온 10장 → 확실한 그림체 + 표정·포즈 변주
const OVERRIDE: Record<string, [scene: string, pose: string]> = {
  'startup-ceo': ['1960s pop-art comic print with bold Ben-Day halftone dots and thick black outlines, rocket launching behind, tailored blazer', 'confident half-smile, arms crossed, slight three-quarter turn'],
  'lawyer': ['Korean webtoon legal-drama panel, clean line art and cel shading, courtroom with speed lines, dark suit, slamming a case file on the desk', 'determined look, leaning forward, pointing'],
  'chef': ['anime-style cel-shaded cooking illustration, sparkles and steam swirling from a glowing dish, white chef jacket', 'big proud grin, presenting the dish toward the viewer'],
  'surgeon': ['clean flat vector editorial illustration with a limited teal and coral palette, simple geometric operating room, scrubs and cap', 'calm focused gaze, snapping on a glove'],
  'makeup-artist': ['fashion magazine beauty illustration in loose watercolor and gouache, brush strokes and color swatches splashed around, black apron', 'playful smile, holding a brush up near the cheek, head slightly tilted'],
  'travel-creator': ['two-color risograph-print travel poster with visible grain, colorful street market shapes, backpack, small camera', 'laughing, walking pose, looking back over the shoulder'],
  'racer': ['retro 1970s motorsport screen-print poster with flat bold colors and speed stripes, racing suit, helmet under arm', 'cool smirk, leaning on a car'],
  'kpop-performer': ['semi-realistic painterly K-pop photocard illustration (NOT anime, NOT chibi, adult face true to real age), sparkles, stage lights and confetti; stage outfit = embellished long-sleeve jacket over a full-length top that fully covers the stomach and waist, high-waisted trousers, mic in hand', 'confident smile, one hand pointing toward the viewer'],
  'firefighter': ['graphic-novel ink illustration with heavy black shadows and a single orange spot color, embers, turnout gear and helmet', 'brave determined look, carrying a hose over the shoulder'],
  'photographer': ['1970s vintage paperback-cover gouache illustration, desert road at golden hour, film camera, field jacket', 'squinting into the sun with a small smile, raising the camera'],
}
for (const f of ['.env', '.env.local', '.dev.vars']) { const p = resolve(ROOT, f); if (existsSync(p)) for (const l of readFileSync(p, 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2] } }
const KEY = process.env.OPENAI_API_KEY!; if (!KEY) throw new Error('no key')

type Job = [id: string, title: string, scene: string, look: string]
export const JOBS: Job[] = [
  // 분석가 NT
  ['white-hacker', 'WHITE HACKER', 'stylized 3D animated-film character render, rainy neon cyberpunk Seoul alley at night, holographic code panels, black techwear jacket with neon trim', 'subtle graphic eyeliner flick, matte skin'],
  ['astronaut', 'ASTRONAUT', 'cinematic sci-fi movie poster, white spacesuit with helmet held under arm, Earth glowing behind, starfield', 'clean dewy skin, natural brows'],
  ['inventor', 'RENAISSANCE INVENTOR', 'Renaissance oil painting with visible brushstrokes and craquelure, workshop with brass gears, flying-machine sketches and parchment, velvet doublet', 'soft pearly glow on cheekbones'],
  ['architect', 'ARCHITECT', 'elegant ink-and-watercolor illustration over blueprint paper, holding a rolled drawing, modern glass building model, drafting tools', 'matte skin, defined brows'],
  ['startup-ceo', 'STARTUP FOUNDER', 'glossy business magazine cover photo, minimal studio, sharp tailored blazer, confident pose, clean editorial lighting', 'polished matte skin, groomed brows'],
  ['detective', 'DETECTIVE', 'Korean webtoon noir panel, rainy city night, trench coat, magnifying glass, dramatic shadows and halftone', 'smoky soft shadow around eyes'],
  ['archmage', 'ARCHMAGE', 'fantasy RPG character card illustration, flowing star-embroidered robe, glowing spellbook and floating runes, ancient library', 'silver shimmer on eyelids, cool tone'],
  ['robotics', 'ROBOTICS ENGINEER', 'bright stylized 3D render, futuristic lab, friendly humanoid robot beside, safety goggles on head, work jacket', 'fresh skin, natural lip'],
  // 외교관 NF
  ['novelist', 'NOVELIST', 'soft watercolor storybook illustration, cozy attic study with typewriter, stacks of books, warm lamp light, knit cardigan', 'rosy flushed cheeks, tinted lip'],
  ['tarot-master', 'TAROT MASTER', 'Art Nouveau tarot card with ornate gold border, sunflowers and radiant sun, flowing robe, holding a tarot card', 'gold highlighter, warm bronze eyes'],
  ['counselor', 'COUNSELOR', 'warm gouache picture-book illustration, sunlit room with plants and two armchairs, soft sweater, gentle listening pose', 'soft peach cheeks, natural lip'],
  ['court-painter', 'ROYAL COURT PAINTER', 'Joseon dynasty court portrait painting on silk, muted mineral pigments, traditional painter attire and hat, brush and ink stone, folding screen', 'clear even skin, subtle rouge'],
  ['musical-actor', 'MUSICAL ACTOR', 'theatrical Broadway-style stage poster, spotlight, red velvet curtain, sparkling costume, mid-song pose', 'stage makeup: defined eyes, satin red-brown lip'],
  ['elf-healer', 'ELF HEALER', 'luminous fantasy watercolor, enchanted forest, pointed elf ears, leaf-woven cloak, healing light in hands', 'dewy glow, pale green shimmer'],
  ['photographer', 'DOCUMENTARY PHOTOGRAPHER', 'grainy 35mm film photograph aesthetic, desert road at golden hour, vintage film camera, field jacket', 'sun-kissed bronzed cheeks'],
  ['makeup-artist', 'MAKEUP ARTIST', 'high-fashion beauty editorial photo, backstage vanity with bulb mirror, brushes and palettes, black apron', 'flawless skin, sculpted cheekbones'],
  // 관리자 SJ
  ['pilot', 'PILOT', 'vintage mid-century airline travel poster illustration, cockpit window and clouds, captain uniform with cap and wings badge', 'clean matte skin, neat brows'],
  ['surgeon', 'SURGEON', 'medical TV drama key-art poster, operating room lights, teal scrubs and surgical cap, mask pulled down', 'fresh minimal skin'],
  ['lawyer', 'LAWYER', 'legal TV drama key-art poster, courtroom with wooden benches, dark suit, holding case files, dramatic side light', 'matte skin, defined brows, nude lip'],
  ['chef', 'CHEF', 'gourmet food magazine cover, professional kitchen with flames, white chef jacket, plating a dish', 'healthy flushed glow'],
  ['book-restorer', 'ANTIQUE BOOK RESTORER', 'detailed engraving-style book illustration with sepia tones, old library, restoring a gilded manuscript, round glasses, apron', 'soft matte skin, muted rose lip'],
  ['joseon-guard', 'JOSEON ROYAL GUARD', 'Korean historical drama poster painting, palace gate at dawn, traditional military uniform and hat, sword', 'bold brows, even skin'],
  ['teacher', 'TEACHER', 'warm bright children-book illustration, classroom with chalkboard full of doodles, cardigan, holding chalk, smiling', 'peachy cheeks, tinted lip'],
  ['hotel-manager', 'GRAND HOTEL MANAGER', 'Art Deco retro poster, grand hotel lobby with brass and marble, elegant uniform with name pin', 'satin skin, classic red-brown lip'],
  // 탐험가 SP
  ['kpop-performer', 'K-POP PERFORMER', 'concert stage photo-card style, dazzling stage lights and confetti, stylish stage outfit, holding a mic', 'glitter on eyelids, glossy lip'],
  ['surfer', 'PRO SURFER', 'vibrant action sports poster, giant turquoise wave, wetsuit, holding a surfboard, sun flare', 'sun-kissed skin, freckles hint'],
  ['racer', 'RACING DRIVER', 'motorsport poster, race track and blurred speed lines, racing suit, helmet under arm', 'matte skin, bold brows'],
  ['barista', 'BARISTA', 'cozy flat illustration, sunlit cafe with espresso machine and latte art, linen apron', 'soft blush, natural lip'],
  ['travel-creator', 'TRAVEL CREATOR', 'bright vlog thumbnail aesthetic photo, colorful foreign street market, backpack, holding a small camera', 'fresh glowy skin'],
  ['pirate-captain', 'PIRATE CAPTAIN', 'classic adventure novel illustration in oil, ship deck in a storm, captain coat and tricorn hat, spyglass', 'smudged kohl liner, bronzed skin'],
  ['firefighter', 'FIREFIGHTER', 'heroic cinematic poster, warm ember glow and smoke, turnout gear with reflective stripes, helmet', 'natural skin with soot smudge'],
  ['fashion-designer', 'FASHION DESIGNER', 'chic fashion illustration with marker sketch strokes, atelier with mannequins and fabric swatches, measuring tape around neck', 'sharp liner, nude matte lip'],
]

const RULES = () => `Transform the person in the reference photo into a collectible job card. LIKENESS IS THE TOP PRIORITY: keep the person's real age, exact eye size and shape, jaw width, nose width, lip shape, face proportions and hairstyle. Do NOT beautify, do NOT de-age, do NOT slim or reshape the face, do NOT enlarge the eyes. Stylize the rendering, not the anatomy — a friend must instantly recognize them. Gender: ${G === 'f' ? 'female' : 'male'}. ${process.env.HEIGHT ? `FULL-BODY card: show the whole person head to shoes, standing or in a natural full-body action pose. Height ${process.env.HEIGHT} cm — render realistic adult proportions that match this height (no chibi, no elongated fashion-model legs). The face must still be large and clear enough to recognize: place the figure so the head sits in the upper third.${process.env.INSET ? ' PLUS a large round close-up portrait medallion of the SAME face in the top corner (about one third of the card width), sharply detailed, showing the character makeup clearly — this close-up is where likeness matters most.' : ''}` : 'Average height with natural body proportions, waist-up framing.'} Do NOT copy the clothing from the reference photo — dress them fully in the job outfit. Modest outfit: no bare midriff, no deep neckline. ${G === 'f' ? 'Use women\'s versions of any traditional or historical attire and headwear (e.g. Joseon women wear a jeogori-chima, never a men\'s gat hat; NO hat at all — hair in a low braided bun with a binyeo hairpin).' : ''}`
const prompt = (j: Job) => { const o = OVERRIDE[j[0]]; return `${RULES()} Job: ${j[1]}. Art style and scene: ${o ? o[0] : j[2]}. ${o ? `Expression and pose: ${o[1]} (expression changes only, facial anatomy stays identical). The ENTIRE image including the face must be fully illustrated in this art style — NOT a photograph, NOT photorealistic.` : ''} ${G === 'f' ? `MAKEUP IS A KEY FEATURE of this card and must be clearly readable even at thumbnail size, rendered in the art style: ${j[3]}, PLUS defined eyeliner and eyeshadow, visible blush on the cheeks, and a clearly colored lip that suits the job mood. Do not change face anatomy to show makeup.` : `Character makeup look, applied subtly: ${j[3]}.`} Vertical trading-card layout with a decorative frame; at the bottom a title plate with exactly the text "${j[1]}" spelled correctly in clean capital letters. No other text, no logos, no watermarks.` }

async function gen(j: Job) {
  const out = resolve(OUT, `${j[0]}${SUFFIX}.webp`)
  if (existsSync(out)) { console.log('skip', j[0]); return }
  const fd = new FormData()
  fd.append('model', 'gpt-image-2'); fd.append('size', '1024x1536'); fd.append('quality', 'medium'); fd.append('n', '1')
  fd.append('image[]', new Blob([await sharp(SRC).png().toBuffer()], { type: 'image/png' }), 'me.png')
  fd.append('prompt', prompt(j))
  const res = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${KEY}` }, body: fd })
  const t = await res.text()
  if (!res.ok) { console.log('FAIL', j[0], res.status, t.slice(0, 200)); return }
  await sharp(Buffer.from(JSON.parse(t).data[0].b64_json, 'base64')).webp({ quality: 88 }).toFile(out)
  console.log('ok', j[0])
}
const arg = process.argv[2] || ''
const list = arg === 'all' ? JOBS : JOBS.filter(j => arg.split(',').includes(j[0]))
const CONC = 4
for (let i = 0; i < list.length; i += CONC) await Promise.all(list.slice(i, i + CONC).map(gen))
console.log('done', list.length)
