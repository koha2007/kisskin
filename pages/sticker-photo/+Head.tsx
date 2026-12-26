import { usePageContext } from 'vike-react/usePageContext'
import { isExactRoute } from '../../src/lib/seo/isExactRoute'
import { StickerPhotoHead } from '../../src/lib/photo-booth/BoothHeads'

export default function Head() {
  const ctx = usePageContext()
  if (!isExactRoute(ctx.urlPathname, '/sticker-photo/')) return null
  return <StickerPhotoHead isEn={false} />
}
