import { usePageContext } from 'vike-react/usePageContext'
import { isExactRoute } from '../../../../src/lib/seo/isExactRoute'
import { CrewPhotoHead } from '../../../../src/lib/photo-booth/BoothHeads'

export default function Head() {
  const ctx = usePageContext()
  if (!isExactRoute(ctx.urlPathname, '/en/sticker-photo/friends/')) return null
  return <CrewPhotoHead isEn />
}
