"""Parse the editable score, engrave MusicXML and perform a two-track MIDI."""
from pathlib import Path
import re,sys,os,random,json
from xml.sax.saxutils import escape
ROOT=Path(__file__).resolve().parent
WORK=ROOT.parents[1]/'打包/work/keys'
sys.path.insert(0,str(WORK/'lib'))
import mido
STEM=ROOT/'三月的空座'
def pitch(name):
    step,acc,octave=re.fullmatch(r'([A-G])([b#]?)(\d)',name).groups()
    alter={'b':-1,'#':1,'':0}[acc]
    key=(int(octave)+1)*12+'C D EF G A B'.index(step)+alter
    return step,alter,octave,key
def part(s):
    notes=[]
    for a in s.split():
        name,_,d=a.partition(':')
        ns=[] if name=='-' else name.split('+')
        notes.append((ns,int(d or 1)))
    assert sum(d for _,d in notes)==6,s
    return notes
bars=[]
for line in (ROOT/'乐谱.txt').read_text('utf-8-sig').splitlines():
    if not line.strip() or line.startswith('#'):continue
    chord,bpm,dyn,r,l=map(str.strip,line.split('|'))
    bars.append((chord,int(bpm),int(dyn),part(r),part(l)))
N=len(bars)
dyns={1:'p',5:'mp',8:'p',9:'mp',13:'mf',17:'f',21:'mf',23:'p',25:'p',29:'pp',31:'ppp'}
words={1:'Parlando',8:'rit.',9:'Cantabile',16:'poco rit.',17:'Con anima',22:'dolente',24:'rit.',25:'Lontano',29:'perdendosi'}
def write_xml():
    out=['<?xml version="1.0" encoding="UTF-8"?>',
         '<score-partwise version="4.0"><work><work-title>三月的空座</work-title></work><part-list><score-part id="P1"><part-name>Piano</part-name><score-instrument id="I1"><instrument-name>Grand Piano</instrument-name></score-instrument><midi-instrument id="I1"><midi-channel>1</midi-channel><midi-program>1</midi-program></midi-instrument></score-part></part-list><part id="P1">']
    for i,(_,bpm,dyn,r,l) in enumerate(bars,1):
        out.append(f'<measure number="{i}">')
        if i>1 and i%4==1:
            out.append('<print new-system="yes"/>')
        if i==1:
            out.append('<attributes><divisions>2</divisions><key><fifths>-1</fifths><mode>minor</mode></key><time><beats>6</beats><beat-type>8</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>')
        if i in words:out.append(f'<direction placement="above"><direction-type><words font-style="italic">{words[i]}</words></direction-type><staff>1</staff></direction>')
        if i in dyns:out.append(f'<direction placement="below"><direction-type><dynamics><{dyns[i]}/></dynamics></direction-type><staff>1</staff></direction>')
        out.append(f'<sound tempo="{1.5*bpm}"/>')
        for staff,hand in enumerate((r,l),1):
            if staff==2:out.append('<backup><duration>6</duration></backup>')
            t=0
            for j,(ns,d) in enumerate(hand):
                for k,name in enumerate(ns or ['-']):
                    out.append('<note>')
                    if k:out.append('<chord/>')
                    if name=='-':out.append('<rest measure="yes"/>' if d==6 else '<rest/>')
                    else:
                        s,a,o,_=pitch(name)
                        out.append(f'<pitch><step>{s}</step><alter>{a}</alter><octave>{o}</octave></pitch>')
                    out.append(f'<duration>{d}</duration><voice>{staff}</voice>')
                    if ns or d!=6:out.append('<type>'+{1:'eighth',2:'quarter',3:'quarter',6:'half'}[d]+'</type>'+('<dot/>' if d in (3,6) else ''))
                    if ns and a!=(-1 if s=='B' else 0):
                        out.append('<accidental>'+{1:'sharp',0:'natural',-1:'flat'}[a]+'</accidental>')
                    out.append(f'<staff>{staff}</staff>')
                    if ns and d==1 and k==0:
                        a1=t%3!=0 and j and hand[j-1][0] and hand[j-1][1]==1
                        a2=t%3!=2 and j+1<len(hand) and hand[j+1][0] and hand[j+1][1]==1
                        if a1 or a2:out.append('<beam number="1">'+('continue' if a1 and a2 else 'end' if a1 else 'begin')+'</beam>')
                    if staff==1 and j==len(hand)-1 and i in (24,32):out.append('<notations><fermata type="upright"/></notations>')
                    out.append('</note>')
                t+=d
        if i==N:out.append('<barline location="right"><bar-style>light-heavy</bar-style></barline>')
        out.append('</measure>')
    STEM.with_suffix('.musicxml').write_text('\n'.join(out+['</part></score-partwise>']),'utf8')
def write_midi():
    rng=random.Random(323)
    mid=mido.MidiFile(type=1,ticks_per_beat=960)
    ev=[[],[],[]]
    def emit(track,t,msg):ev[track].append((round(t),msg))
    meta=mido.MetaMessage
    msg=mido.Message
    emit(0,0,meta('time_signature',numerator=6,denominator=8,clocks_per_click=36))
    emit(0,0,meta('key_signature',key='Dm'))
    for i,name in enumerate(('March | tempo','Right hand','Left hand')):
        emit(i,0,meta('track_name',name=name))
        if i:emit(i,0,msg('program_change',channel=i-1,program=0))
    clock=.48
    start=480
    emit(0,0,meta('set_tempo',tempo=960000))
    times=[]
    for i,(_,bpm,vel,r,l) in enumerate(bars,1):
        base=start+2880*(i-1)
        times.append(round(clock,4))
        emit(0,base,meta('marker',text='Bar '+str(i)))
        for j in range(6):
            swing=[1.045,.974,.968,1.014,.98,1.042][j]
            if i in (4,8,12,16,20,22,24,28,30,31,32):swing+=[0,0,.01,.055,.135,.22][j]
            if i==24 and j>=3:swing+=.53
            if i==1 and j==0:swing=.52
            us=round(40000000/bpm*swing)
            emit(0,base+480*j,meta('set_tempo',tempo=us))
            clock+=us/2000000
        for h,hand in enumerate((r,l)):
            def ped(t,val):emit(h+1,t,msg('control_change',channel=h,control=64,value=val))
            ped(base+74,94)
            if i in (6,10,14,18,22,23,29):
                ped(base+1420,0);ped(base+1520,84)
            ped(base+({8:1980,24:1580,28:1830,31:2650}.get(i,2860)),0)
            t=0
            for j,(ns,d) in enumerate(hand):
                early=0 if h else (14 if i in range(9,23) else 25)
                on=base+t*480+early+rng.randint(-10,10)
                off=on+int(d*480*(.86 if h else .958))-rng.randint(0,21)
                if i==32:off=base+2610
                for k,n in enumerate(ns):
                    v=vel+([1,-2,1,4,-1,-4] if not h else [0,-6,-7,-2,-6,-9])[t]+rng.randint(-2,2)
                    if h:v-=11
                    if k<len(ns)-1:v-=9
                    if i in (4,8,12,24,28,30) and t>=3:v-=4
                    v=max(17,v)
                    key=pitch(n)[3]
                    emit(h+1,on+24*k,msg('note_on',channel=h,note=key,velocity=v))
                    emit(h+1,off,msg('note_off',channel=h,note=key,velocity=0))
                t+=d
    for tr in ev:
        track=mido.MidiTrack();mid.tracks.append(track)
        last=0
        for t,m in sorted(tr,key=lambda pair:pair[0]):
            m.time=t-last;last=t;track.append(m)
        track.append(meta('end_of_track',time=start+2880*N-last))
    mid.save(STEM.with_suffix('.mid'))
    (WORK/'times.json').write_text(json.dumps(times+[clock]))
    print('bars',N,'duration',round(clock,1),'section starts',times[::8])
if __name__=='__main__':
    write_xml()
    write_midi()
