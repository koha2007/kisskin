// 2026-12-13 리디자인 공통 컴포넌트 — 버튼(알약형) · 카드(16px) · 섹션(8px 그리드 여백 + 제목)
// 색·서체·모서리는 전부 src/index.css @theme 토큰(ink · accent · accent-soft · line · font-heading · rounded-card).
// SSR 안전: 이 파일의 컴포넌트는 props 만으로 그린다(window·날짜·로그인 상태를 첫 렌더에 읽지 않는다 → React #418 방지).
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost'
type Size = 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 disabled:opacity-50'
const variants: Record<Variant, string> = {
  primary: 'bg-primary text-ink hover:bg-ink hover:text-white',
  accent: 'bg-primary text-ink hover:bg-ink hover:text-white',
  secondary: 'border border-ink text-ink bg-white hover:bg-accent-soft',
  ghost: 'text-ink underline underline-offset-4 decoration-1 hover:text-accent-ink',
}
const sizes: Record<Size, string> = {
  md: 'min-h-11 px-5 text-[15px]',
  lg: 'min-h-12 px-7 text-base md:min-h-14 md:px-9 md:text-[17px]',
}

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra = '') {
  return `${base} ${variants[variant]} ${variant === 'ghost' ? 'min-h-11 px-1' : sizes[size]} ${extra}`.trim()
}

export function ButtonLink({ variant = 'primary', size = 'md', className = '', ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: Size }) {
  return <a {...rest} className={buttonClass(variant, size, className)} />
}

export function Button({ variant = 'primary', size = 'md', className = '', type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type={type} {...rest} className={buttonClass(variant, size, className)} />
}

export function Card({ className = '', soft = false, ...rest }: HTMLAttributes<HTMLDivElement> & { soft?: boolean }) {
  return <div {...rest} className={`rounded-card ${soft ? 'bg-accent-soft' : 'bg-white border border-line'} ${className}`} />
}

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`rd-eyebrow mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent-ink ${className}`}>{children}</p>
}

interface SectionProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  eyebrow?: ReactNode
  title?: ReactNode
  /** 제목 아래 한두 줄 */
  lead?: ReactNode
  /** 제목 id — aria-labelledby 로 연결 */
  titleId?: string
  tone?: 'white' | 'soft'
  align?: 'left' | 'center'
  /** 제목 오른쪽(데스크톱) 보조 링크 등 */
  aside?: ReactNode
}

export function Section({ eyebrow, title, lead, titleId, tone = 'white', align = 'left', aside, className = '', children, ...rest }: SectionProps) {
  const center = align === 'center'
  return (
    <section {...rest} aria-labelledby={title ? titleId : undefined} className={`rd-section ${tone === 'soft' ? 'bg-accent-soft' : 'bg-white'} ${className}`}>
      <div className="rd-container">
        {(title || eyebrow) && (
          <div className={`mb-6 flex flex-col gap-3 md:mb-12 ${center ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between'}`}>
            <div className={center ? 'max-w-2xl' : 'max-w-3xl'}>
              {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
              {title && <h2 id={titleId} className="rd-h2 text-ink">{title}</h2>}
              {lead && <p className="mt-3 text-base leading-relaxed text-muted md:text-[17px] break-keep">{lead}</p>}
            </div>
            {aside}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}
export { PriceBadge } from './PriceBadge'
