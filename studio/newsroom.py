"""Local LangGraph production desk. No API keys, spending or publication."""
from pathlib import Path
import argparse,hashlib,json,math,os,re,sys,subprocess as sp,urllib.request
from datetime import date
from typing import TypedDict
from langgraph.graph import StateGraph,START,END
from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.types import interrupt,Command
from cuts import render,verify

ROOT=Path(__file__).resolve().parents[1]
RUNS=ROOT/'.studio-runs'
def require(ok,msg):
    if not ok:raise ValueError(msg)
def digest(x):
    return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False).encode()).hexdigest()
def save(path,x):
    path.parent.mkdir(parents=True,exist_ok=True)
    temp=path.with_suffix('.tmp')
    temp.write_text(json.dumps(x,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
    temp.replace(path)
def read(path):return json.loads(path.read_text())
class State(TypedDict,total=False):
    job:str
    tag:str
    model:str
    source:dict
    facts:dict
    pitch:str
    script:list
    revision:int
    reviews:list
    approved:str
    outputs:dict
    qa:dict
    status:str
    mode:str
def folder(s):return RUNS/s['job']
def input_for(symbol,src=None):
    if src:return read(Path(src))
    db=read(ROOT/'public/ideas.json')
    card=next((a for a in db['cards'] if a['symbol']==symbol),None)
    require(card,'Unknown symbol. Supply --input with daily bars.')
    return dict(symbol=symbol,asOf=db['asOf'],url=card['url'],bars=card['bars'],interval='1D')
def analyze(a):
    require(re.fullmatch(r'[A-Z0-9.-]{1,16}',a['symbol']) and a['interval']=='1D','Expected symbol and daily bars')
    require(a['url'].startswith('https://') and len(a['bars'])>=6,'Missing HTTPS source or six daily sessions')
    prev=None
    for row in a['bars']:
        day,o,h,l,c=row[:5]
        dt=date.fromisoformat(day)
        require(not prev or prev<dt,'Duplicate or unordered dates')
        require(all(type(x) in (int,float) and math.isfinite(x) and x>0 for x in [o,h,l,c]) and l<=min(o,c)<=max(o,c)<=h,'Invalid OHLC')
        prev=dt
    require(day==a['asOf'],'Edition and last bar disagree')
    prior=a['bars'][-6:-1];hi=max(x[2] for x in prior);lo=min(x[3] for x in prior)
    bias='above' if c>hi else 'below' if c<lo else 'within'
    return dict(symbol=a['symbol'],date=day,close=c,previous=prior[-1][4],low=lo,high=hi,position=bias,
                daily=round(100*(c/prior[-1][4]-1),2),five=round(100*(c/prior[0][4]-1),2))
def research(s):
    f=analyze(s['source']);save(folder(s)/'evidence.json',dict(source=s['source'],facts=f))
    return {'facts':f}
def llm(s,role,request,payload):
    prompt='You are the '+role+' on a financial education desk. Use only the supplied facts. No advice, predictions or invented information. Return JSON only. '+request
    body=dict(model=s['model'],stream=False,format='json',think=False,options={'temperature':0,'seed':17},
              messages=[dict(role='system',content=prompt),dict(role='user',content=json.dumps(payload))])
    # Do not send research to a remote model, use ambient proxies or follow redirects.
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args):return None
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
    req=urllib.request.Request('http://127.0.0.1:11434/api/chat',json.dumps(body).encode(),{'Content-Type':'application/json'})
    with opener.open(req,timeout=240) as r:
        return json.loads(json.load(r)['message']['content'])
def conference(s):
    pitch='Does the latest daily close change the picture across five sessions?'
    if s['model']:pitch=llm(s,'producer','Return a brief question in {"pitch":"..."}. No numbers.',s['facts'])['pitch']
    return {'pitch':pitch}
def outline(f,pitch):
    return [
      ['The question',pitch+' Start with the last close on {date}. {symbol} finished at {close}.','close'],
      ['The daily move','The previous close was {previous}. That makes the daily change {daily}. What happens when we widen the window?','daily'],
      ['Five sessions','Across five sessions the change was {five}. A return tells us where we ended up, but it leaves out the path.','five'],
      ['The range','Take the five daily candles before the latest one. Their lows reached {low} and their highs reached {high}. Leave the last bar out so it can actually test those levels.','high'],
      ['The countercase','The latest close was {position} that range. A single close cannot establish follow-through. A later move back through a boundary can change the interpretation.','position'],
      ['The next test','Watch how the next daily close compares with {low} and {high}. An intraday touch and a close beyond the level are different events.','low']]
def write(s):
    n=s['revision']+1
    base=outline(s['facts'],s['pitch'])
    if s['model']:
        answer=llm(s,'script editor','Return {"lines":[six strings]}. Rewrite each line naturally. Keep ALL brace placeholders in the same line unchanged. No literal numbers, extra claims, markdown or directions. Use connected thoughts.',dict(template=[x[1] for x in base],facts=s['facts'],notes=s['reviews'][-1:]))
        lines=answer.get('lines',[])
    else:lines=[x[1] for x in base]
    issues=[]
    if not isinstance(lines,list) or len(lines)!=len(base):issues.append('Return six lines')
    script=[]
    values={k:str(v) for k,v in s['facts'].items()}
    for k in ('daily','five'):values[k]=f"{s['facts'][k]:+.2f}%"
    for (title,original,metric),line in zip(base,lines if isinstance(lines,list) else []):
        keys=lambda t:sorted(re.findall(r'\{[a-z]+\}',t))
        if not isinstance(line,str) or not 20<=len(line)<=460 or keys(line)!=keys(original) or re.search(r'[{}0-9<>]',re.sub(r'\{[a-z]+\}','',line)):
            issues.append('Fix placeholders, length or literal numbers in '+title);continue
        script.append(dict(title=title,text=line.format_map(values),metric=metric,value=values[metric]))
    return {'revision':n,'script':script,'status':' | '.join(issues)}
def review(s):
    notes=[s['status']] if s['status'] else []
    if s['model'] and not notes:
        verdict=llm(s,'skeptical fact checker','Check claims against facts. Flag causal leaps, advice and missing counterarguments. Return {"pass":true,"notes":""} or {"pass":false,"notes":"specific fixes"}.',dict(facts=s['facts'],script=s['script']))
        if verdict.get('pass') is not True:notes.append(verdict.get('notes') or 'Review failed')
    review={'draft':s['revision'],'issues':notes,'reviewer':s['model'] or 'template checks only'}
    save(folder(s)/f"draft-{s['revision']}.json",dict(pitch=s['pitch'],script=s['script'],review=review))
    return {'reviews':s['reviews']+[review]}
def decide(s):
    if not s['reviews'][-1]['issues']:return 'storyboard'
    return 'blocked' if s['revision']>=3 else 'writer'
def storyboard(s):
    board=dict(evidence=digest(s['source']),scenes=s['script'],wide=list(range(6)),vertical=[0,2,5],
               voice={'name':'Ellis V2','speed':1.08,'expressivenessBoost':0.65})
    save(folder(s)/'storyboard.json',board)
    return {'tag':digest(board)}
def desk(s):
    value=interrupt({'review':'Check source, claims, countercase and storyboard. No credit use.','script_hash':s['tag']})
    require(value==s['tag'],'Approval is for a different edit')
    return {'approved':value}
def audio(s):
    value=interrupt({'recordings':'Import approved takes using the audio manifest. No generation or charges.'})
    require(value=='import','Expected import')
    return {'status':'audio supplied'}
def draw(s):
    p=folder(s);board=read(p/'storyboard.json')
    require(digest(board)==s['approved'],'Storyboard changed after review')
    return {'outputs':render(p,board,s['source'])}
def qa(s):
    qa=verify(folder(s),s['outputs'])
    save(folder(s)/'qa.json',qa)
    return {'qa':qa,'status':'review copies only'}
def archive(s):
    # Copy the approved historical package byte for byte, without re-synthesizing speech.
    import shutil
    here=folder(s);src=ROOT/'public'
    assets=read(ROOT/'studio/edition.json')
    for name,expected in assets.items():
        path=src/name
        require(path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==expected,'Missing or changed edition asset: '+name)
        shutil.copyfile(path,here/name)
    sp.run([sys.executable,'studio/qa.py','--fast'],cwd=ROOT,check=True)
    return {'outputs':{e['id']:e for e in read(here/'episodes.json')}}
def graph(db):
    g=StateGraph(State)
    for name,node in [('research',research),('conference',conference),('writer',write),('review',review),('storyboard',storyboard),('desk',desk),('audio',audio),('render',draw),('qa',qa),('archive',archive),('blocked',lambda s:{'status':'needs revision'})]:
        g.add_node(name,node)
    g.add_conditional_edges(START,lambda s:'archive' if s['mode']=='replay' else 'research',['archive','research'])
    for a,b in [('research','conference'),('conference','writer'),('writer','review'),('storyboard','desk'),('desk','audio'),('audio','render'),('render','qa'),('archive','qa'),('blocked',END),('qa',END)]:g.add_edge(a,b)
    g.add_conditional_edges('review',decide,['writer','storyboard','blocked'])
    return g.compile(checkpointer=db)
def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('action',choices=['draft','approve','import','resume','status','replay'])
    cli.add_argument('job');cli.add_argument('--symbol',default='NVDA');cli.add_argument('--input');cli.add_argument('--model',default='');cli.add_argument('--hash')
    a=cli.parse_args()
    require(re.fullmatch('[a-zA-Z0-9_-]{1,64}',a.job),'Use a simple job name')
    require(not a.model or re.fullmatch('[a-zA-Z0-9_.:-]+',a.model) and 'cloud' not in a.model.lower(),'Choose a local model')
    f=RUNS/a.job;f.mkdir(parents=True,exist_ok=True)
    config={'configurable':{'thread_id':a.job}}
    with SqliteSaver.from_conn_string(str(f/'progress.sqlite')) as db:
        app=graph(db);st=app.get_state(config);value=None
        if a.action in ['draft','replay']:
            source={} if a.action=='replay' else input_for(a.symbol,a.input)
            if st.values:
                require(st.values['source']==source and st.values['model']==a.model and st.values['mode']==a.action,'Frozen job. Choose a new job name.')
                a.action='status'
            else:value=dict(job=a.job,mode=a.action,source=source,model=a.model,revision=0,reviews=[])
        else:require(st.values,'No such run')
        if a.action=='approve':
            require(st.next==('desk',) and a.hash==st.values.get('tag')==digest(read(f/'storyboard.json')),'Review the exact storyboard first')
            value=Command(resume=a.hash)
        if a.action=='import':
            require(st.next==('audio',) and (f/'audio.json').exists(),'Missing audio.json or approval')
            value=Command(resume='import')
        if a.action=='resume':require(st.next and st.next[0] not in ['desk','audio'],'No failed step to resume')
        if a.action!='status':app.invoke(value,config)
        st=app.get_state(config)
        print(json.dumps(dict(folder=str(f),next=st.next,status=st.values.get('status'),review_hash=st.values.get('tag'),model=st.values['model'] or 'offline'),indent=2))
        if st.values.get('status')=='needs revision':sys.exit(2)
if __name__=='__main__':main()
