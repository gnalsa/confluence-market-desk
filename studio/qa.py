"""Independent calculations and finished-media checks. Run from project root."""
import json,re,subprocess as sp,math,sys
from pathlib import Path
rows=json.load(open('studio/bars.json'))['NVDA']['bars']
last,mon,tue,wed,thu,fri=rows[-6:]
p=lambda x:round(100*x)
stop=p(fri[3]);hurdle=p(wed[2]);close=p(fri[4]);high=p(fri[2])
assert [p(fri[4])-p(mon[3]),p(thu[4])-p(mon[3])]==[99,-97]
assert [round(100*(fri[4]/x[4]-1),2) for x in (thu,last)]==[1.56,-8.13]
assert wed[2]>thu[2]>fri[2] and min(tue[3],wed[3])>mon[3]
for entry,rr,shares,wins,profit in [(close,1.88,27,35,285),(high,1.09,19,48,48)]:
 loss=entry-stop;win=hurdle-entry
 assert round(win/loss,2)==rr and 10000//loss==shares
 assert math.ceil(loss*100/(win+loss))==wins and wins*win-(100-wins)*loss==profit
assert (hurdle+2*stop)//3==12738 and close+2*(close-stop)-hurdle==44
assert round(100*((high-stop)/(hurdle-high)/((close-stop)/(hurdle-close))-1))==73
for ep in json.load(open('public/episodes.json')):
 f='public/'+ep['id']
 text=Path(f+'.vtt').read_text()
 assert ' '.join(x for x in text.splitlines() if x and '-->' not in x and x!='WEBVTT')==' '.join(x['text'] for x in ep['chapters'])
 times=[int(m)*60+float(s) for m,s in re.findall(r'00:(\d\d):(\d\d\.\d+)',text)]
 assert times[0]==0 and abs(times[-1]-ep['seconds'])<.001 and all(a<b and b==c for a,b,c in zip(times[::2],times[1::2],times[2::2]))
 info=json.loads(sp.check_output(['ffprobe','-v','error','-of','json','-show_streams',f+'.mp4']))
 v,a=info['streams']
 assert (v['width'],v['height'])==((1280,720) if ep['wide'] else (720,1280))
 assert v['codec_name']=='h264' and a['codec_name']=='aac'
 assert all(abs(float(s['duration'])-ep['seconds'])<.09 for s in [v,a])
 print(f,ep['seconds'],len(times)//2,'cues',flush=True)
 if '--fast' in sys.argv:continue
 r=sp.run(['ffmpeg','-hide_banner','-nostats','-xerror','-i',f+'.mp4','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True)
 summary=r.stderr.split('Summary:')[-1]
 lu=float(re.search(r'I:\s+([-0-9.]+) LUFS',summary)[1])
 pk=float(re.search(r'Peak:\s+([-0-9.]+) dBFS',summary)[1])
 print('LUFS',lu,'peak',pk,flush=True)
 assert -18<=lu<=-14 and pk<-.4
