import sys,wave,math,array
from pathlib import Path
src=Path(sys.argv[1])
if src.is_dir():src=next(src.glob("*.wav"))
with wave.open(str(src),'rb') as f:
    print(f.getparams())
    rate=f.getframerate()
    ch=f.getnchannels()
    dur=f.getnframes()/rate
    levels=[]
    for i in range(int(dur*20)):
        a=array.array("h",f.readframes(rate//20))[::ch]
        levels.append((20*math.log10(max(1,max(map(abs,a)))/32768),10*math.log10((1+sum(x*x for x in a)/len(a))/32768**2)))
peak=max(x[0] for x in levels)
print('maxdb',round(peak,2))
for i in range(0,len(levels),100):
    print('%4.1f'%(i/20),' '.join('%3d'%max(q[1] for q in levels[j:j+10]) for j in range(i,min(i+100,len(levels)),10)))
for db in [peak-29,peak-38,peak-47]:
    rest=0
    for i,(x,y) in enumerate(levels+[(0,0)]):
        if y<db:rest+=1
        else:
            if rest>8:print(round(db), (i-rest)/20,i/20, 'lowest',min(range(i-rest,i),key=lambda n:levels[n][1])/20)
            rest=0
