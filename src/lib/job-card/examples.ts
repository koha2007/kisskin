// 직업 카드 예시 12장 — 홈 NEW 띠에서도 쓰므로 프롬프트 표(jobs.ts)와 분리(홈 번들 가볍게)
// 시작 화면 예시 12장 — 실제 생성 결과(12/4 시험). who: 'op' = 운영자 사진, 'ai' = AI 가상 인물
export const JOB_EXAMPLES: { id: string; file: string; who: 'op' | 'ai' }[] = [
  { id: 'kpop-performer', file: 'kpop-performer-west', who: 'ai' },
  { id: 'chef', file: 'chef-op', who: 'op' },
  { id: 'pilot', file: 'pilot-f', who: 'ai' },
  { id: 'archmage', file: 'archmage-black', who: 'ai' },
  { id: 'tarot-master', file: 'tarot-master-f', who: 'ai' },
  { id: 'astronaut', file: 'astronaut-op', who: 'op' },
  { id: 'detective', file: 'detective-sea', who: 'ai' },
  { id: 'makeup-artist', file: 'makeup-artist-f', who: 'ai' },
  { id: 'firefighter', file: 'firefighter-op', who: 'op' },
  { id: 'white-hacker', file: 'white-hacker-f', who: 'ai' },
  { id: 'surgeon', file: 'surgeon-op', who: 'op' },
  { id: 'racer', file: 'racer-op', who: 'op' },
]
export const jobExampleSrc = (file: string) => `/job-card/ex/${file}.webp?v=20261204`
