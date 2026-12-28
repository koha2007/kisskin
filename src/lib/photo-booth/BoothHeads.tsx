// <head> — 스티커 사진 3종 · 캐리커처 (2026-12-26). 검색어: "인생네컷 만들기"는 상표라 쓰지 않고 "네컷 사진"·"스티커 사진"·"캐리커처"로.
import { Base } from '../paint/PaintHeads'

export function StickerPhotoHead({ isEn }: { isEn: boolean }) {
  return isEn ? (
    <Base path="/sticker-photo/" isEn image="/sticker-photo/og.jpg" schemaName="Photo Booth"
      title="Free Online Photo Booth — Korean Photo Strip With 16 Backgrounds | kissinskin"
      desc="Take a Korean-style photo strip on your phone, solo or with up to 8 friends. Swap in 16 backgrounds, add frames and stickers, and save free. No sign-up, and photos stay on your device."
      keywords="online photo booth, korean photo booth, photo strip maker, 4 cut photo, photo booth background, free photo booth" />
  ) : (
    <Base path="/sticker-photo/" isEn={false} image="/sticker-photo/og.jpg" schemaName="스티커 사진"
      title="스티커 사진 무료로 찍기 — 네컷 사진 배경 16가지 | 키스인스킨"
      desc="휴대폰으로 네컷 사진을 찍고 하늘, 레드 커튼, 비행기, 벚꽃길까지 배경 16가지로 바꿔 보세요. 혼자서도 여덟 명도, 프레임과 스티커까지 무료. 가입 없이, 사진은 내 기기 안에서만."
      keywords="스티커 사진, 네컷 사진, 네컷 사진 만들기, 온라인 스티커 사진, 셀프 사진 부스, 사진 배경 바꾸기, 키스인스킨" />
  )
}
export function CrewPhotoHead({ isEn }: { isEn: boolean }) {
  return isEn ? (
    <Base path="/sticker-photo/friends/" isEn image="/sticker-photo/og-friends.jpg" schemaName="Group Shot From Selfies"
      title="AI Group Photo From Separate Selfies — 2 to 8 Friends | kissinskin"
      desc="Friends in different places? Add one face photo each and get a photo-booth shoot together: four poses for up to 4 people, one big photo for up to 8. Pick the mood and background."
      keywords="ai group photo, combine selfies into group photo, group photo maker, add friend to photo, ai photo booth" />
  ) : (
    <Base path="/sticker-photo/friends/" isEn={false} image="/sticker-photo/og-friends.jpg" schemaName="얼굴 사진으로 모이기"
      title="얼굴 사진으로 단체 사진 만들기 — 2~8명 AI 합성 | 키스인스킨"
      desc="멀리 있는 친구도 얼굴 사진 한 장이면 한자리에 모여요. 4명까지는 포즈가 다른 네 컷, 8명까지는 큰 단체 사진 한 컷. 분위기와 배경을 골라 만들어요."
      keywords="단체 사진 합성, 사진 합치기, AI 단체 사진, 친구 사진 합성, AI 네컷, 우정 사진, 키스인스킨" />
  )
}
export function CellMakeupHead({ isEn }: { isEn: boolean }) {
  return isEn ? (
    <Base path="/sticker-photo/makeup/" isEn image="/sticker-photo/og-makeup.jpg" schemaName="A New Look in Every Photo"
      title="AI Makeup Photo Strip — A Different Look in Every Photo | kissinskin"
      desc="Turn one selfie into four makeup looks, or give up to six friends a look each on one photo sheet. Choose from 9 K-beauty looks and drag photos to swap places."
      keywords="ai makeup photo, makeup photo strip, friends makeup photo, k-beauty makeup filter, ai photo booth makeup" />
  ) : (
    <Base path="/sticker-photo/makeup/" isEn={false} image="/sticker-photo/og-makeup.jpg" schemaName="칸마다 다른 메이크업"
      title="칸마다 다른 메이크업 네컷 — 혼자서도 친구 6명까지 | 키스인스킨"
      desc="내 사진 한 장으로 메이크업 네 가지를, 친구 여섯 명이면 여섯 가지를 한 장에 담아요. 9가지 K-뷰티 룩 중에 골라 칸마다 정하고, 사진은 끌어서 자리를 바꿔요."
      keywords="AI 메이크업 사진, 네컷 메이크업, 친구 메이크업 사진, 메이크업 합성, 우정 사진, 키스인스킨" />
  )
}
export function CaricatureHead({ isEn }: { isEn: boolean }) {
  return isEn ? (
    <Base path="/caricature/" isEn image="/caricature/og.jpg" schemaName="AI Caricature"
      title="AI Caricature Maker — Turn a Selfie Into Oil, Cartoon or Ink | kissinskin"
      desc="Turn a selfie into a caricature in oil, cartoon or ink, from cute to extreme. Compare samples first, then draw your own in about 20 seconds. New members get 2 free credits."
      keywords="ai caricature, caricature maker, photo to caricature, cartoon yourself, selfie to cartoon" />
  ) : (
    <Base path="/caricature/" isEn={false} image="/caricature/og.jpg" schemaName="AI 캐리커처"
      title="AI 캐리커처 만들기 — 셀카 한 장으로 유화·만화·선화 | 키스인스킨"
      desc="셀카 한 장이 유화, 만화, 선화 캐리커처로. 귀엽게, 재밌게, 확 과장 중에 골라요. 샘플로 먼저 비교하고 약 20초면 완성돼요. 가입하면 크레딧 2개 무료."
      keywords="캐리커처, AI 캐리커처, 캐리커처 만들기, 사진 캐리커처, 내 얼굴 캐리커처, 키스인스킨" />
  )
}
// 이모티콘 전용(2026-12-28) — "이모티콘 만들기"·"내 얼굴 이모티콘"·"움직이는 이모티콘 만들기" / "make stickers of my face"·"animated sticker maker"
export function FaceStickersHead({ isEn }: { isEn: boolean }) {
  return isEn ? (
    <Base path="/face-stickers/" isEn image="/caricature/og-stickers.jpg" schemaName="Face Sticker Maker"
      title="Make Stickers of Your Face — 16 AI Chat Stickers & GIFs | kissinskin"
      desc="Turn one selfie into 16 chat stickers of your own face, from LOL to good night. Real-photo or cartoon style. Save as moving GIFs, clear PNGs or JPGs. New members get 2 free credits, enough for a full set."
      keywords="make stickers of my face, ai sticker maker, photo to sticker, animated sticker maker, face stickers, selfie to gif sticker" />
  ) : (
    <Base path="/face-stickers/" isEn={false} image="/caricature/og-stickers.jpg" schemaName="내 얼굴 이모티콘 만들기"
      title="내 사진으로 이모티콘 만들기 — 움직이는 GIF까지 16개 | 키스인스킨"
      desc="셀카 한 장으로 굿모닝, ㅋㅋㅋ, 넵, 퇴근, 잘 자까지 내 얼굴 이모티콘 16개를 만들어요. 사진 그대로도 만화로도, 움직이는 GIF와 배경 없는 PNG로 저장. 가입 무료 크레딧 2개로 한 세트를 만들 수 있어요."
      keywords="이모티콘 만들기, 내 얼굴 이모티콘, 사진으로 이모티콘 만들기, 움직이는 이모티콘 만들기, AI 이모티콘, 얼굴 이모티콘, 키스인스킨" />
  )
}
