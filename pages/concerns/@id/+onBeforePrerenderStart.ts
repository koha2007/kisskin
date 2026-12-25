import { CONCERNS } from '../../../src/lib/concerns/data'

export default async function onBeforePrerenderStart(): Promise<string[]> {
  return CONCERNS.map((c) => `/concerns/${c.slug}/`)
}
