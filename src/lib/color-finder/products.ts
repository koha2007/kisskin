// 색으로 찾기 — 제품 색 데이터 (2026-11-29)
// ─────────────────────────────────────────────────────────────────
// ⚠ 정직성: 여기 들어가는 hex 는 반드시 **실제 제품 색 견본을 재서 검수한 값**만 넣는다.
//   (판매처 페이지 자동 수집은 11/29 시험에서 막히거나 엉뚱한 상품이 나왔다 → 사람 검수 필수)
//   비어 있는 동안 화면은 "이 색으로 검색" 링크(쿠팡·YesStyle)로 대신한다.
// 링크: 국내 = 쿠팡 검색(파트너스 lptag), 해외 = /api/go/yesstyle(결과 있는 검색어로 302).
//   올리브영 글로벌 제휴는 운영자 가입 후 affiliateUrl 로 넣는다.
import { buildSearchLink, buildYesStyleLink } from '../recommendations/types'
import { deltaEHex, matchPct, familyById, type Chip, type Part } from './colors'

export type ProductFinish = 'matte' | 'glossy' | 'tint' | 'satin' | 'powder' | 'cream' | 'shimmer'
export interface ShadeProduct {
  id: string
  part: Part
  brand: string
  brandEn: string
  name: string
  nameEn: string
  shade: string
  /** 실측 견본 색. 섀도 팔레트는 대표 2~3색. */
  hex: string
  palette?: string[]
  finish: ProductFinish
  /** 국내 검색어(쿠팡) · 해외 검색어(YesStyle) */
  queryKo: string
  queryEn: string
  /** 파트너스 단축링크 등 직접 링크가 있으면 우선 */
  affiliateUrl?: string
  /** 견본을 잰 출처(검수 기록) */
  source: string
}

export const PRODUCTS: ShadeProduct[] = []

export interface ProductMatch { product: ShadeProduct; dE: number; pct: number }

/** 같은 부위 제품을 목표 색과 가까운 순으로. 마감 필터('all' 이면 무시). 입술은 ΔE 12, 볼·눈은 15 까지만. */
export function matchProducts(part: Part, hex: string, finish: string): ProductMatch[] {
  const limit = part === 'lips' ? 12 : 15
  return PRODUCTS
    .filter((p) => p.part === part && (finish === 'all' || part !== 'lips' || p.finish === finish))
    .map((p) => {
      const cands = p.palette?.length ? p.palette : [p.hex]
      const dE = Math.min(...cands.map((c) => deltaEHex(c, hex)))
      return { product: p, dE, pct: matchPct(dE) }
    })
    .filter((m) => m.dE <= limit)
    .sort((a, b) => a.dE - b.dE)
}

const CAT = {
  lips: { ko: '립틴트', en: 'lip tint' },
  cheeks: { ko: '블러셔', en: 'blush' },
  eyes: { ko: '아이섀도 팔레트', en: 'eyeshadow palette' },
} as const

/** 제품 데이터가 없을 때 — 계열 + 품목 검색 링크 */
export function searchLinks(part: Part, chip: Chip, isEn: boolean): { coupang: string; yesstyle: string; label: string } {
  const fam = familyById(chip.family)
  const label = isEn ? `${fam.en.toLowerCase()} ${CAT[part].en}` : `${fam.ko} ${CAT[part].ko}`
  return { coupang: buildSearchLink(`${fam.ko} ${CAT[part].ko}`), yesstyle: buildYesStyleLink(`${fam.en.toLowerCase()} ${CAT[part].en}`), label }
}

export function productLinks(p: ShadeProduct): { coupang: string; yesstyle: string } {
  return { coupang: p.affiliateUrl || buildSearchLink(p.queryKo), yesstyle: buildYesStyleLink(p.queryEn) }
}
