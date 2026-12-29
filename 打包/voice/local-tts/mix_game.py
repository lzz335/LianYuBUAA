"""Build the two fixed voice tracks, preserving all music and previous voice files."""
from local_voice import pack,work,here,write
import concurrent.futures,shutil,subprocess,json,wave
from pathlib import Path
import numpy as np
rows=json.loads(subprocess.check_output(['node',str(here/'dialogue.cjs')]).decode('utf8'))
dest=pack.parent/'冬日篇/音频/千问'
dest.mkdir(exist_ok=True)
ff=next((pack/'work/codecs').rglob('ffmpeg*.exe'))
base=work/'revision150'
old=json.loads((base/'manifest.json').read_text('utf8')) if (base/'manifest.json').exists() else {}
lookup={(v['speaker'],v['text']):k for k,v in old.items()}
picks={}
def process(key):
    item=rows[key]
    match=lookup.get((item['speaker'],item['text']))
    if key in old and old[key]['speaker']==item['speaker'] and old[key]['text']==item['text']:match=key
    if match and key not in picks:
        shutil.copyfile(base/(match+'.mp3'),dest/(key+'.mp3'))
        return {k:old[match][k] for k in ['text','speaker','duration']}
    take=picks.get(key,'revision151')
    src=work/take/(key+'.wav')
    with wave.open(str(src),'rb') as f:
        assert f.getframerate()==24000 and f.getnchannels()==1
        x=np.frombuffer(f.readframes(f.getnframes()),'<i2')/32768
    # Measure loudness on active frames only. Preserve the actor's short rests.
    frames=x[:len(x)//240*240].reshape(-1,240)
    rms=np.sqrt(np.mean(frames**2,axis=1))
    active=np.where(rms>max(rms)*.05)[0]
    power=np.sqrt(np.mean(rms[active]**2))
    for i,j in reversed(list(zip(active,active[1:]))):
        if j-i>114:
            x=np.r_[x[:(i+35)*240],x[(j-35)*240:]]
    gain=min(.152/power,1.27/abs(x).max())
    y=np.abs(x)*gain
    y=np.sign(x)*np.where(y<.72,y,.72+.16*np.tanh((y-.72)/.16))
    y=np.pad(y,(240,960))
    assert .32<len(y)/24000<23 and abs(y).max()>.1,key
    mp3=dest/(key+'.mp3')
    subprocess.run([str(ff),'-v','error','-y','-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-codec:a','libmp3lame','-b:a','96k',str(mp3)],input=(y*32767).round().astype('<i2').tobytes(),check=True)
    return dict(text=item['text'],speaker=item['speaker'],duration=round(len(y)/24000,3))
with concurrent.futures.ThreadPoolExecutor(5) as pool:
    result=dict(zip(rows,pool.map(process,rows)))
assert set(result)==set(rows)
(dest/'manifest.json').write_text(json.dumps(result,indent=2,ensure_ascii=False),encoding='utf8')
print(len(result),sum(i['duration'] for i in result.values()))
