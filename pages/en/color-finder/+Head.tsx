import { usePageContext } from 'vike-react/usePageContext'
import { isExactRoute } from '../../../src/lib/seo/isExactRoute'
import { ColorFinderHead } from '../../../src/lib/paint/PaintHeads'

export default function Head() {
  const ctx = usePageContext()
  if (!isExactRoute(ctx.urlPathname, '/en/color-finder/')) return null
  return <ColorFinderHead isEn />
}
