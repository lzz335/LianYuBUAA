"""Local arrangements for the voiced edition. Keep the two original mixes unchanged."""
from pathlib import Path
import sys,subprocess,shutil
import numpy as np
here=Path(__file__).resolve().parent
sys.path[:0]=[str(here/'三月的空座/弦乐版'),str(here/'三月的空座')]
from arrange import section,readwav,savewav
from render import S,ff,room,piano
from score import pitch,WORK
assets=here.parent/'冬日篇/音频'
rng=np.random.default_rng(317)
def base(name):
    out=WORK/(name+'.wav')
    subprocess.run([ff,'-v','error','-i',str(assets/(name+'.mp3')),'-ac','2','-ar','44100','-y',str(out)],check=True)
    return readwav(out)
def add(dst,t,x):
    a=round(t*S);n=min(len(x),len(dst)-a)
    dst[a:a+n]+=x[:n]
def finish(name,title,back,layer):
    music=back+.95*layer
    music[-S:]*=np.linspace(1,0,S)[:,None]
    peak=abs(music).max()
    print(title,'peak',peak,'layer rel dB',round(10*np.log10(np.mean(layer**2)/np.mean(back**2)),1))
    music*=min(.89/peak,1)
    savewav(WORK/(name+'-mix.wav'),music)
    comment='Original game arrangement'
    if name=='winter':comment+='; Salamander Grand Piano by Alexander Holm, CC BY 3.0, https://github.com/Tonejs/audio/tree/master/salamander https://creativecommons.org/licenses/by/3.0/ ; resampled with dynamics and reverb; VSCO 2 CE, CC0.'
    subprocess.run([ff,'-v','error','-i',str(WORK/(name+'-mix.wav')),'-c:a','libmp3lame','-q:a','1','-metadata','title='+title,'-metadata','comment='+comment,'-y',str(assets/(name+'-ensemble.mp3'))],check=True)
def winter():
    # Let the guitar lead. Give its open strings space before the piano answers.
    back=base('winter');keys=np.zeros_like(back)
    replies=[
      (2.90,'G#4',1.32,34),(3.63,'F#4',.67,30),(4.29,'E4',1.08,31),
      (6.79,'C#4',1.2,26),(8.52,'D#4',1.25,30),(9.19,'F#4',1.15,28),
      (11.54,'C#5',1.47,30),(12.75,'B4',1.0,28),(14.06,'A4',1.68,36),(15.18,'E5',1.37,29),
      (17.18,'C#5',.94,31),(18.39,'A4',1.18,30),(19.71,'D#4',1.95,33),(20.36,'F#4',1.26,32),(21.17,'B4',1.51,26),
      (23.04,'E4',2.06,26),(24.36,'B3',1.8,27),(28.72,'C#4',1.69,28),(30.98,'F#4',1.86,32),
      (34.48,'A3',1.82,28),(36.75,'E4',1.29,30),(37.59,'G#4',.94,32),(38.17,'A4',1.55,33),
      (40.19,'C#5',1.15,31),(41.37,'A4',1.11,29),(42.55,'F#4',1.59,30),(43.69,'B4',1.67,27),(44.16,'E5',1.53,23)]
    for when,n,length,v in replies:
        y=piano(pitch(n)[3],1)[:round(S*(length+.74))]
        env=np.exp(-np.maximum(0,np.arange(len(y))/S-length)/.125)
        add(keys,when,y*env[:,None]*(v/41.)**1.7*.59)
    # The viola carries the suspended chord tones through the second guitar verse.
    vla=[(11.6,14.1,'A3',36),(14.1,16.34,'E4',37),(17.21,19.51,'C#4',39),(19.51,21.39,'B3',37),
         (23.64,25.49,'G#3',37),(25.49,27.95,'B3',39),(28.61,31.08,'C#4',40),(31.08,33.39,'B3',37),
         (34.35,36.64,'A3',43),(36.64,38.04,'B3',39),(38.04,39.88,'C#4',42),
         (39.88,41.89,'E4',45),(41.89,42.48,'C#4',40),(42.48,44.45,'B3',36)]
    strings=section(1,[(a,b,pitch(n)[3],v) for a,b,n,v in vla],back.shape)
    finish('winter','星期四的琴房',back,room(keys)+strings*1.20)
def spark():
    back=base('spark');toy=np.zeros_like(back)
    def hit(when,note,level,bass=False):
        freq=440*2**((pitch(note)[3]-69)/12)
        t=np.arange(int(S*(.56 if bass else .73)))/S
        sine=lambda r:np.sin(2*np.pi*freq*r*t)
        if bass:
            x=sine(1)*np.exp(-t*7.5)+.41*sine(2)*np.exp(-t*14)+.17*sine(3)*np.exp(-t*19)
        else:
            x=sine(1)*np.exp(-t*8)+.23*sine(3.99)*np.exp(-t*28)+.085*sine(9.1)*np.exp(-t*55)
        x*=(1-np.exp(-t*620))*level
        x[-800:]*=np.linspace(1,0,800)
        add(toy,when,x[:,None]*(np.array([1.,1.]) if bass else np.array([1.08,.88])))
    def brush(when,v):
        t=np.arange(round(S*.105))/S
        x=np.diff(rng.standard_normal(len(t)+1))*np.exp(-t*54)*(1-np.exp(-t*1800))
        add(toy,when,x[:,None]*np.array([.8,1.1])*v)
    # Six 4-bar phrases. Leave the original little bell alone at the end of each.
    patterns=[
        [(2.95,'C#5'),(3.5,'D#5'),(4,'F#5'),(10.5,'G#4'),(11,'A#4')],
        [(1.02,'F#4'),(2.5,'A#4'),(3,'C#5'),(3.75,'G#4'),(4.04,'F#4'),(10,'D#5'),(10.5,'C#5'),(12.5,'G#4')],
        [(2.8,'A#3'),(3.5,'C#4'),(4,'F#4'),(10.6,'D#4'),(11.5,'A#3')],
        [(3.12,'C#4'),(3.72,'D#4'),(4.1,'F#4'),(10.8,'A#3'),(11.4,'B3'),(12.4,'C#4')],
        [(2.75,'F#4'),(3.25,'D#4'),(3.75,'C#4'),(10.7,'D#4'),(11.45,'C#4')],
        [(3.1,'C#4'),(3.61,'A#3'),(4.05,'F#3'),(11.5,'D#4'),(12.5,'C#4'),(13.1,'F#4')]]
    beat=60/105
    for j,pat in enumerate(patterns):
        at=lambda b:(16*j+b)*beat+.014
        for k,(b,n) in enumerate(pat):hit(at(b),n,(.122 if j<2 else .096)*[1,.83,.95,.84][k%4])
        for b,n in [(2,'C#3'),(4,'F#2'),(6.5,'B2'),(7.5,'C#3'),(10,'A#2'),(11,'B2'),(12,'C#3')]:
            if j==0 and b<4:continue
            hit(at(b),n,.16 if j in (1,3,5) else .125,True)
        for b in ([3.5,7.5,11.5] if j==0 else [1.5,2.5,3.5,5.5,7.5,9.5,10.5,11.5]):
            brush(at(b)+rng.uniform(-.012,.012),.017 if b in (3.5,7.5) else .011)
    finish('spark','大份薯条',back,.8*toy+.2*room(toy))
if __name__=='__main__':
    winter();spark()
    shutil.copyfile(here/'三月的空座/弦乐版/三月的空座-钢琴与弦乐.mp3',assets/'dusk-ensemble.mp3')
