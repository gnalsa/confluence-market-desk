"""Portable, standalone daily chart review cuts. Only reads supplied WAV files."""
import hashlib,json,math,os,subprocess as sp,shutil,textwrap,wave
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont

def check(ok,msg):
    if not ok:raise ValueError(msg)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def clock(n):
    m=round(1000*n)
    return f'{m//3600000:02}:{m//60000%60:02}:{m//1000%60:02}.{m%1000:03}'
def face(n):
    for file in ['DejaVuSans-Bold.ttf','/System/Library/Fonts/Supplemental/Arial Bold.ttf']:
        try:return ImageFont.truetype(file,n)
        except OSError:pass
    return ImageFont.load_default(size=n)
def plate(source,scene,portrait,number,count):
    w,h=(720,1280) if portrait else (1280,720)
    im=Image.new('RGB',(w,h),'#0a111b');d=ImageDraw.Draw(im)
    def text(x,y,v,size,color='#f6f4ea',width=None):
        width=width or w-x-44
        while d.textlength(str(v),font=face(size))>width and size>12:size-=1
        d.text((x,y),str(v),font=face(size),fill=color,anchor='lm')
    accent='#e4fc7c'
    text(48,48,'BOILER ROOM   /   '+source['symbol']+'   /   1D   /   '+source['asOf'],22,accent)
    d.rectangle((48,87,w-48,90),'#273649')
    d.rectangle((48,87,48+(w-96)*number/count,90),accent)
    text(48,152,scene['title'],54)
    bars=source['bars'][-18:];low=min(b[3] for b in bars);high=max(b[2] for b in bars)
    top=267 if portrait else 234;bottom=675 if portrait else 492
    right=w-125 if portrait else 742
    scale=lambda p:top+(high-p)*(bottom-top)/(high-low or 1)
    for k in range(5):
        price=low+(high-low)*k/4;y=scale(price)
        d.line((48,y,right,y),'#273649')
        text(right+7,y,f'{price:,.2f}',17,'#a4bbcf',112)
    step=(right-48)/len(bars)
    for j,(_,o,hi,lo,c,*_) in enumerate(bars):
        x=48+step*(j+.5);color='#50dfaf' if c>=o else '#ff776f'
        d.line((x,scale(hi),x,scale(lo)),color,3)
        d.rectangle((x-.28*step,scale(max(o,c)),x+.28*step,scale(min(o,c))+1),color)
    text(48,bottom+38,bars[0][0]+'   —   '+bars[-1][0]+'   /   Daily bars',19,'#a4bbcf')
    x,y=(48,810) if portrait else (885,304)
    text(x,y,{'close':'LATEST CLOSE','daily':'DAILY CHANGE','five':'FIVE SESSIONS','high':'PRIOR HIGH','low':'PRIOR LOW','position':'PRIOR RANGE'}[scene['metric']],23,'#a4bbcf')
    text(x,y+88,scene['value'],74,accent)
    text(48,h-35,'HISTORICAL STUDY   /   '+source['url'].split('/')[2],17,'#a4bbcf')
    return im
def render(folder,board,source):
    audio=json.loads((folder/'audio.json').read_text())
    check(audio['approved']==hashlib.sha256(json.dumps(board,sort_keys=True,ensure_ascii=False,allow_nan=False).encode()).hexdigest(),'Wrong audio manifest revision')
    files=[];rate=24000
    for i,scene in enumerate(board['scenes']):
        f=folder/f'{i}.wav'
        check(not f.is_symlink() and audio['sha256'][i]==sha(f),'Audio changed')
        with wave.open(str(f)) as a:
            check((a.getnchannels(),a.getsampwidth(),a.getframerate())==(1,2,rate),'Expected 24kHz mono 16-bit WAV')
            check(2<=a.getnframes()/rate<=120,'Unexpected audio length')
            files.append(a.readframes(a.getnframes()))
    catalog={}
    for key in ['wide','vertical']:
        short=key=='vertical';ids=board[key];chapters=[];cues=[];frames=[];samples=bytearray()
        for j,i in enumerate(ids):
            scene=board['scenes'][i];start=len(samples)/2/rate
            chapters.append(dict(t=start,title=scene['title'],text=scene['text'],symbol=source['symbol']))
            samples.extend(files[i]);samples.extend(bytes(2*round(.4*rate)))
            base=plate(source,scene,short,j+1,len(ids))
            if not j:base.save(folder/(key+'.jpg'),quality=94)
            # Align each cue to the imported audio when available. Otherwise use a timed review caption.
            words=scene['text'].split()
            offsets=audio.get('starts',{}).get(str(i))
            dur=len(files[i])/2/rate
            if offsets is None:offsets=[dur*k/len(words) for k in range(len(words))]
            check(len(offsets)==len(words) and all(0<=x<dur for x in offsets) and all(a<b for a,b in zip(offsets,offsets[1:])),'Bad word timing')
            k=0
            for piece in textwrap.wrap(scene['text'],50 if short else 63,break_long_words=False,break_on_hyphens=False):
                pos=start+(offsets[k] if k else 0);k+=len(piece.split())
                cues.append((pos,piece))
                im=base.copy();d=ImageDraw.Draw(im)
                for z,line in enumerate(textwrap.wrap(piece,27 if short else 63,break_long_words=False,break_on_hyphens=False)):
                    size=30
                    while d.textlength(line,font=face(size))>im.width-80:size-=1
                    d.text((im.width//2,(1030 if short else 613)+z*42),line,font=face(size),anchor='mm',fill='white')
                name=f'{key}-{len(cues)}.png';im.save(folder/name);frames.append(name)
        duration=len(samples)/2/rate
        check(not short or duration<60,'Vertical cut exceeds 60s. Shorten the draft.')
        with wave.open(str(folder/(key+'.wav')),'wb') as out:
            out.setparams((1,2,rate,0,'NONE','none'));out.writeframes(samples)
        cues.append((duration,''));listing=[];captions='WEBVTT\n\n'
        for j,name in enumerate(frames):
            t,phrase=cues[j];end=cues[j+1][0]
            check(end-t>.04,'Caption too short')
            listing.extend(['file '+name,f'duration {end-t:.5f}'])
            captions+=f'{clock(t)} --> {clock(end)}\n{phrase}\n\n'
        (folder/(key+'.vtt')).write_text(captions)
        (folder/'frames.txt').write_text('\n'.join(listing+['file '+frames[-1]])+'\n')
        sp.run(['ffmpeg','-loglevel','error','-y','-f','concat','-i','frames.txt','-i',key+'.wav','-vf','fps=25,format=yuv420p','-c:v','libx264','-preset','veryfast','-threads','3','-af','loudnorm=I=-16:TP=-3:LRA=8','-c:a','aac','-ar','44100','-b:a','112k','-t',str(duration),'-movflags','+faststart',key+'.mp4'],cwd=folder,check=True)
        catalog[key]=dict(id=key,wide=not short,seconds=duration,chapters=chapters,sources={source['symbol']:source['url']})
    (folder/'episodes.json').write_text(json.dumps(list(catalog.values()),indent=2))
    return catalog
def verify(folder,episodes):
    import re
    report={}
    for k,e in episodes.items():
        f=folder/(k+'.mp4')
        meta=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',f]))
        v,a=meta['streams']
        check(v['codec_name']=='h264' and a['codec_name']=='aac' and (v['width']>v['height'])==e['wide'],'Unexpected streams')
        check(all(abs(float(track['duration'])-e['seconds'])<.12 for track in (v,a)),'Duration drift')
        caption=(folder/(k+'.vtt')).read_text()
        check(' '.join(t for t in caption.splitlines() if t and '-->' not in t and t!='WEBVTT').split()==' '.join(c['text'] for c in e['chapters']).split(),'Transcript mismatch')
        check(clock(e['seconds']) in caption,'Final caption timing')
        run=sp.run(['ffmpeg','-nostats','-hide_banner','-xerror','-i',f,'-vn','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True)
        summary=run.stderr.split('Summary:')[-1]
        loudness=float(re.search(r'I:\s+([-0-9.]+) LUFS',summary)[1]);peak=float(re.search(r'Peak:\s+([-0-9.]+) dBFS',summary)[1])
        check(-18<=loudness<=-14 and peak<-.4,'Check loudness or clipping')
        report[k]=dict(sha256=sha(f),seconds=e['seconds'],lufs=loudness,peak=peak,chapters=len(e['chapters']),status='review only')
    return report
