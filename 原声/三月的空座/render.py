"""Offline sampled piano player. Only note, pedal and tempo data in the local MIDI control the performance.
Samples by Alexander Holm (Salamander Grand Piano), CC BY 3.0. See piano_keys.py.
"""
import subprocess,shutil,wave,math
import numpy as np
from functools import lru_cache
from score import ROOT,WORK,STEM,mido
S=44100
ff=shutil.which('ffmpeg') or str(next((WORK.parent/'codecs').rglob('ffmpeg*.exe')))
@lru_cache(None)
def sample(key):
    name=['C','Ds','Fs','A'][key%12//3]+str(key//12-1)+'.mp3'
    data=subprocess.check_output([ff,'-v','error','-i',str(WORK/'samples'/name),'-ar',str(S),'-ac','2','-f','f32le','-'])
    x=np.frombuffer(data,'<f4').reshape(-1,2)
    start=max(0,np.argmax(np.abs(x).max(axis=1)>x.max()*.017)-350)
    x=x[start:]
    power=np.sqrt(np.mean(x[:S//2]**2))
    return x*(.09/power)**.84
@lru_cache(None)
def piano(key,shade):
    base=3*round(key/3)
    x=sample(base)
    ratio=2**((key-base)/12)
    index=np.arange(0,min(6*S*ratio,len(x)-2),ratio)
    m=index.astype(int)
    r=(index-m)[:,None]
    y=(x[m]+r*(x[m+1]-x[m])).astype('f4')
    # Softer strikes carry less high-frequency energy. Two passes of a short moving average.
    width=[15,11,8,5,3][shade]
    for _ in range(2):
        for c in range(2):
            y[:,c]=.15*y[:,c]+.85*np.convolve(y[:,c],np.ones(width)/width,mode='same')
    return y
def events():
    clock=0;down={};ped=[False]*16;waiting=[[] for _ in ped];notes=[]
    for e in mido.MidiFile(STEM.with_suffix('.mid')):
        clock+=e.time
        if e.is_meta:continue
        c=e.channel
        if e.type=='control_change' and e.control==64:
            ped[c]=e.value>=64
            if not ped[c]:
                for n in waiting[c]:notes.append((*n,clock))
                waiting[c]=[]
        if e.type=='note_on' and e.velocity:
            down[c,e.note]=(clock,e.note,e.velocity,c)
        elif e.type=='note_off' or e.type=='note_on':
            n=down.pop((c,e.note))
            if ped[c]:waiting[c].append(n)
            else:notes.append((*n,clock))
    assert not down and not any(waiting)
    return sorted(notes),clock
def room(x):
    # Stereo early reflections and a diffuse decaying tail in a small recital room.
    rng=np.random.default_rng(433)
    t=np.arange(int(2.8*S))/S
    ir=rng.standard_normal((len(t),2))*np.exp(-3.02*t[:,None])
    ir[:int(S*.029)]=0
    out=np.zeros_like(x)
    for c in range(2):
        h=np.convolve(ir[:,c],np.hanning(17),mode='same')
        h*=.19/np.linalg.norm(h)
        for delay,a in ((.017,.08),(.031,.053),(.048,-.038),(.066,.037)):
            h[round(S*(delay+.002*c))]+=a
        k=262144
        H=np.fft.rfft(h,2*k)
        for j in range(0,len(x),k):
            z=.71*x[j:j+k,c]+.29*x[j:j+k,1-c]
            w=np.fft.irfft(np.fft.rfft(z,2*k)*H,2*k)
            dst=out[j:j+2*k,c]
            dst+=w[:len(dst)]
    return x+out
def play():
    notes,seconds=events()
    print(len(notes),'strikes',round(seconds,1),'seconds',flush=True)
    track=np.zeros((int((seconds+2)*S),2),dtype='f4')
    for start,key,v,ch,off in notes:
        st=int(S*start)
        y=piano(key,int(np.clip((v-24)//11,0,4)))
        release=.132+.052*(key<48)
        count=min(len(y),round(S*(off-start+release*6)),len(track)-st)
        t=np.arange(count)/S
        env=np.exp(-np.maximum(0,t-(off-start))/release)
        env[-256:]*=np.linspace(1,0,256)
        pan=np.clip((key-60)/150,-.18,.18)
        level=(v/53)**1.46*(.78 if ch else 1)*(.94 if key<44 else 1)
        track[st:st+count]+=y[:count]*env[:,None]*level*np.array([1-pan,1+pan])
    track=room(track)
    track[-S:]*=np.linspace(1,0,S)[:,None]
    track*=.839/np.abs(track).max()
    with wave.open(str(STEM.with_suffix('.wav')),'wb') as w:
        w.setnchannels(2);w.setsampwidth(2);w.setframerate(S);w.writeframes(np.rint(track*32767).astype('<i2').tobytes())
    subprocess.run([ff,'-y','-v','error','-i',str(STEM.with_suffix('.wav')),'-c:a','libmp3lame','-q:a','1','-metadata','title=三月的空座 · 楼下','-metadata','comment=Salamander Grand Piano by Alexander Holm, CC BY 3.0. https://github.com/Tonejs/audio/tree/master/salamander | https://creativecommons.org/licenses/by/3.0/',str(STEM.with_suffix('.mp3'))],check=True)
if __name__=='__main__':play()
