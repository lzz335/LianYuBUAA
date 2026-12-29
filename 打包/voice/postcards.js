// The save stores only the IDs of cards already seen. All text is set via textContent.
const keepsakes={
 broken:[0,'周粥发来的照片','琴房　·　六月'],
 address:[1,'北京航空航天大学','周粥　·　学院路校区','地址草稿'],
 letter:[2,'硕士研究生录取通知书','北京航空航天大学'],
 pair:[3,'一黑，一粉','苏州 → 北京　·　九月'],
 meet:[1,'旧活动楼门口','北航　·　学院路校区','见面地点'],
 tea:[4,'抵运费啦','第一次见面　·　九月'],
 fixed:[7,'她挑的那一颗','琴房　·　入冬'],
 notes:[5,'两张便利贴','第一个星期四'],
 take:[6,'多出的两秒','第一次合录'],
 bell:[6,'有人经过','连廊采样　·　车铃'],
 steps:[6,'两头跑','连廊采样　·　脚步'],
 back:[5,'纸背的铅笔印','第五个星期四']
};
// The caption belongs to the moment the card unlocks. No later revelations here.
const inscriptions={
 broken:'周粥说夹子是从谱子上拆的。\n现在架子稳了，谱子老掉。',
 address:'收件人　周粥\n北京市海淀区 · 北航学院路校区\n\n地址草稿 · 未发送',
 letter:'拍了两张。第一张手抖，连学校的名字都糊了。',
 pair:'隔壁实验室问我借多少。\n我比了个指甲盖那么大。',
 meet:'灰卫衣，黑包。\n她说有六个。我低头确认了一下，算上我，确实六个。',
 tea:'杯套我没扔。压平了，夹在那本快用完的草稿纸里。',
 fixed:'以前调谱架总得腾出两只手。现在她一只手就能拧紧了。',
 notes:'我那张纸比她的多写了四个字。\n我数了两遍。',
 take:'两个人，两声「对不起」。\n听第三遍才发现，笑也是一起笑的。',
 bell:'最后那一声，是师兄特意拐回来给我们按的。',
 steps:'一个人跑远，另一个人追上去。\n耳机戴反了，追人的就成了我。',
 back:'她说带了橡皮。\n这几个字，最后还是一个也没擦掉。'
};
const seenCards=data.cards=data.cards||{};
function printPhoto(host,key){
 const [pos,title,byline,tag]=keepsakes[key];
 const frame=make(host,'div','');frame.className='snapshot';frame.dataset.kind=key;
 const photo=make(frame,'div','');photo.className='photo';
 photo.style.backgroundImage='url("'+art[pos<4?'june':'keepsakes']+'")';
 photo.style.backgroundPosition=(pos%2?'99.6%':'0.4%')+' '+(pos%4<2?'0.4%':'99.6%');
 if(tag)make(photo,'span',tag).className='tag';
 if(key==='tea')make(photo,'b','运 费').className='sleeve';
 if(key==='notes'||key==='back'){
  const names=key==='notes'?['周粥','喜欢周粥的人']:['喜欢'+data.name+'的人',data.name];
  names.forEach((t,j)=>{const el=make(photo,'b',t);el.className='ink ink'+j;if(t.length>7)el.style.fontSize='.076em'})
 }
 if(['take','bell','steps'].includes(key)){
  const wave=make(photo,'div','');wave.className='wave';
  for(let h of [2,4,6,4,2,5,9,6,3,2,3,4,7,8,4,1,2,5,3,2,1,3,6,4,3,1])make(wave,'i','').style.height=h*10+'%'
 }
 make(frame,'strong',title);make(frame,'small',byline);
}
function openPhoto(key,fromAlbum){
 const pane=dialog(keepsakes[key][1]);
 const big=make(pane,'div','');big.className='enlarged';printPhoto(big,key);
 const note=make(big,'div','');note.className='inscription';
 make(note,'small',key==='address'?'收件信息':'相纸背面');
 make(note,'p',inscriptions[key]);
 if(fromAlbum)btn(note,'回到相册',album)
}
function photoAlbum(c){
 const list=Object.keys(keepsakes).filter(k=>seenCards[k]);
 if(!list.length)return;
 make(c,'h3','随身小相册　·　'+list.length+' / '+Object.keys(keepsakes).length);
 const tray=make(c,'div','');tray.className='littleAlbum';
 for(const k of list)printPhoto(btn(tray,'',()=>openPhoto(k,true)),k)
}
function showPhoto(key){
 const host=$('attachment');
 host.hidden=!key||clean;
 if(host.dataset.key===(key||''))return;
 host.dataset.key=key||'';host.replaceChildren();host.onclick=null;
 if(!key)return;
 if(key==='typing'){
  const label=make(host,'div','周粥正在输入');label.className='typing';
  for(let j=0;j<3;j++)make(label,'i','').style.animationDelay=(j*.14)+'s';
  return
 }
 seenCards[key]=true;
 const b=btn(host,'',()=>openPhoto(key,false));b.title='放大查看';printPhoto(b,key)
}
