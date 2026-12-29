"""Local chamber arrangement for the solo piano master. 6/8. 
Source recording of isolated bowed notes: Versilian Studios VSCO 2 CE (CC0).
The original stereo piano, right and left hand MIDI and tempo map remain intact.
"""
from pathlib import Path
from functools import lru_cache
from xml.etree import ElementTree as ET
import math,random,sys,subprocess,base64,json,wave
import numpy as np
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from score import STEM,WORK,pitch,mido,bars
from render import room,S,ff
from fetch import cache
OUT=HERE/'三月的空座-钢琴与弦乐'
parts=['Cello','Viola']
def read_parts():
    score=[[],[]]
    for line in (HERE/'弦乐谱.txt').read_text('utf-8-sig').splitlines():
        if not line.strip() or line.startswith('#'):continue
        number,*fields=line.split('|')
        assert int(number)==len(score[0])+1 and len(fields)==2
        for i,field in enumerate(fields):
            hand=[]
            for note in field.split():
                name,d,*strength=note.split(':')
                v=int(strength[0]) if name!='-' else 0
                hand.append((name,int(d),v))
            assert sum(n[1] for n in hand)==6
            score[i].append(hand)
    assert len(score[0])==len(bars)==32
    return score
def export_xml(score):
    tree=ET.parse(STEM.with_suffix('.musicxml'))
    root=tree.getroot()
    root.find('work/work-title').text='三月的空座 · 钢琴与弦乐'
    for i in (1,0):
        instrument=parts[i]
        pid=f'P{3-i}'
        iid=pid+'-I1'
        sp=ET.SubElement(root.find('part-list'),'score-part',id=pid)
        ET.SubElement(sp,'part-name').text=instrument
        ET.SubElement(sp,'part-abbreviation').text=['Vc.','Vla.'][i]
        ET.SubElement(ET.SubElement(sp,'score-instrument',id=iid),'instrument-name').text=instrument
        mp=ET.SubElement(sp,'midi-instrument',id=iid)
        ET.SubElement(mp,'midi-channel').text=str(3+i)
        ET.SubElement(mp,'midi-program').text=str(43-i)
        part=ET.SubElement(root,'part',id=pid)
        for j,hand in enumerate(score[i],1):
            m=ET.SubElement(part,'measure',number=str(j))
            if j==1:
                sign,line=[('F',4),('C',3)][i]
                m.append(ET.fromstring(f'<attributes><divisions>2</divisions><key><fifths>-1</fifths><mode>minor</mode></key><time><beats>6</beats><beat-type>8</beat-type></time><clef><sign>{sign}</sign><line>{line}</line></clef></attributes>'))
            dyn=({5:'pp',9:'p',13:'mp',17:'mf',21:'mp',23:'p',26:'pp'} if not i else {9:'pp',11:'p',13:'mp',17:'mf',20:'mp',23:'pp'}).get(j)
            for name,d,v in hand:
                if dyn and v:
                    m.append(ET.fromstring(f'<direction placement="below"><direction-type><dynamics><{dyn}/></dynamics></direction-type></direction>'))
                    dyn=None
                nn=ET.SubElement(m,'note')
                if name=='-':
                    rest=ET.SubElement(nn,'rest')
                    if d==6:rest.set('measure','yes')
                else:
                    step,a,octave,key=pitch(name)
                    nn.append(ET.fromstring(f'<pitch><step>{step}</step><alter>{a}</alter><octave>{octave}</octave></pitch>'))
                ET.SubElement(nn,'duration').text=str(d)
                if name!='-' or d!=6:
                    ET.SubElement(nn,'type').text={1:'eighth',2:'quarter',3:'quarter',6:'half'}[d]
                    if d in (3,6):ET.SubElement(nn,'dot')
                    if v and a!=(-1 if step=='B' else 0):ET.SubElement(nn,'accidental').text={-1:'flat',0:'natural',1:'sharp'}[a]
            if j==32:m.append(ET.fromstring('<barline location="right"><bar-style>light-heavy</bar-style></barline>'))
    ET.indent(tree)
    tree.write(OUT.with_suffix('.musicxml'),encoding='utf-8',xml_declaration=True)
def midi_parts(score):
    mid=mido.MidiFile(STEM.with_suffix('.mid'))
    tick=0;tempo=500000;seconds=0
    clock={}
    for ev in mid.tracks[0]:
        tick+=ev.time
        seconds+=mido.tick2second(ev.time,mid.ticks_per_beat,tempo)
        if ev.type=='set_tempo':tempo=ev.tempo
        clock[tick]=seconds
    start=480
    assert mid.ticks_per_beat==960 and max(clock)==start+32*2880
    times=[clock[start+2880*b] for b in range(33)]
    events=[]
    for i,hand in enumerate(score):
        track=mid.add_track(parts[i])
        def put(kind,**kw):track.append(mido.Message(kind,channel=i+2,**kw))
        put('program_change',program=42-i,time=0)
        put('control_change',control=10,value=[77,49][i],time=0)
        put('control_change',control=7,value=83,time=0)
        last=0;pos=start
        notes=[]
        for b in hand:
            for name,d,v in b:
                end=pos+480*d
                if v:
                    key=pitch(name)[3]
                    notes.append((clock[pos],clock[end],key,v))
                    put('control_change',control=11,value=58,time=pos-last)
                    put('note_on',note=key,velocity=v+9,time=0)
                    put('control_change',control=11,value=92,time=d*135)
                    put('control_change',control=11,value=102,time=d*110)
                    put('control_change',control=11,value=75,time=d*180)
                    put('note_off',note=key,velocity=0,time=d*55)
                    last=end
                pos=end
        track.append(mido.MetaMessage('end_of_track',time=pos-last))
        events.append(notes)
    mid.save(OUT.with_suffix('.mid'))
    orig=mido.MidiFile(STEM.with_suffix('.mid'))
    assert mido.MidiFile(OUT.with_suffix('.mid')).tracks[:3]==orig.tracks
    return times,events
def readwav(p):
    with wave.open(str(p),'rb') as f:
        assert f.getnchannels()==2 and f.getframerate()==S
        d=f.readframes(f.getnframes())
        if f.getsampwidth()==2:return np.frombuffer(d,'<i2').reshape(-1,2).astype('f4')/32768.
        assert f.getsampwidth()==3
        a=np.frombuffer(d,'u1').reshape(-1,3).astype('i4')
        return (((a[:,0]<<8)+(a[:,1]<<16)+(a[:,2]<<24)).astype('f4')/2**31).reshape(-1,2)
def savewav(p,x):
    assert np.abs(x).max()<1
    with wave.open(str(p),'wb') as f:
        f.setframerate(S);f.setnchannels(2);f.setsampwidth(2)
        f.writeframes(np.rint(x*32768).clip(-32768,32767).astype('<i2').tobytes())
roots=[['E1','G1','B1','D2','F2','A2','C3'],['G2','B2','D3','F3','A3','C4']]
@lru_cache(None)
def src(i,name):
    return readwav(cache/(('ViolaEns_' if i else '')+f'susvib_{name}_v1_1.wav'))
def smoothstep(t):
    u=np.clip(t,0,1)
    return u*u*(3-2*u)
def section(i,notes,shape):
    rng=random.Random(910+i)
    x=np.zeros(shape,'f4')
    for num,(a,b,k,v) in enumerate(notes):
        lead=num==0 or a-notes[num-1][1]>.08
        tail=num==len(notes)-1 or notes[num+1][0]-b>.08
        # Keep the sampled vibrato and bow grain. A section can breathe across a barline.
        before=.035 if lead else .105
        after=.21 if tail else .165
        length=b-a+after+before
        duration=round(length*S)
        t=np.arange(duration)/S
        # VSCO labels middle C as C3.
        name=min(roots[i],key=lambda n:abs(k-12-pitch(n)[3]))
        ratio=2**((k-pitch(name)[3]-12+rng.uniform(-.013,.013))/12)
        voice=src(i,name)
        offset=(.34 if not i else .87)+rng.uniform(0,.45) if lead else rng.uniform(1.22,2.38)
        offset=min(offset,len(voice)/S-length*ratio-.04)
        assert offset>=0
        line=offset*S+np.arange(duration)*ratio
        ix=line.astype('i4')
        y=voice[ix]+(voice[ix+1]-voice[ix])*(line-ix)[:,None]
        # High-pass rumble and soften the upper partials, preserve the actual stereo image.
        size=len(y)
        freq=np.fft.rfftfreq(size,1/S)
        filt=1/(1+(58/np.maximum(freq,1))**6)/np.sqrt(1+(freq/[3800,4700][i])**4)
        y=np.fft.irfft(np.fft.rfft(y,axis=0)*filt[:,None],n=size,axis=0)
        mid=y.mean(axis=1)
        y=y*.67+mid[:,None]*.33
        # Smooth large loudness variations without flattening the phrasing.
        edges=np.arange(0,len(y),max(1,int(.21*S)))
        rms=np.sqrt(np.add.reduceat(np.mean(y*y,axis=1),edges)/np.diff(np.r_[edges,len(y)])+1e-10)
        power=np.sqrt(np.mean(y*y))
        amp=np.interp(np.arange(len(y)),edges+.105*S,rms)
        y/=power*(.46+.54*np.clip(amp/power,.46,2.2))[:,None]
        target=(-32.2 if i==0 else -33.4)+.39*(v-45)
        if k<46:target+=.6
        if k>=67:target-=1.35
        atk=min(length*.43,.46 if lead else .248)
        rel=min(length*.43,.59 if tail else .295)
        env=np.sqrt(smoothstep(t/atk)*smoothstep((length-t)/rel))
        env*=.82+.30*np.sin(np.pi*(t/length)**1.26)
        pan=np.array([1.09,.88]) if i else np.array([.90,1.07])
        start=round(S*(a-before+rng.uniform(-.013,.018)))
        x[start:start+duration]+=y*pan*env[:,None]*10**(target/20)
    out=room(x)
    out[:round((notes[0][0]-.08)*S)]=0
    out[round((notes[-1][1]+3.1)*S):]=0
    return out
def encode(wav,mp3):
    subprocess.run([ff,'-v','error','-y','-i',str(wav),'-c:a','libmp3lame','-q:a','1','-metadata','title=三月的空座 · 钢琴与弦乐','-metadata','comment=Salamander Grand Piano, Alexander Holm (CC BY 3.0) https://github.com/Tonejs/audio/tree/master/salamander https://creativecommons.org/licenses/by/3.0/ ; Versilian Studios VSCO 2 CE (CC0). Local performance, dynamics, resampling and reverb.',str(mp3)],check=True)
def main():
    score=read_parts()
    export_xml(score)
    times,events=midi_parts(score)
    piano=readwav(STEM.with_suffix('.wav'))
    stems=[section(i,e,piano.shape) for i,e in enumerate(events)]
    for i,y in enumerate(stems):
        savewav(HERE/('大提琴分轨.wav','中提琴分轨.wav')[i],y)
        print(parts[i],len(events[i]),'start/end',round(events[i][0][0],2),round(events[i][-1][1],2))
    mix=piano+stems[0]+stems[1]
    mask=abs(mix)>.82
    print('softened samples',mask.sum())
    mix[mask]=np.sign(mix[mask])*(.82+.065*np.tanh((abs(mix[mask])-.82)/.065))
    print('peak',round(20*math.log10(abs(mix).max()),2))
    assert np.array_equal(mix[:12*S],piano[:12*S]) and np.array_equal(mix[81*S:],piano[81*S:])
    savewav(OUT.with_suffix('.wav'),mix)
    encode(OUT.with_suffix('.wav'),OUT.with_suffix('.mp3'))
    (cache/'times.json').write_text(json.dumps(times))
    for n in range(0,32,2):
        sl=slice(round(times[n]*S),round(times[n+2]*S))
        print(n+1,*[round(10*np.log10((x[sl]**2).mean()+1e-10),1) for x in (piano,*stems,mix)])
if __name__=='__main__':main()
