// 언어를 바꾸면 다른 주소의 페이지가 새로 열린다 → 하던 작업을 저장할 기회를 준다.
// 화면이 onBeforeLocaleSwitch 로 저장 함수를 걸어 두면 setLocale 이 그것이 끝난 뒤(최대 2초) 이동한다.
type Save = () => Promise<unknown> | void
const saves = new Set<Save>()
export function onBeforeLocaleSwitch(f: Save): () => void { saves.add(f); return () => { saves.delete(f) } }
export const hasPendingSaves = () => saves.size > 0
export const runLocaleSaves = () => Promise.race([Promise.allSettled([...saves].map(async (f) => f())), new Promise((r) => setTimeout(r, 2000))])
