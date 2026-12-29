"""Offline score → MIDI multitracks and stereo masters. Eighth-note clock."""
from pathlib import Path
import sys,subprocess,shutil
import numpy as np
here=Path(__file__).resolve().parent
sys.path[:0]=[str(here.parent/'三月的空座/弦乐版'),str(here.parent/'三月的空座')]
from arrange import section,savewav
from render import S,room,piano,ff
from score import pitch,mido

def scores():
    album={}
    for line in (here/'曲谱.txt').read_text('utf-8-sig').splitlines():
        if not line or line.startswith('#'):continue
        if line.startswith('@'):
            tag,m,b,title=line[1:].split()
            bars=[]
            album[tag]=(int(m)*2,int(b),title,bars)
            continue
        chord,notes=line.split('|')
        tune=[]
        for s in notes.split():
            k,_,d=s.partition(':')
            tune.append((pitch(k)[3] if k!='-' else None,int(d or '1')))
        assert sum(n for k,n in tune)==2*int(m),line
        bars.append(([pitch(k)[3] for k in chord.split()],tune))
    return album

programs={'Piano':0,'LH':0,'Chip':80,'Wood':12,'Chime':10,'Shoe':115,'Nylon':24,'Cello':42,'Viola':41}
def export(base,ev,bpm,size):
    mid=mido.MidiFile(ticks_per_beat=480)
    clock=mid.add_track()
    clock.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(bpm)))
    clock.append(mido.MetaMessage('time_signature',numerator=size//2,denominator=4))
    for c,(part,program) in enumerate(programs.items()):
        seq=[]
        for instr,pos,d,k,v,pan in ev:
            if instr!=part:continue
            seq.extend([(round(pos*240),k,v,pan),(round((pos+d)*240),k,0,0)])
        if not seq:continue
        tr=mid.add_track(part)
        tr.append(mido.Message('program_change',channel=c,program=program))
        last=0
        for tick,key,v,pan in sorted(seq):
            if v:
                tr.append(mido.Message('control_change',channel=c,control=10,value=round(64+60*pan),time=tick-last))
                last=tick
            tr.append(mido.Message('note_on' if v else 'note_off',channel=c,note=key,velocity=v,time=tick-last))
            last=tick
    mid.save(base.with_suffix('.mid'))

def arrange(tag,size,bpm,bars):
    ev=[]
    for j,([r,a,b,c],tune) in enumerate(bars):
        t=j*size
        lift=round(11*np.sin(np.pi*j/(len(bars)-1))**2)
        last=j==len(bars)-1
        def add(part,p,d,k,v,pan=0):
            ev.append((part,t+p,d,k,v,pan))
        pos=0
        for k,d in tune:
            if k:
                accent=(3 if pos==0 else -2)+lift
                if tag=='arcade':
                    add('Chip',pos,d*.78,k,55+accent,.18)
                    add('Piano',pos+.03,d*.84,k-12,47+accent,-.1)
                elif tag=='buns':
                    add('Wood',pos+(.12 if pos%2 else 0),d*.74,k,66+accent,.22)
                    if j//4%2:add('Piano',pos,d*.63,k,46,-.1)
                else:
                    add('Piano',pos+.045,d+.16,k,(54 if tag=='draft' else 65)+accent,.08)
                    if tag=='bells' and (pos==0 or (pos==1 and j%4==0) or (pos==3 and j%2)):
                        add('Chime',pos+.21,2,k+19,66,-.86)
                        add('Chime',pos+1.68,1.3,k+19,43,.86)
                    if tag=='bus' and lift>=7 and pos%2==0:add('Wood',pos+.07,1,k+12,27,.45)
            pos+=d
        if tag=='arcade':
            for p,k in enumerate([r,a,b,c,r,b,c,b]):
                if last and p>3:break
                add('LH' if p%4==0 else 'Nylon',p,.84,k,55 if p%4==0 else 39+lift,-.3)
            if j%4 in (1,3) and not last:
                for p,k in enumerate([b,c,b]):add('Chip',5+p,.48,k+12,27,-.49)
        elif tag=='buns':
            add('LH',0,1.37,r,59,-.24)
            for beat in ([2] if last else [2,4]):
                for n,k in enumerate([a,b,c]):add('Piano',beat+n*.036,.55,k+12,35+beat,-.2)
            if j%2 and not last:add('Wood',5.12,.67,b,48,-.6)
        elif tag in ('foot','bells'):
            add('LH',0,4,r,44,-.23)
            for p,k in [(1,a),(2,b),(4,c)]:add('LH',p,2,k,33+lift,-.18)
            if tag=='foot':
                for p in (0,3):
                    if last and p:break
                    add('Shoe',p,.92,45+p,66,(-1 if p==0 else 1)*(.78-.67*j/len(bars)))
                    add('Nylon',p,1.42,r if not p else b,52,.13)
                add('Viola',0,5.95,c+12,37+lift)
            elif j>=4:add('Cello',0,5.9,r,36+lift)
        elif tag=='draft':
            add('LH',0,5.5,r,40,-.24)
            if j%4!=3:
                add('LH',1.1,4,b,31,-.05)
                add('LH',2.08,3,c,34,.12)
            if j>1 and not last:add('Cello',.45,6.7,a,37+lift)
            if lift>=8:add('Viola',3,4.7,c+12,33+lift)
        elif tag=='bus':
            for p,k in enumerate([r,a,b,c,b,a,c,b]):
                if last and p>3:break
                add('Nylon',p,1.9,k+(12 if p in (3,6) else 0),50+lift,-.4)
            add('LH',0,5,r,44,-.16)
            if j>=2:add('Cello',0,7.94,r,41+lift)
            if j>=6 and not last:add('Viola',0,7.93,c+12,39+lift)
    return ev

def render(tag,size,bpm,title,bars):
    ev=arrange(tag,size,bpm,bars)
    base=here/title
    export(base,ev,bpm,size)
    unit=30/bpm
    lead=.18
    mix=np.zeros((round((len(bars)*size*unit+3)*S),2),'f4')
    bowed=[[],[]]
    rng=np.random.default_rng(2026)
    for part,p,d,k,v,pan in ev:
        start=lead+unit*p
        dur=d*unit
        if part in ('Cello','Viola'):
            bowed[int(part=='Viola')].append((start,start+dur,k,v))
            continue
        i=round(start*S)
        t=np.arange(round((dur+1.25)*S))/S
        if part in ('Piano','LH'):
            src=piano(k,max(0,min(4,(v-37)//10)))[:len(t)]
            y=src*(v/92)**1.65
            fall=.11
        else:
            x=2*np.pi*440*2**((k-69)/12)*t
            fall=.12
            if part=='Shoe':
                noise=np.convolve(rng.normal(size=len(t)),np.ones(17)/4,'same')
                y=.46*np.sin(x*1.03)*np.exp(-22*t)+noise*(.22*np.exp(-43*t)+.085*np.exp(-36*abs(t-.095)))
            else:
                partials,decay={'Chip':([(1,.83),(3,.18),(5,.07)],2.2),
                    'Wood':([(1,1),(4.01,.21),(7.96,.08)],6.2),
                    'Chime':([(1,.89),(2.002,.21),(2.71,.14)],3.65),
                    'Nylon':([(1,1),(2,.43),(3,.24),(4,.08)],3.3)}[part]
                y=sum(a*np.sin(x*n)*np.exp(-decay*t*n**.67) for n,a in partials)
                if part=='Chip':fall=.028
                if part=='Chime':fall=.38
            y=(y*(1-np.exp(-t*430))*.092*(v/62)**1.55)[:,None]
        y=y*np.exp(-np.maximum(t[:len(y)]-dur,0)/fall)[:,None]
        mix[i:i+len(y)]+=y*np.sqrt([1-pan,1+pan])
    mix=room(mix)
    for j,events in enumerate(bowed):
        if events:mix+=section(j,events,mix.shape)
    mix[-S:]*=np.linspace(1,0,S)[:,None]
    mix=.92*np.tanh(mix*.104/np.sqrt(np.mean(mix**2)))
    savewav(base.with_suffix('.wav'),mix)
    dest=base.with_suffix('.mp3')
    subprocess.run([ff,'-v','error','-y','-i',str(base.with_suffix('.wav')),'-metadata','title='+title,
        '-metadata','comment=Salamander Grand Piano by Alexander Holm (CC BY 3.0), sampled and processed. VSCO 2 CE (CC0)',
        '-af','loudnorm=I=-19:TP=-1.9:LRA=11','-ar','44100','-q:a','2',str(dest)],check=True)
    shutil.copyfile(dest,here.parents[1]/'冬日篇/音频'/(tag+'-ensemble.mp3'))
    print(tag,title,len(ev),round(len(mix)/S,1),flush=True)

if __name__=='__main__':
    for name,(size,bpm,title,bars) in scores().items():
        for key,title2 in ([('bells',title+'·车铃'),('foot',title+'·脚步')] if name=='walk' else [(name,title)]):
            if not sys.argv[1:] or key in sys.argv[1:]:render(key,size,bpm,title2,bars)
