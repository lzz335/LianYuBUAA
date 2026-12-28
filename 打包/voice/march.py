"""Master the original performance for the game. Keep the untouched recording in work/audio."""
from pathlib import Path
import subprocess, shutil
base=Path(__file__).resolve().parents[1]
ff=next((base/'work/codecs').rglob('ffmpeg*.exe'))
original=next((base/'work/audio/marchlyric').glob('*.wav'))
release=base.parent/'发行版/有声版-v1.2'
release.mkdir(exist_ok=True,parents=True)
stem=release/'三月的空座-钢琴独奏'
# In, out, release time, rest after the release, gain relative to raw piano
slices=[(0,7.74,1.55,1.65,3.7),(7.74,17.94,2.1,2.15,3.5),(17.94,26.72,1.22,1.05,3.1),(26.72,37.93,1.52,3.35,3.6),(37.93,54.65,2.2,2.65,2.15)]
chain=[]
for j,(start,end,fade,rest,gain) in enumerate(slices):
    chain.append(f'[0:a]atrim=start={start}:end={end},asetpts=PTS-STARTPTS,volume={gain}dB,afade=t=in:st=0:d=0.09:curve=hsin,afade=t=out:st={end-start-fade}:d={fade}:curve=hsin,apad=pad_dur={rest}[s{j}]')
chain.append(''.join(f'[s{j}]' for j in range(len(slices)))+f'concat=n={len(slices)}:v=0:a=1,highpass=f=30:p=2[m]')
def run(*args):
    subprocess.run([str(ff),'-v','error','-y',*map(str,args)],check=True)
run('-i',original,'-filter_complex',';'.join(chain),'-map','[m]','-c:a','pcm_s16le',stem.with_suffix('.wav'))
run('-i',stem.with_suffix('.wav'),'-ar','44100','-c:a','libmp3lame','-q:a','2','-metadata','title=三月的空座','-metadata','album=第五首之后，还来吗？',stem.with_suffix('.mp3'))
shutil.copyfile(stem.with_suffix('.mp3'),base.parent/'冬日篇/音频/dusk-piano.mp3')

