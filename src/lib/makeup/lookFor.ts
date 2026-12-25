// 글 주제 → "내 얼굴로 보기"에 넣을 룩 (2026-12-25). 값은 지금 고를 수 있는 룩만.
import type { MakeupStyleId } from './styles'

const CLASS: Record<string, MakeupStyleId> = {
  'glass-skin-makeup': 'wedding-bride', 'set-makeup-powder': 'id-photo', 'cover-blemishes': 'id-photo', 'how-to-use-cushion': 'date-soft',
  'eyebrow-shape-face-shape': 'id-photo', 'natural-eyebrows': 'id-photo', 'korean-straight-brows': 'id-photo',
  'eyeshadow-for-beginners': 'wedding-guest', 'winged-eyeliner': 'douyin', 'puppy-eyeliner': 'date-soft', 'aegyo-sal': 'date-soft', 'curl-lashes-mascara': 'douyin',
  'smoky-eye-basics': 'smoky-berry', 'monolid-makeup': 'kpop-idol', 'hooded-eyes-makeup': 'kpop-idol', 'eyeliner-basics-tightline': 'id-photo',
  'blush-placement-face-shape': 'date-soft', 'contour-basics': 'smoky-berry', 'highlighter-placement': 'wedding-bride',
  'lip-liner-basics': 'wedding-guest', 'gradient-lip': 'kpop-idol', 'overline-lips': 'douyin', 'long-lasting-lipstick': 'wedding-guest', 'makeup-with-glasses': 'id-photo',
}
const GUIDE: Record<string, MakeupStyleId> = {
  'lipstick-stay-all-day-7-tips': 'wedding-guest', 'mascara-no-smudge-techniques': 'kpop-idol', 'cushion-foundation-no-cakiness-5-steps': 'date-soft', 'eyeliner-one-stroke-techniques': 'douyin',
  'glasses-makeup-complete-guide': 'id-photo', 'wedding-interview-date-tpo-makeup': 'wedding-guest', 'monolid-hooded-eye-makeup-techniques': 'kpop-idol', 'lip-shape-corrective-makeup': 'wedding-guest',
  'oily-skin-makeup-no-shine': 'id-photo', 'dry-skin-glow-makeup': 'wedding-bride', 'warm-cool-undertone-how-to-tell': 'date-soft', 'personal-color-analysis-korea': 'date-soft', 'makeup-chugumi-find-your-style': 'kpop-idol',
}
const CATEGORY: Record<string, MakeupStyleId> = { lip: 'wedding-guest', eye: 'kpop-idol', cheek: 'date-soft', base: 'natural-glow', trend: 'kpop-idol', tools: 'kpop-idol' }

export const lookForClass = (slug: string): MakeupStyleId => CLASS[slug] ?? 'natural-glow'
export const lookForGuide = (slug: string): MakeupStyleId => GUIDE[slug] ?? 'natural-glow'
export const lookForCategory = (category: string): MakeupStyleId => CATEGORY[category] ?? 'natural-glow'
/** 색조 글인가 — 향수·헤어·스킨케어 글 한가운데에 룩을 끼우면 흐름이 끊긴다(끝에만 둔다) */
export const isMakeupTopic = (category: string) => category in CATEGORY
