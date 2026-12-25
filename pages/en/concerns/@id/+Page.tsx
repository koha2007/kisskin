import { usePageContext } from 'vike-react/usePageContext'
import { ConcernArticle } from '../../../../src/pages/Concerns'

export default function Page() {
  const ctx = usePageContext()
  return <ConcernArticle slug={(ctx.routeParams?.id ?? '').toString()} />
}
