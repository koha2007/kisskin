// 파일 안 AI 표시 (2026-12-31) — 화면에는 안 보이고 기계가 읽는 표시. IPTC 표준값 trainedAlgorithmicMedia 를 XMP 로 넣는다.
// 만화 그림체는 이것 + 저장 버튼 옆 안내로 표시하고(과기정통부 투명성 가이드라인의 일반 생성물), 실사는 그림 위 글씨도 함께 넣는다.
const XMP = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia" xmp:CreatorTool="kissinskin (AI-generated)"/></rdf:RDF></x:xmpmeta>'

const ascii = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0))
const join = (...parts: (Uint8Array | number[])[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let o = 0
  for (const p of parts) { out.set(p, o); o += p.length }
  return out
}
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
function crc32(b: Uint8Array): number {
  let c = ~0
  for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1 }
  return ~c >>> 0
}

/** PNG·JPEG·GIF data URL 에 AI 표시를 넣는다. 모르는 형식은 그대로 돌려준다 */
export function tagAi(url: string): string {
  const [head, b64] = url.split(',')
  const d = ascii(atob(b64)), xmp = ascii(XMP)
  let at: number, add: Uint8Array
  if (head.includes('image/png')) {
    const body = join(ascii('iTXtXML:com.adobe.xmp'), [0, 0, 0, 0, 0], xmp)
    at = 33; add = join(u32(body.length - 4), body, u32(crc32(body))) // 머리 청크(IHDR) 바로 뒤
  } else if (head.includes('image/jpeg')) {
    const body = join(ascii('http://ns.adobe.com/xap/1.0/'), [0], xmp), n = body.length + 2
    at = d[2] === 0xff && d[3] === 0xe0 ? 4 + d[4] * 256 + d[5] : 2 // JFIF 머리가 있으면 그 뒤
    add = join([0xff, 0xe1, n >> 8, n & 255], body)
  } else if (head.includes('image/gif')) {
    // GIF XMP 규격: 본문을 그대로 넣고 258바이트 꼬리로 블록을 닫는다
    at = d.length - 1; add = join([0x21, 0xff, 11], ascii('XMP DataXMP'), xmp, [1, ...Array.from({ length: 256 }, (_, i) => 255 - i), 0])
  } else return url
  const out = join(d.subarray(0, at), add, d.subarray(at))
  let bin = ''
  for (let o = 0; o < out.length; o += 0x8000) bin += String.fromCharCode(...out.subarray(o, o + 0x8000))
  return `${head},${btoa(bin)}`
}
