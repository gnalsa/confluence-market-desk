from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys, tempfile,subprocess as sp,wave,json,math,struct,textwrap,functools
base=Path('studio')
out=Path('public')
bars=json.loads((base/'bars.json').read_text())
fontdir=Path('/usr/share/fonts/truetype/artifacts/inter')
@functools.lru_cache(None)
def font(n,b):
 f='Inter_'+('700Bold' if b else '400Regular')+'.ttf'
 return ImageFont.truetype(str(fontdir/f if (fontdir/f).exists() else Path('DejaVuSans'+('-Bold' if b else '')+'.ttf')),n)
bg='#0b1119';white='#f1f5fa';lime='#c1fa83';teal='#54e1c1';red='#ff897c';gold='#ffcf78';dim='#a2b2c4';slate='#172332'
def label(x,y,s,n,c=white,b=True,anchor='lm'):
 d.text((x,y),s,font=font(n,b),fill=c,anchor=anchor)
def box(x,y,w,h,c,r=12):
 d.rounded_rectangle((x,y,x+w,y+h),r,c)
def oval(x,y,w,h,c):
 d.ellipse((x,y,x+w,y+h),fill=c)
def host(x,y,m,blink):
 # Original studio presenter
 skin='#c77c57';light='#eda781';ink='#151621'
 oval(x,y,134,134,'#294653')
 d.chord((x+8,y+88,x+126,y+177),207,333,fill='#427d78')
 box(x+50,y+77,34,29,skin)
 d.polygon([(x+15,y+126),(x+33,y+103),(x+49,y+97),(x+67,y+111),(x+86,y+97),(x+106,y+104),(x+121,y+126)],fill='#2b776f')
 d.polygon([(x+50,y+99),(x+67,y+126),(x+84,y+99)],fill=white)
 oval(x+23,y+12,88,80,ink)
 for a in [25,94]:oval(x+a,y+56,15,20,skin)
 box(x+33,y+24,68,73,light,28)
 for a in range(6):oval(x+25+a*11,y+14-(8 if a in (1,2,3) else 0),28,22,ink)
 for a in (39,72):
  box(x+a,y+44,19,3,ink,1)
  d.rounded_rectangle((x+a-3,y+50,x+a+24,y+69),6,outline=ink,width=3)
  box(x+a+7,y+56,5,1 if blink else 7,ink,2)
 box(x+63,y+54,6,3,ink)
 d.line((x+66,y+60,x+63,y+71,x+69,y+71),skin,2)
 oval(x+56,y+78,22,2+m,ink)
 if m>3:box(x+60,y+79,14,2,white,1)
 box(x+98,y+91,17,31,ink,8)
 box(x+105,y+118,4,14,ink,1)
def frame(sym,k,title):
 global d
 im=Image.new('RGB',(W,H),bg);d=ImageDraw.Draw(im)
 label(28,33,'BOILER ROOM   /   MARKET',18,lime)
 label(W-28,33,'CHART LAB' if wide else 'SHORTS',16,dim,True,'rm')
 label(28,95,title,38 if wide else 32)
 label(28,143,sym+'   •   DAILY     /     DEC 7 – 11, 2026',17,dim)
 x=30;y=177;w=663 if wide else 480;h=278 if wide else 355
 box(x,y,w,h,slate)
 if k==8:
  for i,(a,c,v) in enumerate([('+2R',teal,2),('−1R',red,1),('−1R',red,1)]):
   xx=x+int(w*(i+.5)/3)
   label(xx,y+55,a,34,c,True,'mm')
   box(xx-47,y+105,94,8,c)
   if i==0:box(xx-47,y+89,94,8,c)
  label(x+w//2,y+h-96,'0R',56,white,True,'mm')
  label(x+w//2,y+h-39,'BEFORE FEES AND SLIPPAGE',16,dim,True,'mm')
 else:
  lo,hi=(123,135) if sym=='NVDA' else (25500,27300)
  yy=lambda v:y+22+(hi-v)/(hi-lo)*(h-65)
  edge=x+w-122
  for i in range(5):
   v=hi-(hi-lo)*i/4
   d.line((x+17,yy(v),edge,yy(v)),'#304152',1)
   if k<6 or i in (0,4):label(edge+12,yy(v),f'{v:,.0f}',15,dim,False)
  ref=125.08 if id=='reclaim' else (126.54 if sym=='NVDA' else 25881.5)
  levels=[(ref,gold,f'{ref:,.2f}')] if k<6 else [(26300,white,'26,300'),(26200,red,'26,200')]+([(26500,teal,'26,500')] if k==7 else [])
  for j,(v,c,txt) in enumerate(levels):
   z=yy(v);dy=0 if k<6 else [0,20,-17][j]
   for a in range(x+17,edge,10):d.line((a,z,a+5,z),c,2)
   d.line((edge,z,edge+12,z+dy),c,2)
   box(edge+12,z+dy-14,104,28,c,5);label(edge+64,z+dy,txt,16,bg,True,'mm')
  for i,(_,o,hh,l,c,vol) in enumerate(bars[sym]['bars']):
   xx=x+14+(edge-x-23)*(i+.5)/5
   label(xx,y+h-20,['Mon','Tue','Wed','Thu','Fri'][i],16,dim,False,'mm')
   if i>=k:continue
   col=teal if c>=o else red
   d.line((xx,yy(hh),xx,yy(l)),col,3);box(xx-13,yy(max(o,c)),26,max(3,abs(yy(o)-yy(c))),col,2)
   if i==k-1 and k<=5:d.ellipse((xx-6,yy(c)-6,xx+6,yy(c)+6),fill=white,outline=bg,width=2)
 if wide:
  host(756,157,0,False);label(823,331,'THE DESK',20,lime,True,'mm');label(823,365,'AI narration',17,dim,False,'mm')
 else:
  host(31,566,0,False);label(188,618,'THE DESK',22,lime);label(188,655,'AI narration',18,dim,False)
 label(30,H-37,'EDUCATIONAL REPLAY   /   '+('HYPOTHETICAL' if k>=6 else 'HISTORICAL'),15,dim)
 return im
fps=8
def stamp(t):
 v=round(t*1000);return f'00:{v//60000:02}:{v//1000%60:02}.{v%1000:03}'
episodes=[]
for block in (base/'scripts.txt').read_text().split('@')[1:]:
 lines=block.strip().splitlines();id,ticker,name,desc=lines[0].split('|')
 if len(sys.argv)>1 and id not in sys.argv:continue
 wide=id=='lab';W,H=(960,540) if wide else (540,960)
 with tempfile.TemporaryDirectory() as tmp:
  tmp=Path(tmp);pcm=bytearray();parts=[];chap=[];cc='WEBVTT\n\n'
  for i,line in enumerate(lines[1:]):
   sym,k,title,s=line.split('|');k=int(k)
   (tmp/'words').write_text(s.replace('’',"'"))
   sp.run(['ffmpeg','-loglevel','error','-y','-f','lavfi','-i',f'flite=textfile={tmp}/words:voice=rms','-af','highpass=f=80,volume=1.35,apad=pad_dur=0.35','-ar','16000','-f','s16le',str(tmp/'part')],check=True)
   raw=(tmp/'part').read_bytes();raw+=bytes(-len(raw)%4000)
   t=len(pcm)/32000;dur=len(raw)/32000
   chap.append(dict(t=t,title=title,text=s,symbol=sym))
   chunks=textwrap.wrap(s,64);pos=t
   for a in chunks:
    end=pos+dur*len(a)/sum(map(len,chunks));cc+=stamp(pos)+' --> '+stamp(end)+'\n'+a+'\n\n';pos=end
   parts.append((sym,k,title,raw));pcm.extend(raw)
  (tmp/'audio').write_bytes(pcm)
  (out/(id+'.vtt')).write_text(cc)
  proc=sp.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-f','s16le','-ar','16000','-ac','1','-i',str(tmp/'audio'),'-c:v','libx264','-threads','3','-preset','veryfast','-crf','24','-pix_fmt','yuv420p','-g','64','-c:a','aac','-b:a','32k','-movflags','+faststart',str(out/(id+'.mp4'))],stdin=sp.PIPE)
  f=0
  for i,(sym,k,title,raw) in enumerate(parts):
   im=frame(sym,k,title)
   if i==0: im.save(out/(id+'.jpg'),quality=90)
   cache={}
   for j in range(0,len(raw),4000):
    m=min(3,int(sum(abs(v) for v in struct.unpack('<2000h',raw[j:j+4000]))/380))
    key=(m,f%33==8)
    if key not in cache:
     img=im.copy();d=ImageDraw.Draw(img);host(756 if wide else 31,157 if wide else 566,m*3,key[1])
     cache[key]=img.tobytes()
    proc.stdin.write(cache[key]);f+=1
  proc.stdin.close();assert proc.wait()==0
  print(id,f/fps,flush=True)
  episodes.append(dict(id=id,name=name,desc=desc,wide=wide,seconds=f/fps,chapters=chap,sources={s:bars[s]['url'] for s in sorted(set(x['symbol'] for x in chap))}))
if len(sys.argv)==1:(out/'episodes.json').write_text(json.dumps(episodes,indent=2))
