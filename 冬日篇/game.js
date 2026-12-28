const $=id=>document.getElementById(id), on=(id,f)=>$(id).onclick=e=>{e.stopPropagation();f()},show=(id,v)=>$(id).hidden=!v;
const make=(parent,tag,text,fn)=>{const e=document.createElement(tag);e.textContent=text;if(fn)e.onclick=ev=>{ev.stopPropagation();fn()};parent.append(e);return e};
const btn=(p,t,f)=>make(p,'button',t,f);
const key='fifth-winter-03', data={name:'阿简',found:{},slots:[],gallery:{},music:true}, track=new Audio();
let path=[],i=0,mode='home',auto=false,clean=false,pop=false,autoTimer,toastTimer,fade,closeAction;
try{Object.assign(data,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
function notify(t){$('toast').textContent=t;show('toast',true);clearTimeout(toastTimer);toastTimer=setTimeout(()=>show('toast',false),2300)}
function persist(){try{localStorage.setItem(key,JSON.stringify(data))}catch{notify('浏览器未开放存储，记录只在本次有效')}}
if(theme){track.src=theme;track.loop=true;track.volume=0}else show('bgm',false);
function music(){
 if(!theme)return;
 $('bgm').textContent=data.music?'♫ 配乐开':'♫ 配乐关';
 const quiet=mode==='end'||['spring','springEnd','once','forever','last','sentReply','proofEnd','secretNo','privateEnd','honestEnd','businessEnd','friend'].includes(path.at(-1))||(path.at(-1)==='chair'&&i>3);
 const target=data.music&&!quiet?(path.at(-1)==='start'&&i>=22?.38:.21):0;
 if(target&&track.paused)track.play().catch(()=>{});
 clearInterval(fade);fade=setInterval(()=>{let d=target-track.volume;if(Math.abs(d)<.018){track.volume=target;if(!target)track.pause();clearInterval(fade)}else track.volume+=Math.sign(d)*.015},45)
}
const node=()=>story[path.at(-1)],unlocked=()=>['01','02','03','04','05','06'].every(k=>data.found[k]);
function format(t){return t.replace(/\{\{kept:([^:]+?):(.+?)\}\}/g,(_,a,b)=>path.includes('keep')?a:b).replaceAll('{{name}}',()=>data.name)}
const speaker=w=>w==='我'?data.name:w;
function imageTo(id,k){const el=$(id);if(el.dataset.key!==k){el.dataset.key=k;el.src=art[k];el.classList.remove('appear');void el.offsetWidth;el.classList.add('appear')}}
function paint(bg,pose,dim=false){
 imageTo('view',bg);$('view').classList.toggle('dark',dim);show('sprite',!!pose);if(pose)imageTo('sprite',pose)
}
function stage(){
 const id=path.at(-1);let bg='room',pose,dim=false;
 if(id==='start'){
  if(i<4)dim=true;
  else if(i>=22)bg='song';
  else if(i>5)pose='grin';
 }else if(['fork','coach','banquet','proof','sentReply','answer'].includes(id)){
  bg='diner';if(['proof','sentReply'].includes(id)||id==='answer'&&i<4)bg='reply';else if(id!=='banquet'&&i>0)pose='phone';
 }else if(['film','business','businessEnd','snow','tomorrow','dating','honest'].includes(id)){
  bg='snow';dim=id==='businessEnd'&&i>4
 }else if(id==='win'){bg=i>=9?'snow':'pact'}
 else if(id==='fifth'&&i<4||id==='noise'&&i<3||id==='redo')bg='song';
 else if(id==='chair'&&i>=5)bg='pact';
 else if(['secret','secretPick','private','sent','last','secretNo','secretEnd','winter'].includes(id))dim=true;
 else if(['privateEnd','honestEnd','proofEnd','spring','springEnd','once','forever','banquetEnd','friend','noise','chair'].includes(id)&&i<node().lines.length-1)pose='phone';
 else if(id==='keep')pose='grin';
 if(id==='winter'&&i<3){bg='snow';dim=false}
 if(id==='secret'&&i>0&&i<7)pose='phone';
 paint(bg,pose,dim);data.gallery[bg]=true;
}
function stop(){clearTimeout(autoTimer);auto=false;$('auto').classList.remove('on')}
function schedule(){clearTimeout(autoTimer);if(auto&&!pop&&!clean&&mode==='play')autoTimer=setTimeout(next,1550+$('line').textContent.length*100)}
function panels(m){mode=m;show('home',m==='home');show('scene',m==='play');show('finish',m==='end');show('tools',m!=='end');show('shade',m!=='home')}
function home(){stop();path=[];clean=false;panels('home');paint('snow');$('resume').disabled=!data.last&&!data.slots.some(Boolean);$('album').lastElementChild.textContent=Object.keys(data.found).length+' / 9';
 $('home').classList.toggle('won',!!data.found['09']);
 $('signature').textContent=data.found['09']?'周五 08:03　✧　早饭，一起？':'冬日篇　✧　五个星期四的恋爱练习';music()}
function snapshot(){return {path:[...path],i,name:data.name,stamp:new Date().toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}}
function load(record){close();stop();path=[...record.path];i=record.i;data.name=record.name||data.name;render()}
function jump(id){path.push(id);i=0;render()}
function render(){
 panels('play');clean=false;const n=node(), id=path.at(-1), choice=i===n.lines.length;
 const [who,t]=n.lines[Math.min(i,n.lines.length-1)];stage();
 $('num').textContent=(n.number==='00'?'SIDE B':n.number==='06'?'AFTER 05':'TRACK '+n.number)+'　/　'+n.title;
 $('place').textContent=n.place;$('name').textContent=speaker(who);$('name').classList.toggle('z',who.startsWith('周粥'));
 $('line').textContent=format(t);$('back').disabled=i===0&&path.length===1;
 $('track').replaceChildren();for(let j=1;j<=5;j++)make($('track'),'i','').className=j<=+n.number?'lit':'';
 make($('track'),'span',path[0]==='secret'?'周粥视角':path.includes('coach')?'恋爱军师':path.includes('film')?'镜头里的恋人':path.includes('snow')?'摘下便利贴':'共通篇');
 $('ask').replaceChildren();show('ask',choice);show('box',true);show('chapter',true);show('next',!choice);
 if(choice){
  stop();make($('ask'),'label',({start:'01　〽　录音尾声　＋ 00:02',springEnd:'重复日程　·　每周四 19:00',fifth:'●　录音中　00:02',proof:'周粥　·　正在输入…',secretPick:'以周粥的身份回答'})[id]||'接下来，你会怎么做？');
  n.choices.forEach(([t,to],idx)=>btn($('ask'),format(t),()=>jump(to)));
 }
 const credit=id==='winter'&&i===0;
 show('credit',credit);show('chapter',!credit);
 $('by').textContent='美术 · 录音　　'+data.name;
 data.last=snapshot();persist();music();schedule()
}
function next(){
 if(pop||mode!=='play')return;if(clean){render();return}
 const n=node();if(i===n.lines.length)return;
 if(i+1<n.lines.length||n.choices.length){i++;render()}else if(n.next)jump(n.next);else finish()
}
function prev(){stop();if(i>0)i--;else if(path.length>1){path.pop();i=node().lines.length-(node().choices.length?0:1)}render()}
function toChoice(index){load({path:path.slice(0,index+1),i:story[path[index]].lines.length})}
function finish(){
 stop();panels('end');const [code,title,detail]=node().end;data.found[code]=snapshot();persist();music();
 $('code').textContent=code==='09'?'TRUE END':code==='07'?'SECRET END':'END　'+code;$('ending').textContent=title;$('epilogue').textContent=detail;
 const bar=$('endnav');bar.replaceChildren();
 const k=path.findLastIndex(id=>story[id].choices.length>1);if(k>=0)btn(bar,'上个选择',()=>toChoice(k));
 if(path.includes('fork'))btn(bar,'第二周分线',()=>toChoice(path.indexOf('fork')));
 if(unlocked()&&code!=='07')btn(bar,'周粥的存档',()=>load({path:['secret'],i:0}));
 btn(bar,'冬日相册',album);btn(bar,'返回标题',home)
}
function dialog(t,fn){
 stop();pop=true;closeAction=fn;show('overlay',true);$('heading').textContent=t;$('content').replaceChildren();$('paper').scrollTop=0;return $('content')
}
function close(){if(!pop)return;pop=false;show('overlay',false);const cb=closeAction;closeAction=null;if(cb)cb()}
function slots(write){
 const c=dialog(write?'保存进度':'读取进度');const grid=make(c,'div','');grid.className='grid';
 for(let j=-1;j<5;j++){
  const rec=j<0?data.last:data.slots[j], label=j<0?'自动存档':'存档 0'+(j+1);
  const b=btn(grid,label,()=>{
   if(write){if(rec&&b.dataset.confirm!=='1'){b.dataset.confirm='1';b.firstChild.nodeValue='再次点击覆盖';return}data.slots[j]=snapshot();persist();close();notify('已保存至 '+label)}
   else load(rec)
  });
  b.disabled=write?j<0:!rec;
  make(b,'small',rec?story[rec.path.at(-1)].title+'　'+rec.name:'空白');make(b,'small',rec?rec.stamp+' · 第 '+(rec.i+1)+' 句':'—')
 }
 make(c,'small','进度保存在当前浏览器中。每次推进剧情都会更新自动存档。')
}
function album(){
 const c=dialog('冬日相册　·　'+Object.keys(data.found).length+' / 9');
 const grid=make(c,'div','');grid.className='grid';
 const hints=['军师 · 群聊','军师 · 私信','镜头 · 合拍','镜头 · 原档','初雪 · 抢答','初雪 · 日历','周粥的视角','第五首 · 搭档','第五首 · 约定'];
 hints.forEach((hint,j)=>{const code='0'+(j+1),r=data.found[code];const b=btn(grid,code+'　'+(r?story[r.path.at(-1)].end[1]:hint),()=>load({...r,i:0}));b.disabled=!r;make(b,'small',r?'回看结局　↗':'尚未抵达')});
 const b=btn(c,'读取周粥的存档',()=>load({path:['secret'],i:0}));b.disabled=!unlocked();
 make(c,'small','集齐 01 至 06 解锁周粥视角。恋爱结局可在第一轮抵达。');
 const pics=make(c,'div','');pics.className='grid';
 for(const [id,label] of Object.entries({room:'两张椅子',song:'多出的两秒',diner:'疯狂星期四',reply:'发过了',snow:'第一场雪',pact:'碰个杯吧'})){
  const ok=data.gallery[id];let b=btn(pics,ok?label:'未收录',()=>{const p=dialog(label);const v=make(p,'img','');v.src=art[id];v.style='max-height:62cqh;object-fit:contain;cursor:pointer';v.onclick=album;btn(p,'回到相册',album)});b.disabled=!ok;if(ok)make(b,'img','').src=art[id]
 }
}
function settings(){
 const c=dialog('游戏设置',()=>{if(mode==='home')home()});make(c,'p','搭档的称呼');const input=make(c,'input','');input.maxLength=6;input.value=data.name;input.setAttribute('aria-label','搭档的称呼');
 btn(c,'　保存　',()=>{data.name=input.value.trim()||'阿简';persist();close()});
 make(c,'p','点击画面或按空格推进，← 回退，H 隐藏对白，Esc 返回。选择时可按数字键。');
 make(c,'p','周粥，24 岁，北辰航空大学计算机博一。她写代码、弹吉他，也是你在游戏社的搭档。五个星期四，够两个人练会怎么约会吗？');
 make(c,'small','冬日篇 · 单女主视觉小说　／　角色外貌、学校与恋爱经历均为虚构。')
}
function toggle(){stop();clean=!clean;if(!clean){render();return}for(const id of ['box','chapter','tools','credit','ask'])show(id,false)}
on('start',()=>load({path:['start'],i:0}));on('resume',()=>slots(false));on('prefs',settings);on('album',album);on('book',album);on('back',prev);on('save',()=>slots(true));on('read',()=>slots(false));on('hide',toggle);on('title',home);on('x',close);
on('log',()=>{const c=dialog('对白回顾');path.forEach((id,k)=>{const n=story[id];make(c,'small',n.title+'　·　'+n.place);n.lines.slice(0,k===path.length-1?i+1:n.lines.length).forEach(([w,t])=>{const p=make(c,'p','');make(p,'b',speaker(w));make(p,'span',format(t))})});$('paper').scrollTop=$('paper').scrollHeight});
on('auto',()=>{if(auto)stop();else if(i<node().lines.length){auto=true;$('auto').classList.add('on');schedule()}});
on('bgm',()=>{data.music=!data.music;persist();music()});on('full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen()}catch{notify('请使用浏览器的全屏功能')}})
$('scene').onclick=next;$('overlay').onclick=e=>{if(e.target===$('overlay'))close()};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(pop)close();else if(mode==='play'&&clean)toggle();return}
 if(pop||mode!=='play'||e.ctrlKey||e.altKey||e.metaKey)return;
 if([' ','Enter','ArrowRight'].includes(e.key)){e.preventDefault();next()}
 if(e.key==='ArrowLeft')prev();if(e.key.toLowerCase()==='h')toggle();
 if(!clean&&i===node().lines.length&&/^[1-9]$/.test(e.key))$('ask').querySelectorAll('button')[Number(e.key)-1]?.click()
});
home();
