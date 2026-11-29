// 색으로 찾기 — AI 세트 메이크업 프롬프트 (2026-11-29)
// 11/29 정확도 시험(casting/color-test, 5장 ≈$0.28) 반영:
//   · 색 단어 + 참고 색 코드 → 입술 ΔE 3.4~5.0 (코드만 줄 때 8.1)
//   · 매트가 광택으로 나옴 → promptWholeFace 기본 '촉촉한 광택' 문장을 매트일 땐 명시적으로 뒤집는다
//   · 틴트가 옅어짐(ΔE 8.5) → "입술 안쪽은 참고 색 그대로" 를 박는다
// 얼굴 고정·리터치는 9가지 룩과 같은 promptWholeFace 를 그대로 쓴다(프롬프트 단일 소스).
import { promptWholeFace } from '../makeup/styles'
import { familyById, type ColorSet, type Finish, type Intensity } from './colors'

const FINISH: Record<Exclude<Finish, 'all'>, string> = {
  glossy: 'a glossy, juicy, hydrated finish with visible shine',
  matte: 'a completely MATTE, velvety, powdery finish — NO shine, NO gloss, NO wet highlights on the lips at all',
  tint: 'a Korean water-tint finish: the inner two-thirds of the lips are exactly the reference colour at full strength, only the outer edge softly diffused',
}
const INTENSITY: Record<Intensity, string> = {
  daily: 'natural everyday intensity — clearly visible but soft',
  defined: 'defined, polished intensity — clearly visible and crisp',
  bold: 'bold, high-impact intensity — strongly saturated colour',
}

export function promptColorSet(set: ColorSet, finish: Finish, intensity: Intensity): string {
  const fam = familyById(set.chip.family).en.toLowerCase()
  const f = finish === 'all' ? 'glossy' : finish
  const heroLine = set.hero === 'lips' ? 'The LIP colour is the hero of this look.'
    : set.hero === 'cheeks' ? 'The BLUSH colour is the hero of this look — the cheeks must clearly show that exact colour.'
      : 'The EYESHADOW colour is the hero of this look — the eyelids must clearly show that exact colour.'
  const lip = `Lips: paint the lips a ${set.lips.en.toLowerCase()} ${set.hero === 'lips' ? fam + ' ' : ''}colour — reference colour value ${set.lips.hex}; match it as closely as possible on the lips themselves (not lighter, not darker, not a different hue), with ${FINISH[f]}.`
  const cheek = `Cheeks: ${set.cheeks.en.toLowerCase()} blush (reference colour value ${set.cheeks.hex}), clearly visible on the apples of the cheeks and blended softly.`
  const eye = `Eyes: ${set.eyes.en.toLowerCase()} eyeshadow (reference colour value ${set.eyes.lid} on the lid, ${set.eyes.crease} in the crease), softly blended; thin natural lash line.`
  const matteFix = f === 'matte' ? ' IMPORTANT: this look calls for a MATTE lip — ignore any default lip-gloss instruction below.' : ''
  return promptWholeFace({
    subEn: `COLOR FINDER — ${set.chip.en.toUpperCase()}`,
    hair: '',
    prompt: `${heroLine} ${lip} ${cheek} ${eye} Overall ${INTENSITY[intensity]}. Keep the brows natural. Base: light, skin-like, even complexion. ` +
      'The colour values are for colour matching only — NEVER write any letters, numbers, codes or text anywhere in the image, especially not on the lips or skin.' + matteFix,
  })
}
