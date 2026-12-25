import { usePageContext } from 'vike-react/usePageContext'
import { isExactRoute } from '../../../src/lib/seo/isExactRoute'
import { ConcernHead } from '../../../src/lib/concerns/ConcernHead'

export default function Head() {
  const ctx = usePageContext()
  if (!isExactRoute(ctx.urlPathname, '/en/concerns/')) return null
  return <ConcernHead isEn={true} />
}
