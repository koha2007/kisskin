// 고민별 추천 (2026-12-25) — 이유 → 방법 → 제품 3개 → 내 얼굴로 보기 → 더 읽을 글
// 문구 규칙: 직접 써 본 후기처럼 쓰지 않는다(공개 정보 정리) · 효능 표현 금지 · 순위·평점 없음.
// 제품은 우리 제품 소개(/products/{slug}/)가 있는 것만. cons(아쉬운 점)는 제품 소개와 어긋나지 않게.
import type { MakeupStyleId } from '../makeup/styles'

type T = { ko: string; en: string }
export interface ConcernProduct { slug: string; brand: T; name: T; fit: T; con: T; searchKo: string; searchEn: string }
export interface Concern {
  slug: string
  title: T; card: T; desc: T
  /** 검색 결과용 */
  seoTitle: T; seoDesc: T; keywords: T
  look: MakeupStyleId; img: string
  why: T[]
  steps: { title: T; body: T; cls?: string }[]
  products: ConcernProduct[]
  more: { path: string; title: T; koOnly?: boolean }[]
  updated: string
}

export const CONCERNS: Concern[] = [
  {
    slug: 'lipstick-wont-last',
    title: { ko: '립스틱이 자꾸 지워져요', en: 'My lipstick keeps wearing off' },
    card: { ko: '립이 금방 지워질 때', en: 'Lipstick wears off' },
    desc: { ko: '밥 먹고 나면 가운데만 비는 이유와, 오래 남게 바르는 순서', en: 'Why the centre fades first, and an order that makes color stay' },
    seoTitle: { ko: '립스틱 안 지워지게 바르는 법 — 지속력 순서와 립 제품 3가지', en: 'How to Make Lipstick Last — the Right Order, and 3 Lip Products' },
    seoDesc: { ko: '립스틱이 가운데부터 지워지는 이유, 유분 닦기부터 티슈로 눌러 덧바르기까지 네 단계, 그리고 틴트·매트 립·립 매터를 누구에게 맞는지로 비교했어요.', en: 'Why lipstick fades from the centre, four steps from blotting to layering, and how a tint, a matte liquid and a mattifier compare by who they suit.' },
    keywords: { ko: '립스틱 안 지워지게, 립 지속력, 오래가는 립, 안 묻어나는 립, 립 매터', en: 'how to make lipstick last, long lasting lipstick, transfer proof lip, lip stain' },
    look: 'wedding-guest', img: '/products/kylie-cosmetics-matte-liquid-lipstick.webp',
    why: [
      { ko: '립스틱은 입술 표면에 얹혀 있어서 컵이나 음식의 기름에 쉽게 녹아요. 입술 안쪽은 침과 마찰까지 더해져 가장 먼저 비어요.', en: 'Lipstick sits on the surface, so oil from food and the rim of a cup lift it off. The inner lip also meets saliva and friction, so it goes first.' },
      { ko: '바르기 직전에 립밤을 두껍게 바르면 색이 입술에 붙지 못하고 미끄러져요.', en: 'A thick layer of balm right before color makes the pigment slide instead of grip.' },
    ],
    steps: [
      { title: { ko: '립밤은 10분 먼저, 바르기 전에 닦기', en: 'Balm 10 minutes early, then wipe it off' }, body: { ko: '화장을 시작할 때 립밤을 바르고, 립 순서가 오면 티슈로 눌러 기름기를 없애요.', en: 'Put balm on when you start your makeup. When it is time for lips, press a tissue on them to lift the oil.' }, cls: 'long-lasting-lipstick' },
      { title: { ko: '립 라이너로 안쪽까지 채우기', en: 'Fill the whole lip with liner' }, body: { ko: '선만 그리지 말고 입술 전체를 옅게 채워요. 립스틱이 지워져도 비슷한 색이 남아요.', en: 'Shade in the entire lip lightly, not only the edge. When lipstick fades, a close color is still there.' }, cls: 'lip-liner-basics' },
      { title: { ko: '얇게 바르고 티슈로 누른 뒤 한 번 더', en: 'One thin coat, blot, one more' }, body: { ko: '두껍게 한 번보다 얇게 두 번이 오래가요. 첫 겹을 티슈로 살짝 눌러 여분을 덜어 내고 다시 발라요.', en: 'Two thin coats outlast one thick one. Blot the first to lift the excess, then apply again.' } },
      { title: { ko: '티슈 위로 파우더 톡톡', en: 'Powder through a tissue' }, body: { ko: '얇은 티슈 한 겹을 입술에 대고 그 위로 투명 파우더를 가볍게 눌러요. 직접 바르면 텁텁해지기 쉬워요.', en: 'Hold a single ply of tissue over the lips and press translucent powder on top. Straight on the lip it can look chalky.' } },
    ],
    products: [
      { slug: 'romand-lip-matter', brand: { ko: '롬앤', en: 'rom&nd' }, name: { ko: '립 매터', en: 'Lip Matter' }, fit: { ko: '이미 가진 촉촉한 립을 보송하게 바꾸고 싶은 사람', en: 'You already own creamy lipsticks and want them to set matte' }, con: { ko: '많이 바르면 텁텁하게 느껴질 수 있어요', en: 'Too much can feel heavy' }, searchKo: '롬앤 립 매터', searchEn: 'romand lip matter' },
      { slug: 'kylie-cosmetics-matte-liquid-lipstick', brand: { ko: '카일리 코스메틱', en: 'Kylie Cosmetics' }, name: { ko: '매트 리퀴드 립스틱', en: 'Matte Liquid Lipstick' }, fit: { ko: '선명한 색이 또렷하게 남는 매트 립을 좋아하는 사람', en: 'You like a bold matte color that stays put' }, con: { ko: '입술이 건조하면 당길 수 있어요', en: 'Can feel dry on already dry lips' }, searchKo: '매트 리퀴드 립스틱', searchEn: 'Kylie matte liquid lipstick' },
      { slug: 'laneige-juicepop-box-lip-tint', brand: { ko: '라네즈', en: 'LANEIGE' }, name: { ko: '주스팝 박스 립 틴트', en: 'Juice Pop Box Lip Tint' }, fit: { ko: '매트는 부담스럽고 물든 색이 남으면 좋겠는 사람', en: 'Matte is not for you, but you want a stain left behind' }, con: { ko: '광택이 있어 컵에 묻을 수 있어요', en: 'The shine can transfer to a cup' }, searchKo: '라네즈 주스팝 립 틴트', searchEn: 'Laneige juice pop box lip tint' },
    ],
    more: [
      { path: '/class/long-lasting-lipstick/', title: { ko: '클래스: 오래가는 립 바르기', en: 'Class: long-lasting lipstick' } },
      { path: '/guides/lipstick-stay-all-day-7-tips/', title: { ko: '립스틱을 하루 종일 유지하는 7가지 방법', en: '7 ways to keep lipstick on all day' } },
      { path: '/reviews/global-bestseller-lipstick-top-10/', title: { ko: '글로벌 인기 립스틱 10가지 비교', en: '10 best-selling lipsticks compared' } },
    ],
    updated: '2026-12-25',
  },
  {
    slug: 'cushion-caking',
    title: { ko: '쿠션이 들뜨고 갈라져요', en: 'My cushion cakes and cracks' },
    card: { ko: '쿠션이 들뜰 때', en: 'Cushion looks cakey' },
    desc: { ko: '피부 탓이 아니라 양과 순서 문제일 때가 많아요', en: 'Often it is the amount and the order, not your skin' },
    seoTitle: { ko: '쿠션 들뜸 없이 바르는 법 — 원인, 4단계, 피부별 쿠션 3가지', en: 'Why Your Cushion Looks Cakey — 4 Fixes and 3 Cushions by Skin Type' },
    seoDesc: { ko: '쿠션이 들뜨고 갈라지는 이유와 기초 흡수 시간, 퍼프 양 조절, 두드리는 방향, 수정 방법. 건성·복합성·지성에 맞는 쿠션 3가지도 비교했어요.', en: 'What makes cushion foundation cake, plus fixes for skincare wait time, puff amount, tapping and touch-ups. Three cushions compared by skin type.' },
    keywords: { ko: '쿠션 들뜸, 쿠션 안 뜨게 바르는 법, 화장 갈라짐, 쿠션 추천, 건성 쿠션, 지성 쿠션', en: 'cakey cushion foundation, how to apply cushion, foundation separating, best cushion for dry skin' },
    look: 'natural-glow', img: '/products/tirtir-mask-fit-red-cushion.webp',
    why: [
      { ko: '스킨케어가 다 스며들기 전에 쿠션을 올리면 두 층이 섞이면서 밀려요.', en: 'If skincare has not settled, the cushion mixes with it and pills.' },
      { ko: '퍼프에 많이 묻혀 한 번에 바르면 남은 양이 주름과 각질 사이에 모여 갈라져 보여요.', en: 'Too much product in one go collects in lines and dry patches, and that is what looks cracked.' },
    ],
    steps: [
      { title: { ko: '크림을 바르고 5분 기다리기', en: 'Wait five minutes after cream' }, body: { ko: '손등을 볼에 댔을 때 미끄럽지 않으면 준비가 된 거예요. 남은 기름기는 티슈로 한 번 눌러요.', en: 'You are ready when the back of your hand no longer slips on your cheek. Press off any leftover oil with a tissue.' }, cls: 'skin-prep' },
      { title: { ko: '퍼프는 3분의 1만 묻히기', en: 'Load only a third of the puff' }, body: { ko: '뚜껑 안쪽에 한 번 덜어 낸 다음 얼굴 가운데부터 시작해요. 바깥쪽은 퍼프에 남은 양이면 충분해요.', en: 'Tap off the extra inside the lid and start from the centre of the face. What is left on the puff is enough for the edges.' }, cls: 'how-to-use-cushion' },
      { title: { ko: '밀지 말고 톡톡, 얇게 두 번', en: 'Tap, never drag, in two thin layers' }, body: { ko: '문지르면 각질이 일어나요. 가릴 곳만 한 번 더 두드리고, 나머지는 컨실러로 점처럼 가려요.', en: 'Rubbing lifts flakes. Tap a second layer only where you need it, and spot-conceal the rest.' }, cls: 'foundation-not-cakey' },
      { title: { ko: '수정은 닦고 나서', en: 'Clean before you touch up' }, body: { ko: '기름종이나 티슈로 유분을 누르고 들뜬 곳을 면봉으로 정리한 뒤, 아주 적은 양만 더해요.', en: 'Blot oil, tidy the lifted area with a cotton bud, then add a very small amount.' } },
    ],
    products: [
      { slug: 'tirtir-mask-fit-red-cushion', brand: { ko: '티르티르', en: 'TIRTIR' }, name: { ko: '마스크 핏 레드 쿠션', en: 'Mask Fit Red Cushion' }, fit: { ko: '중건성이고 촉촉한 마무리를 좋아하는 사람', en: 'Normal to dry skin and you like a dewy finish' }, con: { ko: '보송한 마무리를 원하면 맞지 않을 수 있어요', en: 'Not the one if you want a matte finish' }, searchKo: '티르티르 레드 쿠션', searchEn: 'TIRTIR mask fit red cushion' },
      { slug: 'espoir-pro-tailor-be-velvet-cover-cushion-new-class', brand: { ko: '에스쁘아', en: 'espoir' }, name: { ko: '비벨벳 커버 쿠션', en: 'Be Velvet Cover Cushion' }, fit: { ko: '복합성·지성이고 얇은 세미 매트를 좋아하는 사람', en: 'Combination or oily skin and you like a thin semi-matte' }, con: { ko: '건성이면 기초를 충분히 바른 뒤 써야 해요', en: 'Dry skin needs a well-moisturised base first' }, searchKo: '에스쁘아 비벨벳 쿠션', searchEn: 'espoir be velvet cover cushion' },
      { slug: 'banila-co-covericious-ultimate-cover-cushion', brand: { ko: '바닐라코', en: 'BANILA CO' }, name: { ko: '커버리셔스 얼티밋 커버 쿠션', en: 'Covericious Ultimate Cover Cushion' }, fit: { ko: '가벼운 느낌에 중간 커버를 찾는 사람', en: 'You want a light feel with medium coverage' }, con: { ko: '옷이나 마스크에 묻을 수 있어요', en: 'May transfer onto clothes or a mask' }, searchKo: '바닐라코 커버리셔스 쿠션', searchEn: 'banila co covericious cushion' },
    ],
    more: [
      { path: '/class/foundation-not-cakey/', title: { ko: '클래스: 안 뜨는 베이스', en: 'Class: foundation that doesn’t cake' } },
      { path: '/reviews/cushion-foundation-comparison-best-5/', title: { ko: '쿠션 5가지 비교', en: '5 cushions compared' } },
      { path: '/guides/natural-no-makeup-makeup/', title: { ko: '안 한 듯한 노메이크업 메이크업', en: 'No-makeup makeup, step by step' } },
    ],
    updated: '2026-12-25',
  },
  {
    slug: 'where-to-put-blush',
    title: { ko: '블러셔를 어디에 발라야 할지 모르겠어요', en: 'I don’t know where blush goes' },
    card: { ko: '블러셔 위치를 모를 때', en: 'Where to put blush' },
    desc: { ko: '얼굴형 다섯 가지에 맞는 볼 위치', en: 'Placement for five face shapes' },
    seoTitle: { ko: '얼굴형별 블러셔 위치 — 둥근형·긴 얼굴·하트형 바르는 법', en: 'Where to Put Blush for Your Face Shape — Round, Long, Heart & More' },
    seoDesc: { ko: '블러셔 위치만 바꿔도 얼굴이 달라 보여요. 계란형, 둥근형, 각진형, 긴 얼굴, 하트형에 맞는 볼 위치와 바르는 순서, 크림·리퀴드·파우더 고르는 법.', en: 'Blush placement for oval, round, square, long and heart-shaped faces, how to apply it in four steps, and how liquid, balm and powder differ.' },
    keywords: { ko: '블러셔 위치, 얼굴형별 블러셔, 볼터치 바르는 법, 둥근 얼굴 블러셔, 긴 얼굴 블러셔', en: 'where to put blush, blush placement by face shape, blush for round face, blush for long face' },
    look: 'date-soft', img: '/products/rare-beauty-soft-pinch-liquid-blush.webp',
    why: [
      { ko: '블러셔는 시선이 멈추는 자리를 정해요. 같은 색도 옆으로 바르면 얼굴이 짧아 보이고, 위로 올리면 갸름해 보여요.', en: 'Blush decides where the eye stops. The same color makes a face look shorter when swept across, and slimmer when swept up.' },
      { ko: '볼 한가운데에만 동그랗게 바르는 방법이 모두에게 맞지는 않아요.', en: 'A round dot on the apples does not suit everyone.' },
    ],
    steps: [
      { title: { ko: '내 얼굴형 확인하기', en: 'Check your face shape' }, body: { ko: '셀카로 1분이면 알 수 있어요. 두 유형이 섞여 있으면 더 가까운 쪽부터 따라 해요.', en: 'A selfie tells you in a minute. If you are a blend, start with the closer one.' }, cls: 'blush-placement-face-shape' },
      { title: { ko: '시작점은 눈동자 바깥, 콧방울보다 위', en: 'Start outside the pupil, above the nostril' }, body: { ko: '코에 가까이 붙이거나 콧방울 아래로 내려오면 얼굴이 처져 보일 수 있어요.', en: 'Too close to the nose or below the nostril line can pull the face down.' } },
      { title: { ko: '얼굴형에 맞는 방향으로 펴기', en: 'Blend in the direction your shape needs' }, body: { ko: '둥근형은 관자놀이 쪽으로 비스듬히, 긴 얼굴은 가로로, 각진형은 볼 가운데 둥글게, 하트형은 광대 아래 옅게, 계란형은 원하는 자리에.', en: 'Round: diagonally toward the temples. Long: straight across. Square: round and central. Heart: softly under the cheekbone. Oval: wherever you like.' } },
      { title: { ko: '적게 시작해서 겹치기', en: 'Start light and build' }, body: { ko: '손등에 한 번 덜고 바르세요. 진해졌으면 쿠션 퍼프에 남은 양으로 눌러 풀어요.', en: 'Tap off on the back of your hand first. Too much? Press over it with what is left on your cushion puff.' } },
    ],
    products: [
      { slug: 'rare-beauty-soft-pinch-liquid-blush', brand: { ko: '레어 뷰티', en: 'Rare Beauty' }, name: { ko: '소프트 핀치 리퀴드 블러쉬', en: 'Soft Pinch Liquid Blush' }, fit: { ko: '선명한 색을 한두 방울로 끝내고 싶은 사람', en: 'You want strong color from a drop or two' }, con: { ko: '색이 강해서 양 조절이 필요해요', en: 'Very pigmented, so go slowly' }, searchKo: '레어뷰티 리퀴드 블러쉬', searchEn: 'Rare Beauty soft pinch liquid blush' },
      { slug: 'lilybyred-love-beam-cheek-balm-06-peach-beam', brand: { ko: '릴리바이레드', en: 'lilybyred' }, name: { ko: '러브빔 치크밤 06 복숭빔', en: 'Luv Beam Cheek Balm 06 Peach Beam' }, fit: { ko: '손으로 톡톡 바르는 피치색을 찾는 사람', en: 'You like to dab on a soft peach with your fingers' }, con: { ko: '더운 날에는 밀릴 수 있어요', en: 'Can slip in hot weather' }, searchKo: '릴리바이레드 치크밤', searchEn: 'lilybyred luv beam cheek balm' },
      { slug: 'romand-better-than-cheek-n02-vine-nude', brand: { ko: '롬앤', en: 'rom&nd' }, name: { ko: '베러 댄 치크 N02 바인 누드', en: 'Better Than Cheek N02 Vine Nude' }, fit: { ko: '따뜻한 톤에 차분한 누드 볼을 좋아하는 사람', en: 'Warm-toned skin and you like a quiet nude cheek' }, con: { ko: '쿨톤 피부에는 노랗게 보일 수 있어요', en: 'Can look yellow on cool-toned skin' }, searchKo: '롬앤 베러 댄 치크', searchEn: 'romand better than cheek' },
    ],
    more: [
      { path: '/class/blush-placement-face-shape/', title: { ko: '클래스: 얼굴형별 블러셔 위치', en: 'Class: blush placement by face shape' } },
      { path: '/tools/face-shape/', title: { ko: '내 얼굴형 재 보기', en: 'Measure your face shape' } },
      { path: '/guides/face-contour-by-shape/', title: { ko: '얼굴형별 윤곽 메이크업', en: 'Contour by face shape' }, koOnly: true },
      { path: '/class/contour-face-shape/', title: { ko: '클래스: 얼굴형별 음영', en: 'Class: contour by face shape' } },
    ],
    updated: '2026-12-25',
  },
]
export const concernBySlug = (slug: string) => CONCERNS.find((c) => c.slug === slug)
