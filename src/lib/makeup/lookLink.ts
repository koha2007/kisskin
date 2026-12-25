// 룩 이름표 · /analysis/ 로 가는 링크의 언어 맞추기 (2026-12-25)
import { styleById, type MakeupStyleId } from './styles'

const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()).replace('K-pop', 'K-Pop').replace(/\bId\b/, 'ID')
export const lookLabel = (id: MakeupStyleId, isEn: boolean) => { const s = styleById(id); return isEn ? titleCase(s.subEn) : s.nameKo }

/** /analysis/ 는 주소에 언어가 없다 → 보던 페이지의 언어를 저장해 둔다(없으면 브라우저 언어로 떠서 한국어 화면 다음이 영어가 된다) */
export const keepLocale = (isEn: boolean) => { try { localStorage.setItem('kisskin_locale', isEn ? 'en' : 'ko') } catch { /* 없으면 브라우저 언어 */ } }
