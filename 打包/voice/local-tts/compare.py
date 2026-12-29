from local_voice import *
import base64
def embed(path,mime='audio/wav'):
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode()
sources={'游戏 1.4':[embed(pack.parent/'冬日篇/音频'/('b_'+k+'.mp3'),'audio/mpeg') for k in selection]}
for title,folder in [('Kokoro','fixed'),('千问','qwen-samples')]:
    paths=[work/folder/(k+'.wav') for k in selection]
    if all(f.exists() for f in paths):sources[title]=[embed(f) for f in paths]
rows=[[roles[lines[k][0]],lines[k][1]] for k in selection]
art=embed(pack.parent/'冬日篇/美术/追加/jack.png','image/png')
doc="""<!doctype html><html lang=zh-CN><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>恋与 BUAA · 双人试音室</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f3ec;color:#1d3342;font:16px/1.6 "Microsoft YaHei",sans-serif}
main{max-width:900px;margin:auto;padding:22px 16px 70px}header{border-radius:22px;background:linear-gradient(0deg,#201414bb,transparent 62%),url(ART) center 28%/cover;min-height:clamp(205px,35vw,320px);display:flex;align-items:end;padding:24px;color:white}h1{font:600 clamp(24px,4vw,36px) SimSun,serif;margin:2px 0}
small{font-size:12px;letter-spacing:2px}nav{position:sticky;top:0;background:#f6f3ecf5;display:flex;gap:8px;align-items:center;padding:16px 0;flex-wrap:wrap}
button{border:1px solid #cecfc6;cursor:pointer;padding:9px 15px;border-radius:25px;background:#fffdf8;color:#224359;font:inherit;font-size:14px}
button:hover,button:focus-visible{outline:2px solid #d98555}button.on{background:#264c61;color:white}#play{background:#993f2f;color:white;margin-left:auto}
section{border-radius:16px;overflow:hidden;background:#fffdf8;margin-bottom:20px}
.line{display:grid;grid-template-columns:66px 1fr auto;gap:10px;padding:14px 16px;align-items:center;border-bottom:1px solid #eee9e1}
.line.active{background:#ffecd3}.name{color:#256080;font-weight:600;font-size:14px}.girl{color:#a13f33}h2{font-size:15px;margin:12px 0}p{font-size:14px;margin:0 0 18px;color:#52636c}
@media(max-width:550px){main{padding:10px 10px 55px}.line{padding:12px 8px;gap:6px;grid-template-columns:57px 1fr auto;font-size:14px}button{padding:8px 10px;font-size:13px}nav{gap:5px}.name{font-size:13px}}
</style><main><header><div><small>恋与 BUAA　／　冬日篇</small><h1>杰克·苏与周粥的试音室</h1></div></header>
<nav id=bar><button id=play>▶ 连播</button></nav><p>点一句试听。播放中切换版本，会用相同的台词从头对比。下半段含早班车结局剧透。</p>
<div id=cards></div><p id=status role=status></p></main>
<script>const audioData=DATA,lines=ROWS,names=Object.keys(audioData),el=id=>document.getElementById(id)
let take=names.at(-1),idx=0,chain=false,player=new Audio(),ticket=0,section;
function paint(){
 document.querySelectorAll('.model').forEach(b=>{b.classList.toggle('on',b.textContent===take);b.setAttribute('aria-pressed',b.textContent===take)})
 document.querySelectorAll('.line').forEach((b,i)=>b.classList.toggle('active',idx===i))
 el('play').textContent=player.paused?'▶ 连播':'■ 停止'
}
function stop(){ticket++;player.pause();paint()}
function listen(i,all=false){
 stop();idx=i;chain=all;let t=ticket;player=new Audio(audioData[take][i]);player.onended=()=>{if(t!==ticket)return;paint();if(chain&&i+1<lines.length)setTimeout(()=>{if(t===ticket)listen(i+1,true)},260)};
 player.play().then(()=>{if(t===ticket)paint()}).catch(()=>{if(t===ticket)el('status').textContent='播放失败，请在本地浏览器中打开。'});paint()
}
for(let n of names){let b=document.createElement('button');b.textContent=n;b.className='model';el('bar').insertBefore(b,el('play'));b.onclick=()=>{let replay=!player.paused;take=n;if(replay)listen(idx,chain);else{stop();paint()}}}
el('play').onclick=()=>player.paused?listen(0,true):stop()
lines.forEach(([who,words],i)=>{
 if(i===0||i===9){const h=document.createElement('h2');h.textContent=i?'02　早班车 · 清晨':'01　网友申请见面 · 九月';section=document.createElement('section');el('cards').append(h,section)}
 const row=document.createElement('div');row.className='line';const n=document.createElement('span'),txt=document.createElement('span'),btn=document.createElement('button');n.className='name'+(who==='周粥'?' girl':'');n.textContent=who;txt.textContent=words;btn.textContent='▶ 试听';btn.onclick=()=>listen(i);row.append(n,txt,btn);section.append(row)
});paint()</script></html>"""
(out/'双人试音室.html').write_text(doc.replace('ART',art).replace('DATA',json.dumps(sources)).replace('ROWS',json.dumps(rows)),encoding='utf8')
print(list(sources))
