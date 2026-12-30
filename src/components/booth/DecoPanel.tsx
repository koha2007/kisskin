// 꾸미기 도구 상자 — 프레임 · 톤 · 스티커 · 글씨 · 낙서 · 내 표정 (2026-12-30)
import { useState } from 'react'
import { Button, PriceBadge } from '../ui'
import { Seg } from './StudioNotice'
import { FRAMES, type Frame } from '../../lib/photo-booth/frames'
import { PHRASES, VEC, VEC_GROUPS } from '../../lib/photo-booth/stickers'
import type { Item, Stroke, TextStyle } from '../../lib/photo-booth/strip'
import { TONES } from '../../lib/photo-booth/tone'

export type Tab = 'frame' | 'tone' | 'sticker' | 'text' | 'pen' | 'emo'
export type Pen = Omit<Stroke, 'pts'>
const INKS: [string, string, string][] = [['#c4177c', '진핑크', 'Deep pink'], ['#ff5fae', '핑크', 'Pink'], ['#e0263f', '빨강', 'Red'], ['#ffd23f', '노랑', 'Yellow'], ['#36b37e', '초록', 'Green'], ['#4a7be0', '파랑', 'Blue'], ['#ffffff', '흰색', 'White'], ['#18141a', '검정', 'Black']]
const PATTERN: Record<string, string> = {
  red: 'repeating-radial-gradient(circle at 50% 100%,#b80f28 0 5px,#e9b45c 5px 6px)',
  gingham: 'repeating-linear-gradient(0deg,rgba(239,77,160,.36) 0 8px,transparent 8px 16px),repeating-linear-gradient(90deg,rgba(239,77,160,.36) 0 8px,transparent 8px 16px),#fff3f8',
  checker: 'repeating-conic-gradient(#18141a 0 25%,#fff 0 50%) 0 0/20px 20px',
  dots: 'radial-gradient(#fff 28%,transparent 30%) 0 0/14px 14px,#9fd0f0',
}
const MARK: Record<string, keyof typeof VEC> = { ribbon: 'ribbon', hearts: 'heart', daisy: 'daisy', night: 'star', party: 'balloon', red: 'sun' }

interface Props {
  isEn: boolean; tab: Tab; setTab: (t: Tab) => void
  frame: Frame; setFrame: (f: Frame) => void; round: boolean; setRound: (v: boolean) => void; showDate: boolean; setShowDate: (v: boolean) => void
  tone: string; setTone: (t: string) => void; toneThumbs: Record<string, string>
  sel: Item | undefined; add: (k: Item['kind'], ref: string, more?: Partial<Item>) => void; edit: (p: Partial<Item>) => void; remove: () => void
  pen: Pen; setPen: (p: Pen) => void; pens: number; clearPens: () => void
  canUndo: boolean; undo: () => void
  emo: string[]; onMakeEmo: () => void
}

export function VecIcon({ id, className }: { id: keyof typeof VEC; className?: string }) {
  return <svg viewBox="0 0 100 100" className={className} aria-hidden="true">{VEC[id].paths.map((p, i) => <path key={i} d={p.d} fill={p.fill} stroke="#fff" strokeWidth="0" />)}</svg>
}

export default function DecoPanel(p: Props) {
  const { isEn, tab, sel } = p
  const t = (ko: string, en: string) => (isEn ? en : ko)
  const [group, setGroup] = useState<'basic' | 'face' | 'party'>('basic')
  const [text, setText] = useState('')
  const [color, setColor] = useState(INKS[0][0])
  const [style, setStyle] = useState<TextStyle>('pill')
  const swatch = (on: boolean) => `block aspect-square w-full rounded-2xl border border-line object-cover ${on ? 'ring-[3px] ring-ink ring-offset-2' : ''}`
  const seltext = sel?.kind === 'text' ? sel : undefined
  const nowColor = seltext?.c ?? color, nowStyle = seltext?.st ?? style
  const pickColor = (c: string) => { setColor(c); if (seltext) p.edit({ c }) }
  const pickStyle = (st: TextStyle) => { setStyle(st); if (seltext) p.edit({ st }) }
  const addText = (v: string) => p.add('text', v, { c: color, st: style })
  const colors = (value: string, on: (c: string) => void) => (
    <div role="group" aria-label={t('색', 'Color')} className="grid grid-cols-8 gap-1">
      {INKS.map(([c, ko, en]) => (
        <button key={c} type="button" aria-label={t(ko, en)} aria-pressed={value === c} onClick={() => on(c)} className="flex min-h-11 items-center justify-center">
          <span className={`h-8 w-8 rounded-full border border-[#cfc6cc] ${value === c ? 'ring-[3px] ring-ink ring-offset-2' : ''}`} style={{ background: c }} />
        </button>
      ))}
    </div>
  )
  const toggle = (on: boolean, set: (v: boolean) => void, label: string) => (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[15px] font-bold"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="h-[22px] w-[22px] accent-[#18141a]" />{label}</label>
  )
  const TABS: [Tab, string][] = [['frame', t('프레임', 'Frame')], ['tone', t('톤', 'Tone')], ['sticker', t('스티커', 'Stickers')], ['text', t('글씨', 'Text')], ['pen', t('낙서', 'Draw')], ['emo', t('내 표정', 'Faces')]]
  const act = 'flex min-h-11 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-accent-soft px-1 text-[14px] font-bold hover:bg-[#f9dfec] disabled:opacity-45'
  const icon = (n: string) => <span className="material-symbols-outlined !text-[18px]" aria-hidden="true">{n}</span>
  return (
    <div>
      <div role="tablist" aria-label={t('꾸미기 도구', 'Decorating tools')} className="-mx-1 flex overflow-x-auto [scrollbar-width:none]">
        {TABS.map(([id, l]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => p.setTab(id)}
            className={`min-h-11 flex-auto whitespace-nowrap border-b-2 px-1.5 text-[15px] font-bold ${tab === id ? 'border-ink text-ink' : 'border-line text-muted'}`}>{l}</button>
        ))}
      </div>
      {/* 늘 같은 자리 — 나타났다 사라지면 아래 버튼이 밀린다 */}
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={!p.canUndo} onClick={p.undo} className={act}>{icon('undo')}{t('되돌리기', 'Undo')}</button>
        {tab === 'pen'
          ? <button type="button" disabled={!p.pens} onClick={p.clearPens} className={act}>{icon('ink_eraser')}{t('낙서 모두 지우기', 'Clear drawing')}</button>
          : <button type="button" disabled={!sel} onClick={p.remove} className={act}>{icon('delete')}{t('고른 것 지우기', 'Delete selected')}</button>}
      </div>

      <div className="mt-4 min-h-[210px]">
        <div className={tab === 'frame' ? '' : 'hidden'}>
          <div className="grid grid-cols-4 gap-x-3 gap-y-3 min-[360px]:grid-cols-5 sm:grid-cols-6">
            {FRAMES.map((f) => (
              <button key={f.id} type="button" aria-pressed={p.frame.id === f.id} onClick={() => p.setFrame(f)} className="text-center text-[12px] font-semibold leading-tight">
                <span className={`${swatch(p.frame.id === f.id)} relative overflow-hidden`} style={{ background: PATTERN[f.id] ?? f.bg }}>
                  {MARK[f.id] && <VecIcon id={MARK[f.id]} className="absolute inset-[18%]" />}
                  {f.id === 'film' && <span aria-hidden="true" className="absolute inset-y-1 left-1 w-1.5" style={{ background: 'repeating-linear-gradient(#fff 0 5px,transparent 5px 10px)' }} />}
                  {f.id === 'film' && <span aria-hidden="true" className="absolute inset-y-1 right-1 w-1.5" style={{ background: 'repeating-linear-gradient(#fff 0 5px,transparent 5px 10px)' }} />}
                </span>
                <span className="mt-1.5 block">{t(f.ko, f.en)}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-6">{toggle(p.round, p.setRound, t('사진 모서리 둥글게', 'Rounded photos'))}{toggle(p.showDate, p.setShowDate, t('날짜 넣기', 'Show date'))}</div>
        </div>

        <div className={`grid grid-cols-4 gap-3 ${tab === 'tone' ? '' : 'hidden'}`}>
          {TONES.map((x) => (
            <button key={x.id} type="button" aria-pressed={p.tone === x.id} onClick={() => p.setTone(x.id)} className="text-center text-[13px] font-semibold">
              {p.toneThumbs[x.id] ? <img src={p.toneThumbs[x.id]} alt="" className={swatch(p.tone === x.id)} /> : <span className={`${swatch(p.tone === x.id)} bg-[#f7f4f6]`} />}
              <span className="mt-1.5 block">{t(x.ko, x.en)}</span>
            </button>
          ))}
        </div>

        <div className={tab === 'sticker' ? '' : 'hidden'}>
          <Seg label={t('스티커 종류', 'Sticker type')} cols={3} value={group} onPick={setGroup} items={VEC_GROUPS.map((g) => ({ id: g.id, label: t(g.ko, g.en) }))} />
          {VEC_GROUPS.map((g) => (
            <div key={g.id} className={`mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 ${group === g.id ? '' : 'hidden'}`}>
              {g.ids.map((id) => (
                <button key={id} type="button" aria-label={t(VEC[id].ko, VEC[id].en)} onClick={() => p.add('vec', id)} className="flex aspect-square items-center justify-center rounded-2xl bg-[#e9e2ee] hover:bg-[#f9dfec]"><VecIcon id={id} className="h-[70%] w-[70%]" /></button>
              ))}
            </div>
          ))}
        </div>

        <div className={tab === 'text' ? '' : 'hidden'}>
          <Seg label={t('글씨 모양', 'Text style')} cols={4} value={nowStyle} onPick={pickStyle} items={[{ id: 'pill', label: t('말풍선', 'Bubble') }, { id: 'line', label: t('외곽선', 'Outline') }, { id: 'tape', label: t('테이프', 'Tape') }, { id: 'glow', label: t('네온', 'Neon') }]} />
          <div className="mt-2">{colors(nowColor, pickColor)}</div>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = text.trim(); if (v) { addText(v); setText('') } }}>
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={16} aria-label={t('넣을 글씨', 'Your text')} placeholder={t('직접 쓰기 (16자까지)', 'Write your own (16 max)')} className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#8d848b] px-3 text-[16px]" />
            <Button type="submit" variant="secondary">{t('넣기', 'Add')}</Button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {PHRASES[isEn ? 'en' : 'ko'].map((x) => <button key={x} type="button" onClick={() => addText(x)} className="min-h-11 rounded-full border border-[#cfc6cc] px-4 text-[15px] font-bold text-accent-ink hover:bg-accent-soft">{x}</button>)}
          </div>
        </div>

        <div className={tab === 'pen' ? '' : 'hidden'}>
          <Seg label={t('펜 종류', 'Pen type')} cols={2} value={p.pen.glow ? 'glow' : 'plain'} onPick={(v) => p.setPen({ ...p.pen, glow: v === 'glow' })} items={[{ id: 'plain', label: t('기본 펜', 'Marker') }, { id: 'glow', label: t('네온 펜', 'Neon pen') }]} />
          <div className="mt-2"><Seg label={t('펜 굵기', 'Pen size')} cols={3} value={p.pen.w < 0.008 ? 's' : p.pen.w < 0.015 ? 'm' : 'l'} onPick={(v) => p.setPen({ ...p.pen, w: { s: 0.006, m: 0.011, l: 0.02 }[v] })} items={[{ id: 's', label: t('얇게', 'Thin') }, { id: 'm', label: t('보통', 'Medium') }, { id: 'l', label: t('두껍게', 'Thick') }]} /></div>
          <div className="mt-2">{colors(p.pen.c, (c) => p.setPen({ ...p.pen, c }))}</div>
          <p className="mt-2 text-[14px] text-muted">{t('사진 위에 손가락으로 그려요.', 'Draw on the photo with your finger.')}</p>
        </div>

        <div className={tab === 'emo' ? '' : 'hidden'}>
          <div className={`grid grid-cols-4 gap-3 ${p.emo.length ? '' : 'hidden'}`}>
            {p.emo.map((e, i) => <button key={i} type="button" aria-label={t(`표정 ${i + 1}`, `Face ${i + 1}`)} onClick={() => p.add('img', e)} className="aspect-square rounded-2xl bg-[#f7f4f6] p-1 hover:bg-accent-soft"><img src={e} alt="" className="h-full w-full object-contain" /></button>)}
          </div>
          <div className={p.emo.length ? 'hidden' : 'flex items-center gap-4'}>
            <img src="/caricature/ex/emo/golden-photo-1.webp" alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-2xl bg-[#e6dafc] object-contain" />
            <div className="min-w-0"><p className="text-[15px] font-bold break-keep">{t('내 얼굴로 만든 이모티콘을 붙여요.', 'Stick on cartoon faces of you.')}</p>
              <Button className="mt-2 !h-auto max-w-full flex-wrap !px-4 py-2" variant="secondary" onClick={p.onMakeEmo}>{t('이모티콘 16개 만들기', 'Make 16 stickers')} <PriceBadge kind="credit" credits={2} isEn={isEn} /></Button></div>
          </div>
        </div>
      </div>
      <p className={`mt-2 text-[13px] text-muted ${sel && tab !== 'pen' ? '' : 'invisible'}`}>{t('끌어서 옮기고, 분홍 점을 끌면 크기와 기울기가 바뀌어요.', 'Drag to move. Pull the pink dot to resize and tilt.')}</p>
    </div>
  )
}
