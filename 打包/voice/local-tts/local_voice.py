"""Offline voice test. Use only the game's two fictional characters' lines."""
import argparse, json, hashlib, os, wave, subprocess
from pathlib import Path
import numpy as np
here=Path(__file__).resolve().parent
pack=here.parents[1]
work=pack/'work/voice15'
out=pack.parent/'发行版/固定声线试听'
os.chdir(work)
os.environ.update(HF_HUB_OFFLINE="1",TRANSFORMERS_OFFLINE="1",USE_TF="0")
roles={'jack':'杰克·苏','zhou':'周粥'}
voices={'kokoro':{'jack':60,'zhou':34},'qwen':{'jack':'Dylan','zhou':'Serena'}}
take=json.loads((here.parent/'sideb-cues.json').read_text('utf-8-sig'))
lines={row['key']:('jack' if tag.startswith('j') else 'zhou',row['text']) for tag,rows in take.items() for row in rows}
selection='hello_7 hello_8 hello_9 hello_11 hello_13 hello_14 hello_15 hello_17 hello_22 onepair_5 onepair_7 onepair_8 onepair_10'.split()

def synth(backend,keys,speaker,save):
    if backend=='kokoro':
        import sherpa_onnx as so
        p=Path('kokoro-int8-multi-lang-v1_1')
        m=so.OfflineTtsKokoroModelConfig(model='profiles/seeded.onnx',voices='profiles/voices.bin',tokens=str(p/'tokens.txt'),lexicon=str(p/'lexicon-zh.txt'),data_dir=str(p/'espeak-ng-data'),lang="zh")
        config=so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=m,num_threads=1),silence_scale=.45)
        for k in keys:
            role,text=lines[k]
            t=so.OfflineTts(config)
            segments={'hello_9':[('包邮。',1.05,.27),('九月到。',1.08,0)],
                'hello_8':[('嗯，你要给我寄过来吗？',1.09,0)],
                'onepair_10':[('好。',1.04,.15),('两种我都报名。',1.09,0)],
                'onepair_5':[('你要不要，跟我谈半年异地恋？',.99,0)],
                'onepair_7':[('半年以后呢？',1.02,0)],
                'hello_14':[('灰卫衣。',1.09,.105),('背个黑包。',1.11,0)]}
            parts=[]
            for phrase,rate,gap in segments.get(k,[(text,1.11 if role=='jack' else 1.08,0)]):
                x=t.generate(phrase,sid=speaker[role],speed=rate)
                assert x.sample_rate==24000
                parts.extend((clean(x.samples),np.zeros(round(24000*gap))))
            save(k,np.concatenate(parts))
    else:
        import torch
        from qwen_tts import Qwen3TTSModel
        torch.set_num_threads(4)
        torch.manual_seed(311)
        t=Qwen3TTSModel.from_pretrained(str(Path('qwen06').resolve()),device_map='cuda:0',dtype=torch.bfloat16,attn_implementation='sdpa',local_files_only=True)
        print('Loaded',torch.cuda.get_device_name(0),flush=True)
        for j in range(0,len(keys),14):
            group=keys[j:j+14]
            arr,sr=t.generate_custom_voice(text=[lines[k][1] for k in group],language='Chinese',speaker=[speaker[lines[k][0]] for k in group],
                do_sample=True,temperature=.72,top_k=30,subtalker_dosample=True,subtalker_temperature=.75,max_new_tokens=92)
            assert sr==24000
            print('peaks',[(k,len(x),round(float(abs(x).max()),3)) for k,x in zip(group,arr)],flush=True)
            for k,x in zip(group,arr):save(k,x)

def write(f,x):
    with wave.open(str(f),'wb') as w:
        w.setparams((1,2,24000,0,'NONE','NONE'))
        w.writeframes((np.clip(x,-1,1)*32765).round().astype('<i2').tobytes())

def clean(x):
    x=np.asarray(x,dtype=float)
    assert np.all(np.isfinite(x)) and abs(x).max()>.01
    active=np.flatnonzero(abs(x)>.012*abs(x).max())
    x=x[max(0,active[0]-1800):active[-1]+3400].copy()
    n=240
    x[:n]*=np.linspace(0,1,n)
    x[-n:]*=np.linspace(1,0,n)
    x*=min(.88/abs(x).max(),.125/np.sqrt(np.mean(x**2)))
    return x

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('engine',choices=voices)
    ap.add_argument('--check',action='store_true')
    ap.add_argument('--render',action='store_true')
    ap.add_argument('--test',choices=['jack','zhou'])
    ap.add_argument('--text')
    ap.add_argument('--folder')
    a=ap.parse_args()
    speaker=voices[a.engine]
    folder=work/(a.folder or ('fixed' if a.engine=='kokoro' else 'qwen-samples'))
    folder.mkdir(exist_ok=True)
    out.mkdir(parents=True,exist_ok=True)
    if a.test:
        if not a.text:ap.error('需要试读文本')
        lines['custom']=(a.test,a.text)
        synth(a.engine,['custom'],speaker,lambda k,x:write(out/(roles[a.test]+'-自定义.wav'),clean(x)))
        return
    def save(k,x):
        y=clean(x)
        f=folder/(k+('.check' if a.check else '')+'.wav')
        write(f,y)
        print(k,speaker[lines[k][0]],round(len(y)/24000,2),hashlib.sha256(f.read_bytes()).hexdigest()[:12],flush=True)
    if not a.render:
        synth(a.engine,selection,speaker,save)
    if a.check:
        print('After restart:',sum((folder/(k+'.check.wav')).read_bytes()==(folder/(k+'.wav')).read_bytes() for k in selection),'/',len(selection))
        return
    dest=out/('千问' if a.engine=='qwen' else 'Kokoro')
    dest.mkdir(exist_ok=True,parents=True)
    ff=next((pack/'work/codecs').rglob('ffmpeg*.exe'))
    for role,label in {**roles,'both':'两人对话'}.items():
        pieces=[]
        for k in selection:
            if role!='both' and lines[k][0]!=role:continue
            with wave.open(str(folder/(k+'.wav')),'rb') as w:
                pieces.append(np.frombuffer(w.readframes(w.getnframes()),'<i2')/32765)
            pieces.append(np.zeros(16500 if k=='hello_22' else 4900))
        f=dest/(label+'.wav')
        write(f,np.concatenate(pieces))
        subprocess.run([str(ff),'-v','error','-y','-i',str(f),'-q:a','2',str(f.with_suffix('.mp3'))],check=True)
    (dest/'试音台词.txt').write_text('\n'.join(roles[lines[k][0]]+'　'+lines[k][1] for k in selection),encoding='utf8')
if __name__=='__main__':main()
