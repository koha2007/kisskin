// "나에게 맞는 직업은?" 직업 카드 (2026-12-04)
// 셀카 + 성별 + MBTI → 직업 32종 중 TOP 3 (판정은 아래 표, AI 비용 0) → 내 얼굴 직업 카드(gpt-image-2 edits).
// 12/4 운영자 결정: 상반신(허리 위)만 · 키 입력 없음 · 미화·젊게 금지(닮음 우선) · 무료=결과+맛보기 1장, 고화질=크레딧 1개/장.
// 프롬프트 규칙은 wip/job-cards 브랜치 tmp-character-samples/gen-jobs.mts 시험(누적 ≈$4.6)에서 확정한 것.
import type { MakeupStyleId } from '../makeup/styles'

export type JobGender = 'f' | 'm' | 'n'
export type Temperament = 'NT' | 'NF' | 'SJ' | 'SP'
export type Letter = 'E' | 'I' | 'S' | 'N' | 'T' | 'F' | 'J' | 'P'

export interface Job {
  id: string
  title: string // 카드 아래 영문 제목(AI가 그대로 그림)
  ko: string
  en: string
  group: Temperament
  descKo: string
  descEn: string
  makeupKo: string
  makeupEn: string
  /** 실제 AI 메이크업 페이지에서 해볼 가장 가까운 룩 */
  look: MakeupStyleId
  /** 카드 능력치 2개 — 사용자 MBTI 에 글자가 있으면 S, 없으면 A */
  traits: [ko: string, en: string, letter: Letter][]
  scene: string
  pose?: string
  /** 카드 속 메이크업(프롬프트) */
  face: string
}

export const JOBS: Job[] = [
  // ── 분석가 NT
  { id: 'white-hacker', title: 'WHITE HACKER', ko: '화이트 해커', en: 'White Hacker', group: 'NT', descKo: '남들이 못 보는 빈틈을 먼저 찾아내는 머리.', descEn: 'You spot the gaps nobody else sees.', makeupKo: '그래픽 아이라인 + 매트 피부', makeupEn: 'Graphic liner + matte skin', look: 'metallic-eye', traits: [['분석력', 'Logic', 'T'], ['몰입', 'Focus', 'I']], scene: 'stylized 3D animated-film character render, rainy neon cyberpunk Seoul alley at night, holographic code panels, black techwear jacket with neon trim', face: 'subtle graphic eyeliner flick, matte skin' },
  { id: 'astronaut', title: 'ASTRONAUT', ko: '우주비행사', en: 'Astronaut', group: 'NT', descKo: '큰 그림을 그리고 끝까지 밀고 가는 탐험가.', descEn: 'A big-picture explorer who sees it through.', makeupKo: '촉촉한 맨 피부 + 자연 눈썹', makeupEn: 'Dewy bare skin + natural brows', look: 'natural-glow', traits: [['도전', 'Courage', 'N'], ['침착', 'Calm', 'T']], scene: 'cinematic sci-fi movie poster, white spacesuit with helmet held under arm, Earth glowing behind, starfield', face: 'clean dewy skin, natural brows' },
  { id: 'inventor', title: 'RENAISSANCE INVENTOR', ko: '르네상스 발명가', en: 'Renaissance Inventor', group: 'NT', descKo: '“왜?”를 멈추지 않는 호기심이 무기.', descEn: 'Endless “why?” is your superpower.', makeupKo: '광대 펄 광 + 은은한 피부', makeupEn: 'Pearly cheek glow', look: 'cloud-skin', traits: [['호기심', 'Curiosity', 'N'], ['손재주', 'Craft', 'P']], scene: 'Renaissance oil painting with visible brushstrokes and craquelure, workshop with brass gears, flying-machine sketches and parchment, velvet doublet', face: 'soft pearly glow on cheekbones' },
  { id: 'architect', title: 'ARCHITECT', ko: '건축가', en: 'Architect', group: 'NT', descKo: '머릿속 구조를 현실로 세우는 설계자.', descEn: 'You turn structures in your head into reality.', makeupKo: '매트 피부 + 또렷한 눈썹', makeupEn: 'Matte skin + defined brows', look: 'natural-glow', traits: [['설계', 'Planning', 'J'], ['감각', 'Taste', 'N']], scene: 'elegant ink-and-watercolor illustration over blueprint paper, holding a rolled drawing, modern glass building model, drafting tools', face: 'matte skin, defined brows' },
  { id: 'startup-ceo', title: 'STARTUP FOUNDER', ko: '스타트업 창업가', en: 'Startup Founder', group: 'NT', descKo: '아이디어를 회사로 만드는 추진력.', descEn: 'The drive to turn an idea into a company.', makeupKo: '세미 매트 피부 + 단정한 립', makeupEn: 'Polished matte skin', look: 'bold-lip', traits: [['추진력', 'Drive', 'E'], ['결단', 'Decisive', 'J']], scene: '1960s pop-art comic print with bold Ben-Day halftone dots and thick black outlines, rocket launching behind, tailored blazer', pose: 'confident half-smile, arms crossed, slight three-quarter turn', face: 'polished matte skin, groomed brows' },
  { id: 'detective', title: 'DETECTIVE', ko: '탐정', en: 'Detective', group: 'NT', descKo: '작은 단서도 놓치지 않는 관찰력. 혼자 파고들 때 가장 빛나요.', descEn: 'No clue escapes you — you shine when you dig in alone.', makeupKo: '스모키 섀도 + 버건디 립', makeupEn: 'Smoky shadow + burgundy lip', look: 'grunge', traits: [['관찰력', 'Insight', 'N'], ['집중력', 'Focus', 'I']], scene: 'Korean webtoon noir panel, rainy city night, trench coat, magnifying glass, dramatic shadows and halftone', face: 'smoky soft shadow around eyes, burgundy lip' },
  { id: 'archmage', title: 'ARCHMAGE', ko: '대마법사', en: 'Archmage', group: 'NT', descKo: '지식을 힘으로 바꾸는 깊은 탐구자.', descEn: 'A deep thinker who turns knowledge into power.', makeupKo: '실버 펄 아이 + 쿨톤 피부', makeupEn: 'Silver shimmer eyes, cool tone', look: 'winter-frost', traits: [['지혜', 'Wisdom', 'N'], ['몰입', 'Focus', 'I']], scene: 'fantasy RPG character card illustration, flowing star-embroidered robe, glowing spellbook and floating runes, ancient library', face: 'silver shimmer on eyelids, cool tone' },
  { id: 'robotics', title: 'ROBOTICS ENGINEER', ko: '로봇 공학자', en: 'Robotics Engineer', group: 'NT', descKo: '머리와 손으로 미래를 만드는 사람.', descEn: 'You build the future with head and hands.', makeupKo: '산뜻한 피부 + 내추럴 립', makeupEn: 'Fresh skin + natural lip', look: 'summer-glow', traits: [['논리', 'Logic', 'T'], ['실행', 'Make', 'P']], scene: 'bright stylized 3D render, futuristic lab, friendly humanoid robot beside, safety goggles on head, work jacket', face: 'fresh skin, natural lip' },
  // ── 외교관 NF
  { id: 'novelist', title: 'NOVELIST', ko: '소설가', en: 'Novelist', group: 'NF', descKo: '감정을 문장으로 옮기는 섬세함.', descEn: 'You put feelings into words.', makeupKo: '홍조 볼 + 틴트 립', makeupEn: 'Flushed cheeks + tinted lip', look: 'spring-blush', traits: [['상상력', 'Imagination', 'N'], ['감성', 'Feeling', 'F']], scene: 'soft watercolor storybook illustration, cozy attic study with typewriter, stacks of books, warm lamp light, knit cardigan', face: 'rosy flushed cheeks, tinted lip' },
  { id: 'tarot-master', title: 'TAROT MASTER', ko: '타로 마스터', en: 'Tarot Master', group: 'NF', descKo: '사람의 마음을 먼저 읽는 직감.', descEn: 'Your intuition reads people first.', makeupKo: '골드 하이라이트 + 브론즈 눈', makeupEn: 'Gold highlight + bronze eyes', look: 'metallic-eye', traits: [['직감', 'Intuition', 'N'], ['공감', 'Empathy', 'F']], scene: 'Art Nouveau tarot card with ornate gold border, sunflowers and radiant sun, flowing robe, holding a tarot card', face: 'gold highlighter, warm bronze eyes' },
  { id: 'counselor', title: 'COUNSELOR', ko: '상담가', en: 'Counselor', group: 'NF', descKo: '곁에 있으면 마음이 편해지는 사람.', descEn: 'People feel safe around you.', makeupKo: '피치 블러셔 + 내추럴 립', makeupEn: 'Peach blush + natural lip', look: 'blush-draping', traits: [['공감', 'Empathy', 'F'], ['경청', 'Listening', 'I']], scene: 'warm gouache picture-book illustration, sunlit room with plants and two armchairs, soft sweater, gentle listening pose', face: 'soft peach cheeks, natural lip' },
  { id: 'court-painter', title: 'ROYAL COURT PAINTER', ko: '궁중 화원', en: 'Royal Court Painter', group: 'NF', descKo: '조용히 아름다움을 기록하는 장인.', descEn: 'A quiet master who records beauty.', makeupKo: '맑은 피부 + 은은한 연지', makeupEn: 'Clear skin + soft rouge', look: 'cloud-skin', traits: [['미감', 'Aesthetics', 'F'], ['인내', 'Patience', 'I']], scene: 'Joseon dynasty court portrait painting on silk, muted mineral pigments, traditional painter attire, brush and ink stone, folding screen', face: 'clear even skin, subtle rouge' },
  { id: 'musical-actor', title: 'MUSICAL ACTOR', ko: '뮤지컬 배우', en: 'Musical Actor', group: 'NF', descKo: '무대 위에서 마음을 움직이는 표현력.', descEn: 'You move hearts on stage.', makeupKo: '또렷한 눈매 + 새틴 레드브라운 립', makeupEn: 'Defined eyes + satin red-brown lip', look: 'bold-lip', traits: [['표현력', 'Expression', 'E'], ['감성', 'Feeling', 'F']], scene: 'theatrical Broadway-style stage poster, spotlight, red velvet curtain, sparkling costume, mid-song pose', face: 'stage makeup: defined eyes, satin red-brown lip' },
  { id: 'elf-healer', title: 'ELF HEALER', ko: '엘프 치유사', en: 'Elf Healer', group: 'NF', descKo: '다친 마음을 알아보고 돌보는 사람.', descEn: 'You notice and heal hurt hearts.', makeupKo: '촉촉한 광 + 연두 펄', makeupEn: 'Dewy glow + pale green shimmer', look: 'summer-glow', traits: [['치유', 'Healing', 'F'], ['직감', 'Intuition', 'N']], scene: 'luminous fantasy watercolor, enchanted forest, pointed elf ears, leaf-woven cloak, healing light in hands', face: 'dewy glow, pale green shimmer' },
  { id: 'photographer', title: 'DOCUMENTARY PHOTOGRAPHER', ko: '다큐 사진가', en: 'Documentary Photographer', group: 'NF', descKo: '순간 속 이야기를 붙잡는 눈.', descEn: 'You catch the story inside a moment.', makeupKo: '햇볕에 그을린 브론즈 볼', makeupEn: 'Sun-kissed bronze cheeks', look: 'summer-glow', traits: [['관찰력', 'Insight', 'N'], ['자유', 'Freedom', 'P']], scene: '1970s vintage paperback-cover gouache illustration, desert road at golden hour, film camera, field jacket', pose: 'squinting into the sun with a small smile, raising the camera', face: 'sun-kissed bronzed cheeks' },
  { id: 'makeup-artist', title: 'MAKEUP ARTIST', ko: '메이크업 아티스트', en: 'Makeup Artist', group: 'NF', descKo: '얼굴마다 다른 아름다움을 찾아내는 손.', descEn: 'You find each face’s own beauty.', makeupKo: '매끈한 피부 + 조각 광대', makeupEn: 'Flawless skin + sculpted cheeks', look: 'maximalist-eye', traits: [['미감', 'Aesthetics', 'F'], ['손재주', 'Craft', 'S']], scene: 'fashion magazine beauty illustration in loose watercolor and gouache, brush strokes and color swatches splashed around, black apron', pose: 'playful smile, holding a brush up near the cheek, head slightly tilted', face: 'flawless skin, sculpted cheekbones' },
  // ── 관리자 SJ
  { id: 'pilot', title: 'PILOT', ko: '파일럿', en: 'Pilot', group: 'SJ', descKo: '모두를 안전하게 데려가는 책임감.', descEn: 'Everyone arrives safely with you.', makeupKo: '매트 피부 + 단정한 눈썹', makeupEn: 'Matte skin + neat brows', look: 'natural-glow', traits: [['책임감', 'Duty', 'J'], ['침착', 'Calm', 'S']], scene: 'vintage mid-century airline travel poster illustration, cockpit window and clouds, captain uniform with cap and wings badge', face: 'clean matte skin, neat brows' },
  { id: 'surgeon', title: 'SURGEON', ko: '외과의사', en: 'Surgeon', group: 'SJ', descKo: '실수 없이 해내는 정확함.', descEn: 'Precise, steady, no mistakes.', makeupKo: '깨끗한 미니멀 피부', makeupEn: 'Fresh minimal skin', look: 'cloud-skin', traits: [['정확성', 'Precision', 'S'], ['결단', 'Decisive', 'T']], scene: 'clean flat vector editorial illustration with a limited teal and coral palette, simple geometric operating room, scrubs and cap', pose: 'calm focused gaze, snapping on a glove', face: 'fresh minimal skin' },
  { id: 'lawyer', title: 'LAWYER', ko: '변호사', en: 'Lawyer', group: 'SJ', descKo: '말과 논리로 사람을 지키는 사람.', descEn: 'You protect people with words and logic.', makeupKo: '매트 피부 + 누드 립', makeupEn: 'Matte skin + nude lip', look: 'autumn-berry', traits: [['논리', 'Logic', 'T'], ['설득', 'Persuasion', 'E']], scene: 'Korean webtoon legal-drama panel, clean line art and cel shading, courtroom with speed lines, dark suit, slamming a case file on the desk', pose: 'determined look, leaning forward, pointing', face: 'matte skin, defined brows, nude lip' },
  { id: 'chef', title: 'CHEF', ko: '셰프', en: 'Chef', group: 'SJ', descKo: '한 접시로 사람을 행복하게 만드는 손.', descEn: 'One plate, and people are happy.', makeupKo: '건강한 홍조 광', makeupEn: 'Healthy flushed glow', look: 'blush-draping', traits: [['감각', 'Senses', 'S'], ['배려', 'Care', 'F']], scene: 'anime-style cel-shaded cooking illustration, sparkles and steam swirling from a glowing dish, white chef jacket', pose: 'big proud grin, presenting the dish toward the viewer', face: 'healthy flushed glow' },
  { id: 'book-restorer', title: 'ANTIQUE BOOK RESTORER', ko: '고서 복원가', en: 'Antique Book Restorer', group: 'SJ', descKo: '오래된 것의 가치를 지키는 꼼꼼함.', descEn: 'Your care keeps old treasures alive.', makeupKo: '매트 피부 + 뮤트 로즈 립', makeupEn: 'Soft matte skin + muted rose lip', look: 'autumn-berry', traits: [['꼼꼼함', 'Detail', 'S'], ['인내', 'Patience', 'I']], scene: 'detailed engraving-style book illustration with sepia tones, old library, restoring a gilded manuscript, round glasses, apron', face: 'soft matte skin, muted rose lip' },
  { id: 'joseon-guard', title: 'JOSEON ROYAL GUARD', ko: '조선 궁궐 호위무사', en: 'Joseon Royal Guard', group: 'SJ', descKo: '약속을 끝까지 지키는 든든함.', descEn: 'You keep your word to the end.', makeupKo: '또렷한 눈썹 + 고른 피부', makeupEn: 'Bold brows + even skin', look: 'natural-glow', traits: [['충성', 'Loyalty', 'J'], ['용기', 'Courage', 'S']], scene: 'Korean historical drama poster painting, palace gate at dawn, traditional military uniform, sword', face: 'bold brows, even skin' },
  { id: 'teacher', title: 'TEACHER', ko: '선생님', en: 'Teacher', group: 'SJ', descKo: '누군가의 가능성을 먼저 믿어 주는 사람.', descEn: 'You believe in people before they do.', makeupKo: '피치 볼 + 틴트 립', makeupEn: 'Peachy cheeks + tinted lip', look: 'spring-blush', traits: [['배려', 'Care', 'F'], ['성실', 'Diligence', 'J']], scene: 'warm bright children-book illustration, classroom with chalkboard full of doodles, cardigan, holding chalk, smiling', face: 'peachy cheeks, tinted lip' },
  { id: 'hotel-manager', title: 'GRAND HOTEL MANAGER', ko: '그랜드 호텔 지배인', en: 'Grand Hotel Manager', group: 'SJ', descKo: '모든 손님을 특별하게 만드는 센스.', descEn: 'You make every guest feel special.', makeupKo: '새틴 피부 + 클래식 레드브라운 립', makeupEn: 'Satin skin + classic red-brown lip', look: 'bold-lip', traits: [['센스', 'Tact', 'E'], ['책임감', 'Duty', 'J']], scene: 'Art Deco retro poster, grand hotel lobby with brass and marble, elegant uniform with name pin', face: 'satin skin, classic red-brown lip' },
  // ── 탐험가 SP
  { id: 'kpop-performer', title: 'K-POP PERFORMER', ko: 'K-pop 퍼포머', en: 'K-pop Performer', group: 'SP', descKo: '무대에 서면 눈을 뗄 수 없는 에너지.', descEn: 'On stage, nobody can look away.', makeupKo: '글리터 아이 + 글로시 립', makeupEn: 'Glitter eyes + glossy lip', look: 'kpop-idol', traits: [['무대력', 'Stage', 'E'], ['순발력', 'Reflex', 'P']], scene: 'semi-realistic painterly K-pop photocard illustration (NOT anime, NOT chibi, adult face true to real age), sparkles, stage lights and confetti; stage outfit = embellished long-sleeve jacket over a full-length top that fully covers the stomach and waist, high-waisted trousers, mic in hand', pose: 'confident smile, one hand pointing toward the viewer', face: 'glitter on eyelids, glossy lip' },
  { id: 'surfer', title: 'PRO SURFER', ko: '프로 서퍼', en: 'Pro Surfer', group: 'SP', descKo: '파도 같은 순간을 즐기는 자유로움.', descEn: 'You ride the moment like a wave.', makeupKo: '햇살 피부 + 주근깨', makeupEn: 'Sun-kissed skin + freckles', look: 'summer-glow', traits: [['자유', 'Freedom', 'P'], ['균형', 'Balance', 'S']], scene: 'vibrant action sports poster, giant turquoise wave, wetsuit, holding a surfboard, sun flare', face: 'sun-kissed skin, freckles hint' },
  { id: 'racer', title: 'RACING DRIVER', ko: '레이싱 드라이버', en: 'Racing Driver', group: 'SP', descKo: '결정적 순간에 망설이지 않는 배짱.', descEn: 'No hesitation when it counts.', makeupKo: '매트 피부 + 진한 눈썹', makeupEn: 'Matte skin + bold brows', look: 'grunge', traits: [['순발력', 'Reflex', 'S'], ['승부욕', 'Grit', 'T']], scene: 'retro 1970s motorsport screen-print poster with flat bold colors and speed stripes, racing suit, helmet under arm', pose: 'cool smirk, leaning on a car', face: 'matte skin, bold brows' },
  { id: 'barista', title: 'BARISTA', ko: '바리스타', en: 'Barista', group: 'SP', descKo: '작은 디테일로 하루를 바꾸는 감각.', descEn: 'Small details that change someone’s day.', makeupKo: '은은한 블러셔 + 내추럴 립', makeupEn: 'Soft blush + natural lip', look: 'spring-blush', traits: [['감각', 'Senses', 'S'], ['다정', 'Warmth', 'F']], scene: 'cozy flat illustration, sunlit cafe with espresso machine and latte art, linen apron', face: 'soft blush, natural lip' },
  { id: 'travel-creator', title: 'TRAVEL CREATOR', ko: '여행 크리에이터', en: 'Travel Creator', group: 'SP', descKo: '새로운 곳을 이야기로 만드는 사람.', descEn: 'You turn new places into stories.', makeupKo: '산뜻한 광 피부', makeupEn: 'Fresh glowy skin', look: 'summer-glow', traits: [['모험', 'Adventure', 'P'], ['소통', 'Sharing', 'E']], scene: 'two-color risograph-print travel poster with visible grain, colorful street market shapes, backpack, small camera', pose: 'laughing, walking pose, looking back over the shoulder', face: 'fresh glowy skin' },
  { id: 'pirate-captain', title: 'PIRATE CAPTAIN', ko: '해적 선장', en: 'Pirate Captain', group: 'SP', descKo: '규칙보다 자기 나침반을 믿는 리더.', descEn: 'A leader who trusts their own compass.', makeupKo: '번진 콜 아이라인 + 브론즈 피부', makeupEn: 'Smudged kohl liner + bronzed skin', look: 'grunge', traits: [['리더십', 'Leadership', 'E'], ['모험', 'Adventure', 'P']], scene: 'classic adventure novel illustration in oil, ship deck in a storm, captain coat and tricorn hat, spyglass', face: 'smudged kohl liner, bronzed skin' },
  { id: 'firefighter', title: 'FIREFIGHTER', ko: '소방관', en: 'Firefighter', group: 'SP', descKo: '위기에서 가장 먼저 뛰어드는 용기.', descEn: 'First to run in when it matters.', makeupKo: '자연 피부 + 그을음 한 점', makeupEn: 'Natural skin, soot smudge', look: 'natural-glow', traits: [['용기', 'Courage', 'S'], ['행동력', 'Action', 'E']], scene: 'graphic-novel ink illustration with heavy black shadows and a single orange spot color, embers, turnout gear and helmet', pose: 'brave determined look, carrying a hose over the shoulder', face: 'natural skin with soot smudge' },
  { id: 'fashion-designer', title: 'FASHION DESIGNER', ko: '패션 디자이너', en: 'Fashion Designer', group: 'SP', descKo: '지금 입고 싶은 걸 먼저 아는 감각.', descEn: 'You know what everyone wants to wear next.', makeupKo: '샤프 라이너 + 누드 매트 립', makeupEn: 'Sharp liner + nude matte lip', look: 'blood-lip', traits: [['트렌드', 'Trend', 'S'], ['미감', 'Aesthetics', 'F']], scene: 'chic fashion illustration with marker sketch strokes, atelier with mannequins and fabric swatches, measuring tape around neck', face: 'sharp liner, nude matte lip' },
]

export const JOB_BY_ID: Record<string, Job> = Object.fromEntries(JOBS.map((j) => [j.id, j]))

export const MBTI_TYPES = ['INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'] as const
export type Mbti = (typeof MBTI_TYPES)[number]
export const isMbti = (s: string | null | undefined): s is Mbti => !!s && (MBTI_TYPES as readonly string[]).includes(s.toUpperCase())

// 16유형 → TOP 3 (32종이 한 번 이상 나오게 짰다)
export const MBTI_JOBS: Record<Mbti, [string, string, string]> = {
  INTJ: ['architect', 'archmage', 'inventor'],
  INTP: ['detective', 'white-hacker', 'robotics'],
  ENTJ: ['startup-ceo', 'astronaut', 'lawyer'],
  ENTP: ['inventor', 'astronaut', 'travel-creator'],
  INFJ: ['counselor', 'tarot-master', 'elf-healer'],
  INFP: ['novelist', 'court-painter', 'elf-healer'],
  ENFJ: ['teacher', 'musical-actor', 'counselor'],
  ENFP: ['musical-actor', 'photographer', 'travel-creator'],
  ISTJ: ['pilot', 'book-restorer', 'surgeon'],
  ISFJ: ['chef', 'joseon-guard', 'makeup-artist'],
  ESTJ: ['hotel-manager', 'lawyer', 'surgeon'],
  ESFJ: ['hotel-manager', 'teacher', 'barista'],
  ISTP: ['racer', 'surfer', 'firefighter'],
  ISFP: ['fashion-designer', 'makeup-artist', 'barista'],
  ESTP: ['firefighter', 'pirate-captain', 'racer'],
  ESFP: ['kpop-performer', 'surfer', 'pirate-captain'],
}

export const MBTI_NAME: Record<Mbti, [ko: string, en: string]> = {
  INTJ: ['전략가', 'Strategist'], INTP: ['논리적인 탐구자', 'Logician'], ENTJ: ['지휘관', 'Commander'], ENTP: ['발명가', 'Debater'],
  INFJ: ['옹호자', 'Advocate'], INFP: ['중재자', 'Mediator'], ENFJ: ['선도자', 'Protagonist'], ENFP: ['활동가', 'Campaigner'],
  ISTJ: ['현실주의자', 'Logistician'], ISFJ: ['수호자', 'Defender'], ESTJ: ['경영자', 'Executive'], ESFJ: ['집정관', 'Consul'],
  ISTP: ['장인', 'Virtuoso'], ISFP: ['모험가', 'Adventurer'], ESTP: ['사업가', 'Entrepreneur'], ESFP: ['연예인', 'Entertainer'],
}

/** MBTI 모를 때 — 그림 질문 4개(축마다 하나) */
export const QUESTIONS: { ko: string; en: string; a: [string, string, Letter]; b: [string, string, Letter] }[] = [
  { ko: '주말에 충전하는 방법은?', en: 'How do you recharge on weekends?', a: ['친구들과 밖에서', 'Out with friends', 'E'], b: ['혼자 집에서', 'Alone at home', 'I'] },
  { ko: '그림 한 장을 보면 먼저…', en: 'Looking at a painting, you first notice…', a: ['색·디테일이 보여요', 'Colors and details', 'S'], b: ['숨은 이야기가 궁금해요', 'The hidden story', 'N'] },
  { ko: '친구가 고민을 말하면?', en: 'A friend shares a problem. You…', a: ['해결책부터 찾아요', 'Look for a fix', 'T'], b: ['마음부터 들어줘요', 'Listen first', 'F'] },
  { ko: '여행 갈 때 나는?', en: 'When you travel, you…', a: ['계획표가 있어야 해요', 'Need a plan', 'J'], b: ['일단 떠나고 봐요', 'Just go', 'P'] },
]

export const traitGrade = (mbti: string, letter: Letter) => (mbti.includes(letter) ? 'S' : 'A')

export { JOB_EXAMPLES, jobExampleSrc } from './examples'

// ── 프롬프트(서버 전용으로 쓰지만 시험 스크립트와 같게 여기 둔다)
export function buildJobPrompt(job: Job, g: JobGender): string {
  const who = g === 'f' ? 'Gender: female.' : g === 'm' ? 'Gender: male.' : 'Keep the person\'s gender presentation exactly as in the photo.'
  const rules =
    'Transform the person in the reference photo into a collectible job card. LIKENESS IS THE TOP PRIORITY: keep the person\'s real age, exact eye size and shape, ' +
    'jaw width, nose width, lip shape, face proportions and hairstyle. Do NOT beautify, do NOT de-age, do NOT slim or reshape the face, do NOT enlarge the eyes. ' +
    'Stylize the rendering, not the anatomy — a friend must instantly recognize them. ' + who + ' ' +
    'Average height with natural body proportions, waist-up framing. Do NOT copy the clothing from the reference photo — dress them fully in the job outfit. ' +
    'Modest outfit: no bare midriff, no deep neckline. ' +
    (g === 'f' ? 'Use women\'s versions of any traditional or historical attire and headwear (e.g. Joseon women wear a jeogori-chima, never a men\'s gat hat; NO hat at all — hair in a low braided bun with a binyeo hairpin). ' : '')
  const style = job.pose
    ? `Art style and scene: ${job.scene}. Expression and pose: ${job.pose} (expression changes only, facial anatomy stays identical). The ENTIRE image including the face must be fully illustrated in this art style — NOT a photograph, NOT photorealistic.`
    : `Art style and scene: ${job.scene}.`
  const makeup = g === 'm'
    ? `Character makeup look, applied subtly: ${job.face}.`
    : `MAKEUP IS A KEY FEATURE of this card and must be clearly readable even at thumbnail size, rendered in the art style: ${job.face}, PLUS defined eyeliner and eyeshadow, visible blush on the cheeks, and a clearly colored lip that suits the job mood. Do not change face anatomy to show makeup.`
  return `${rules}Job: ${job.title}. ${style} ${makeup} Vertical trading-card layout with a decorative frame; at the bottom a title plate with exactly the text "${job.title}" spelled correctly in clean capital letters. No other text, no logos, no watermarks.`
}
