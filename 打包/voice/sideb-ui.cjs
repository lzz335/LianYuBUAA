// Keep the original silent edition independent of the voiced story expansion.
module.exports=function sideB({css,code,snd}){
 const patch=(target,replacement)=>{
  if(!code.includes(target))throw Error('Outdated UI patch '+target);
  code=code.split(target).join(replacement)
 };
 patch('阿简','杰克·苏');
 patch("$('place').textContent=n.place","$('place').textContent=id==='hello'&&i>=story.hello.september?'北航 · 九月':n.place");
 patch("path[0]==='secret'?'周粥视角'", "id==='hello'?'包邮，九月到':path.includes('ear')?'耳机分你一半':path.includes('counter')?'第一个报名的人':path.includes('pad')?'临时加赛':path[0]==='secret'?'周粥视角'");
 patch('美术 · 录音　　','手柄 · 录音　　');
 patch('const trails=',`if(!data.v14){
   for(const r of [data,data.last,...data.slots,...Object.values(data.found),...Object.values(data.trails||{}),...Object.values(data.destinations||{}),...(data.returns||[])]){
     if(r&&r.name==='阿简')r.name='杰克·苏'
   }
   data.v14=true;persist()
 }
 if(!data.v151){
   for(const r of new Set([data.last,...data.slots,...Object.values(data.found),...Object.values(data.trails||{}),...Object.values(data.destinations||{}),...(data.returns||[])])){
     if(!r||!r.path||!Number.isInteger(r.i))continue;
     const id=r.path.at(-1);
     if(id==='hello')r.i=r.i<12?0:r.i<13?story.hello.september:r.i<20?story.hello.september+5+r.i-13:story.hello.meeting+r.i-20;
     if(id==='win'&&r.i>=9)r.i+=story.win.extra;
   }
   data.v151=true;persist()
 }
 const trails=`);
 patch("const pics=make(c,'div','');","photoAlbum(c);const pics=make(c,'div','');");
 patch("clean=!clean;if(!clean)","clean=!clean;$(\'view\').classList.toggle(\'fullCG\',clean);showPhoto(node().lines[i]&&node().lines[i][2]);if(!clean)");

 patch("forEach(([w,t])=>{const p=make(c,'p','')","forEach(([w,t],lineIndex)=>{if(id==='hello'&&lineIndex===n.september)make(c,'small','北航 · 九月');const p=make(c,'p','')");

 patch("function format(t){return t.",String.raw`function format(t){return t.replace(/\{\{tape:([^:]+?):(.+?)\}\}/g,(_,a,b)=>path.includes('bell')?a:b).replace('她把中间那颗点描了好几遍。',data.name.includes('·')?'她把中间那颗点描了好几遍。':'她把最后一笔描了好几遍。').`);
 patch("on('start',()=>load({path:['start']", "on('start',()=>load({path:['hello']");
 patch("function jump(id){path.push(id)","function jump(id){if(id==='start'&&path.at(-1)==='hello')path=[];path.push(id)");
 patch("i===0&&path.length===1","i===0&&path.length===1&&id!=='start'");
 patch("function prev(){stop();","function prev(){stop();if(!i&&path.length===1&&path[0]==='start')return load({path:['hello'],i:story.hello.lines.length-1});");
 patch("n.number==='00'?'SIDE B'","id==='hello'?'PROLOGUE':n.number==='00'?'SIDE B'");
 patch(" / 9"," / 13");
 patch("'第五首 · 约定']","'第五首 · 约定','报名 · 早餐','连廊 · 展台','连廊 · 早班车','手柄 · 对岸']");
 patch("const code='0'+(j+1)","const code=String(j+1).padStart(2,'0')");
 patch('周粥，24 岁，北辰航空大学计算机博一。她写代码、弹吉他，也是你在游戏社的搭档。五个星期四，够两个人练会怎么约会吗？',"杰克·苏，本科毕业于苏州大学，现在北航读机械方向的研究生。和周粥联机两年，九月才第一次见面。');make(c,'p','周粥，24 岁，北航计算机博一，是你的学姐，也是你在游戏社的搭档。五个星期四，够两个人练会怎么约会吗？");
 patch('角色外貌、学校与恋爱经历均为虚构。','角色与故事为虚构创作，与校方无关。');
 css=css.replaceAll(' / 9',' / 13').replaceAll('阿简','杰克·苏');
 return {css,code,snd}
}
