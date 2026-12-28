from pathlib import Path
import subprocess,json
base=Path(__file__).resolve().parents[1]
ff=next((base/'work/codecs').rglob('ffmpeg*.exe'))
src=base.parent/'冬日篇/音频'
out=base.parent/'发行版/有声版'
cues=json.loads((base/'voice/cuts.json').read_text('utf-8'))
args=[str(ff),'-v','error','-y','-i',str(src/'spark.mp3')]
names=['start_7','start_8','start_9','start_10','start_11']
flt=[]; pos=630
for k,name in enumerate(names,1):
    args+=['-i',str(src/(name+'.mp3'))]
    flt.append(f'[{k}:a]aresample=44100,aformat=channel_layouts=stereo,adelay={pos}|{pos},volume=0.95[v{k}]')
    pos+=int(cues[name]['duration']*1000)+230
dur=pos/1000+1
flt.append(f'[0:a]atrim=end={dur},afade=t=out:st={dur-1.1}:d=1,volume=0.135[bg]')
flt.append('[bg]'+''.join(f'[v{k}]' for k in range(1,6))+'amix=inputs=6:normalize=0:duration=longest,alimiter=limit=0.92[mix]')
stem=out/'琴房初遇-配音试听'
subprocess.run(args+['-filter_complex',';'.join(flt),'-map','[mix]','-c:a','pcm_s16le',str(stem.with_suffix('.wav'))],check=True)
subprocess.run([str(ff),'-v','error','-y','-i',str(stem.with_suffix('.wav')),'-c:a','libmp3lame','-q:a','2',str(stem.with_suffix('.mp3'))],check=True)
print(dur)

