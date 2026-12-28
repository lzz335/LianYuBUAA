"""Split only the local Sound takes. Retain original stems unmodified."""
from pathlib import Path
from array import array
import wave, json, math, sys, subprocess, statistics, concurrent.futures
HERE=Path(__file__).resolve().parent
src=HERE/'work/audio'
out=HERE.parent/'冬日篇/音频'
out.mkdir(exist_ok=True)
enc=next((HERE/'work/codecs').rglob('ffmpeg*.exe'),None)
if not enc: enc=next((HERE/'cache').glob('ffmpeg*.exe'),None)
timing=json.loads((HERE/'voice/timing.json').read_text(encoding='utf-8-sig'))
if (HERE/'voice/fix.json').exists():timing.update(json.loads((HERE/'voice/fix.json').read_text(encoding='utf-8-sig')))
report={}; jobs=[]
def inspect(tag, rows):
    wav=next((src/tag).glob('*.wav'),None)
    if not wav:return
    with wave.open(str(wav),'rb') as f:
        fps=f.getframerate(); ch=f.getnchannels(); stride=fps//100
        a=array('h',f.readframes(f.getnframes()))[::ch]
    e=[max(map(abs,a[j:j+stride])) for j in range(0,len(a),stride)]
    bounds=[0]
    for cur,nxt in zip(rows,rows[1:]):
        target=round(50*(cur['end']+nxt['start']))
        def penalty(j):
            return abs(j-target)*1.1+max(e[j-9:j+9])+sum(e[j-17:j+17])*.022
        b=min(range(target-46,target+47),key=penalty)
        if max(e[b-5:b+5])>520:print('CHECK',tag,cur['key'],b,max(e[b-5:b+5]))
        bounds.append(b)
    bounds.append(len(e))
    for row,start,end in zip(rows,bounds,bounds[1:]):
        name=row['key'];peak=max(e[start:end])
        active=[j for j in range(start,end) if e[j]>max(160,peak*.023)]
        if not active:print('MISSING',name);continue
        x=max(start,active[0]-14);y=min(end,active[-1]+23)
        if (y-x)/100<(row['end']-row['start'])*.56 or peak<1000:print('SHORT',name,round((y-x)/100,2),peak)
        rms=math.sqrt(statistics.mean(p*p for p in a[x*stride:y*stride]))
        gain=round(min(7,20*math.log10(3500/max(1,rms)),20*math.log10(29400/max(1,peak))),2)
        report[name]=dict(take=tag,start=x/100,duration=(y-x)/100,gain=gain)
        jobs.append((wav,x/100,(y-x)/100,name,gain))
    print(tag, len(rows),'cues')
def encode(task):
    wav,x,dur,name,gain=task
    dest=out/(name+'.mp3')
    if dest.exists() and dest.stat().st_mtime>wav.stat().st_mtime and '--force' not in sys.argv:return
    filters=f'volume={gain}dB,afade=t=in:st=0:d=0.012,afade=t=out:st={max(0,dur-.04)}:d=0.04'
    args=['-ss',str(x),'-t',str(dur),'-i',str(wav),'-af',filters,'-ac','1','-ar','32000','-b:a','80k']
    if name in ['winter','dusk','spark']:
        args=['-i',str(wav),'-af',f'atrim=end={dur},afade=t=in:st=0:d=0.14,afade=t=out:st={dur-1.05}:d=1.0,loudnorm=I=-18:TP=-1.7:LRA=10','-ar','44100','-q:a','2']
    subprocess.run([str(enc),'-loglevel','error','-y',*args,'-codec:a','libmp3lame',str(dest)],check=True)
for tag,rows in timing.items():inspect(tag,rows)
for name,duration in [('winter',46),('spark',55.2),('dusk',62)]:
    jobs.append((next((src/name).glob('*.wav')),0,duration,name,0))
(HERE/'voice/cuts.json').write_text(json.dumps(report,indent=2),encoding='utf8')
if enc and '--check' not in sys.argv:
    byname={task[3]: task for task in jobs}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(encode,byname.values()))
    print('encoded',len(byname))
else:print('inspect only',enc is not None)
