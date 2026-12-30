// 네 화면 공통 "자주 묻는 것" — 항상 DOM 에 있다(<details>). 검색엔진도 읽는다.
type Page = 'booth' | 'crew' | 'cells' | 'caricature' | 'stickers'
type QA = [string, string]
const KO: Record<Page, QA[]> = {
  booth: [
    ['정말 무료예요?', '네. 찍기, 배경 바꾸기, 프레임과 스티커, 저장까지 모두 무료이고 가입도 필요 없어요. 크레딧은 AI로 새로 그리는 기능에만 써요.'],
    ['몇 명까지 찍을 수 있어요?', '여덟 명까지 권해요. 혼자면 세로 네 칸, 2~4명은 가로 두 칸, 5~8명은 크게 한 칸이 얼굴이 가장 잘 나와요.'],
    ['배경은 어떻게 바뀌어요?', '휴대폰 안에서 사람만 남기고 배경을 지운 뒤, 고른 배경 16가지 중 하나를 넣어요. 벽 앞에서 한 걸음 떨어져 밝게 찍으면 가장 깔끔해요.'],
    ['사진이 한 장뿐인데 네 칸을 만들 수 있어요?', '네. 한 장을 고르고 "이 사진으로 4칸 채우기"를 누르면 칸마다 다른 배경이 들어가요.'],
    ['어떻게 꾸밀 수 있어요?', '사람 둘레 테두리, 프레임 18가지, 사진 톤 8가지, 스티커 32가지, 글씨와 낙서 펜을 무료로 쓸 수 있어요.'],
    ['사진이 서버에 올라가나요?', '아니요. 스티커 사진은 사용하는 기기 안에서만 만들어져요.'],
  ],
  crew: [
    ['어떤 사진이 좋아요?', '한 명만 나온 밝은 정면 사진이 좋아요. 얼굴이 크게 나올수록 더 닮게 나와요.'],
    ['친구 사진을 써도 되나요?', '만 18세 이상이고 사진을 써도 된다고 허락한 친구만 넣어 주세요. 연예인이나 모르는 사람의 사진은 쓸 수 없어요.'],
    ['몇 컷이 나와요?', '2~4명은 포즈가 다른 네 컷, 5~8명은 두 줄로 선 큰 사진 한 컷이 나와요.'],
    ['얼굴이 다르게 나오면요?', '그림을 새로 그리는 방식이라 조금 다를 수 있어요. 더 밝고 정면인 사진으로 바꾸면 나아져요. 만들기에 실패하면 크레딧은 바로 돌려드려요.'],
  ],
  cells: [
    ['혼자서도 되나요?', '네. 내 사진 한 장으로 네 가지 메이크업을 한 장에 담아요.'],
    ['친구끼리 자리를 바꿀 수 있나요?', '사진의 손잡이를 끌어 다른 칸에 놓으면 두 사진이 바뀌어요. 칸을 고르고 "자리 바꾸기"를 눌러도 돼요.'],
    ['메이크업은 몇 가지예요?', '내추럴 글로우부터 글리터 페스티벌까지 9가지예요. 완성한 뒤 바르는 방법도 볼 수 있어요.'],
    ['친구 사진을 써도 되나요?', '만 18세 이상이고 허락한 친구만 넣어 주세요. 사진은 만든 뒤 바로 버리고 저장하지 않아요.'],
  ],
  caricature: [
    ['무료로 해 볼 수 있어요?', '가입하면 크레딧 2개를 무료로 드려요. 캐리커처 2장(1장에 크레딧 1)을 만들 수 있어요. 가입 전에는 모델 샘플로 비교해 보세요.'],
    ['내 사진은 저장되나요?', '그림을 그리는 데만 쓰고 바로 버려요. 완성한 그림은 사용하는 기기에만 남아요.'],
    ['얼마나 과장돼요?', '귀엽게, 재밌게, 확 과장 중에서 골라요. 어느 쪽이든 놀리는 그림이 아니라 닮고 기분 좋은 그림이 되게 그려요.'],
  ],
  stickers: [
    ['카카오톡에서 쓸 수 있어요?', '저장한 그림을 채팅방에 사진처럼 보내면 돼요. 카카오톡 이모티콘 목록에 등록되는 것은 아니에요.'],
    ['움직이는 이모티콘은 어떻게 만들어요?', '16개를 만든 뒤 "움직이는 GIF"를 고르면 표정마다 다른 움직임이 들어가요. 크레딧이 더 들지 않아요. 키스인스킨 앱에서는 최신 버전으로 업데이트해야 저장할 수 있어요.'],
    ['GIF를 보냈는데 멈춰 있어요', '카톡에서 사진을 고를 때 화질을 "원본"으로 바꾸거나 "이것만 채팅방에 보내기"로 보내 보세요. 일반 화질로 보내면 멈춘 사진으로 바뀔 수 있어요. 채팅 앱에 따라 눌러야 움직이기도 해요.'],
    ['배경이 검게 나와요', '채팅 앱이 투명한 그림을 일반 사진으로 바꾸면서 빈 곳을 검게 채우기 때문이에요. 배경을 "채팅방 색"으로 저장하면 카톡 기본 채팅방에서 배경이 없는 것처럼 보여요.'],
    ['무료로 만들 수 있어요?', '한 세트 16개에 크레딧 2개가 들어요. 가입하면 무료 크레딧 2개를 드려서 한 세트를 만들 수 있어요.'],
    ['이모티콘으로 팔 수 있나요?', '메신저마다 AI로 만든 그림을 제한하기도 하니 등록 전에 그곳의 기준을 확인해 주세요. 친구, 가족과의 채팅에 쓰기 좋게 만든 기능이에요.'],
    ['내 사진은 저장되나요?', '그림을 그리는 데만 쓰고 바로 버려요. 완성한 이모티콘은 사용하는 기기에만 남아요.'],
  ],
}
const EN: Record<Page, QA[]> = {
  booth: [
    ['Is it really free?', 'Yes. Shooting, swapping backgrounds, frames, stickers and saving are all free, with no sign-up. Credits are only for features where AI draws something new.'],
    ['How many people fit?', 'Up to eight works best. Solo gets four tall photos, 2 to 4 people get two wide ones, and 5 to 8 people get one big photo.'],
    ['How does the background change?', 'Your phone keeps the people, clears the background and drops in one of 16 backdrops. Stand a step away from the wall in good light for the cleanest edges.'],
    ['Can I make a strip from one photo?', 'Yes. Pick your photo and tap “Fill all 4”. Each spot gets a different background.'],
    ['What can I decorate with?', 'Outlines around you, 18 frames, 8 photo tones, 32 stickers, text and a drawing pen, all free.'],
    ['Are my photos uploaded?', 'No. Photo strips are made entirely on your device.'],
  ],
  crew: [
    ['Which photos work best?', 'A bright, front-facing photo with one person in it. The bigger the face, the closer the likeness.'],
    ['Can I use my friends’ photos?', 'Only friends who are 18 or older and said yes. Celebrities and strangers aren’t allowed.'],
    ['How many pictures do I get?', '2 to 4 people get four photos with different poses. 5 to 8 people get one big photo in two rows.'],
    ['What if a face looks off?', 'The picture is newly drawn, so small differences can happen. A brighter, straighter photo helps. If it fails, your credits come right back.'],
  ],
  cells: [
    ['Can I do it alone?', 'Yes. One photo of you becomes four makeup looks on one sheet.'],
    ['Can we swap places?', 'Drag the handle on a photo onto another cell and the two switch. You can also pick a cell and tap “Swap places”.'],
    ['How many looks are there?', 'Nine, from Natural Glow to Festival Glitter. You can see how to do each one afterwards.'],
    ['Can I use my friends’ photos?', 'Only friends who are 18 or older and said yes. Photos are discarded right after the picture is made.'],
  ],
  caricature: [
    ['Can I try it for free?', 'New members get 2 free credits, enough for two caricatures (1 credit each). Before that, compare the model samples.'],
    ['Do you keep my photo?', 'It’s used only to draw your picture, then discarded. Finished pictures stay on your device.'],
    ['How exaggerated does it get?', 'Pick cute, funny or extreme. All three aim for a likeness that makes you smile, never a mean one.'],
  ],
  stickers: [
    ['Can I use them in WhatsApp, iMessage or KakaoTalk?', 'Yes. Save them and send them like photos or GIFs. They aren’t added to an app’s own sticker store.'],
    ['How do I make moving stickers?', 'Make your 16, then pick “Moving GIF”. Each mood gets its own motion at no extra cost. In the kissinskin app, update to the newest version first.'],
    ['Why isn’t my GIF moving?', 'Send it in original quality, or use “Send this one to a chat”. Standard quality can turn it into a still photo, and some chat apps play a GIF only after a tap.'],
    ['Why is the background black?', 'Chat apps can convert a clear picture into a regular photo and fill the empty area with black. Save it with “Chat blue” or “Lilac” instead.'],
    ['Is it free?', 'A set of 16 takes 2 credits. New members get 2 free credits, enough for one set.'],
    ['Can I sell them as a sticker pack?', 'Some stores limit AI-made art, so check their rules first. These are made for chats with friends and family.'],
    ['Do you keep my photo?', 'It’s used only to draw your stickers, then discarded. Finished stickers stay on your device.'],
  ],
}

export function BoothFaq({ isEn, page }: { isEn: boolean; page: Page }) {
  return (
    <div className="border-t border-line bg-[#fbf8fa]">
      <div className="rd-container max-w-[860px] py-12 md:py-16">
        <h2 className="text-[24px] font-extrabold md:text-3xl">{isEn ? 'Good to know' : '자주 묻는 것'}</h2>
        <div className="mt-4 divide-y divide-line border-y border-line">
          {(isEn ? EN : KO)[page].map(([q, a]) => (
            <details key={q} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 text-[16px] font-bold [&::-webkit-details-marker]:hidden">{q}<span className="material-symbols-outlined shrink-0 group-open:rotate-180" aria-hidden="true">expand_more</span></summary>
              <p className="pb-5 text-[15px] leading-relaxed text-muted break-keep">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  )
}
