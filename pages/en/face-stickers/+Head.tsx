import { usePageContext } from 'vike-react/usePageContext'
import { isExactRoute } from '../../../src/lib/seo/isExactRoute'
import { FaceStickersHead } from '../../../src/lib/photo-booth/BoothHeads'

export default function Head() {
  const ctx = usePageContext()
  if (!isExactRoute(ctx.urlPathname, '/en/face-stickers/')) return null
  return <FaceStickersHead isEn />
}
