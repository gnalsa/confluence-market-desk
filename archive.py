from zipfile import ZipFile,ZIP_DEFLATED
from pathlib import Path
paths=['studio/newsroom.py','studio/manifest.py','studio/cuts.py','studio/edition.json','studio/test_newsroom.py','studio/requirements.txt','studio/run','studio/covers.py','studio/NEWSROOM.md','studio/qa.py','studio/script.json','studio/produce.py','public/contracts.json','public/contracts.js','studio/audition.md','public/intervals.js','studio/voice.py','studio/render.py','studio/scripts.txt','studio/bars.json','public/reels.js','studio/reels.mjs','studio/tape.mjs','studio/review.mjs','studio/stories.mjs','studio/studies.mjs','studio/studies.review.json','studio/patterns.mjs','studio/PATTERNS.md','studio/stories.review.json','studio/REVIEW-CYCLE.md','public/reads.json','public/depth.json','public/scripts.json','studio/depth.mjs','public/social.js','public/episodes.json','public/risk.vtt','public/lab.vtt','public/reclaim.vtt','health.mjs','public/subnets.js','public/dex.js','admin.html','worker.mjs','build.mjs','verify.mjs','drizzle/0000_usage.sql','README.md','REVIEW.md','archive.py','check.mjs','ingest.mjs','engine.mjs','public/index.html','public/data.json','public/app.js','public/market.js','public/market.css','public/ideas.json','research/markets.json','research/metrics.json','research/history.json','research/original.json','research/sources.json']
client=['local-client/'+n for n in ['README.md','package.json','catalog.mjs','app.mjs','index.html','recover.mjs','start.command','test.mjs']]
paths+=client+['agents.mjs','public/structure.js','public/agents.html']
with ZipFile('public/brm-mac.zip','w',compression=ZIP_DEFLATED) as z:
 for name in client:z.write(name)
with ZipFile('public/source.zip','w',compression=ZIP_DEFLATED) as z:
 for name in paths+sorted(map(str,Path('research/editions').glob('????-??-??.json')))+sorted(map(str,Path('studio/reads').glob('*.json')))+sorted(map(str,Path('studio/studies').glob('*.json'))):
  assert Path(name).resolve().is_relative_to(Path.cwd())
  z.write(name)
