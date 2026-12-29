"""Fetch thirteen isolated CC0 string notes from VSCO-2-CE. No songs or phrases."""
from pathlib import Path
import urllib.request,urllib.parse,concurrent.futures,time,hashlib
here=Path(__file__).resolve().parent
cache=here.parents[2]/'打包/work/keys/strings'
cache.mkdir(exist_ok=True,parents=True)
rev='52ceb8232052f43e60090dbdccc6eff7d0252ac2'
bases=['https://raw.githubusercontent.com/sgossner/VSCO-2-CE/'+rev+'/','https://cdn.jsdelivr.net/gh/sgossner/VSCO-2-CE@'+rev+'/']
def fetch(line):
    meta,path=line.split('\t')
    assert path.startswith(('Strings/Cello Section/susvib/','Strings/Viola Section/susvib/')) and path.endswith('_v1_1.wav')
    dest=cache/Path(path).name
    def valid(b):
        return b[:4]==b'RIFF' and hashlib.sha1(b'blob %d\0'%len(b)+b).hexdigest()==meta.split()[-1]
    if dest.exists() and valid(dest.read_bytes()):return
    for attempt in range(5):
        try:
            with urllib.request.urlopen(bases[attempt%2]+urllib.parse.quote(path),timeout=30) as f:b=f.read()
            assert valid(b)
            dest.write_bytes(b)
            print(dest.name,len(b),flush=True)
            return
        except Exception as e: print(dest.name,type(e).__name__,getattr(e,'code',''),flush=True);time.sleep(attempt+1)
    raise RuntimeError(path)
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(4) as pool:list(pool.map(fetch,(here/'单音清单.txt').read_text('utf-8-sig').splitlines()))
