// 지난 결과 — 크레딧으로 만든 그림을 이 기기(IndexedDB)에만 30일 보관 (2027-01-02)
// 오래 비우면 처음 화면으로 돌아가므로(lib/idle.ts) 결과를 다시 열 곳이 필요하다. 서버로는 보내지 않는다.
// 보관본에는 "AI 생성" 표시를 박는다 — 여기서 바로 저장할 수 있어서.
import { stampLabel } from './aiStamp'

export type RecentKind = 'makeup' | 'lucky' | 'paint' | 'hair' | 'color' | 'caricature' | 'emotion' | 'cells' | 'crew' | 'job' | 'ideal'
export interface Recent { id: string; kind: RecentKind; at: number; thumb: string; /** 없으면 href 화면에서 연다 */ image?: string; href?: string }

const DB = 'kisskin-recent', STORE = 'items', MAX = 30, KEEP_MS = 30 * 24 * 60 * 60 * 1000

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: 'id' }) }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode), req = fn(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(req.result as T)
      tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}

async function small(src: string, max: number): Promise<string> {
  const img = new Image()
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('image')); img.src = src })
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas')
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
  const g = c.getContext('2d')!
  g.fillStyle = '#ece2fd'; g.fillRect(0, 0, c.width, c.height) // 투명 이모티콘이 검게 되지 않게
  g.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.85)
}

/** 결과가 나오면 부른다. 보관했으면 true. 실패해도 화면은 그대로 진행한다. labelled = 이미 AI 표시가 들어간 카드 */
export async function keepRecent(kind: RecentKind, src: string, opts: { labelled?: boolean; href?: string } = {}): Promise<boolean> {
  try {
    const isEn = /^\/en(\/|$)/.test(window.location.pathname)
    const item: Recent = { id: opts.href ? kind : `${kind}:${src.length}:${src.slice(-48)}`, kind, at: Date.now(), thumb: await small(src, 320) }
    if (opts.href) item.href = opts.href
    else item.image = opts.labelled ? src : await stampLabel(src, isEn)
    await run('readwrite', (s) => s.put(item))
    const all = await listRecent()
    await Promise.all(all.slice(MAX).map((r) => dropRecent(r.id)))
    return true
  } catch { return false }
}

/** 최근 것부터. 30일이 지난 것은 지운다 */
export async function listRecent(): Promise<Recent[]> {
  try {
    const all = (await run<Recent[]>('readonly', (s) => s.getAll())).sort((a, b) => b.at - a.at)
    const old = all.filter((r) => Date.now() - r.at > KEEP_MS)
    await Promise.all(old.map((r) => dropRecent(r.id)))
    return all.filter((r) => !old.includes(r))
  } catch { return [] }
}
export async function dropRecent(id: string): Promise<void> { try { await run('readwrite', (s) => s.delete(id)) } catch { /* 없으면 그만 */ } }
export async function clearRecent(): Promise<void> { try { await run('readwrite', (s) => s.clear()) } catch { /* 없으면 그만 */ } }
