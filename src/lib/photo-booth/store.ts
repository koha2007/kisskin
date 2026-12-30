// 스티커 사진·캐리커처 — 이 기기(IndexedDB)에만 잠깐 보관. 서버로는 보내지 않는다.
// 로그인·충전하러 나갔다 오거나, AI 결과를 꾸미기 화면으로 넘길 때만 쓰고 꺼내면 지운다. 표정 스티커('emotion')만 계속 남는다.
const DB = 'kisskin-booth', STORE = 'kv'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE) }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE))
      req.onsuccess = () => resolve(req.result as T)
      req.onerror = () => reject(req.error)
    })
  } finally { db.close() }
}

export type BoothKey = 'caricature' | 'emotion' | 'cells' | 'crew' | 'import' | 'draft' | 'resume'
export async function putBooth(key: BoothKey, v: unknown): Promise<boolean> {
  try { await run('readwrite', (s) => s.put(v, key)); return true } catch { return false }
}
export async function getBooth<T>(key: BoothKey): Promise<T | null> {
  try { return (await run<T | undefined>('readonly', (s) => s.get(key))) ?? null } catch { return null }
}
export async function takeBooth<T>(key: BoothKey): Promise<T | null> {
  const v = await getBooth<T>(key)
  if (v) { try { await run('readwrite', (s) => s.delete(key)) } catch { /* 다음에 덮어쓴다 */ } }
  return v
}
