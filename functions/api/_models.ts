// OpenAI 모델 이름은 여기 한 곳에서만 바꾼다. 종료 일정: developers.openai.com/api/docs/deprecations
//   · gpt-image-2 → 2027-02-10 종료 / gpt-4.1·gpt-4.1-mini → 2027-01-14 종료 (2027-01-02 교체)
// 배포 밖 스크립트(scripts/*)는 이 파일을 못 읽으니 _openaiImage.mjs·_geminiText.mjs 도 같이 볼 것.
export const IMAGE_MODEL = 'gpt-image-2.6-sunburst'
export const TEXT_MODEL = 'gpt-6-luna'

/**
 * chat/completions 공통 옵션. gpt-6 계열은 max_tokens 를 안 받고(max_completion_tokens),
 * temperature 는 reasoning_effort 가 'none' 일 때만 받는다 — 어기면 400.
 */
export const textOptions = (temperature: number, maxTokens: number) =>
  ({ model: TEXT_MODEL, reasoning_effort: 'none', temperature, max_completion_tokens: maxTokens }) as const
