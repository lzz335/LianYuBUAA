"""Fetch single piano keystrokes, no repertoire or backing tracks.
Alexander Holm, Salamander Grand Piano. CC BY 3.0 https://creativecommons.org/licenses/by/3.0/
https://github.com/Tonejs/audio/tree/master/salamander
"""
import urllib.request, time, concurrent.futures
from pathlib import Path
src = Path(__file__).resolve().parents[2]/'打包/work/keys/samples'
src.mkdir(exist_ok=True,parents=True)
def download(n):
    name=['C','Ds','Fs','A'][n%12//3]+str(n//12-1)+'.mp3'
    p=src/name
    if p.exists() and p.stat().st_size>5000:return
    for i in range(5):
        try:
            root=['https://tonejs.github.io/audio/salamander/','https://raw.githubusercontent.com/Tonejs/audio/master/salamander/'][i%2]
            with urllib.request.urlopen(root+name,timeout=25) as f: data=f.read()
            assert len(data)>5000 and (data[:3]==b'ID3' or data[0]==255)
            p.write_bytes(data)
            print(name,len(data),flush=True)
            return
        except Exception as e:
            print(name,type(e).__name__,flush=True)
            time.sleep(1+i)
    raise RuntimeError(name)
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(4) as pool:list(pool.map(download,range(33,85,3)))
