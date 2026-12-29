"""Local CUDA inference for the game. Use the audition and deterministic batches."""
from local_voice import work,here,selection,lines,voices,clean,write
import numpy as np
import torch,subprocess,json,sys,math,shutil,time,re
from qwen_tts import Qwen3TTSModel
rows=json.loads(subprocess.check_output(['node',str(here/'dialogue.cjs')]).decode('utf8'))
# Keep the previous edition's takes separate when scene offsets change.
root=work/'revision151'
root.mkdir(exist_ok=True)
base=work/'revision150/manifest.json'
old=json.loads(base.read_text('utf8')) if base.exists() else {}
def reusable(item):
    return any(o['speaker']==item['speaker'] and o['text']==item['text'] for o in old.values())
keys=sorted([k for k in rows if not reusable(rows[k])],key=lambda k:len(rows[k]['spoken']))
batch=14
groups=[keys[j:j+batch] for j in range(0,len(keys),batch)]
if len(groups)>1 and len(groups[-1])<7:groups[-2].extend(groups.pop())
overrides={}
folder=root
if len(sys.argv)>1:
    config=json.loads((here/sys.argv[1]).read_text('utf-8-sig'))
    overrides=config['changes']
    targets=sorted(config['keys'],key=lambda k:len(rows[k]['spoken']))
    groups=[targets[j:j+15] for j in range(0,len(targets),15)]
torch.set_num_threads(4)
t=Qwen3TTSModel.from_pretrained(str(work/'qwen06'),device_map='cuda:0',dtype=torch.bfloat16,attn_implementation='sdpa',local_files_only=True)
print('loaded',torch.cuda.get_device_name(0),len(rows),flush=True)
def generate(group,seed):
    torch.manual_seed(seed)
    texts=[overrides.get(k,rows[k]['spoken']) for k in group]
    limit=max(85,math.ceil(4*max(map(len,texts))+42))
    start=time.time()
    arr,sr=t.generate_custom_voice(text=texts,language='Chinese',speaker=[rows[k]['speaker'] for k in group],
        do_sample=True,temperature=.72,top_k=30,subtalker_dosample=True,subtalker_temperature=.75,max_new_tokens=limit)
    assert len(arr)==len(group) and sr==24000
    for k,x in zip(group,arr):
        if not np.isfinite(x).all() or abs(x).max()<.01 or len(x)/1920>=limit-1:
            print('REVIEW',k,len(x),flush=True)
            continue
        y=clean(x)
        write(folder/(k+'.wav'),y)
        if len(y)<.28*sr or len(y)/sr>len(rows[k]['spoken'])*.5+1.2:print('check',k,len(y)/sr)
    print('batch',seed,'count',len(list(root.glob('*.wav'))),'seconds',round(time.time()-start,1),flush=True)
for i,g in enumerate(groups):
    if not overrides and all((root/(k+'.wav')).exists() for k in g):continue
    if overrides:
        for j in range(3):
            folder=work/('retake151_'+str(j))
            folder.mkdir(exist_ok=True)
            generate(g,1742+10*j+i)
    else:generate(g,311+i)
print('missing',[k for k in keys if not (root/(k+'.wav')).exists()])
