// ════════════════════════════════════════════════════════════════════
// AI 메이크업 9스타일 단일 소스 (여성 9룩 복원, 2026-07-05)
// ────────────────────────────────────────────────────────────────────
// 옛 여성 9룩(그리드 시절, c34fb09^:functions/api/analyze.ts)을 복원해
// "9스타일 중 1장" 모델로 제공한다. 1개 선택 = 1크레딧 = 결과 1장.
//   Natural Glow · Cloud Skin · Blood Lip · Maximalist Eye · Metallic Eye ·
//   Bold Lip · Blush Draping & Layering · Grunge Makeup · K-pop Idol Makeup
// 이름·한 줄 설명은 옛 원본 그대로, 프롬프트는 옛 그리드 1줄 설명의 내용을
// 현재 per-look 인페인팅 구조(base = 피부보정 + 포인트 + 정체성 불변)로 옮겼다.
//
// 성별 분기 제거(2026-07-05): 단일 라인업. (옛 남성 룩·현 5룩은 git 히스토리 보관.)
//
// ── 파이프라인(무변경) ──────────────────────────────────────────────
//   [베이스]  skinInner(이마·볼·코 안쪽 평면) 피부보정 — 얼굴톤 균일·잡티 제거·
//             주름 살짝 완화. 항상 적용.
//   [포인트]  스타일별 립/볼(cheeks)/눈(eyes) — maskAreas 로 부위 지정.
// 마스크 = skinInner + 포인트 부위. 마스크 밖은 원본 픽셀 그대로(compositeInsideMask)라
// 얼굴 구조·이목구비·머리카락은 구조적으로 보존된다(§8). 프롬프트도 정체성 불변 명시.
// 피부 광채(dewy/glass)는 OpenAI 가 아니라 glow(MediaPipe) 레이어가 담당.
//
// ⚠️ 위 마스크 설명은 promptFor(마스크) 경로 한정이다. 머리카락이 마스크 밖이라
//    그 경로에선 머리색을 못 바꾼다. **현재 라이브는 whole-face 경로(promptWholeFace)**라
//    헤어 염색이 실제로 적용된다 — style.hair 참조. (2026-09-22 주석 정정: 이 문구가
//    "머리색은 절대 안 바뀐다"로 오독돼 룩 카드 제작 방향을 잘못 잡을 뻔했다.)
// ════════════════════════════════════════════════════════════════════

export type MakeupStyleId =
  | 'natural-glow'
  | 'cloud-skin'
  | 'blood-lip'
  | 'maximalist-eye'
  | 'metallic-eye'
  | 'bold-lip'
  | 'blush-draping'
  | 'grunge'
  | 'kpop-idol'
  // 2026-11-02 계절 룩 — 현재 라인업
  | 'spring-blush'
  | 'summer-glow'
  | 'autumn-berry'
  | 'winter-frost'
  // 2026-12-25 쓰는 날이 분명한 룩 — 현재 라인업
  | 'wedding-bride'
  | 'id-photo'
  | 'wedding-guest'
  | 'date-soft'
  | 'douyin'
  | 'smoky-berry'
  | 'festival-glitter'

/** 마스크/편집 대상 얼굴 부위 (P1-2 maskBuilder 가 소비)
 * - 'skin'      : 얼굴 전체 윤곽 마스크(드리프트 위험 → 사용 금지, 디버그/레거시용)
 * - 'skinInner' : 윤곽 제외 안쪽 평면(이마·볼·코)만 — 베이스 피부보정(잡티/점 제거)
 * - 'lips'/'cheeks'/'eyes'/'brows' : 포인트 메이크업 부위
 */
export type MakeupArea = 'skin' | 'skinInner' | 'lips' | 'cheeks' | 'eyes' | 'brows'

export interface MakeupStyle {
  id: MakeupStyleId
  /** 한글 표시명 (카드 제목) */
  nameKo: string
  /** 영어 부제 (카드 부제, 대문자) */
  subEn: string
  /** 한글 한 줄 설명 (옛 원본 그대로) */
  descKo: string
  /** 영문 한 줄 설명 */
  descEn: string
  /** 카드 무드 색 — 글래스 위에 깔리는 스타일별 그라데이션 (CSS) */
  mood: string
  /** 무드 대표 hex — 선택 링·접근성 폴백용 */
  accent: string
  /**
   * OpenAI 인페인팅 대상 부위 — maskBuilder + makeup-edit 워커가 소비.
   * 모든 스타일이 'skinInner'(베이스 피부보정)을 공통 포함하고, 포인트 부위(lips/cheeks/eyes)를
   * 더해 단일 마스크로 합친다. 'skin'(얼굴 전체)은 절대 넣지 않는다.
   */
  maskAreas: MakeupArea[]
  /**
   * MediaPipe 스킨 광채 강도(0~1). 원본 픽셀 위 합성이라 얼굴 100% 보존.
   * 글래스/데일리 룩의 '촉촉한 광'은 OpenAI가 아니라 이 레이어로 만든다(looksEngine highlight/smooth).
   */
  glow: number
  /**
   * 룩과 함께 바뀌는 헤어 "컬러" (2026-07-12). 룩마다 다른 염색을 입혀 변화를 크게 보여준다.
   * ⚠ 컬러만 바꾼다 — 헤어스타일/길이/컷/가르마/헤어라인은 FACE_LOCK 이 그대로 고정한다.
   *   (헤어라인이 움직이면 얼굴 동일성이 깨진다.)
   * ⚠ 무채색 금지 — HAIR_RULE 이 모든 값 뒤에 자동으로 붙는다(아래 참조).
   */
  hair: string
  /** 스타일별 "적용할 메이크업" raw 지시문. promptWholeFace(whole-face)/promptFor(마스크)가 프리앰블로 감싼다. */
  prompt: string
}

// ── 베이스 공통(피부보정) — 모든 스타일 프롬프트 앞단에 합쳐진다. ──
const BASE_RETOUCH =
  'first retouch the facial skin to look clean and healthy — even out the skin tone, remove blemishes, ' +
  'freckles, dark spots, acne and acne marks, and slightly soften wrinkles and fine lines, while keeping ' +
  'realistic natural skin texture with visible pores (never plastic, waxy, over-smoothed or airbrushed)'

// 정체성·구조 불변 지시(§8). 이목구비·얼굴형·표정·마스크 밖은 절대 불변.
const PRESERVE =
  ' Preserve the exact same person: identity, facial structure, face shape, proportions, eye shape and gaze, ' +
  'nose, mouth and jawline must stay identical — you may clean and even the skin, but never change facial ' +
  'features or expression. Edit strictly inside the masked area only; do not change anything outside the mask. ' +
  'Photorealistic, natural, seamless blend at the mask edges.'

const base = (point: string) => `Within the masked area, ${BASE_RETOUCH}. Then, ${point}${PRESERVE}`

/**
 * 헤어 공통 규칙 — 모든 style.hair 뒤에 promptWholeFace() 가 자동으로 붙인다.
 *
 * 왜(2026-09-22): "회색기 도는 염색"이 전부 백발(노화)로 읽히는 사고가 세 번 났다.
 *   · 2026-07-12 metallic-eye 의 실버 그레이 → 브론즈로 교체(개별 대응)
 *   · 2026-09-22 cloud-skin('ash' + 'milky') → 회백색. 운영자 표현 "할머니 머리"
 *   · 2026-09-22 grunge('ash greige') → 같은 증상 + cloud-skin 과 색이 겹침
 * 개별 값에 'never grey' 를 하나씩 적는 방식은 두 번 빠뜨렸으므로(위 2·3번),
 * 규칙을 여기 한 곳에 두고 전 룩에 강제한다. 새 룩을 추가해도 자동 적용된다.
 *
 * ⚠ 의도적으로 무채색/애쉬 염색을 넣고 싶어지면, 이 규칙을 지우지 말고 해당 룩에만
 *   예외를 적을 것 — 지우면 위 세 사고가 전부 되돌아온다.
 */
const HAIR_RULE =
  ' The dye must read as a deliberate, flattering salon colour on a young person: it must keep visible warmth ' +
  'and pigment. Never render the hair grey, silver, white, washed-out, dusty or faded, and never let it look ' +
  'like greying or ageing hair — if the colour is a light or cool shade, keep it clearly tinted (beige, blonde, ' +
  'rose or brown) with softly darker roots rather than desaturated grey.'

// 옛 여성 9룩(그리드 좌→우, 위→아래) 순서 그대로 복원.
export const ALL_MAKEUP_STYLES: MakeupStyle[] = [
  {
    id: 'natural-glow',
    nameKo: '내추럴 글로우',
    subEn: 'NATURAL GLOW',
    descKo: '광채 피부, 피치 블러셔, 누드 립. 자연스러운 건강미',
    descEn: 'Radiant skin, peach blush, nude lip — natural healthy glow',
    mood: 'linear-gradient(150deg, #fdeef0 0%, #f7c9b0 100%)',
    accent: '#f4b79c',
    maskAreas: ['skinInner', 'lips', 'cheeks'],
    glow: 0.24,
    hair: 'a soft natural dark brown with warm chocolate depth, subtly lighter and glossier than plain black.',
    prompt:
      // 2026-09-22 — 비포와 애프터가 거의 구분되지 않았다("안 바뀌었네"). 9칸 중 첫 칸이자
      // 무료 체험이 가장 많이 닿는 룩이라 변화가 안 보이면 바로 이탈이다. 자연스러움은 유지하되
      // "한 듯 안 한 듯"이 **한 듯** 쪽으로 오도록 각 요소를 한 단계씩 올린다.
      'give the skin a dewy, luminous healthy glow (moist but never greasy) that is clearly more radiant and ' +
        'even than bare skin, add a soft natural peach blush on the apples of the cheeks — subtle and narrow, ' +
        'but with enough colour to be plainly visible — softly define and groom the brows, add gently defined ' +
        'lashes, and a soft nude "my-lips-but-better" lip with a healthy tint and sheen, keeping the ' +
        'original lip shape. The result must still read as effortless everyday makeup, but it must be ' +
        'unmistakable at a glance that makeup has been applied — never identical to the bare face.',
  },
  {
    id: 'cloud-skin',
    nameKo: '클라우드 스킨',
    subEn: 'CLOUD SKIN',
    descKo: '구름처럼 뽀얀 피부, 깨끗한 베이스',
    descEn: 'Cloud-soft luminous complexion, a flawless clean base',
    mood: 'linear-gradient(150deg, #f3f1fb 0%, #d7d3ee 100%)',
    accent: '#cfc9e8',
    maskAreas: ['skinInner', 'lips'],
    glow: 0.2,
    // 2026-09-22 — 'ash' + 'milky' 조합이 회백색(백발)으로 나왔다. 뽀얀 무드는 유지하되
    // 밝기를 회색이 아니라 "따뜻한 베이지"로 낸다. HAIR_RULE 이 추가로 무채색을 막는다.
    hair:
      'a soft milk-tea beige brown — light and creamy with clear golden-beige warmth and softly darker roots, ' +
      'glossy and healthy like a fresh salon dye.',
    prompt:
      'create a soft "cloud skin" complexion — a smooth, poreless-looking soft-matte veil that is noticeably ' +
        'brighter and more even than bare skin (cloud-like and airy, never cakey, and never grey, ashen or ' +
        'drained of colour — the skin must keep its own healthy warmth), and keep the lips a ' +
        'clean natural tone with no strong color. Do NOT add blush to the cheeks.',
  },
  {
    id: 'blood-lip',
    nameKo: '블러드 립',
    subEn: 'BLOOD LIP',
    descKo: '진한 버건디/레드 립. 입술이 가장 먼저 눈에 띄게, 깔끔한 아이 메이크업',
    descEn: 'Deep burgundy-red lip that steals focus, clean eyes',
    mood: 'linear-gradient(150deg, #b0243a 0%, #6f0f22 100%)',
    accent: '#8f1728',
    maskAreas: ['skinInner', 'lips'],
    glow: 0.12,
    hair: 'a deep burgundy wine, dark and rich with red light catching the surface.',
    prompt:
      'apply a deep, saturated burgundy blood-red lip — bold and clearly the first thing you notice — keeping ' +
        'the original lip shape, and keep the eyes clean and minimal. Do NOT add any blush.',
  },
  {
    id: 'maximalist-eye',
    nameKo: '맥시멀리스트 아이',
    subEn: 'MAXIMALIST EYE',
    descKo: '컬러 아이섀도(보라/파랑/초록), 굵은 아이라인. 화려한 눈매',
    descEn: 'Colorful eyeshadow and bold liner — a statement eye',
    mood: 'linear-gradient(150deg, #7c5cff 0%, #3aa0e0 55%, #37c39a 100%)',
    accent: '#6a5cff',
    maskAreas: ['skinInner', 'eyes'],
    glow: 0.1,
    hair: 'a glossy jet black with a healthy mirror-like shine, so the bold eyes stay the focus.',
    prompt:
      'apply a bold, colorful maximalist eye look — vivid blended eyeshadow across the lids in purple, blue and ' +
        'green tones with a thick, well-defined eyeliner for dramatic, statement-making eyes, and keep the lips a ' +
        'neutral nude tone. Do NOT change the eye shape; only add makeup on the lids.',
  },
  {
    id: 'metallic-eye',
    nameKo: '메탈릭 아이',
    subEn: 'METALLIC EYE',
    descKo: '골드/실버 메탈릭 아이섀도, 글로시 눈매. 확실한 반짝임',
    descEn: 'Gold/silver metallic shimmer for glossy, glinting eyes',
    mood: 'linear-gradient(150deg, #f5e2a8 0%, #d9b45f 55%, #b8bcc4 100%)',
    accent: '#d3b25e',
    maskAreas: ['skinInner', 'eyes'],
    glow: 0.2,
    // 실버 그레이는 모델을 가리지 않고 "백발(노화)"로 읽힐 위험이 컸다(2026-07-12 실측).
    // 룩의 핵심인 금속광은 유지하되, 따뜻한 브론즈로 바꿔 의도한 패션 염색으로 읽히게 한다.
    hair: 'a burnished metallic bronze with warm copper shine and softly darker roots — a deliberate fashion dye, never grey or ageing.',
    prompt:
      'apply a metallic eye look — reflective gold and silver shimmer eyeshadow packed on the lids for a glossy, ' +
        'clearly glinting metallic finish, and keep the lips a soft neutral tone. Do NOT change the eye shape; ' +
        'only add shimmer makeup on the lids.',
  },
  {
    id: 'bold-lip',
    nameKo: '볼드 립',
    subEn: 'BOLD LIP',
    descKo: '선명한 빨강/코랄 립. 밝고 비비드한 컬러',
    descEn: 'A bright, vivid red-coral statement lip',
    mood: 'linear-gradient(150deg, #ff6f5e 0%, #e02638 100%)',
    accent: '#f0384a',
    maskAreas: ['skinInner', 'lips'],
    glow: 0.16,
    hair: 'a warm caramel brown with sun-lit golden highlights.',
    prompt:
      'apply a bright, vivid red-coral bold lip — brighter and more vivid than a deep burgundy — with clear, ' +
        'eye-catching color, keeping the original lip shape. Do NOT add any blush.',
  },
  {
    id: 'blush-draping',
    nameKo: '블러쉬 드레이핑 & 레이어링',
    subEn: 'BLUSH DRAPING & LAYERING',
    descKo: '광대~관자놀이 진한 분홍/코랄 블러셔. 볼 색이 확실히',
    descEn: 'Draped pink-coral blush swept from cheeks to temples',
    mood: 'linear-gradient(150deg, #ffd2df 0%, #f4879f 100%)',
    accent: '#f18aa0',
    maskAreas: ['skinInner', 'cheeks', 'lips'],
    glow: 0.16,
    hair: 'a soft rose brown with a mauve-pink cast, romantic and dusty.',
    prompt:
      // 2026-09-22 — "clearly visible" 만으론 광대에 뭉친 붉은 얼룩(술 취한 볼)이 나왔다.
      // 드레이핑의 핵심은 채도가 아니라 **방향(광대→관자놀이)과 가장자리 그라데이션**이라
      // 강도 상한과 경계 처리를 명시한다.
      'apply a "blush draping" look — a layered pink-coral blush swept diagonally from the cheekbones up toward ' +
        'the temples, following that lifted direction so it sculpts the face, and keep the lips a soft ' +
        'coordinating rosy tone. The blush must be sheer and fully blended: veil-like layers of colour with no ' +
        'hard edge, no solid patch and no round dot on the apples, and the natural skin texture must still show ' +
        'through it. Flushed and sculpted, never sunburnt, blotchy or feverish.',
  },
  {
    id: 'grunge',
    nameKo: '그런지 메이크업',
    subEn: 'GRUNGE MAKEUP',
    descKo: '스모키 아이, 다크 베리 립, 매트 피부. 강렬한 무드',
    descEn: 'Smoky eyes, dark berry lip, matte skin — an edgy mood',
    mood: 'linear-gradient(150deg, #5b4a63 0%, #2a2130 100%)',
    accent: '#4a3d52',
    maskAreas: ['skinInner', 'eyes', 'lips'],
    glow: 0.06,
    // 2026-09-22 — 'ash greige(desaturated grey-brown)' 가 백발로 읽혔고 cloud-skin 과도 겹쳤다.
    // 그런지의 "날것" 무드는 회색이 아니라 **자란 뿌리가 드러난 탈색**으로 내는 게 정확하다.
    hair:
      'a lived-in bleached blonde with deliberately dark grown-out roots — a cool, slightly undone punk salon ' +
      'bleach that still reads unmistakably blonde (never grey or silver), with visible root contrast.',
    prompt:
      'create an edgy grunge look — a smudged smoky eye in dark grey-brown tones, a dark berry lip, and a matte ' +
        'skin finish for an intense, moody vibe. Do NOT change the eye or lip shape; only add makeup.',
  },
  {
    id: 'kpop-idol',
    nameKo: 'K-pop 아이돌 메이크업',
    subEn: 'K-POP IDOL MAKEUP',
    descKo: '유리알 광택, 그라데이션 핑크 립, 쉬머 하이라이트',
    descEn: 'Glass-glow skin, gradient pink lip, shimmer highlight',
    mood: 'linear-gradient(150deg, #ffe3ef 0%, #f7a9cf 100%)',
    accent: '#f39ac4',
    maskAreas: ['skinInner', 'lips', 'cheeks'],
    glow: 0.32,
    // 2026-07-12 — "네이비 블루블랙"이 그냥 검정으로 읽혀 변화가 안 보여 사파이어 블루로 올렸다.
    // 2026-09-22 — 그 파랑이 반대로 **메이크업을 잡아먹었다**. 이 룩의 핵심은 유리알 광택·그라데
    //   이션 핑크 립인데 화면엔 파란 머리만 남았고, 셀카를 넣은 사용자에게도 "내가 아닌" 결과가 된다.
    //   머리는 거들고 메이크업이 주인공이 되도록, 요즘 아이돌 톤의 밝은 브라운으로 되돌린다.
    hair:
      'a warm rose-brown "milk tea" — a bright, on-trend K-pop idol brown with a soft pink cast, high gloss and ' +
      'softly darker roots. Keep it a natural-looking brown so the makeup, not the hair, is the focus.',
    prompt:
      'create a K-pop idol look — glossy "glass skin" with a luminous glazed glow, a soft gradient blurred pink ' +
        'lip (deeper in the center fading out), a light pink flush on the apples of the cheeks, and a subtle ' +
        'shimmer highlight on the high points for a fresh, youthful idol finish.',
  },
  // ── 2026-11-02 운영자: 9룩 중 4개를 계절 룩으로 교체(메탈릭 아이·볼드 립·블러쉬 드레이핑·그런지 → 보관). ──
  {
    id: 'spring-blush',
    nameKo: '봄 파스텔 블러쉬',
    subEn: 'SPRING PASTEL BLUSH',
    descKo: '피치 핑크 블러셔, 파스텔 눈가, 촉촉한 핑크 립. 화사한 봄',
    descEn: 'Peachy-pink blush, pastel lids and a glossy pink lip — fresh spring',
    mood: 'linear-gradient(150deg, #fff0ea 0%, #ffc9d6 100%)',
    accent: '#f49ab4',
    maskAreas: ['skinInner', 'eyes', 'cheeks', 'lips'],
    glow: 0.2,
    hair: 'a soft honey-beige light brown with warm golden glints, fresh and airy.',
    prompt:
      'the signature of this look is a fresh PASTEL BLUSH — clearly visible at a glance: a sheer peachy-pink blush ' +
        'on the apples of the cheeks swept softly up toward the cheekbones, fully blended with no hard edge. Eyes: ' +
        'a light pastel pink-lilac shimmer across the eyelids with softly defined lashes. Lips: a glossy, juicy pink ' +
        'tint that keeps the exact original lip shape and outline. Skin: fresh and luminous. Overall: bright, airy ' +
        'and spring-like — unmistakably made-up, never identical to the bare face, never sunburnt or feverish.',
  },
  {
    id: 'summer-glow',
    nameKo: '여름 비치 글로우',
    subEn: 'SUMMER BEACH GLOW',
    descKo: '햇볕에 물든 듯한 피부, 골드 눈가, 코랄 글로스. 건강한 여름',
    descEn: 'Sun-kissed skin, golden lids and coral gloss — healthy summer',
    mood: 'linear-gradient(150deg, #ffe2b8 0%, #f59a6e 100%)',
    accent: '#ef8f5f',
    maskAreas: ['skinInner', 'eyes', 'cheeks', 'lips'],
    glow: 0.28,
    hair: 'a sun-lit caramel brown with warm golden highlights.',
    prompt:
      'the signature of this look is SUN-KISSED BEACH SKIN — clearly visible at a glance: a warm bronzed glow across ' +
        'the cheekbones and the bridge of the nose, with a soft peach flush and a dewy highlight on the high points ' +
        'of the face. Eyes: a warm golden-peach shimmer across the eyelids with bronze-brown lashes. Lips: a glossy ' +
        'coral colour that keeps the exact original lip shape and outline. Do not add freckles. Overall: warm, ' +
        'healthy and summery — unmistakably made-up, never identical to the bare face, never sunburnt or orange.',
  },
  {
    id: 'autumn-berry',
    nameKo: '가을 베리 모카',
    subEn: 'AUTUMN BERRY MOCHA',
    descKo: '베리 립, 모카 스모키 눈가, 벨벳 피부. 깊은 가을',
    descEn: 'A berry lip, smoky mocha eyes and velvety skin — deep autumn',
    mood: 'linear-gradient(150deg, #e8c4b0 0%, #7a2f49 100%)',
    accent: '#8e3a57',
    maskAreas: ['skinInner', 'eyes', 'cheeks', 'lips'],
    glow: 0.12,
    hair: 'a rich warm mocha brown with soft chocolate depth and subtle caramel glints.',
    prompt:
      'the signature of this look is a BERRY LIP with SMOKY MOCHA EYES — both clearly visible at a glance. Eyes: a ' +
        'saturated smoky mocha-brown eyeshadow visibly blended across the whole eyelid, into the crease and along ' +
        'the lower lash line, with a fine dark-brown liner and defined lashes. Lips: colour only — a saturated ' +
        'berry-plum tint with a soft velvety finish that follows the exact original lip shape and outline; do not ' +
        'draw a sharper cupid\'s bow, do not enlarge or reshape the lips. Cheeks: a soft muted rose-brown blush. Skin: ' +
        'a velvety soft-focus finish. Brows groomed and natural. Overall: warm, moody and autumnal — unmistakably ' +
        'made-up, never identical to the bare face.',
  },
  {
    id: 'winter-frost',
    nameKo: '겨울 프로스티 글램',
    subEn: 'WINTER FROSTY GLAM',
    descKo: '차가운 펄 눈가, 맑은 윤광, 플럼 로즈 립. 반짝이는 겨울',
    descEn: 'Icy pearl lids, clear luminous skin and a plum-rose lip — sparkling winter',
    mood: 'linear-gradient(150deg, #eef2ff 0%, #a9b4e6 100%)',
    accent: '#8c98d6',
    maskAreas: ['skinInner', 'eyes', 'cheeks', 'lips'],
    glow: 0.24,
    hair: 'a deep espresso brown with a subtle cool plum sheen — rich and dark, never grey.',
    prompt:
      'the signature of this look is FROSTED, ICY EYES — clearly visible at a glance even in a small thumbnail: a ' +
        'saturated, luminous icy silver-lilac pearl eyeshadow packed across the whole eyelid and visibly extended to ' +
        'the outer corners, a bright frosted shimmer at the inner corners and along the lower lash line, and clearly ' +
        'defined lashes. Skin: clear and luminous with a cool frosted highlight on the tops of the cheekbones. Cheeks: a light ' +
        'cool rosy pink. Lips: a saturated satin plum-rose colour that keeps the exact original lip shape and outline. Overall: ' +
        'cool, crisp and wintry — unmistakably made-up, never identical to the bare face, and the skin must keep ' +
        'its own healthy warmth, never grey or lifeless.',
  },
  // ── 2026-12-25 운영자: 인기 2종(내추럴·K-팝)만 남기고 7종을 '쓰는 날이 분명한 룩'으로 교체. 밀려난 7종은 보관. ──
  {
    id: 'wedding-bride',
    nameKo: '웨딩 신부',
    subEn: 'WEDDING BRIDE',
    descKo: '맑은 윤광 피부, 샴페인 펄 눈가, 로즈 립. 사진에 오래 남는 신부 메이크업',
    descEn: 'Clear luminous skin, champagne-pearl lids and a rose lip — bridal makeup made for photos',
    mood: 'linear-gradient(150deg, #fff7f0 0%, #ecc9c4 100%)',
    accent: '#d79a97',
    maskAreas: ['skinInner', 'eyes', 'cheeks', 'lips'],
    glow: 0.26,
    hair: '',
    prompt:
      'the signature of this look is PHOTO-READY BRIDAL RADIANCE — clearly visible at a glance. Skin: flawless, even and softly luminous with a refined satin glow on the tops of the cheekbones, the bridge of the nose and the cupid\'s bow. Eyes: a bright, highly reflective champagne-pearl shimmer that visibly lights up the whole eyelid and the inner corners, a warm rose-brown shade clearly deepening the crease and outer corners, a defined soft-black liner with a small lifted flick and long, full, separated bridal lashes — the eyes must read clearly even in a small thumbnail. Cheeks: a fresh rose-pink blush, clearly visible, on the apples blended up to the cheekbones with a pearly highlight above it. Lips: a full-coverage satin rose-pink lipstick, clearly brighter and pinker than the bare lips, that keeps the exact original lip shape and outline. Overall: elegant, romantic and timeless — unmistakably made-up, never identical to the bare face. Do not add a veil, jewellery, flowers or a dress.',
  },
  {
    id: 'id-photo',
    nameKo: '증명사진 · 면접',
    subEn: 'ID PHOTO & INTERVIEW',
    descKo: '매트하게 정돈한 피부, 또렷한 눈썹과 눈매, MLBB 립. 단정하고 믿음직한 인상',
    descEn: 'Soft-matte skin, defined brows and eyes, an MLBB lip — neat and trustworthy',
    mood: 'linear-gradient(150deg, #f3efe9 0%, #c8b3a4 100%)',
    accent: '#a98a78',
    maskAreas: ['skinInner', 'brows', 'eyes', 'cheeks', 'lips'],
    glow: 0.08,
    hair: '',
    prompt:
      'the signature of this look is a NEAT, WELL-DEFINED FACE with strong BROWS — clearly visible at a glance. Skin: an even soft-matte base with no shine on the forehead or nose. Brows: fully filled in with a deep neutral brown so they look clearly darker, denser and cleaner than the bare brows, along their own natural shape. Eyes: a matte mid-taupe-brown shadow clearly visible across the lid that deepens at the outer corner, a crisp dark-brown line right along the upper lashes and neatly curled lashes; no shimmer at all. Cheeks: a barely-there neutral beige-rose. Lips: a muted brick-rose lipstick, clearly deeper than the bare lips, with an even matte-satin finish that keeps the exact original lip shape and outline. Overall: polished, calm and professional — unmistakably made-up, never identical to the bare face, and with no glitter, no gloss and no bold colour.',
  },
  {
    id: 'wedding-guest',
    nameKo: '하객 메이크업',
    subEn: 'WEDDING GUEST',
    descKo: '은은한 새틴 피부, 로즈 브라운 눈가, 말린 장미 립. 튀지 않게 화사한 하객룩',
    descEn: 'Satin skin, rose-brown eyes and a dried-rose lip — polished but never upstaging',
    mood: 'linear-gradient(150deg, #f8e6e1 0%, #c98f8a 100%)',
    accent: '#b97672',
    maskAreas: ['skinInner', 'eyes', 'cheeks', 'lips'],
    glow: 0.16,
    hair: '',
    prompt:
      'the signature of this look is a DRIED-ROSE TONE-ON-TONE face — eyes, cheeks and lips in one muted rose family, clearly visible at a glance. Skin: a smooth satin finish. Eyes: a muted rose-brown shadow across the whole eyelid, a deeper mauve-brown along the outer third and lower lash line, with a touch of fine rose-gold pearl in the centre of the lid. Cheeks: a dusty rose blush swept softly along the cheekbones. Lips: a clearly visible dried-rose colour, deeper than the bare lips, with a velvety satin finish that keeps the exact original lip shape and outline. Overall: graceful, festive and refined — unmistakably made-up, never identical to the bare face.',
  },
  {
    id: 'date-soft',
    nameKo: '소개팅 · 데이트',
    subEn: 'FIRST DATE',
    descKo: '복숭아빛 볼, 애교살, 촉촉한 코랄 핑크 립. 부드럽고 다정한 인상',
    descEn: 'Peachy cheeks, soft under-eye glow and a juicy coral-pink lip — warm and approachable',
    mood: 'linear-gradient(150deg, #fff0ea 0%, #ffb5a5 100%)',
    accent: '#f08f80',
    maskAreas: ['skinInner', 'eyes', 'cheeks', 'lips'],
    glow: 0.22,
    hair: 'a soft warm chestnut brown with gentle natural shine.',
    prompt:
      'the signature of this look is SOFT PEACHY CHEEKS with a JUICY CORAL-PINK LIP — both clearly visible at a glance. Skin: fresh and dewy. Eyes: a light peach-beige wash on the lids, a soft puppy-style brown liner that follows the eye line, fine champagne pearl on the under-eye area (aegyo-sal) and naturally curled lashes. Cheeks: a sheer peach-coral blush placed on the centre of the cheeks and fully blended with no hard edge. Lips: a glossy, juicy coral-pink tint, stronger in the centre and softly diffused, that keeps the exact original lip shape and outline. Overall: warm, sweet and approachable — unmistakably made-up, never identical to the bare face, never sunburnt or feverish.',
  },
  {
    id: 'douyin',
    nameKo: '도우인 메이크업',
    subEn: 'DOUYIN MAKEUP',
    descKo: '가닥가닥 속눈썹, 반짝이는 애교살, 또렷한 립. 인형처럼 화려한 눈매',
    descEn: 'Manga-style lashes, sparkling under-eyes and a crisp lip — doll-like, high-impact eyes',
    mood: 'linear-gradient(150deg, #ffe6ee 0%, #d9839c 100%)',
    accent: '#cf6f8d',
    maskAreas: ['skinInner', 'eyes', 'cheeks', 'lips'],
    glow: 0.24,
    hair: 'a deep espresso brown with high gloss.',
    prompt:
      'the signature of this look is DOLL-LIKE DOUYIN EYES — clearly visible at a glance even in a small thumbnail. Eyes: very long, spiky, clustered manga-style false lashes on the upper lash line and long separated spikes drawn along the lower lash line, a sharp black winged liner extended well past the outer corner, a saturated dusty-pink to mauve shadow over the lid and around the outer corner and lower lash line, and dense wet-look pink-champagne glitter along the whole under-eye area and the centre of the lid. Skin: porcelain-smooth with a bright refined highlight on the bridge and tip of the nose. Cheeks: a vivid cool pink blush placed high under the eyes. Lips: a crisp, saturated, glossy cherry-red colour, unmistakably red, that keeps the exact original lip shape and outline. Do not enlarge or reshape the eyes; only add makeup. Overall: glamorous, polished and camera-ready — unmistakably made-up, never identical to the bare face. Keep the original skin tone; do not lighten it.',
  },
  {
    id: 'smoky-berry',
    nameKo: '스모키 베리 글램',
    subEn: 'SMOKY BERRY GLAM',
    descKo: '번지듯 깊은 플럼 스모키, 블랙 베리 립. 저녁 약속을 위한 강한 룩',
    descEn: 'A diffused plum smoky eye and a black-berry lip — full glam for the evening',
    mood: 'linear-gradient(150deg, #6b2a4a 0%, #21111d 100%)',
    accent: '#6b2546',
    maskAreas: ['skinInner', 'eyes', 'cheeks', 'lips'],
    glow: 0.1,
    hair: 'a glossy near-black with a warm deep-wine sheen.',
    prompt:
      'the signature of this look is a DEEP PLUM SMOKY EYE with a BLACK-BERRY LIP — both dramatic and clearly visible at a glance even in a small thumbnail. Eyes: a saturated deep plum and charcoal-black shadow smoked over the whole eyelid, past the crease and out toward the temples, equally smoked along the lower lash line, with black kohl liner, a metallic burgundy sheen in the centre of the lid and full dramatic lashes. Lips: a very deep blackened-berry colour with a glossy vinyl finish that keeps the exact original lip shape and outline. Cheeks: a sculpted plum-brown contour-blush under the cheekbones. Skin: velvety and even. Overall: bold, sultry evening glamour, much darker and stronger than an everyday look — unmistakably made-up, never identical to the bare face.',
  },
  {
    id: 'festival-glitter',
    nameKo: '글리터 페스티벌',
    subEn: 'FESTIVAL GLITTER',
    descKo: '눈가와 광대를 수놓은 글리터, 큐빅 포인트, 글로시 핑크 립. 공연과 파티를 위한 룩',
    descEn: 'Glitter and gems over eyes and cheekbones with a glossy pink lip — made for shows and parties',
    mood: 'linear-gradient(150deg, #ffd9f2 0%, #a98bff 55%, #6fd0ff 100%)',
    accent: '#a274e8',
    maskAreas: ['skinInner', 'eyes', 'cheeks', 'lips'],
    glow: 0.28,
    hair: 'a bright rose-brown with a soft pink cast.',
    prompt:
      'the signature of this look is HOLOGRAPHIC GLITTER AND FACE GEMS — impossible to miss even in a small thumbnail. Eyes: chunky holographic pink-lilac-silver glitter packed on the eyelids and swept out over the tops of the cheekbones toward the temples like a scattering of stars, with a clean black winged liner and full lashes. Gems: a neat arc of small clear and pearl face gems placed just under the outer half of each eye. Cheeks: a bright pink blush beneath the glitter. Lips: a high-shine glossy pink with fine sparkle that keeps the exact original lip shape and outline. Skin: glowing and fresh. Overall: joyful, sparkling concert-and-festival makeup — unmistakably made-up, never identical to the bare face.',
  },
]

/** 현재 라인업 9종(순서 = 화면 순서). 2026-12-25 인기 2종(내추럴·K-팝)을 앞에 두고 나머지 7종을 교체. 빠진 11종은 ALL_MAKEUP_STYLES 에
 *  남아 있다 — /looks/{id}/ 색인과 옛 링크(?style=)를 지키기 위해서다. */
const CURRENT_IDS: MakeupStyleId[] = ['natural-glow', 'kpop-idol', 'date-soft', 'wedding-guest', 'wedding-bride', 'id-photo', 'douyin', 'smoky-berry', 'festival-glitter']
export const MAKEUP_STYLES: MakeupStyle[] = CURRENT_IDS.map((id) => ALL_MAKEUP_STYLES.find((s) => s.id === id)!)
export const ARCHIVED_STYLES: MakeupStyle[] = ALL_MAKEUP_STYLES.filter((s) => !CURRENT_IDS.includes(s.id))

/** 보관 룩의 옛 링크(?style=)·추천은 같은 계열의 지금 룩으로 보낸다. 값은 반드시 CURRENT_IDS 안의 룩(한 단계만 따라간다). */
export const ARCHIVED_SUCCESSOR: Partial<Record<MakeupStyleId, MakeupStyleId>> = {
  'blush-draping': 'date-soft',
  'spring-blush': 'date-soft',
  'summer-glow': 'natural-glow',
  'cloud-skin': 'id-photo',
  'autumn-berry': 'wedding-guest',
  'winter-frost': 'wedding-bride',
  'metallic-eye': 'festival-glitter',
  'maximalist-eye': 'festival-glitter',
  'bold-lip': 'douyin',
  'blood-lip': 'smoky-berry',
  grunge: 'smoky-berry',
}
/** 어떤 룩 id 가 와도 지금 고를 수 있는 룩으로 */
export const liveLook = (id: MakeupStyleId): MakeupStyleId => (CURRENT_IDS.includes(id) ? id : ARCHIVED_SUCCESSOR[id] ?? 'natural-glow')

export const styleById = (id: MakeupStyleId): MakeupStyle =>
  ALL_MAKEUP_STYLES.find((s) => s.id === id) ?? MAKEUP_STYLES[0]

// ── 얼굴 보존(face-lock) 프리앰블 — whole-face 편집용(옛 9룩 방식 복원). ──
// 마스크가 없으므로 얼굴 동일성은 전적으로 프롬프트에 위임한다(얼굴 변형 리스크 감수).
// 옛 analyze.ts(c34fb09) FACE_LOCK_MAKEUP 문구를 단일 라인업으로 이식.
const FACE_LOCK_WHOLEFACE =
  'ABSOLUTE FACE LOCK — HIGHEST PRIORITY. DO NOT generate a new face. DO NOT re-draw or reshape the face. ' +
  'Use the EXACT pixels of the original face and composite makeup ON TOP as an overlay. Keep identity, bone ' +
  'structure, eye shape and size, nose, mouth, jawline, cheekbones, forehead, hairline, ears, face width and ' +
  'length, skin texture, moles, freckles and scars 100% IDENTICAL. Keep the SAME hairstyle — same cut, length, ' +
  'volume, parting, strand flow and hairline (only the hair COLOUR changes, as specified below; do not restyle, ' +
  'lengthen, shorten or add hair). Keep the SAME clothing, background, ' +
  'lighting, pose, expression, framing and composition. The result MUST be unmistakably the SAME individual — ' +
  'not a similar-looking or prettier person. Do not add any text, numbers, labels or watermark. If teeth show, ' +
  'keep them white and clean.'

/**
 * whole-face 편집 프롬프트(옛 9룩 방식, 마스크 없음). 사진 전체를 재생성하되
 * FACE_LOCK 프리앰블로 얼굴 동일성을 지시한다. MakeupFlow whole-face 경로가 사용.
 */
export function promptWholeFace(style: Pick<MakeupStyle, 'subEn' | 'prompt' | 'hair'>): string {
  return (
    `You are a top makeup artist. Edit this selfie photo to apply the "${style.subEn}" makeup look. ` +
    `${FACE_LOCK_WHOLEFACE}\n\n` +
    'Keep the exact same image aspect ratio, framing and crop as the input photo — do not zoom, pad, ' +
    'letterbox or change the composition; the output must have the same proportions as the input.\n\n' +
    `First, ${BASE_RETOUCH}. Then apply the makeup: ${style.prompt}\n\n` +
    // 헤어 컬러도 룩의 일부 — 염색만 하고 헤어 "형태"는 손대지 않는다(헤어라인이 움직이면 동일인이 아니게 됨).
    // hair 가 비면(럭키 메이크업) 염색 없이 메이크업만 — 머리색은 원본 그대로.
    (style.hair ? `Then dye the hair: ${style.hair}${HAIR_RULE} Recolour ONLY — keep the exact same hairstyle, cut, length, volume, ` +
    'parting, strand-by-strand flow and hairline as the original photo. The dye must look like real salon-dyed ' +
    'hair with natural shine, depth and darker roots — not a flat colour overlay, not a wig. Keep the eyebrows ' +
    'their natural colour unless the look says otherwise.\n\n'
    : 'Do not change the hair at all: keep the exact same hair colour and hairstyle as the original photo.\n\n') +
    'By default give the lips a naturally glossy, hydrated sheen with a soft healthy shine (unless this ' +
    'specific look calls for a matte finish). ' +
    'Again: keep the original face pixels unchanged — only the makeup (and the hair colour, if specified above) changes. ' +
    'Photorealistic and natural.'
  )
}

/**
 * 마스크(부분 편집) 프롬프트 — Stage 2(MediaPipe) 경로용. 현재 whole-face 복원에선
 * 미사용이나 코드 보존을 위해 유지한다. base()가 "마스크 영역 안에서만" 문구로 감싼다.
 */
export function promptFor(style: MakeupStyle): string {
  return base(style.prompt)
}
