// 지금 어디쯤인지 — 사진 → 배경 → 꾸미기 → 저장. 지나온 단계는 눌러서 돌아간다.
type S = 'people' | 'pick' | 'bg' | 'deco' | 'done'
export function StepBar({ step, isEn, imported, onGo }: { step: S; isEn: boolean; imported: boolean; onGo: (s: S) => void }) {
  const list: { id: S; label: string }[] = [
    { id: 'pick', label: isEn ? 'Photos' : '사진' }, { id: 'bg', label: isEn ? 'Background' : '배경' },
    { id: 'deco', label: isEn ? 'Decorate' : '꾸미기' }, { id: 'done', label: isEn ? 'Save' : '저장' },
  ].filter((x) => !imported || x.id === 'deco' || x.id === 'done') as { id: S; label: string }[]
  const now = Math.max(0, list.findIndex((x) => x.id === (step === 'people' ? 'pick' : step)))
  return (
    <ol aria-label={isEn ? 'Steps' : '진행 단계'} className="flex items-center pt-1">
      {list.map((x, i) => {
        const cls = `flex min-h-11 items-center gap-1 whitespace-nowrap text-[13px] sm:gap-1.5 sm:text-[14px] ${i === now ? 'font-extrabold text-ink' : i < now ? 'font-bold text-ink' : 'font-medium text-muted'}`
        const inner = <><span aria-hidden="true" className={`flex h-5 w-5 items-center justify-center rounded-full text-[12px] font-extrabold ${i === now ? 'bg-primary text-ink' : i < now ? 'bg-ink text-white' : 'border border-[#cfc6cc] text-muted'}`}>{i + 1}</span><span className={isEn && i !== now ? 'max-[430px]:sr-only' : ''}>{x.label}</span></>
        return (
          <li key={x.id} aria-current={i === now ? 'step' : undefined} className="flex items-center">
            {i > 0 && <span aria-hidden="true" className={`mx-1 h-px w-1.5 sm:mx-3 sm:w-8 ${i <= now ? 'bg-ink' : 'bg-[#cfc6cc]'}`} />}
            {i < now ? <button type="button" onClick={() => onGo(x.id)} className={`${cls} hover:underline`}>{inner}</button> : <span className={cls}>{inner}</span>}
          </li>
        )
      })}
    </ol>
  )
}
