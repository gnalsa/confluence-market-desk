"""Bind already reviewed recordings to an approved job. Never calls a paid provider."""
from pathlib import Path
import hashlib,json,sys,re
name=sys.argv[1]
if not re.fullmatch('[a-zA-Z0-9_-]{1,64}',name):raise SystemExit('Invalid run name')
p=Path(__file__).resolve().parents[1]/'.studio-runs'/name
a=json.loads((p/'storyboard.json').read_text())
result={'approved':hashlib.sha256(json.dumps(a,sort_keys=True,ensure_ascii=False,allow_nan=False).encode()).hexdigest(),
 'sha256':[hashlib.sha256((p/f'{i}.wav').read_bytes()).hexdigest() for i in range(len(a['scenes']))]}
if (p/'starts.json').exists():result['starts']=json.loads((p/'starts.json').read_text())
(p/'audio.json').write_text(json.dumps(result,indent=2))
