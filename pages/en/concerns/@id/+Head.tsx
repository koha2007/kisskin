import { usePageContext } from 'vike-react/usePageContext'
import { ConcernHead } from '../../../../src/lib/concerns/ConcernHead'

export default function Head() {
  const ctx = usePageContext()
  return <ConcernHead slug={(ctx.routeParams?.id ?? '').toString()} isEn={true} />
}
