from zipfile import ZipFile,ZIP_DEFLATED
from pathlib import Path
paths=['public/intervals.js','studio/voice.py','studio/render.py','studio/scripts.txt','studio/bars.json','public/social.js','public/episodes.json','public/risk.vtt','public/lab.vtt','public/reclaim.vtt','health.mjs','public/subnets.js','public/dex.js','admin.html','worker.mjs','build.mjs','verify.mjs','drizzle/0000_usage.sql','README.md','REVIEW.md','archive.py','check.mjs','ingest.mjs','engine.mjs','public/index.html','public/data.json','public/app.js','public/market.js','public/market.css','public/ideas.json','research/markets.json','research/metrics.json','research/history.json','research/original.json','research/sources.json']
with ZipFile('public/source.zip','w',compression=ZIP_DEFLATED) as z:
 for name in paths+sorted(map(str,Path('research/editions').glob('????-??-??.json'))):
  assert Path(name).resolve().is_relative_to(Path.cwd())
  z.write(name)
