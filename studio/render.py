from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import os,sys,subprocess as sp,io,json,math,functools,wave,textwrap
import numpy as np
P=Path('studio');O=Path('public');V=Path(os.environ['VOICE_DIR'])
data=json.loads((P/'bars.json').read_text())
fonts=Path('/usr/share/fonts/truetype/artifacts/space-grotesk')
@functools.lru_cache(None)
def font(n,b=1):
 path=fonts/('SpaceGrotesk_'+('700Bold' if b else '400Regular')+'.ttf')
 return ImageFont.truetype(str(path) if path.exists() else 'DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
ice='#f3f7fb';grey='#9cb2c6';green='#48e3c0';red='#ff816d';gold='#ffd379';lime='#c4fa80';blue='#8abfff';ink='#0a1320';line='#27394a'
def tx(x,y,s,n,c=ice,a='lm',b=1,maxw=2000):
 while font(n,b).getlength(s)>maxw:n-=1
 d.text((x,y),s,fill=c,font=font(n,b),anchor=a)
def rect(x,y,w,h,c,r=0):
 if w>0 and h>0:d.rounded_rectangle((x,y,x+w,y+h),r,fill=c)
def ln(coords,c,w=2):d.line(coords,fill=c,width=w,joint='curve')
def point(x,y,r,c):d.ellipse((x-r,y-r,x+r,y+r),fill=c)
def dash(x,y,x2,c):
 for j in range(int(x),int(x2),16):ln((j,y,j+8,y),c,2)
@functools.lru_cache(None)
def field(w,h):
 y,x=np.ogrid[:h,:w];t=np.exp(-((x/w-.88)**2*6+(y/h-.12)**2*5))
 return Image.fromarray(np.dstack([9+7*t,16+22*t,26+30*t]).astype('uint8'))
def wrap(x,y,s,n,width,c=ice,b=0):
 row=''
 for word in s.split():
  if font(n,b).getlength(row+' '+word)>width:
   tx(x,y,row,n,c,b=b);row='';y+=n*1.32
  row=(row+' '+word).strip()
 if row:tx(x,y,row,n,c,b=b)
 return y
notes={
'reclaim':[
('FRIDAY CLOSE','$127.53','A new low and a higher close can happen on the same day.'),
('THURSDAY LOW','$125.08','Use the tip of the lower wick as the reference.'),
('UNDER THE LOW','−$1.20','Friday traded down to $123.88 before recovering.'),
('ABOVE THE LOW','+$2.45','Friday’s close cleared Thursday’s low by $2.45.'),
('RETEST','$125.08','A daily close back below the line would weaken the reclaim.')],
'risk':[
('THE QUESTION','2 to 1','How often does the target come first?'),
('PLANNED RISK','100 pts','Entry minus stop equals one unit of planned risk.'),
('REWARD','200 pts','Target minus entry equals two units of potential reward.'),
('NET RESULT','0R','One full winner offsets two full losses before costs.'),
('AFTER COSTS','Below zero','Fees and slippage raise the break-even win rate.')],
'lab':[
('FRIDAY CLOSE','$127.53','Price made a new low, then finished above Monday’s support.'),
('FIRST SESSION','Dec 07','Hide future sessions before choosing a reference.'),
('CANDLE GUIDE','The wick','The wick shows the range. The body connects the open and close.'),
('MONDAY LOW','$126.54','Mark the level before the next candle appears.'),
('TUE  /  WED','2 higher lows','Both lows stayed above the original reference.'),
('VS MONDAY LOW','−$0.97','Thursday closed at $125.57, below the reference.'),
('FRIDAY TEST','Below $126.54?','Would a lower low alone confirm continued weakness?'),
('FRIDAY LOW','$123.88','A new low is only part of the story. Check the close.'),
('VS MONDAY LOW','+$0.99','The close recovered the level that Thursday lost.'),
('WHAT IF?','$126.00','A hypothetical close between the two lows. Which one held?'),
('VS MONDAY LOW','−$0.54','At $126, only Thursday’s low would have been recovered.'),
('WIDER VIEW','17 sessions','A local recovery can coexist with a larger decline.'),
('THURSDAY LOW','25,881.50','December Nasdaq 100 futures. Prices are in index points.'),
('FRIDAY CLOSE','26,322.50','The break and recovery took place within one session.'),
('SAME OHLC','Two paths','Daily prices alone cannot establish which extreme came first.'),
('RISK  /  1R','100 pts','26,300 entry minus 26,200 stop. A hypothetical long.'),
('REWARD  /  2R','200 pts','26,500 target minus 26,300 entry. The green area is twice as tall.'),
('REPLAY VERDICT','Ambiguous','The daily range includes both exits. We need the order of events.'),
('FULL EXIT','0R','One gain of 2R offsets two losses of 1R, before costs.'),
('PARTIAL EXIT','−0.5R','Half at 1R and half at 2R yields 1.5R on the winner.'),
('PRACTICE','Your turn','Write down your rule before revealing the next session.'),
('NEXT STEP','Test again','Keep the misses. Test any revised rule on a fresh sample.')]
}
def chrome():
 global im,d,X,Y,A,B
 im=field(W,H).copy();d=ImageDraw.Draw(im)
 m=56 if wide else 44
 for j in range(3):
  x=m+j*15;y=57
  d.polygon([(x,y+13),(x+12,y-13),(x+22,y-13),(x+10,y+13)],lime)
 tx(m+66,57,'BOILER ROOM MARKET',24 if wide else 26)
 tx(W-m,57,'CHART LAB     /     01' if wide else 'DESK SHORTS     /     0'+str(1 if key=='reclaim' else 2),21,accent,'rm')
 ln((m,100,W-m,100),line)
 tx(m,146 if wide else 175,('NVIDIA   /   NVDA' if sym=='NVDA' else 'NASDAQ 100   /   NQZ26')+'      •      DAILY',22 if wide else 26,accent)
 tx(m,212 if wide else 266,title,61 if wide else 62,ice,maxw=W-2*m)
 X=m;Y=292 if wide else 366;A=1002 if wide else W-2*m;B=477 if wide else 645
 rect(X,Y,A,B,'#101e2b',23)
 x,y,w=(1102,308,435) if wide else (m,1070,A)
 tag,num,detail=notes[key][i]
 tx(x,y+12,tag,22 if wide else 26,accent)
 tx(x,y+96,num,72 if wide else 82,ice,maxw=w)
 ln((x,y+158,x+w,y+158),line)
 wrap(x,y+205,detail,30 if wide else 33,w,'#c6d4e1')
 if wide:
  tx(x,703,'DEC 2026    /    HISTORICAL REPLAY' if k<6 else 'HYPOTHETICAL    /    BEFORE COSTS',19,grey)
  tx(x,740,'Stock Analysis   •   NVIDIA' if sym=='NVDA' else 'Finabase   •   December futures',20,grey,b=0)
 tx(m,H-49,'CHART LAB   /   '+str(i+1).zfill(2)+'   OF   '+str(len(notes[key])).zfill(2) if wide else 'DEC 2026    /    '+('HISTORICAL REPLAY' if k<6 else 'HYPOTHETICAL'),20,grey)
 tx(W-m,H-49,'EDUCATION ONLY',20,grey,'rm')
 for j in range(len(notes[key])):
  gap=(W-2*m)/len(notes[key]);rect(m+j*gap,H-91,gap-6,4,accent if j<=i else line,2)
def chart(phase):
 expanded=wide and i==11
 bars=data[sym]['bars'][-17 if expanded else -5:]
 n=len(bars);stock=sym=='NVDA';rr=k in (6,7);last=min(n,k) if not expanded else n
 left=X+36;right=X+A-(156 if wide else 164);top=Y+58;bottom=Y+B-123;dx=(right-left)/n
 lo,hi=((120,175) if expanded else (122.5,135.5)) if stock else ((25550,26600) if rr else (25400,27300))
 if rr:bars=bars[-1:];n=last=1
 y=lambda v:bottom-(bottom-top)*(v-lo)/(hi-lo)
 cx=lambda j:left+dx*(j+.5)
 if rr:cx=lambda j:left+dx*.94
 ref=(125.08 if key=='reclaim' else 126.54) if stock else 25881.5
 tx(left,Y+29,'PRICE   /   '+('USD' if stock else 'POINTS'),17,grey)
 tx(X+A-29,Y+29,'NOV 18 – DEC 11' if expanded else 'DEC 11    •    EXAMPLE' if rr else 'DEC 7 – 11',17,grey,'rm')
 marks=[]
 if rr:marks=[(26300,ice,'26,300'),(26200,red,'26,200')]+([(26500,green,'26,500')] if k==7 else [])
 else:
  marks=[(ref,gold,f'{ref:,.2f}')]
  if wide and i in (9,10):marks.append((125.08,blue,'125.08'))
  elif last==5 and not (wide and i==7) and not (key=='reclaim' and i==2):
   v=bars[-1][4];marks.append((v,green,f'{v:,.2f}'))
  elif (wide and i==7) or (key=='reclaim' and i==2):marks.append((123.88,red,'123.88'))
 if rr:
  for v,c in [(26200,'#45282c'),(26500,'#10443f')][:k-5]:
   rect(left+dx*1.56,min(y(v),y(26300)),right-left-dx*1.56,abs(y(v)-y(26300)),c)
 else:rect(left,y(ref)-6,right-left,12,'#413a28')
 for v in ([125,135,145,155,165,175] if expanded else [124,126,128,130,132,134]) if stock else ([25600,25800,26000,26200,26400,26600] if rr else [25600,26000,26400,26800,27200]):
  ln((left,y(v),right,y(v)),line,1)
  if all(abs(y(v)-y(a))>34 for a,_,_ in marks):tx(right+24,y(v),f'{v:,}',19,grey,b=0)
 for j in range(n):
  xx=cx(j)
  if not rr:ln((xx,top,xx,bottom+64),'#20303e',1)
  if not expanded or j%4==0:tx(xx,bottom+92,('Fri' if rr else ['Mon','Tue','Wed','Thu','Fri'][j] if not expanded else bars[j][0][5:].replace('-','/')),21,grey,'mm')
  if j>=last:continue
  _,o,h,l,c,vol=bars[j]
  color=green if c>=o else red;ww=min(47,dx*.46)
  ln((xx,y(h),xx,y(l)),color,3 if expanded else 4)
  rect(xx-ww/2,y(max(o,c)),ww,max(3,abs(y(o)-y(c))),color,3)
  if not rr:
   height=vol/max(row[5] for row in bars[:last])*49
   rect(xx-ww/2,bottom+66-height,ww,height,'#236358' if c>o else '#713f3b',2)
 if not rr:tx(right+22,bottom+47,'VOL',18,grey)
 else:
  for val,txt,col in [(26300,'ENTRY',ice),(26200,'STOP',red),(26500,'TARGET',green)][:k-3]:
   tx(left+dx*1.75,y(val)-14 if val!=26200 else y(val)+19,txt,18,col)
  if k==7:tx(right-20,y(26400),'2R',25,green,'rm')
  tx(right-20,y(26250),'1R',16 if wide else 21,red,'rm')
 coords=[]
 for v,col,s in sorted(marks,reverse=True):
  z=y(v);pos=max(z,coords[-1]+39 if coords else z);coords.append(pos)
  dash(left,z,right,col);ln((right,z,right+16,pos),col)
  rect(right+15,pos-18,128,36,col,6);tx(right+79,pos,s,22,ink,'mm')
 if not rr:
  num=last-1;v=bars[num][3] if last<5 or (wide and i==7) or (key=='reclaim' and i==2) else bars[num][4]
  if last==3 and phase==0:num=1;v=bars[1][3]
  if last==5 and phase==0:v=bars[num][3]
  xx=cx(num);z=y(v)
  point(xx,z,10,ink);point(xx,z,6,ice)
  if expanded:return
  side=-1 if num>2 else 1
  end=xx+side*dx*.61;ey=z-53 if z>top+57 else z+43
  ln((xx,z,end,ey,end+side*28,ey),ice,2)
  s=f'{v:,.2f}';ex=end+side*33
  rect(ex if side==1 else ex-128,ey-19,128,38,'#e7eff8',7);tx(ex+side*64,ey,s,22,ink,'mm')
def diagrams(phase):
 left=X+45;right=X+A-45;mid=X+A/2
 if i==2 and wide:
  for a,col,s in [(0,green,'UP DAY'),(1,red,'DOWN DAY')]:
   x=left+92+a*460
   tx(x,Y+52,s,21,col,'mm')
   ln((x,Y+102,x,Y+425),col,5);rect(x-43,Y+171,86,175,col,5)
   for z,t in [(102,'High'),(171,'Open' if a else 'Close'),(346,'Close' if a else 'Open'),(425,'Low')]:
    start=x+(44 if z in (171,346) else 0);dash(start,Y+z,x+118,grey)
    tx(x+127,Y+z,t,25,ice)
   if phase:point(x,Y+425,8,gold)
 elif i in (14,17) and wide:
  for j,col in enumerate([green,red]):
   x=left+470*j
   tx(x,Y+50,['A    /    HIGH FIRST','B    /    LOW FIRST'][j],24,col)
   for z,t in [(110,'H'),(390,'L')]:
    dash(x,Y+z,x+375,line);tx(x+392,Y+z,t,20,grey)
   pts=[(x,Y+272),(x+118,Y+[110,390][j]),(x+250,Y+[390,110][j]),(x+375,Y+170)]
   if phase or not j:
    ln(pts,col,5)
    for xx,yy in pts:point(xx,yy,7,ice)
    tx(x,Y+(240 if j else 305),'OPEN',17,grey);tx(x+375,Y+(202 if j else 144),'CLOSE',17,grey,'rm')
  tx(mid,Y+445,'TWO POSSIBLE SEQUENCES    /    ILLUSTRATION',20,grey,'mm')
 elif k==8:
  part=wide and i==19
  tx(left,Y+49,'CUMULATIVE RETURN    /    R MULTIPLES',22,grey)
  base=Y+B*.7;unit=B*.23
  dash(left,base,right,grey)
  vals=[0,1.5,.5,-.5] if part else [0,2,1,0]
  for j in range(3 if phase else 1):
   w=(right-left)/3;xx=left+j*w;end=base-unit*vals[j+1];start=base-unit*vals[j];col=green if j==0 else red
   rect(xx+18,min(start,end),w-36,abs(start-end),col,6)
   tx(xx+w/2,(start+end)/2,('+1.5R' if part else '+2R') if j==0 else '−1R',32,ink,'mm')
   if j<2:ln((xx+w-18,end,xx+w+18,end),grey,2)
   tx(xx+w/2,Y+B-46,'TRADE '+str(j+1),21,grey,'mm')
 else:chart(phase)
def scene(phase):
 chrome();diagrams(phase);return im
def stamp(t):
 v=round(t*1000);return f'00:{v//60000:02}:{v//1000%60:02}.{v%1000:03}'
fps=12
episodes=[]
def render(a,b,dur):
 # Crosshair sweep at the change of focus. Keep chart coordinates fixed.
 n=round(dur*fps);start=int(n*.38)
 for pic,count in [(a,start),(b,n-start-10)]:
  if pic is b:
   for j in range(10):
    mask=a.copy();end=int(X+A*(1-(1-(j+1)/10)**2))
    mask.paste(b.crop((0,0,end,H)),(0,0))
    if j<9:ImageDraw.Draw(mask).line((end,Y+25,end,Y+B-25),fill='#7cadb8',width=2)
    proc.stdin.write(mask.tobytes())
  raw=pic.tobytes()
  for _ in range(count):proc.stdin.write(raw)
for block in (P/'scripts.txt').read_text().split('@')[1:]:
 lines=block.strip().splitlines();key,ticker,name,desc=lines[0].split('|')
 if '--shorts' in sys.argv and key=='lab':continue
 wide=key=='lab';W,H=(1600,900) if wide else (900,1600)
 pcm=bytearray();chap=[];cc='WEBVTT\n\n';frames=[]
 for i,line0 in enumerate(lines[1:]):
  sym,k,title,s=line0.split('|');k=int(k);accent=lime if sym=='NVDA' else blue
  if '--preview' in sys.argv:
   scene(1).resize((W//2,H//2)).save(V/f'{key}{i}.jpg',quality=95);continue
  src=V/f'{key}{i}.wav'
  with wave.open(str(src)) as f:
   assert f.getframerate()==24000 and f.getnchannels()==1
   raw=f.readframes(f.getnframes())
  raw=bytes(8000 if i==0 else 2400)+raw+bytes(17500)
  raw+=bytes(-len(raw)%4000)
  t=len(pcm)/48000;dur=len(raw)/48000
  chap.append(dict(t=t,title=title,text=s,symbol=sym))
  chunks=textwrap.wrap(s,65 if wide else 46);pos=t
  for a in chunks:
   end=pos+dur*len(a)/sum(map(len,chunks));cc+=stamp(pos)+' --> '+stamp(end)+'\n'+a+'\n\n';pos=end
  pcm.extend(raw)
  frames.append((scene(0),scene(1),dur))
 if '--preview' in sys.argv:continue
 episodes.append(dict(id=key,name=name,desc=desc,wide=wide,seconds=len(pcm)/48000,chapters=chap,sources={s:data[s]['url'] for s in sorted(set(x['symbol'] for x in chap))}))
 if len(sys.argv)>1 and key not in sys.argv:continue
 (V/'audio').write_bytes(pcm);(O/(key+'.vtt')).write_text(cc)
 frames[0][1].save(O/(key+'.jpg'),quality=93)
 proc=sp.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-f','s16le','-ar','24000','-ac','1','-i',str(V/'audio'),'-af','highpass=f=65,loudnorm=I=-16:TP=-1.5:LRA=9','-c:v','libx264','-threads','4','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-g','240','-c:a','aac','-ar','24000','-b:a','52k','-movflags','+faststart',str(O/(key+'.mp4'))],stdin=sp.PIPE)
 for a,b,dur in frames:render(a,b,dur)
 proc.stdin.close();assert proc.wait()==0
 print(key,len(pcm)/48000,flush=True)
if episodes and '--shorts' not in sys.argv:(O/'episodes.json').write_text(json.dumps(episodes,indent=2))
