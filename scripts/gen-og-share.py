# 공유 그림(OG) 생성기 (2026-11-30) — 카카오·SNS 링크 미리보기용 1200x630 (카카오 2:1 자르기 안전 여백)
#   python3 scripts/gen-og-share.py (fonttools·brotli·Pillow 필요)   →  public/og-kissinskin.png · public/og-kissinskin-en.png
# 옛 scripts/gen-og-image.mjs(화면 캡처형 og-image.png)를 대신한다 — 작은 카드에서 글씨가 안 읽혀서
# 큰 제목 + 실제 룩 사진 3장 + 컬러 픽 칩. AI 사진이라 'AI 생성 예시' 표시 필수.
# 그림을 바꾸면 **파일 이름도 바꿀 것**(카카오는 이미지 주소 단위로 오래 캐시한다).
import sys, os, tempfile
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
T=tempfile.mkdtemp()
for w in ['300','500','800']:
    f=TTFont(f'{R}public/fonts/Paperlogy-{w}.woff2'); f.flavor=None; f.save(f'{T}/Paperlogy-{w}.ttf')
def make(out, lang):
    W,H=1200,630
    NAVY=(7,9,83); PINK=(239,77,160); CREAM=(246,238,220)
    F=lambda w,s: ImageFont.truetype(f'{T}/Paperlogy-{w}.ttf', s)
    im=Image.new('RGB',(W,H),PINK)
    d=ImageDraw.Draw(im)
    # right cream panel
    d.rectangle([640,0,W,H],fill=CREAM)
    def card(name,box,rot):
        x,y,w,h=box
        p=Image.open(f'{R}public/styles/looks/{name}-after.webp').convert('RGB')
        # crop face area (portrait 2:3) -> w:h
        pw,ph=p.size; cw=int(pw*0.78); ch=int(cw*h/w); left=(pw-cw)//2; top=int(ph*0.04)
        p=p.crop((left,top,left+cw,top+ch)).resize((w,h),Image.LANCZOS)
        m=Image.new('L',(w,h),0); ImageDraw.Draw(m).rounded_rectangle([0,0,w-1,h-1],radius=22,fill=255)
        c=Image.new('RGBA',(w+16,h+16),(255,255,255,0))
        bg=Image.new('L',(w+16,h+16),0); ImageDraw.Draw(bg).rounded_rectangle([0,0,w+15,h+15],radius=28,fill=255)
        c.paste((255,255,255,255),(0,0),bg); c.paste(p,(8,8),m)
        c=c.rotate(rot,resample=Image.BICUBIC,expand=True)
        P=40; sh=Image.new('RGBA',(c.size[0]+2*P,c.size[1]+2*P),(0,0,0,0)); sh.paste((40,10,40,70),(P,P),c.split()[3]); sh=sh.filter(ImageFilter.GaussianBlur(16))
        im.paste(sh,(x-P+4,y-P+14),sh); im.paste(c,(x,y),c)
    card('spring-blush',(650,120,210,315),-7)
    card('bold-lip',(930,110,210,315),7)
    card('kpop-idol',(780,70,240,360),0)
    # AI label
    f=F('500',17); t='AI 생성 예시' if lang=='ko' else 'AI-generated examples'
    tw=d.textlength(t,font=f); d.rounded_rectangle([W-40-tw-20,H-62,W-40,H-30],radius=8,fill=(0,0,0)); d.text((W-40-tw-10,H-58),t,font=f,fill='white')
    # colour chips strip under cards
    chips=['#E85A5A','#EC6B4E','#F28DB2','#D4848A','#C98B73','#92507D']
    x0=700
    for i,c in enumerate(chips):
        d.rounded_rectangle([x0+i*62,500,x0+i*62+52,540],radius=10,fill=c)
    # logo + wordmark
    lg=Image.open(f'{R}public/logo.png').convert('RGBA').resize((64,64),Image.LANCZOS)
    m=Image.new('L',(64,64),0); ImageDraw.Draw(m).ellipse([0,0,63,63],fill=255)
    im.paste(lg,(64,56),m)
    d.text((142,62),'kissinskin',font=F('800',40),fill=NAVY)
    # headline
    if lang=='ko':
        d.text((60,180),'바르기 전에,',font=F('300',82),fill=NAVY)
        d.text((60,280),'내 얼굴로 먼저.',font=F('800',82),fill=NAVY)
        d.text((64,420),'셀카 한 장으로 AI 메이크업',font=F('500',32),fill=NAVY)
        d.text((64,466),'컬러 픽 · 무료 뷰티 테스트',font=F('500',32),fill=NAVY)
    else:
        d.text((60,185),'See it on',font=F('300',80),fill=NAVY)
        d.text((60,280),'your face first.',font=F('800',68),fill=NAVY)
        d.text((64,420),'AI makeup from one selfie',font=F('500',32),fill=NAVY)
        d.text((64,466),'Color Pick · free beauty tests',font=F('500',32),fill=NAVY)
    im.save(out,optimize=True)

make(f'{R}public/og-kissinskin.png','ko')
make(f'{R}public/og-kissinskin-en.png','en')
