// 생성 작업 id = 크레딧 차감 멱등 키(장부 ref). 앞에 기능 이름을 붙여 "크레딧 내역"에서 무엇을 만들었는지 보인다(2026-12-25).
// 이미 기기에 저장된 옛 작업(접두어 없음)은 그 키를 그대로 쓰므로 이중 차감이 생기지 않는다.
export type JobKind = 'look' | 'nine' | 'five' | 'lucky' | 'paint' | 'hair' | 'color' | 'report' | 'job' | 'job-card' | 'ideal'
  | 'caricature' | 'emotion' | 'cells' | 'crew'
export function newJobId(kind: JobKind): string {
  let id: string
  try { id = crypto.randomUUID() } catch { id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10) }
  return `${kind}:${id}`
}

const LABEL: Record<JobKind, [string, string]> = {
  look: ['AI 메이크업', 'AI makeup'], nine: ['9룩 컬렉션', '9-look set'], five: ['5가지 메이크업', '5-look set'], lucky: ['럭키 메이크업', 'Lucky makeup'],
  paint: ['페이스 페인팅', 'Face painting'], hair: ['헤어 컬러', 'Hair color'], color: ['컬러 픽', 'Color Pick'], report: ['메이크업 리포트 룩', 'Makeup report look'],
  job: ['직업 카드', 'Job card'], 'job-card': ['직업 카드', 'Job card'], ideal: ['이상형 사진', 'Ideal-type photo'],
  caricature: ['캐리커처', 'Caricature'], emotion: ['내 이모티콘 16개', '16 face stickers'], cells: ['칸마다 다른 메이크업', 'Makeup photo sheet'], crew: ['얼굴 사진으로 모이기', 'Group shot from selfies'],
}
export function jobLabel(ref: string, isKo: boolean): string | null {
  const l = LABEL[ref.split(':')[0] as JobKind]
  return l && ref.includes(':') ? l[isKo ? 0 : 1] : null
}
