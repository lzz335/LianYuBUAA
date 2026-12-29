// Audio is packaged locally. A new sentence always takes priority over previous speech.
const musicTitles={winter:'星期四的琴房',spark:'大份薯条',dusk:'三月的空座',arcade:'存档点',buns:'西门七点，店休',bells:'连廊有回声 · 车铃',foot:'连廊有回声 · 脚步',draft:'未发送的第三行',bus:'早班车的右耳'};
const voice=new Audio(), decks={winter:track};
for(const key of Object.keys(musicTitles))if(key!=='winter')decks[key]=new Audio();
const volumes=data.mix=Object.assign({bg:data.music===false?0:38,zhou:95,jian:95},data.mix);
let active='',talking='',voiceKey='',touched=false,preview='',voiceSerial=0,voiceTimer;
for(const [key,deck] of Object.entries(decks)){
 deck.loop=true;deck.preload='none';deck.volume=0;deck.src=theme[key]
}
function score(){
 const id=path.at(-1);
 if(preview)return preview;
 if(id==='hello')return i<story.hello.september?'arcade':'winter';
 if(['counter','canteen','doggy','testuser','breakfast'].includes(id))return 'buns';
 if(['pad','bridge','backstep'].includes(id))return 'arcade';
 if(['bell','steps','mixdesk','publicmix'].includes(id))return path.includes('bell')?'bells':'foot';
 if(['win','onepair'].includes(id))return 'bus';
 if(['proof','private','sent','secretEnd','secretNo','proofEnd'].includes(id))return 'draft';
 if(mode==='end')return node().end[0]==='01'?'winter':'dusk';
 // Leave the question and the reply unscored, through the two calendar alerts.
 if(id==='spring'&&i>=3)return '';
 if(['last','once','forever','springEnd'].includes(id)||id==='chair'&&i>=7||id==='sentReply'&&i>=1)return '';
 if(['proofEnd','businessEnd','private','sent','privateEnd','honestEnd','spring','secretEnd','secretNo','friend'].includes(id)||id==='winter'&&i>=3||id==='banquetEnd'&&i>=2||id==='business'&&i>=5)return 'dusk';
 if(['fork','banquet','coach','honest','tomorrow','secret','secretPick'].includes(id)||id==='start'&&i<17||id==='answer'&&i>=4)return 'spark';
 return 'winter'
}
function music(){
 const key=score();
 if(key&&active!==key&&decks[key].paused)decks[key].currentTime=0;
 active=key;
 $('bgm').textContent=(volumes.bg||volumes.zhou||volumes.jian)?'♫ 声音':'♫ 静音';
 if(!touched||document.hidden)return;
 clearInterval(fade);
 if(key&&volumes.bg&&decks[key].paused)decks[key].play().catch(()=>{});
 const adjust=()=>{
  let steady=true;
  for(const [k,d] of Object.entries(decks)){
    const level=k==='dusk' ? (talking ? .41 : .76) : (talking ? .34 : .82);
    const target=k===key?volumes.bg/100*level:0;
    const delta=target-d.volume;
    const step=k==='dusk' ? (delta<0 ? .012 : .008) : (talking ? .055 : .022);
    if(Math.abs(delta)<=step){d.volume=target;if(!target&&!d.paused)d.pause()}
    else{d.volume+=Math.sign(delta)*step;steady=false}
  }
  if(steady)clearInterval(fade)
 };
 fade=setInterval(adjust,38);adjust()
}
function unlock(){if(!touched){touched=true;music()}}
document.addEventListener('pointerdown',unlock,true);
document.addEventListener('keydown',unlock,true);
function silence(){
 voiceSerial++;voice.pause();voice.onended=voice.onerror=null;talking='';clearTimeout(voiceTimer);
 $('repeat').classList.remove('speaking')
}
function speak(key){
 silence();
 const role=key&&node().lines[i]&&node().lines[i][0]==='我'?'jian':'zhou';
 if(!key||!theme[key]||!volumes[role]||document.hidden){music();return}
 talking=role;voice.volume=volumes[role]/100;
 const serial=voiceSerial;
 const done=()=>{if(serial!==voiceSerial)return;silence();music()};
 voice.onended=done;voice.onerror=done;
 voice.src=theme[key];$('repeat').classList.add('speaking');
 voiceTimer=setTimeout(done,25000);
 voice.play().catch(done);music()
}
function perform(){
 const key=mode==='play'?path.at(-1)+'_'+i:'';
 voiceKey=theme[key]?key:'';
 show('repeat',!!voiceKey);
 speak(voiceKey)
}
function repeatVoice(){
 if(!voiceKey)return;
 const role=node().lines[i][0]==='我'?'jian':'zhou';
 if(!volumes[role]){notify('角色已静音，可在「声音」中调节');return}
 speak(voiceKey);schedule()
}
on('repeat',repeatVoice);
function soundPanel(){
 silence();
 const c=dialog('声音设置',()=>{preview='';music()});
 const controls=make(c,'div','');controls.className='mixer';
 for(const [k,label] of Object.entries({bg:'背景音乐',zhou:'周粥',jian:'阿简'})){
  const row=make(controls,'label','');
  const mute=btn(row,label,()=>{let v=+range.value;range.value=v?0:(+range.dataset.prev||(k==='bg'?38:95));if(v)range.dataset.prev=v;update()});
  mute.title='点击切换静音';const range=make(row,'input','');range.type='range';range.min=0;range.max=100;range.value=volumes[k];range.setAttribute('aria-label',label);
  const value=make(row,'span','');
  function update(){volumes[k]=+range.value;value.textContent=volumes[k]?volumes[k]+'%':'静音';mute.classList.toggle('muted',!volumes[k]);music();persist()}
  range.oninput=update;update()
 }
 make(c,'small','点击角色名或背景音乐可单独静音。对白播放时，音乐会自动降低音量。');
 const bar=make(c,'div','');bar.className='listenbar';
 for(const [k,title] of Object.entries(musicTitles)){
  const listen=btn(bar,'♫　'+title,()=>{preview=k;decks[k].currentTime=0;volumes.bg=volumes.bg||38;const slider=controls.querySelector('input');slider.value=volumes.bg;slider.oninput();for(const b of bar.children)b.classList.toggle('selected',b===listen)});
  listen.classList.toggle('selected',score()===k)
 }
 make(c,'small','选择曲目试听，关闭后回到剧情配乐。按 R 或轻触「重听」可重播本句。')
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){clearInterval(fade);stop();silence();Object.values(decks).forEach(d=>d.pause())}
 else music()
});
document.addEventListener('keydown',e=>{if(!pop&&mode==='play'&&e.key.toLowerCase()==='r')repeatVoice()});
function stage(){
 const id=path.at(-1),n=node(),j=Math.min(i,n.lines.length-1);
 let bg='room',pose='',dim=false;
 const expression=(...steps)=>{for(const [at,p] of steps)if(j>=at)pose=p};
 switch(id){
 case 'hello':bg=j<n.september?'dorm':j<n.meeting?'campus':'jack';break;
 case 'counter':bg='lab';expression([1,'phone'],[4,'blush'],[6,'shock'],[8,'grin']);break;
 case 'canteen':bg='diner';expression([1,'laugh'],[3,''],[5,'gentle']);break;
 case 'doggy':bg='diner';expression([0,'blush'],[3,'shock'],[4,'laugh']);break;
 case 'testuser':bg='diner';expression([0,'phone'],[2,'shock'],[4,'blush']);break;
 case 'breakfast':bg='path';expression([1,'phone'],[2,'gentle'],[4,''],[8,'blush']);break;
 case 'ear':bg=j<3?'path':'arc';expression([0,'phone'],[1,'gentle'],[3,''],[7,'blush']);break;
 case 'bell':bg='arc';expression([2,'laugh'],[3,'']);break;
 case 'steps':bg='arc';expression([2,'grin'],[3,''],[5,'blush']);break;
 case 'mixdesk':bg=j<2?'arc':'room';expression([2,'gentle'],[4,'hurt'],[8,'phone'],[9,'gentle']);break;
 case 'publicmix':bg=j<2?'room':j<8?'fair':'arc';expression([1,'laugh'],[2,''],[7,'gentle'],[8,'']);break;
 case 'onepair':bg=j<2?'room':j<5?'arc':'path';expression([1,'laugh'],[2,''],[6,'blush'],[8,'gentle'],[10,'blush'],[11,'']);break;
 case 'pad':bg=j<2?'fair':'room';expression([1,'grin'],[2,''],[4,'gentle'],[5,'']);break;
 case 'bridge':bg=j<9?'room':'lab';expression([2,'gentle'],[3,''],[5,'blush'],[6,''],[8,'laugh'],[9,''],[10,'gentle']);break;
 case 'backstep':expression([0,'gentle'],[2,'hurt'],[4,'shock'],[5,''],[6,'blush']);break;
 case 'start':
   if(j<4)bg='lab';
   else if(j>=22)bg='song';
   else expression([7,'gentle'],[8,'grin'],[10,'gentle'],[11,'laugh'],[13,'grin'],[15,'shock'],[17,'blush'],[19,'gentle'],[21,'blush']);break;
 case 'keep':expression([0,'laugh'],[1,'gentle'],[3,'grin']);break;
 case 'redo':bg='song';break;
 case 'fork':bg='diner';expression([1,'phone'],[2,'gentle'],[4,'laugh'],[6,'gentle'],[8,'shock'],[9,'blush']);break;
 case 'coach':bg='lab';expression([1,'gentle'],[3,'laugh'],[4,'shock'],[6,'blush']);break;
 case 'banquet':bg='diner';expression([4,'gentle'],[6,'']);break;
 case 'banquetEnd':bg='fair';expression([1,'gentle'],[2,'hurt'],[6,'']);break;
 case 'proof':case 'sentReply':bg='reply';break;
 case 'answer':bg=j<3?'reply':'diner';expression([3,'shock'],[5,'blush'],[8,'gentle'],[10,'laugh']);break;
 case 'proofEnd':case 'privateEnd':case 'honestEnd':case 'friend':
   expression([0,'gentle'],[id==='honestEnd'?1:2,'hurt'],[n.lines.length-1,'']);break;
 case 'business':case 'film':case 'snow':case 'tomorrow':case 'dating':case 'honest':case 'businessEnd':
   bg='path';expression([0,'phone']);
   if((id==='film'&&j>=1&&j<5)||(id==='snow'&&j>=2&&j<=4)||(id==='business'&&j<5)||(id==='dating'&&j>=2&&j<5)||(id==='honest'&&j<3)){bg='snow';pose=''}
   if(id==='businessEnd'&&j>4||id==='dating'&&j>=5||id==='tomorrow'&&j>=5)pose='';
   if(id==='businessEnd'&&j>5)dim=true;break;
 case 'winter':bg=j<3?'snow':'lab';break;
 case 'spring':expression([2,'gentle'],[4,'hurt']);break;
 case 'springEnd':case 'once':case 'forever':case 'last':bg='march';dim=id==='last';break;
 case 'secret':bg='lab';expression([2,'gentle'],[4,'laugh'],[5,''],[8,'gentle'],[9,'shock'],[10,'blush']);break;
 case 'secretPick':case 'secretEnd':case 'secretNo':case 'private':case 'sent':bg='lab';break;
 case 'noise':if(j<3)bg='song';else expression([3,'shock'],[4,'gentle'],[5,'blush'],[7,'laugh'],[8,'gentle']);break;
 case 'fifth':bg=j<4?'fair':'room';expression([2,'gentle'],[3,''],[5,'gentle']);break;
 case 'chair':expression([1,'gentle'],[2,'blush'],[3,''],[4,'blush']);if(j>=5){bg='pact';pose=''}break;
 case 'win':{
   const k=j-n.extra;
   bg=j<5?'pact':j<9?'lab':k<9?'room':k===9?'jack':k<13?'path':'snow';
   if(k>=10&&k<13)pose='phone';break
 }
 }
 $('view').classList.remove('fullCG');showPhoto(n.lines[i]&&n.lines[i][2]);paint(bg,pose,dim);data.gallery[bg]=true;
}
function schedule(){
 clearTimeout(autoTimer);
 if(!auto||pop||clean||mode!=='play')return;
 const advance=()=>{if(!auto||pop||clean||mode!=='play')return;
  if(talking){autoTimer=setTimeout(advance,160);return}
  autoTimer=setTimeout(next,380)
 };
 autoTimer=setTimeout(advance,voiceKey?1080+$('line').textContent.length*68:1300+$('line').textContent.length*98)
}
