"""Embed lossless tracks and amplitude data into an offline audition page."""
from arrange import *
files=[STEM.with_suffix('.wav'),HERE/'大提琴分轨.wav',HERE/'中提琴分轨.wav']
samples=[];peaks=[]
for i,p in enumerate(files):
    tmp=cache/(str(i)+'.flac')
    subprocess.run([ff,'-v','error','-y','-i',str(p),'-map_metadata','-1','-compression_level','6',str(tmp)],check=True)
    samples.append(base64.b64encode(tmp.read_bytes()).decode('ascii'))
    a=readwav(p)
    assert abs(len(a)/S-json.loads((cache/'times.json').read_text())[-1]-2)<.01
    data=np.array([np.sqrt(np.mean(z*z)) for z in np.array_split(a,468)])
    peaks.append(np.rint(100*(data/.213).clip(0,1)**.62).astype(int).tolist())
txt=(HERE/'mix.html.in').read_text('utf-8-sig').replace('%%PEAKS%%',json.dumps(peaks)).replace('%%TIMES%%',(cache/'times.json').read_text()).replace('%%DATA%%',json.dumps(samples))
(HERE/'分轨试听.html').write_text(txt,'utf8')
