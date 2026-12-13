"""Run from repo root. VOICE_DIR contains the approved takes 0.wav ... 16.wav and timed word arrays (start,end,word) .wav.json."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import os,sys,json,math,subprocess as sp,functools,tempfile,re,difflib
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
V=Path(os.environ.get('VOICE_DIR','/tmp/vo'))
data=json.load(open('studio/bars.json'))['NVDA']
B=data['bars'][-5:]
script=json.load(open('studio/script.json'))
assert [B[0][3],B[2][2],B[3][4],*B[4][2:5]]==[126.54,134.39,125.57,128.92,123.88,127.53]
W='#f6f4ea';M='#a6b7c8';G='#50dfaf';R='#ff776f';A='#e4fc7c';Y='#ffca72';L='#324150';D='#101a26';K='#0a111b';T='#87c4ff'
root='/usr/share/fonts/truetype/artifacts/'
@functools.lru_cache(None)
def font(s,f):
 return ImageFont.truetype([root+'space-grotesk/SpaceGrotesk_700Bold.ttf',root+'barlow-condensed/BarlowCondensed_700Bold.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',root+'playfair-display/PlayfairDisplay_400Regular_Italic.ttf'][f],s)
def txt(x,y,s,size=26,c=W,f=0,anchor='lm',limit=0):
 s=str(s)
 while limit and font(size,f).getlength(s)>limit:size-=1
 d.text((x,y),s,font=font(size,f),fill=c,anchor=anchor)
def line(x,y,u,v,c=L,w=2):d.line((x,y,u,v),fill=c,width=w)
def rect(x,y,u,v,c,r=0):d.rounded_rectangle((x,y,u,v),radius=r,fill=c)
def disc(x,y,r,c):d.ellipse([x-r,y-r,x+r,y+r],fill=c)
def ease(p):
 p=max(0,min(1,p));return p*p*(3-2*p)
def cash(v):return f'${v:,.2f}'
titles=['The price of waiting','One close, two stories','Mark Monday’s low','The floor gives way','Back above the line','Now look at the highs','Fix the boundaries','What’s the upside?','Forty-four cents short','Move only the entry','The price of a dollar','Why wait at all?','How often must it win?','Same bar, different trade','Keep the risk budget','Solve for the entry','What changes the thesis?']
kickers=['ENTRY / NVDA','TIMEFRAMES','REWIND','BREAKDOWN','RECLAIM','COUNTERPOINT','TRADE DESIGN','PAYOFF','RESISTANCE','CONFIRMATION','COST OF RISK','COUNTERPOINT','BREAK-EVEN','REPLAY','SIZING','MARGIN','FIELD NOTES']
def setup(short):
 global w,h,S
 S=short;w,h=(720,1280) if S else (1280,720)
def frame(i,p,idx=1,count=17,poster=False):
 global d,img
 img=Image.new('RGB',(w,h),K);d=ImageDraw.Draw(img)
 x=44 if S else 58
 for n in range(3):
  a=x+n*13;d.polygon([(a,59),(a+7,59),(a+16,36),(a+9,36)],A)
 txt(x+60,47,'BOILER ROOM',20,W,0);txt(w-x,47,'NVDA   /   11 DEC 2026',18,M,2,'rm')
 line(x,81,w-x,81);line(x,81,x+round((w-2*x)*(idx-1+p)/count),81,A,3)
 txt(x,125,f'{idx:02d}   /   '+kickers[i],20,A,2)
 txt(x,194 if S else 188,titles[i],65 if S else 62,W,0,limit=w-2*x)
 # All layouts reserve the lower edge for captions.
 if S:ox,oy=48,280;rx,ry=49,752
 else:ox,oy=62,264;rx,ry=830,282
 def summary(label,big,c,notes):
  txt(rx,ry,label.upper(),21,M,2,limit=w-rx-(44 if S else 58))
  txt(rx,ry+87,big,101 if S else 91,c,1,limit=w-rx-(44 if S else 58))
  for z,row in enumerate(notes):txt(rx,ry+176+z*38,row,28 if S else 25,W,0,limit=w-rx-(44 if S else 58))
 def bars(n=5,levels=[],tops=False):
  unit=112 if S else 118
  def y(v):return oy+(135.5-v)*(28 if S else 22)
  def cx(j):return ox+47+j*unit
  for price in [124,127,130,133]:
   line(ox,y(price),ox+unit*5,y(price),'#202e3b',1)
   txt(ox+unit*5+7,y(price),price,16,M,2)
  for j,(_,o,hi,lo,c,_) in enumerate(B):
   X=cx(j);col=G if c>=o else R
   txt(X,y(122.15),['MON 7','TUE 8','WED 9','THU 10','FRI 11'][j],17,M,2,'mm')
   if j>=n:continue
   if tops and j<2:col='#485765'
   line(X,y(hi),X,y(lo),col,3)
   rect(X-24,y(max(o,c)),X+24,y(min(o,c)),col,2)
  if tops:
   if p>.12:rect(ox,y(128.45),ox+unit*5,y(123),'#111e2a')
   for j in range(2,5):
    if p<[0,0,.14,.24,.29][j]:continue
    X=cx(j);Y1=y(B[j][2])
    if j>2:line(cx(j-1),y(B[j-1][2]),X,Y1,Y,3)
    disc(X,Y1,6,Y);txt(X,Y1-22,cash(B[j][2]),19,Y,0,'mm')
  for v,q,col,start in levels:
   if p<start:continue
   X=ox+round((5*unit-2)*ease((p-start)*6))
   line(ox,y(v),X,y(v),col,3)
   if X>ox+150:
    rect(ox+219,y(v)-15,ox+321,y(v)+15,col,4);txt(ox+270,y(v),q,19,K,0,'mm')
  txt(ox,y(120.6),'1D   /   USD   /   DEC 7–11, 2026',17,M,2)
 if i in [0,6,7,8,9,15]:
  t=ease((p-.14)*4.0)
  e=127.53+(1.39*t if i in [0,9] else 0)
  if i==15:e=127.38
  risk=e-123.88;up=134.39-e
  def y(v):return oy+22+(134.83-v)*(29 if S else 23)
  x1=ox+4;x2=ox+(321 if S else 361)
  a,b,c=y(134.39),y(e),y(123.88)
  rect(x1,a,x2,b,'#143f39',4);rect(x1,b,x2,c,'#4a242d',4)
  for pos,value,color,label in [(a,134.39,G,'WED HIGH'),(b,e,W,'ENTRY'),(c,123.88,R,'FRI LOW')]:
   line(x1,pos,x2+19,pos,color,3)
   txt(x2+34,pos-9,label,17,M,2);txt(x2+34,pos+19,cash(value),29,color)
  txt((x1+x2)/2,(a+b)/2,'+'+cash(up),37,G,0,'mm')
  txt((x1+x2)/2,(b+c)/2,'−'+cash(risk),37,R,0,'mm')
  if i==8:
   m=y(134.39+.44*t);rect(x1,m,x2,a,Y)
   txt(ox,c+59,'2R TARGET    $134.83',23,Y,2)
  else:txt(ox,c+59,'HYPOTHETICAL   /   USD PER SHARE',17,M,2)
  if i==0:summary('Close → high','+$1.39',Y,['Same stop.','Less room to run.',f'{up/risk:.2f}R to the prior high'])
  if i==6:summary('Available range','$10.51',W,['Friday low → stop','Wednesday high → hurdle','Neither fill is guaranteed.'])
  if i==7:summary('At the close','1.88R',G,['$6.86 ÷ $3.65','1R = planned loss','Before fees and slippage'])
  if i==8:summary('Beyond resistance','44¢',Y,['2 × $3.65 = $7.30','$127.53 + $7.30','$134.83 required'])
  if i==9:summary('Room per $1 at risk',f'{up/risk:.2f}R',A,['+$1.39 of risk','−$1.39 of upside','Fixed stop and hurdle'])
  if i==15:summary('Maximum cent price','$127.38',A,['$10.51 ÷ 3 = $3.503…','Add to the $123.88 stop.','Round down to the cent.'])
 elif i==1:
  for j,(label,val,pair,col) in enumerate([('FRIDAY','+1.56%','$125.57 → $127.53',G),('FULL WEEK','−8.13%','$138.81 → $127.53',R)]):
   X=ox+j*(300 if S else 339);u=277 if S else 313
   if j and p<.42:continue
   rect(X,oy,X+u,oy+266,D,12);txt(X+22,oy+37,label,20,col,2)
   txt(X+22,oy+116,val,74,col,1);txt(X+22,oy+198,pair,21,W)
   txt(X+22,oy+234,['DEC 10 → 11','DEC 4 → 11'][j],17,M,2)
  summary('Closing price','$127.53',W,['Different starting points.','The same Friday close.'])
 elif i in [2,3,4,5,16]:
  lv=(126.54,'$126.54',A,.54 if i==2 else 0)
  bars(4 if i==2 else (2+int(p>.09)+int(p>.18) if i==3 else 5),[] if i==5 else [lv]+([(134.39,'$134.39',Y,.4)] if i==16 else []),i==5)
  if i==2:summary('Monday · Dec 7','$126.54' if p>.54 else 'The wick',A,['Low of the session','Friday is hidden.','Mark the level first.'])
  if i==3:summary('Thursday close','$125.57',R,['97¢ below Monday’s low','A break that held','through the close.'])
  if i==4:summary('Friday close' if p>.37 else 'Friday low','+$0.99' if p>.37 else '$123.88',G if p>.37 else R,['Close     $127.53','Less        $126.54','Back above support'] if p>.37 else ['Below Monday’s low','Where did it close?'])
  if i==5:summary('Daily highs','Lower',Y,['$134.39 → $132.89','→ $128.92','Sellers may return.'])
  if i==16:summary('Daily close','Two tests',A,['Below $126.54 → weaker','Clear and hold $134.39','→ reassess the setup'])
 elif i in [10,12,14]:
  lists={10:('RISK PER $1 OF UPSIDE',[('AT THE CLOSE',.53,'53¢'),('AT THE HIGH',.92,'92¢')]),12:('WINS PER 100 • ONE SHARE EACH',[('AT THE CLOSE',.35,'35'),('AT THE HIGH',.48,'48')]),14:('SHARES WITHIN $100 OF RISK',[('AT THE CLOSE',.9,'27'),('AT THE HIGH',19/30,'19')])}
  name,rows=lists[i];txt(ox,oy,name,20,M,2);u=599 if S else 650
  for j,(label,amount,value) in enumerate(rows):
   y=oy+61+134*j;col=[T,Y][j]
   txt(ox,y,label,19,W,2);txt(ox+u,y,value,46,col,1,'rm')
   rect(ox,y+36,ox+u,y+64,L,5);size=int(u*amount*ease((p-.025-j*.33)*6))
   if size>6:rect(ox,y+36,ox+size,y+64,col,5)
  if i==10:summary('Risk ÷ reward','+73%',Y,['$3.65 ÷ $6.86','$5.04 ÷ $5.47','Change uses full precision.'])
  if i==12:summary('100 simulated trades','+$2.85' if p<.57 else '+$0.48',G,['35 × $6.86 won','65 × $3.65 lost','Before costs'] if p<.57 else ['48 × $5.47 won','52 × $5.04 lost','Before costs'])
  if i==14:summary('27 at the higher price','$136.08',R,['27 × $5.04 at risk','Gaps can increase losses.','Costs excluded.'])
 elif i in [11,13]:
  for j in range(2):
   x=ox+j*(304 if S else 342);y=oy+36
   txt(x,oy,(['NO TRIGGER','TRIGGERED'] if i==11 else ['LOW FIRST','HIGH FIRST'])[j],19,A,2)
   levels=[.5,.36,.62,.96] if i==11 and not j else ([.5,.94,.04,.52] if not j else [.5,.04,.94,.52])
   for y0,c0 in [(.15,G),(.8,R)]:line(x,y+y0*212,x+257,y+y0*212,c0)
   for k in range(3):
    f=ease((p-.11*k-.16*j)*7)
    line(x+84*k,y+212*levels[k],x+84*(k+f),y+212*(levels[k]+f*(levels[k+1]-levels[k])),W,4)
   txt(x,y+243,('Cancel' if not j else 'Stop hit'),24,[M,R][j])
  txt(ox,oy+325,'ILLUSTRATION   /   ENTRY ABOVE • STOP BELOW',17,M,2)
  if i==11:summary('Possible benefit','Skipped',G,['A filter can avoid losses.','How many does it need','to avoid to be worth it?'])
  else:summary('Daily OHLC','Unknown',Y,['Same high and low.','Check intraday data','or leave unresolved.'])
 txt(44 if S else 58,h-34,'STOCK ANALYSIS    /    EDUCATION ONLY    /    NO FILLS ASSUMED',15,M,2,limit=w-90)
 return img
def assemble(key,ids,title,desc):
 setup(key!='lab')
 fps=25;fs=24000;step=fs//fps
 folder=Path(tempfile.mkdtemp(prefix='brm-'))
 out=Path('public')/key
 audio=[];chapters=[];cues=[];events=[];length=0
 for j,i in enumerate(ids):
  rate,v=wavfile.read(V/f'{i}.wav')
  assert v.ndim==1 and v.dtype==np.int16
  v=resample_poly(v.astype(float)/32768,fs,rate)
  v*=min(.84/max(abs(v)),.11/np.sqrt(np.mean(v*v)))
  v[:240]*=np.linspace(0,1,240);v[-240:]*=np.linspace(1,0,240)
  start=length;length+=math.ceil(len(v)/step)+(25 if j==len(ids)-1 else 9)
  audio.append(np.pad(v,(0,(length-start)*step-len(v))))
  heading,speech=script[i]
  chapters.append(dict(t=start/fps,title=heading,text=speech,symbol='NVDA'))
  words=speech.split();asr=json.load(open(V/f'{i}.wav.json'))
  clean=lambda s:re.sub('[^a-z0-9]','',s.lower())
  pairs=difflib.SequenceMatcher(None,list(map(clean,words)),[clean(z[2]) for z in asr],autojunk=False)
  anchors={a+k:b+k for a,b,n in pairs.get_matching_blocks() for k in range(n)}
  timing={k:asr[a][0] for k,a in anchors.items()};timing[0]=0;timing[len(words)]=len(v)/fs
  stamps=sorted(timing);starts=np.interp(range(len(words)),stamps,[timing[k] for k in stamps])
  last=0;cut={0}
  for k,word in enumerate(words):
   if (k-last>=7 or (word[-1] in '.?!,' and k-last>=3) or len(' '.join(words[last:k+2]))>(37 if S else 60) or k==len(words)-1):
    if len(words)-k==2 and k-last<7:continue
    pos=round(starts[last]*fps);cues.append((start+pos,' '.join(words[last:k+1])));cut.add(pos);last=k+1
  dur=length-start
  # Insert motion only when a diagram changes. Holds between cues remain still.
  anim={0:[.14,.39],2:[.54,.71],3:[0,.18],4:[0,.18],5:[.12,.31],8:[.14,.39],9:[.14,.39],10:[.025,.54],11:[0,.53],12:[.025,.54],13:[0,.53],14:[.025,.54],16:[0,.58]}.get(i)
  if anim:
   lo,hi=anim
   for k in range(int(lo*dur),int(hi*dur),2):
    p=k/dur
    if i in [10,12,14] and .2<p<.34:continue
    cut.add(k)
  cut.update(int(dur*q) for q in [.09,.14,.19,.245,.295,.38,.43,.55,.58,.72,.87])
  for k in sorted(cut):events.append((start+k,i,k/dur,j+1))
 def tc(fr):
  q=fr*40;return f'00:{q//60000:02}:{q//1000%60:02}.{q%1000:03}'
 cues.append((length,''))
 Path(str(out)+'.vtt').write_text('WEBVTT\n\n'+''.join(f'{tc(t)} --> {tc(cues[j+1][0])}\n{a}\n\n' for j,(t,a) in enumerate(cues[:-1])))
 assert all(a[0]<b[0] for a,b in zip(cues,cues[1:]))
 # Original four-note cue, sparse edit accents, no continuous bed beneath the analysis.
 mix=np.concatenate(audio)
 def note(at,f,amp,duration):
  a=round(fs*at);n=min(round(duration*fs),len(mix)-a);t=np.arange(n)/fs
  mix[a:a+n]+=amp*(1-np.exp(-t*95))*np.exp(-4*t/duration)*(np.sin(2*np.pi*f*t)+.15*np.sin(4*np.pi*f*t))
 for j,c in enumerate(chapters):
  tt=c['t']
  if j==0 or (not S and j in [6,11,15]):
   for z,f in enumerate([146.83,220,329.63,440]):note(tt+.113*z,f,.027,2.0)
  else:note(tt-.09,293.66,.017,.49)
 for z,f in enumerate([220,329.63,440,587.33]):note(length/fps-1.36+.14*z,f,.037,1.4)
 mix[-2400:]*=np.linspace(1,0,2400)
 wavfile.write(folder/'vo.wav',fs,(np.clip(mix,-.96,.96)*32767).astype('int16'))
 if os.getenv('AUDIO_ONLY')=='1':
  sp.run(['ffmpeg','-v','error','-y','-i',str(out)+'.mp4','-i',str(folder/'vo.wav'),'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-16:LRA=8:TP=-4.5,volume=1.6dB','-ar','44100','-c:a','aac','-b:a','112k','-movflags','+faststart',str(folder/'mixed.mp4')],check=True)
  import shutil
  shutil.move(folder/'mixed.mp4',str(out)+'.mp4')
  shutil.rmtree(folder)
  return
 idx=0;manifest=[]
 for ix,(t,i,p,j) in enumerate(events):
  while t>=cues[idx+1][0]:idx+=1
  im=frame(i,p,j,len(ids))
  if S:
   import textwrap
   parts=textwrap.wrap(cues[idx][1],29,break_long_words=False)
   for k,v in enumerate(parts):txt(w//2,1110+k*39,v,32,W,0,'mm',w-96)
  else:
   rect(50,610,1230,665,'#131f2c',7);rect(50,610,55,665,A)
   txt(640,637,cues[idx][1],30,W,0,'mm',1110)
  path=folder/f'{ix}.png';im.save(path,compress_level=1)
  stop=events[ix+1][0] if ix+1<len(events) else length
  manifest.extend([f"file '{path}'",f'duration {(stop-t)/fps:.3f}'])
 manifest.append(f"file '{path}'")
 (folder/'frames').write_text('\n'.join(manifest)+'\n')
 frame(ids[0],.86,1,len(ids),True).save(str(out)+'.jpg',quality=95)
 sp.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i',str(folder/'frames'),'-i',str(folder/'vo.wav'),'-vf','fps=25,format=yuv420p','-threads','3','-c:v','libx264','-preset','veryfast','-crf','21','-g','150','-af','loudnorm=I=-16:LRA=8:TP=-4.5,volume=1.6dB' if key=='reclaim' else 'loudnorm=I=-16:LRA=8:TP=-1.5','-ar','44100','-c:a','aac','-b:a','112k' if key=='reclaim' else '72k','-movflags','+faststart','-t',str(length/fps),str(out)+'.mp4'],check=True)
 import shutil
 shutil.rmtree(folder)
 return dict(id=key,wide=not S,name=title,seconds=length/fps,desc=desc,chapters=chapters,sources={'NVDA':data['url']})
jobs=[('lab',list(range(17)),'The price of waiting','Would you pay $1.39 more for confirmation? Rewind Nvidia’s week, test the strongest argument for waiting, then find the entry that still leaves room for 2R.'),('risk',[0,9,10],'What did confirmation cost?','Friday’s close versus Friday’s high. Watch what happens to both sides of the trade when only the entry changes.'),('reclaim',[2,3,4],'How to spot a reclaim','Mark Monday’s low before the last candle appears. See why Friday’s close changes the daily read.')]
if __name__=='__main__':
 from concurrent.futures import ProcessPoolExecutor
 with ProcessPoolExecutor(3) as pool:results=[r.result() for r in [pool.submit(assemble,*job) for job in jobs]]
 Path('public/episodes.json').write_text(json.dumps(results,indent=2,ensure_ascii=False))
