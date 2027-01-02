// 내 얼굴 이모티콘 16개 — /face-stickers/ · /en/face-stickers/ (2026-12-28, 크레딧 2)
// 캐리커처 페이지 아래에 있던 것을 "이모티콘 만들기" 검색용 전용 페이지로 분리 + 움직이는 GIF. 셀카는 캐리커처와 같은 칸에 두어 이어진다.
// GIF 는 이 기기 안에서 만든다(lib/photo-booth/motion.ts). 아이폰 공유 창은 누른 즉시 열어야 해서 고르는 순간 미리 만들어 둔다.
// GA4: caricature_start{kind:'emotion',style} · caricature_done{…} · caricature_save{kind:'emotion',n,file} — 기존 이름 유지(측정 연속)
import { MyPhotoSlot } from '../components/ui/MyPhotoSlot'
import { GenWait } from '../components/ui/GenWait'
import { carriedPhoto, forgetMyPhoto, rememberMyPhoto, scrollToMyPhoto } from '../lib/makeup/pendingSelfie'
import { useEffect, useRef, useState } from 'react'
import { BoothFaq } from '../components/booth/BoothFaq'
import { MotionStage } from '../components/booth/MotionStage'
import { Consent, SaveViewer, Seg, StudioNotice } from '../components/booth/StudioNotice'
import { ToolsFooter, ToolsNav } from '../components/ToolsLayout'
import { Button } from '../components/ui'
import { useI18n } from '../i18n/I18nContext'
import { trackEvent } from '../lib/analytics'
import { saveFailText } from '../lib/makeup/collectionSave'
import { isNativeApp, nativeKeepsFormat, pickImage } from '../lib/nativePicker'
import { PhotoDrop } from '../components/ui/PhotoDrop'
import { callStudio, cameBack, newStudioJob, type StudioErr } from '../lib/photo-booth/api'
import { canShareGif, fileToPhoto, saveImages, shareImage } from '../lib/photo-booth/image'
import { makeGif } from '../lib/photo-booth/motion'
import { finishEmotion, sliceEmotions } from '../lib/photo-booth/slice'
import { isOldResult } from '../lib/idle'
import { keepRecent } from '../lib/recent'
import { getBooth, putBooth, shouldStartOver } from '../lib/photo-booth/store'
import { EMOTIONS, EMO_STYLES, STUDIO_COST, type EmoStyle } from '../lib/photo-booth/studio'
import { trackCheckoutReturn } from '../lib/purchaseTracking'
import { supabase } from '../lib/supabase'

interface Saved { photo?: string; art?: string; style: string; level: string; emoStyle?: EmoStyle; emoJob?: string; emoJobStyle?: EmoStyle; madeStyle?: EmoStyle; /** 이모티콘 세트를 만든(다시 연) 때 */ madeAt?: number; at?: number; job?: string }
const WHO = ['golden', 'deer', 'dino'] as const // AI 이상형 테스트의 실사 모델(전부 AI 생성)
type Who = (typeof WHO)[number]
// 채팅 앱은 투명한 그림을 사진으로 바꾸며 빈 곳을 검게 칠한다 → 기본은 카톡 기본 채팅방 색(배경이 없는 듯 보인다)
type Bg = 'chat' | 'lilac' | 'none'
const BGS: Record<Bg, string | undefined> = { chat: '#bacee0', lilac: '#d9c6fb', none: undefined }
const CHECKER = { backgroundColor: '#ffffff', backgroundImage: 'conic-gradient(#ece6f3 25%, transparent 0 50%, #ece6f3 0 75%, transparent 0)', backgroundSize: '28px 28px' }

export default function FaceStickers() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const t = (ko: string, en: string) => (isEn ? en : ko)
  const prefix = isEn ? '/en' : ''
  const path = `${prefix}/face-stickers/`

  const [who, setWho] = useState<Who>('golden')
  const [st, setSt] = useState<Saved>({ style: 'toon', level: 'fun' })
  const stRef = useRef(st)
  const [out, setOut] = useState(false) // 로그아웃 상태(가입 안내용, 첫 렌더엔 모름)
  const [app, setApp] = useState(false) // 옛 앱(1.0.1 까지)은 받은 그림을 전부 .jpg 로 저장 → 움직임·배경 없음을 숨긴다
  const [canSend, setCanSend] = useState(false)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<StudioErr | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [emo, setEmo] = useState<string[]>([])
  const [on, setOn] = useState(1)
  const [cap, setCap] = useState<'mark' | 'text'>('text')
  // 저장할 파일을 바로 고른다. 전에는 움직임·배경을 따로 골라 '배경 없음'을 눌러도 GIF 로 저장됐다(2027-01-02)
  const [kind, setKind] = useState<'gif' | 'png' | 'jpg'>('gif')
  const [past, setPast] = useState<string[] | null>(null) // 지난 방문에서 만든 세트
  const [color, setBg] = useState<Bg>('chat')
  const [gifs, setGifs] = useState<{ key: string; list: string[]; bad?: boolean }>({ key: '', list: [] })
  const [viewer, setViewer] = useState<string[] | null>(null)
  const [hasDraft, setHasDraft] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  const put = (p: Partial<Saved>) => { stRef.current = { ...stRef.current, ...p }; setSt(stRef.current); return putBooth('caricature', stRef.current) }

  useEffect(() => {
    void trackCheckoutReturn()
    void supabase.auth.getSession().then(({ data }) => setOut(!data.session))
    const returned = cameBack()
    const reopen = new URLSearchParams(window.location.search).has('last') // 홈 '지난 결과'에서 옴
    void getBooth<Saved>('caricature').then(async (v) => {
      const s = v && (await shouldStartOver(v, returned || reopen, v.job || v.emoJob, 'caricature', v.art)) ? { ...v, photo: undefined, art: undefined } : v
      if (s) { stRef.current = s; setSt(s) }
      const ph = carriedPhoto() // 다른 AI 화면에서 올린 사진을 이어 쓴다
      if (ph && !stRef.current.photo) { stRef.current = { ...stRef.current, photo: ph }; setSt(stRef.current) }
      if (returned) setConsent(true) // 나가기 전에 이미 체크한 사람
      const set = await getBooth<string[]>('emotion')
      if (!set?.length) return
      if (reopen) void put({ madeAt: Date.now() })
      if (returned || reopen || !isOldResult(v?.madeAt)) setEmo(set)
      else { setPast(set); void keepRecent('emotion', set[0], { href: '/face-stickers/?last=1' }) }
    })
    void getBooth('draft').then((d) => setHasDraft(!!d))
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isNativeApp() && !nativeKeepsFormat()) { setApp(true); setKind('jpg') }
    setCanSend(canShareGif())
  }, [])

  const moving = kind === 'gif' && !app
  const bg: Bg = kind === 'png' ? 'none' : kind === 'jpg' && color === 'none' ? 'chat' : color
  // 실사는 그림 위에 "AI 생성"을 넣고, 만화는 파일 안 표시 + 저장 안내로 대신한다. 그림체를 모르는 예전 세트는 실사로 본다
  const mark = st.madeStyle !== 'toon'
  const key = `${cap}-${bg}-${mark}`
  const ready = !moving || (gifs.key === key && gifs.list.length === emo.length)
  useEffect(() => {
    if (!moving || !emo.length) return
    let off = false
    void (async () => {
      const list: string[] = []
      try {
        for (let i = 0; i < emo.length; i++) {
          list.push(await makeGif(emo[i], i, cap === 'text' ? (isEn ? EMOTIONS[i].capEn : EMOTIONS[i].capKo) : null, isEn, mark, BGS[bg]))
          if (off) return
          setGifs({ key, list: [...list] })
          await new Promise((r) => setTimeout(r, 0)) // 화면이 멈추지 않게 한 개마다 쉰다
        }
      } catch { if (!off) setGifs({ key, list: [], bad: true }) }
    })()
    return () => { off = true }
  }, [moving, emo, cap, bg, key, isEn, mark])

  const style: EmoStyle = st.emoStyle ?? 'photo'
  const choose = (after?: (photo: string) => void, mode: 'camera' | 'gallery' = 'gallery') => {
    void pickImage(mode).then(async (f) => {
      if (f) await take(f, after)
    })
  }
  const take = async (f: File, after?: (photo: string) => void) => {
    setMsg(null); setErr(null)
    try {
      const photo = await fileToPhoto(f, 1024)
      await put({ photo, art: undefined }) // 작업 번호는 결과를 못 받았을 때만 남는다 → 사진을 바꿔도 유지(두 번 차감 X)
      rememberMyPhoto(photo)
      after?.(photo)
    } catch { setMsg('file') }
  }
  const make = async (photo: string) => {
    if (busy) return
    const job = stRef.current.emoJob || newStudioJob('emotion')
    // 못 받은 작업을 이어받으면 처음 고른 그림체가 올 수 있다 → 둘 다 만화일 때만 만화로 본다
    const jobStyle = stRef.current.emoJob ? stRef.current.emoJobStyle ?? 'photo' : style
    const drawn: EmoStyle = jobStyle === 'toon' && style === 'toon' ? 'toon' : 'photo'
    setBusy(true); setErr(null); setMsg(null)
    await put({ emoJob: job, emoJobStyle: drawn })
    trackEvent('caricature_start', { kind: 'emotion', style })
    const r = await callStudio({ kind: 'emotion', jobId: job, images: [photo], style: stRef.current.emoStyle ?? 'photo' })
    if (r.ok) {
      try {
        const all: string[] = []
        for (const sheet of r.images) all.push(...(await sliceEmotions(sheet)))
        setGifs({ key: '', list: [] }); setEmo(all); setOn(0); setPast(null)
        await put({ madeStyle: undefined })
        await putBooth('emotion', all)
        await put({ madeStyle: drawn, madeAt: Date.now(), emoJob: undefined })
        void keepRecent('emotion', all[0], { href: '/face-stickers/?last=1' })
        trackEvent('caricature_done', { kind: 'emotion', style })
        top.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      } catch { setMsg('slice') } // 작업 번호를 남겨 두면 다시 눌러도 크레딧이 더 빠지지 않는다
    } else { setErr(r.err); if (r.over) await put({ emoJob: undefined }) }
    setBusy(false)
  }
  const main = () => { if (!consent) { setMsg('consent'); scrollToMyPhoto(); return } if (st.photo) void make(st.photo); else choose((p) => void make(p)) }

  const fileType = moving ? 'gif' : BGS[bg] ? 'jpg' : 'png'
  const filesOf = async (pick: number[]) => (moving ? pick.map((i) => gifs.list[i])
    : Promise.all(pick.map((i) => finishEmotion(emo[i], i, cap === 'text' ? t(EMOTIONS[i].capKo, EMOTIONS[i].capEn) : null, isEn, mark, BGS[bg]))))
  const send = async () => {
    const [file] = await filesOf([on])
    trackEvent('caricature_share', { kind: 'emotion', file: fileType })
    if (!(await shareImage(file, `kissinskin-sticker-${on + 1}`, t('내 이모티콘', 'My stickers')))) setMsg('send')
  }
  const save = async (all: boolean) => {
    const files = await filesOf(all ? emo.map((_, i) => i) : [on])
    trackEvent('caricature_save', { kind: 'emotion', n: files.length, file: fileType })
    const how = await saveImages(files, `kissinskin-sticker${all ? '' : `-${on + 1}`}`, t('내 이모티콘', 'My stickers'))
    if (how === 'viewer') setViewer(files); else if (how !== 'cancel') setMsg(how === 'failed' ? 'fail' : 'saved')
  }

  const MSG: Record<string, string> = {
    consent: t('확인 칸을 먼저 눌러 주세요.', 'Please tick this box first.'),
    file: t('이 사진은 열 수 없어요. JPG나 PNG 사진으로 넣어 주세요.', 'That photo couldn’t be opened. Try JPG or PNG.'),
    slice: t('이모티콘을 나누지 못했어요. 다시 누르면 크레딧 없이 새로 그려요.', 'We couldn’t separate the stickers. Tap again to redraw at no extra cost.'),
    send: t('공유 창을 열지 못했어요. 저장한 뒤 채팅방에서 보내 주세요.', 'Couldn’t open sharing. Save it, then send it from your chat.'),
    saved: t('저장했어요.', 'Saved.'), fail: saveFailText(isEn),
  }
  const note = (keys: string[]) => msg && keys.includes(msg) && <p role="status" className="mt-3 rounded-xl bg-accent-soft px-4 py-3 text-[14px] text-ink break-keep">{MSG[msg]}</p>
  const demo = (i: number) => `/caricature/ex/emo/${who}-${style}-${i}.webp`
  const src = (i: number) => emo[i] ?? demo(i)
  const e = EMOTIONS[on], made = emo.length > 0
  const wait = moving && !ready && !gifs.bad

  const KINDS = [
    { h: t('움직이는 GIF', 'Moving GIF'), p: t('ㅋㅋㅋ는 들썩이고 퇴근은 뛰어올라요. 표정마다 움직임이 다르고 멈추지 않고 반복돼요. 카톡에서 사진으로 고를 때는 "원본"으로 보내세요.', 'LOL shakes, Off work jumps: every mood moves its own way, on repeat. If your chat app offers “original” quality, send it that way.') },
    { h: t('배경 없는 PNG', 'PNG, no background'), p: t('사진 위에 겹치거나 스티커처럼 붙일 때 좋아요. 채팅방에서는 빈 곳이 희거나 검게 나올 수 있어요.', 'Best for layering on photos as a cut-out. Chat apps may turn the empty area white or black.') },
    { h: t('배경 있는 JPG', 'JPG with a background'), p: t('움직임 없이 보낼 때 좋아요. 어느 채팅방에서나 똑같이 보이고 프로필 사진으로도 써요.', 'Looks the same in every chat, and works as a profile photo.') },
  ]

  return (
    <div className="palette-brand min-h-screen bg-white font-display text-ink">
      <ToolsNav />
      <PhotoDrop isEn={isEn} disabled={busy} onFiles={([f]) => void take(f)} />
      <main>
        <div ref={top} className="scroll-mt-16" />
        <section className="bg-[#ece2fd]">
          <div className="rd-container max-w-[1080px] pb-12 pt-6 md:pb-16 md:pt-12">
            <h1 className="rd-display text-ink">{made ? t('내 이모티콘 16개', 'My 16 stickers') : t('내 사진으로 이모티콘 만들기', 'Make stickers of your face')}</h1>
            <p className="mt-2 text-[15px] text-[#554c57] md:text-lg break-keep">{t('셀카 한 장이면 굿모닝부터 잘 자까지 16개. 움직이는 GIF로도 저장해요.', 'One selfie becomes 16 chat stickers, from good morning to good night. Save them as moving GIFs, too.')}</p>
            <MyPhotoSlot className="mt-5 max-w-[640px]" photo={st.photo} isEn={isEn} busy={busy} onPick={(m) => choose(undefined, m)} onClear={() => { forgetMyPhoto(); void put({ photo: undefined }) }}>
            <div className="mt-3"><Consent checked={consent} onChange={(v) => { setConsent(v); setMsg(null) }}>{t('만 18세 이상이고, 본인이거나 허락받은 사람의 사진이에요', 'This is me, or someone who said yes, and they’re 18 or older')}</Consent></div>
            {note(['consent', 'file'])}
          </MyPhotoSlot>
            <div className="mt-5 grid gap-6 md:mt-9 md:grid-cols-2 [&>*]:min-w-0 md:gap-12">
              <div className="relative flex aspect-square max-h-[460px] w-full items-center justify-center self-start overflow-hidden rounded-card" style={made && bg === 'none' ? CHECKER : { backgroundColor: made ? BGS[bg] : BGS.lilac }}>
                <MotionStage src={src(on)} index={on} alt={t(e.capKo, e.capEn)} moving={moving} dim={busy} caption={cap === 'text' ? t(e.capKo, e.capEn) : null} isEn={isEn} mark={made && mark} />
                <span className={`absolute right-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-[12px] font-semibold text-white ${made ? 'hidden' : ''}`}>{t('예시 · AI 모델', 'Example · AI model')}</span>
                {busy && <div className="absolute inset-x-3 top-1/2 -translate-y-1/2"><GenWait kind="emotion" isEn={isEn} photo={st.photo} title={t('이모티콘 16개를 그리고 있어요', 'Drawing your 16 stickers')} /></div>}
              </div>
              <div>
                <div className="mb-3"><Seg label={t('그림체', 'Style')} cols={2} value={style} onPick={(v) => void put({ emoStyle: v })} items={EMO_STYLES.map((x) => ({ id: x.id, label: t(x.ko, x.en) }))} /></div>
                <div className={made ? 'hidden' : 'mb-3 flex gap-2.5'} role="group" aria-label={t('샘플 모델', 'Sample model')}>
                  {WHO.map((w, i) => <button key={w} type="button" aria-pressed={who === w} aria-label={t(`모델 ${i + 1}`, `Model ${i + 1}`)} onClick={() => setWho(w)} className={`h-14 w-14 overflow-hidden rounded-full border-[3px] ${who === w ? 'border-primary' : 'border-white'}`}><img src={`/caricature/ex/${w}-face.webp`} alt="" className="h-full w-full object-cover object-[50%_60%]" /></button>)}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {EMOTIONS.map((x, i) => <button key={x.capEn} type="button" aria-pressed={on === i} aria-label={t(x.capKo, x.capEn)} onClick={() => setOn(i)} className={`aspect-square rounded-2xl bg-white p-1.5 ${on === i ? 'ring-[3px] ring-ink' : ''}`}><img src={src(i)} alt={t(`${x.capKo} 이모티콘`, `${x.capEn} sticker`)} loading="lazy" className="h-full w-full object-contain" /></button>)}
                </div>
                <div className="mt-3 grid gap-2">
                  <div className={app ? 'hidden' : ''}><Seg label={t('저장할 파일', 'File type')} cols={3} value={kind} onPick={(v) => { setKind(v); setMsg(null) }} items={[{ id: 'gif', label: t('움직이는 GIF', 'Moving GIF') }, { id: 'png', label: t('배경 없는 PNG', 'Clear PNG') }, { id: 'jpg', label: t('배경 있는 JPG', 'JPG') }]} /></div>
                  <Seg label={t('글씨', 'Caption')} cols={2} value={cap} onPick={(v) => { setCap(v); setMsg(null) }} items={[{ id: 'text', label: t('글씨도 넣기', 'Add words') }, { id: 'mark', label: t('느낌표만', 'Marks only') }]} />
                  <div className={made ? '' : 'hidden'}><div className={kind === 'png' ? 'hidden' : ''}><Seg label={t('배경', 'Background')} cols={kind === 'gif' ? 3 : 2} value={bg} onPick={(v) => { setBg(v); setMsg(null) }} items={[{ id: 'chat' as Bg, label: t('채팅방 색', 'Chat blue') }, { id: 'lilac' as Bg, label: t('연보라', 'Lilac') }, ...(kind === 'gif' ? [{ id: 'none' as Bg, label: t('배경 없음', 'Clear') }] : [])]} /></div>
                    <p className={`mt-2 text-[13px] leading-relaxed text-[#554c57] break-keep ${bg === 'none' ? '' : 'hidden'}`}>{t('카톡에 보내면 빈 곳이 희거나 검게 나올 수 있어요. 채팅에는 움직이는 GIF에 "채팅방 색"을 골라 주세요.', 'Chat apps may fill the empty area with white or black. For chats, pick Moving GIF with “Chat blue”.')}</p>
                    <p className={`mt-2 text-[13px] leading-relaxed text-[#554c57] break-keep ${app ? '' : 'hidden'}`}>{t('움직이는 GIF와 배경 없는 PNG는 앱을 새 버전으로 업데이트하면 저장할 수 있어요.', 'Update the app to the newest version to save moving GIFs and clear PNGs.')}</p></div>
                </div>
                <div className={made ? 'mt-5' : 'hidden'}>
                  <p className="mb-3 text-[14px] text-[#554c57] break-keep">{t('AI로 만든 이모티콘이에요. 파일 정보에도 AI 생성 표시가 들어가요.', 'These stickers are AI-generated. The file details say so, too.')}</p>
                  <div className="flex gap-2">
                    <Button size="lg" className="flex-1 !px-4" disabled={!ready} onClick={() => void save(true)}>{wait ? t(`움직임 넣는 중 ${gifs.key === key ? gifs.list.length : 0}/16`, `Adding motion ${gifs.key === key ? gifs.list.length : 0}/16`) : t('16개 모두 저장', 'Save all 16')}</Button>
                    <Button size="lg" variant="secondary" className="flex-1 !px-4" disabled={moving && !(gifs.key === key && gifs.list[on])} onClick={() => void save(false)}>{t('이것만 저장', 'Save this one')}</Button>
                  </div>
                  <Button size="lg" variant="secondary" className={`mt-2 w-full ${canSend ? '' : '!hidden'}`} disabled={moving && !(gifs.key === key && gifs.list[on])} onClick={() => void send()}>{t('이것만 채팅방에 보내기', 'Send this one to a chat')}</Button>
                  <p role="status" className={`mt-3 text-[14px] break-keep ${moving && gifs.bad ? '' : 'hidden'}`}>{t('이 브라우저에서는 GIF를 만들지 못했어요. 멈춘 그림으로 저장해 주세요.', 'This browser couldn’t make the GIFs. Save them as still pictures instead.')}</p>
                  {note(['saved', 'fail', 'send'])}
                  <a href={`${prefix}/sticker-photo/?emo=1`} className="mt-2 flex min-h-12 items-center justify-center rounded-full bg-white font-bold text-accent-ink">{hasDraft ? t('내 스티커 사진에 붙이기', 'Add to my photo strip') : t('스티커 사진 찍고 붙이기', 'Use them on a photo strip')}</a>
                </div>
                <button type="button" onClick={() => { if (past) { setEmo(past); setOn(0); setPast(null); void put({ madeAt: Date.now() }) } }} className={past && !made && !busy ? 'mt-4 min-h-12 w-full rounded-full bg-white font-bold text-accent-ink' : 'hidden'}>{t('지난번 이모티콘 16개 다시 보기', 'Open my last 16 stickers')}</button>
                <div className={made ? 'mt-6 border-t border-[#cbb8ec] pt-5' : 'mt-5'}>
                  {note(['slice'])}
                  <Button size="lg" variant={made ? 'secondary' : 'primary'} className="mt-4 w-full" disabled={busy} onClick={main}>{busy ? t('그리는 중…', 'Drawing…') : made ? t('새로 16개 만들기', 'Make a new set') : st.photo ? t('이모티콘 16개 만들기', 'Make my 16 stickers') : t('셀카 올리고 16개 만들기', 'Upload a selfie, make 16')}<span className="rounded-full bg-white px-2.5 py-1 text-[13px] font-bold text-ink">{t(`크레딧 ${STUDIO_COST.emotion}`, `${STUDIO_COST.emotion} credits`)}</span></Button>
                  <p className={`mt-2 text-center text-[14px] font-semibold text-accent-ink ${out ? '' : 'hidden'}`}>{t('가입하면 크레딧 2개를 무료로 드려요', 'Sign up and get 2 free credits')}</p>
                  <StudioNotice err={err} isEn={isEn} cost={STUDIO_COST.emotion} path={path} onLeave={() => put({})} />
                  <p className="mt-3 text-[13px] leading-relaxed text-[#554c57] break-keep">{t('사진은 그림을 그리는 데만 쓰고 바로 버려요. 만들기에 실패하면 크레딧은 돌려드려요.', 'Your photo is used only to draw this, then discarded. If it fails, your credits come back.')}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="rd-container max-w-[1080px] py-12 md:py-16">
          <h2 className="rd-h2">{t('어떤 파일로 저장할까요?', 'Which file should you save?')}</h2>
          <div className="mt-5 grid gap-6 md:mt-8 md:grid-cols-3 md:gap-10">
            {KINDS.map((k) => <div key={k.h} className="border-t-2 border-ink pt-4"><h3 className="text-[18px] font-extrabold">{k.h}</h3><p className="mt-1.5 text-[15px] leading-relaxed text-muted break-keep">{k.p}</p></div>)}
          </div>
          <div className="mt-10 grid gap-3 md:grid-cols-2 md:gap-6">
            {[
              { to: 'caricature', href: `${prefix}/caricature/`, img: '/caricature/ex/golden-toon-fun.webp', h: t('내 얼굴 캐리커처', 'Turn yourself into a caricature'), p: t('유화, 만화, 선화로 크게 한 장', 'One big drawing in oil, cartoon or ink') },
              { to: 'booth', href: `${prefix}/sticker-photo/`, img: '/sticker-photo/ex/tile.webp', h: t('스티커 사진 찍기', 'Take a photo strip'), p: t('배경 16가지, 가입 없이 무료', '16 backgrounds, free, no sign-up') },
            ].map((n) => (
              <a key={n.to} href={n.href} onClick={() => trackEvent('caricature_next', { to: n.to })} className="flex items-center gap-4 rounded-card border border-line p-3 hover:border-ink">
                <img src={n.img} alt="" width={80} height={80} loading="lazy" className="h-20 w-20 shrink-0 rounded-xl bg-accent-soft object-cover object-top" />
                <span className="min-w-0 flex-1"><strong className="block text-[17px] font-bold break-keep">{n.h}</strong><span className="mt-1 block text-[14px] text-muted break-keep">{n.p}</span></span>
                <span className="material-symbols-outlined shrink-0" aria-hidden="true">chevron_right</span>
              </a>
            ))}
          </div>
        </section>
        <BoothFaq isEn={isEn} page="stickers" />
      </main>
      <SaveViewer images={viewer} isEn={isEn} onClose={() => setViewer(null)} />
      <ToolsFooter />
    </div>
  )
}
