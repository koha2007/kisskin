import json,re,datetime
B={k:'/_blob/'+v for k,v in dict(cl='cc7815593d68f3b63df1c4d62a5ba2b1',cp='7a34ba3fd1106075151843a10421602d',bm='6d46198edd738ea6f6063a9ede0ae24c',deer='11a34db5e66482a71be39cbdbb43023c',sea='bbcd34531d1681907df1c8bfb52c09d8',west='ea1b446b7ee73c5682a761b7b86c94eb',fl='b2bbd2d9e4c6c4d83dfc55d43f8e2640',fp='f0918f110b7a8666e9f4cdc2ee918e51',st='62342bdcf3be9c63b839789119f0595c',mk='57f50291de6a6b0716320551f8e1414c',st2='19222d52f914fd4c50e9960d1203c609',wp='301ac998edef8c490db0e2020da986b8',wl='126e78a547510202925e2541968fa5e0',wd='f10d43ce09fc90c67b5d7cc0389ff5de').items()}
INK,PINK='#18141a','#ef4da0'
img=lambda k,alt,s:f'<img src="{B[k]}" alt="{alt}" style="display: block; object-fit: cover; object-position: top; {s}">'
FREE='<span style="display: inline-flex; align-items: center; height: 24px; padding: 0 10px; border-radius: 12px; background: #dcf5e6; color: #0f5c36; font-size: 13px; font-weight: 700">무료</span>'
CR=lambda n:f'<span style="display: inline-flex; align-items: center; height: 24px; padding: 0 10px; border-radius: 12px; background: {PINK}; color: {INK}; font-size: 13px; font-weight: 700; white-space: nowrap">크레딧 {n}</span>'
def a(t,href,bg=INK,c='#ffffff',x=''): return f'<a href="{href}" style="display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 52px; padding: 0 16px; border-radius: 14px; background: {bg}; color: {c}; font-size: 16px; font-weight: 700; text-decoration: none; {x}">{t}</a>'
def btn(t,x='',at=''): return f'<button {at} style="min-height: 48px; padding: 0 12px; border-radius: 14px; border: 1px solid #cfc6cc; background: #ffffff; color: {INK}; font: inherit; font-size: 15px; font-weight: 700; cursor: pointer; {x}">{t}</button>'
def head(t,back=None):
    l=f'<a href="{back}" aria-label="뒤로" style="width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; color: {INK}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg></a>' if back else '<div style="width: 44px"></div>'
    return f'<div style="display: flex; align-items: center; justify-content: space-between; height: 52px; padding: 0 8px; flex: none">{l}<div style="font-size: 16px; font-weight: 700">{t}</div><div style="width: 44px"></div></div>'
h1=lambda t,s=30:f'<h1 style="margin: 0; font-size: {s}px; line-height: 1.22; letter-spacing: -0.03em; font-weight: 800">{t}</h1>'
p=lambda t,x='':f'<p style="margin: 0; font-size: 15px; line-height: 1.5; color: #554e58; {x}">{t}</p>'
def strip(w,bg,ink,extra='',cells=None):
    c=cells or [('west','웃는 친구'),('sea','셀카 찍는 친구'),('bm','후드 입은 친구'),('deer','정면을 보는 친구')]
    ch=int((w-32)/2*1.12)
    g=''.join(img(k,al,f'width: 100%; height: {ch}px') for k,al in c)
    return f'<div style="position: relative; width: {w}px; box-sizing: border-box; padding: 12px 12px 0; background: {bg}; color: {ink}; box-shadow: 0 10px 28px rgba(24,20,26,0.16)"><div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">{g}</div><div style="height: 44px; display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 700"><span>kissinskin</span><span>2026.12.25</span></div>{extra}</div>'
heart=lambda x,y,s,c,r=0:f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" style="position: absolute; left: {x}px; top: {y}px; transform: rotate({r}deg)"><path d="M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7.500-10 13z" fill="{c}" stroke="#ffffff" stroke-width="2"></path></svg>'
star=lambda x,y,s,c,r=0:f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" style="position: absolute; left: {x}px; top: {y}px; transform: rotate({r}deg)"><path d="M12 1l3 7.500 8 .5-6.200 5.200 2 8L12 18l-6.800 4.200 2-8L1 9l8-.5z" fill="{c}" stroke="#ffffff" stroke-width="1.500"></path></svg>'
S={}
def page(f,title,body,cls='',bg='#ffffff',inter=False):
    S[f]=(title,inter,f'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700;800&amp;display=swap">
<style>
body{{margin:0;word-break:keep-all}}
a{{color:#c4177c}}a:hover{{color:#8f0f5a}}
</style>
</helmet>
<div style="width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; display: flex; flex-direction: column; background: {bg}; color: {INK}; font-family: 'Noto Sans KR', system-ui, sans-serif">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":844}}}}'>
class Component extends DCLogic {{
{cls or "renderVals() { return {}; }"}
}}
</script>
</body>
</html>
''')
col=lambda inner,g=14,x='':f'<div style="flex: 1; min-height: 0; display: flex; flex-direction: column; gap: {g}px; padding: 4px 20px 24px; {x}">{inner}</div>'
push='<div style="flex: 1"></div>'
# 1 start
page('Main.dc.html','스티커 사진 1 시작',head('스티커 사진')+col(
 '<div style="display: flex; flex-direction: column; gap: 8px">'+h1('친구랑 찍고,<br>바로 꾸며요',34)+p('사진은 내 폰에서만 처리해요. 가입 없이 저장돼요.')+'</div>'
 +f'<div style="position: relative; height: 420px; margin: 0 -20px; background: {PINK}; display: flex; align-items: center; justify-content: center; flex: none"><div style="transform: rotate(-4deg)">'+strip(268,'#ffffff',INK,heart(-16,-14,54,'#c4177c',-14)+star(228,150,56,'#ffd23f',12)+heart(222,318,40,'#c4177c',16))+'</div></div>'
 +push+a('4컷 찍기','Shoot.dc.html')+a('사진첩에서 4장 고르기','Decorate.dc.html','#ffffff',INK,'border: 1px solid #cfc6cc')))
# 2 shoot
thumbs=''.join(f'<div style="position: relative; border-radius: 8px; overflow: hidden; outline: {o}; outline-offset: 2px">'+(img(k,'찍은 컷','width: 100%; height: 62px') if k else '<div style="height: 62px; background: #3a333d"></div>')+'</div>' for k,o in [('west','none'),('sea','none'),('bm','none'),('deer',f'3px solid {PINK}'),(None,'none'),(None,'none')])
page('Shoot.dc.html','스티커 사진 2 촬영',
 f'<div style="display: flex; align-items: center; justify-content: space-between; height: 56px; padding: 0 8px 0 20px; color: #ffffff"><div style="font-size: 16px; font-weight: 700">6장 중 4번째</div><a href="Main.dc.html" aria-label="닫기" style="width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; color: #ffffff"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"></path></svg></a></div>'
 f'<div style="position: relative; height: 500px; flex: none">{img("deer","카메라 미리보기","width: 390px; height: 500px")}<div style="position: absolute; left: 0; right: 0; bottom: 20px; display: flex; justify-content: center"><div style="width: 92px; height: 92px; border-radius: 46px; background: {PINK}; color: {INK}; display: flex; align-items: center; justify-content: center; font-size: 52px; font-weight: 800">3</div></div></div>'
 +f'<div style="display: flex; flex-direction: column; gap: 16px; padding: 18px 20px; color: #ffffff"><div style="text-align: center; font-size: 20px; font-weight: 800">이번 포즈: 볼에 하트</div><div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px">{thumbs}</div>'+a('4장 고르러 가기','Decorate.dc.html',PINK,INK)+'<p style="margin: 0; font-size: 14px; color: #d9d0d6; text-align: center">3초마다 자동으로 찍혀요. 끝나면 마음에 드는 4장을 골라요.</p></div>',bg=INK)
# 3 decorate
fr=[('pink','핑크','#ef4da0',INK),('y2k','Y2K','#9fd8ff',INK),('art','미술 포스터','#ffd23f',INK),('ny','새해','#c8102e','#ffffff')]
fb=''.join(f'<button onClick="{{{{pick_{i}}}}}" aria-pressed="{{{{on_{i}}}}}" style="display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 0; border: 0; background: none; color: {INK}; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer"><span style="display: block; width: 58px; height: 58px; box-sizing: border-box; border-radius: 12px; background: {c}; box-shadow: {{{{ring_{i}}}}}"></span>{n}</button>' for i,n,c,t in fr)
page('Decorate.dc.html','스티커 사진 3 꾸미기',head('꾸미기','Shoot.dc.html')
 +'<div style="height: 452px; flex: none; background: #faf7f8; display: flex; align-items: center; justify-content: center">'+strip(320,'{{bg}}','{{ink}}',heart(-14,-14,56,'#c4177c',-14)+star(274,166,56,'#ff7a3d',12)+'<div style="position: absolute; left: 22px; top: 300px; transform: rotate(-8deg); padding: 4px 12px; border-radius: 16px; background: #ffffff; color: #c4177c; font-size: 18px; font-weight: 800">우리 넷!</div>')+'</div>'
 +col('<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-bottom: 1px solid #ebe4e8; font-size: 15px; font-weight: 700; text-align: center">'
 +''.join(f'<button style="min-height: 48px; border: 0; border-bottom: 3px solid {INK if i==0 else "transparent"}; background: none; color: {INK if i==0 else "#6e6670"}; font: inherit; cursor: pointer">{t}</button>' for i,t in enumerate(['프레임','스티커','글씨','배열']))+'</div>'
 +f'<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">{fb}</div>'+push+a('완성하기','Done.dc.html'),16),
 cls='state = { f: "pink" };\nrenderVals() {\nconst F = '+json.dumps({i:[c,t] for i,_,c,t in fr})+';\nconst o = { bg: F[this.state.f][0], ink: F[this.state.f][1] };\nfor (const k of Object.keys(F)) { const on = this.state.f === k; o["pick_"+k] = () => this.setState({ f: k }); o["on_"+k] = on; o["ring_"+k] = on ? "0 0 0 3px #ffffff, 0 0 0 6px #18141a" : "none"; }\nreturn o;\n}',inter=True)
# 4 done
card=lambda k,t,d,n,h:f'<a href="{h}" style="display: grid; grid-template-columns: 84px minmax(0, 1fr); gap: 14px; align-items: center; padding: 10px; border: 1px solid #ebe4e8; border-radius: 16px; color: {INK}; text-decoration: none">{img(k,t+" 예시","width: 84px; height: 104px; border-radius: 10px")}<span style="display: flex; flex-direction: column; align-items: flex-start; gap: 5px"><span style="font-size: 17px; font-weight: 800; line-height: 1.3">{t}</span><span style="font-size: 14px; color: #554e58; line-height: 1.4">{d}</span>{CR(n)}</span></a>'
page('Done.dc.html','스티커 사진 4 완성',head('완성','Decorate.dc.html')
 +f'<div style="height: 344px; flex: none; background: {PINK}; display: flex; align-items: center; justify-content: center">'+strip(232,'#ffffff',INK,heart(-14,-14,46,'#c4177c',-14)+star(198,118,46,'#ffd23f',12))+'</div>'
 +col('<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">'+btn(f'저장하기',f'background: {INK}; color: #ffffff; min-height: 52px; border: 0')+btn('공유하기','min-height: 52px')+'</div>'
 +'<h2 style="margin: 6px 0 0; font-size: 20px; letter-spacing: -0.02em">이 사진으로 더 해볼까요?</h2>'
 +card('mk','네 칸, 네 가지 메이크업','내 얼굴로 네 룩을 한 번에',2,'Makeup4.dc.html')+card('st2','내 캐리커처 스티커','표정 8개를 한 판으로',2,'Caricature.dc.html'),12,'padding-top: 16px'))
# 5 makeup 4cut
page('Makeup4.dc.html','메이크업 4컷 결과',head('메이크업 4컷','Done.dc.html')+col(
 f'<div style="display: flex; justify-content: center; margin: 0 -20px; padding: 18px 0; background: #fdf2f8">{img("mk","메이크업이 다른 네 컷","width: 300px; height: 450px")}</div>'
 +h1('칸마다 다른 나',26)+p('네추럴, 스모키, 베리, 글리터. 마음에 드는 칸을 누르면 바르는 방법이 나와요.')+push
 +'<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">'+btn('저장하기',f'background: {INK}; color: #ffffff; min-height: 52px; border: 0')+btn('공유하기','min-height: 52px')+'</div>'+a('메이크업 방법 보기','https://kissinskin.net/looks/','#fdf2f8','#a01065')).replace('네추럴','내추럴'))
# 6 caricature
def opt(k,t,g): return f'<button onClick="{{{{pick_{k}}}}}" aria-pressed="{{{{on_{k}}}}}" style="min-height: 46px; padding: 0 4px; border-radius: 12px; border: 1px solid #cfc6cc; background: {{{{bg_{k}}}}}; color: {{{{c_{k}}}}}; font: inherit; font-size: 15px; font-weight: 700; cursor: pointer">{t}</button>'
lab=lambda t:f'<div style="font-size: 14px; font-weight: 700; color: #554e58">{t}</div>'
page('Caricature.dc.html','캐리커처 1 고르기',head('캐리커처','Main.dc.html')+col(
 h1('얼마나 과장할까요?',30)
 +f'<div style="margin: 0 -20px; height: 392px; flex: none; display: flex; justify-content: center; background: {{{{ground}}}}"><img src="{{{{img}}}}" alt="고른 과장과 그림체의 예시" style="display: block; height: 392px; width: 262px; object-fit: cover"></div>'
 +'<div style="display: flex; flex-direction: column; gap: 8px">'+lab('과장')+'<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">'+opt('cute','귀엽게',0)+opt('fun','재밌게',0)+opt('wild','확 과장',0)+'</div></div>'
 +'<div style="display: flex; flex-direction: column; gap: 8px">'+lab('그림체')+'<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">'+opt('paint','유화',1)+opt('line','만화 선화',1)+'</div></div>'+push
 +a('셀카 올리고 무료 맛보기','Result.dc.html')+p('만 18세 이상, 본인이나 허락받은 사진만 올려 주세요.','font-size: 13px; text-align: center'),12),
 cls='state = { l: "fun", s: "paint" };\nrenderVals() {\nconst I = '+json.dumps({'cute-paint':B['cp'],'fun-paint':B['fp'],'wild-paint':B['wd'],'cute-line':B['cl'],'fun-line':B['fl'],'wild-line':B['wl']})+';\nconst o = { img: I[this.state.l + "-" + this.state.s], ground: this.state.s === "paint" ? "#f9826f" : "#ffffff" };\nconst add = (k, key) => { const on = this.state[key] === k; o["pick_"+k] = () => this.setState({ [key]: k }); o["on_"+k] = on; o["bg_"+k] = on ? "#18141a" : "#ffffff"; o["c_"+k] = on ? "#ffffff" : "#18141a"; };\n["cute","fun","wild"].forEach(k => add(k, "l")); ["paint","line"].forEach(k => add(k, "s"));\nreturn o;\n}',inter=True)
# 7 result
wm=''.join(f'<div style="position: absolute; left: -30px; top: {y}px; width: 360px; text-align: center; transform: rotate(-24deg); font-size: 18px; font-weight: 800; color: rgba(255,255,255,0.62)">맛보기 · kissinskin</div>' for y in (90,210,330))
page('Result.dc.html','캐리커처 2 맛보기 결과',head('내 캐리커처','Caricature.dc.html')
 +f'<div style="height: 446px; flex: none; background: #f9826f; display: flex; justify-content: center; align-items: center"><div style="position: relative; width: 286px; height: 420px; overflow: hidden; box-shadow: 0 10px 28px rgba(24,20,26,0.2)">{img("wp","곱슬머리 여성의 유화 캐리커처","width: 286px; height: 420px")}{wm}</div></div>'
 +col(h1('닮았나요?',26)+a('워터마크 없이 고화질로 '+CR(1).replace(f'background: {PINK}','background: #ffffff'),'Sheet.dc.html',PINK,INK)
 +card('st2','표정 8개 스티커로','채팅과 폰 꾸미기에 쓰기 좋아요',2,'Sheet.dc.html')
 +'<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">'+a('다시 고르기','Caricature.dc.html','#ffffff',INK,'border: 1px solid #cfc6cc; min-height: 46px; font-size: 15px')+a('메이크업 보기','Makeup4.dc.html','#ffffff',INK,'border: 1px solid #cfc6cc; min-height: 46px; font-size: 15px')+'</div>',12,'padding-top: 16px'))
# 8 sheet
page('Sheet.dc.html','캐리커처 3 스티커 한 판',head('내 스티커','Result.dc.html')+
 f'<div style="height: 540px; flex: none; background: #d9c6fb; display: flex; justify-content: center">{img("st2","표정이 다른 캐리커처 스티커 여덟 개","width: 360px; height: 540px")}</div>'
 +col(h1('표정 8개 완성',24)+p('눌러서 하나씩 저장하거나 한 판으로 저장해요. AI로 만든 그림이에요.')+push
 +'<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">'+btn('한 판 저장',f'background: {INK}; color: #ffffff; min-height: 52px; border: 0')+btn('8개 따로 저장','min-height: 52px')+'</div>'+a('내 4컷에 붙이기','Decorate.dc.html','#fdf2f8','#a01065'),12,'padding-top: 16px'))
for f,(t,i,src) in S.items(): open('project/'+f,'w').write(src)
R=[['Main.dc.html','Shoot.dc.html','Decorate.dc.html','Done.dc.html','Makeup4.dc.html'],['Caricature.dc.html','Result.dc.html','Sheet.dc.html']]
boards={}
for r,row in enumerate(R):
    for c,f in enumerate(row):
        b=dict(x=c*470,y=r*1290,w=390,h=844,title=S[f][0],radius=28)
        if S[f][1]: b['is_interactive']=True
        boards[f]=b
json.dump({'v':3,'createdOnFiles':{'v':1,'at':datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ')},'title':'스티커 사진·캐리커처 화면 시안','launch':{'view':'canvas'},'pages':[],'boards':boards,'order':[f for r in R for f in r],'notes':{'t1':{'x':0,'y':-240,'text':'스티커 사진 (무료)','kind':'title1','maxW':2270},'t2':{'x':0,'y':1050,'text':'캐리커처 (크레딧)','kind':'title1','maxW':1330}},'designSystems':[]},open('project/canvas.json','w'),ensure_ascii=False)
# preview
names=dict(cl='cute-line',cp='cute-paint',bm='face-black-m',deer='face-deer',sea='face-sea-f',west='face-west-f',fl='fun-line',fp='fun-paint',st='stickers',mk='v2-sea-f-makeup4cut',st2='v2-sea-f-stickers',wp='v2-west-f-fun-paint',wl='wild-line',wd='wild-paint')
d=dict(bg=PINK,ink=INK,img=B['fp'],ground='#f9826f',ring_pink='0 0 0 3px #fff, 0 0 0 6px #18141a')
for k in ['fun','paint']: d['bg_'+k]=INK; d['c_'+k]='#fff'
out='<meta charset=utf-8><link rel=stylesheet href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700;800&display=swap"><style>body{margin:0;word-break:keep-all;display:grid;grid-template-columns:repeat(4,390px);gap:20px;background:#999}</style>'
for f in S:
    b=re.search(r'</helmet>(.*)</x-dc>',S[f][2],re.S)[1]
    b=re.sub(r'\{\{(\w+)\}\}',lambda m:d.get(m[1],'#fff' if m[1].startswith('bg_') else ''),b)
    for k,n in names.items(): b=b.replace(B[k],f'assets/{n}.webp')
    out+=b
open('preview.html','w').write(out)
