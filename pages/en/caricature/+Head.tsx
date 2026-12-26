import { usePageContext } from 'vike-react/usePageContext'
import { isExactRoute } from '../../../src/lib/seo/isExactRoute'
import { CaricatureHead } from '../../../src/lib/photo-booth/BoothHeads'

export default function Head() {
  const ctx = usePageContext()
  if (!isExactRoute(ctx.urlPathname, '/en/caricature/')) return null
  return <CaricatureHead isEn />
}
