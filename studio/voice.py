import os, hashlib, numpy as np, onnxruntime as ort, soundfile as sf
from pathlib import Path
from kokoro_onnx import Kokoro
p=Path(os.environ['VOICE_DIR'])
model=p/'kokoro.onnx'
assert hashlib.sha256(model.read_bytes()).hexdigest()=='fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478'
def style(name):return np.fromfile(p/'package/voices'/('af_'+name+'.bin'),np.float32).reshape(-1,1,256)
np.savez(p/'desk.npz',desk=.8*style('heart')+.2*style('bella'))
o=ort.SessionOptions();o.intra_op_num_threads=4
k=Kokoro.from_session(ort.InferenceSession(str(model),sess_options=o),str(p/'desk.npz'))
for block in Path('studio/scripts.txt').read_text().split('@')[1:]:
 lines=block.strip().splitlines();key=lines[0].split('|')[0]
 for i,line in enumerate(lines[1:]):
  s=line.split('|')[-1].replace('’',"'")
  dest=p/f'{key}{i}.wav'
  if dest.exists():continue
  a,rate=k.create(s,voice='desk',speed=1.01 if key!='lab' else .99)
  sf.write(dest,a,rate)
  print(key,i,round(len(a)/rate,2),flush=True)
