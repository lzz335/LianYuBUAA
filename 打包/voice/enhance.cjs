const fs=require('fs'),vm=require('vm'),assert=require('assert');
module.exports=function enhance(root,art,story,css,code){
 const snd={};
 for(const k of ['gentle','blush','shock','laugh','hurt','fair','lab','path','march']){
  art[k]=k+'.png';
  fs.copyFileSync(root+'美术/追加/'+art[k],'work/voiced/'+art[k])
 }
 const script=vm.runInNewContext(story+';story');
 const expected=['winter','spark','dusk'];
 for(const [id,n] of Object.entries(script)){
  n.lines.forEach(([who,line],i)=>{
   if((who==='我'||who.startsWith('周粥'))&&!line.includes('.jpg'))expected.push(id+'_'+i)
  })
 }
 for(const key of expected){
  const mp3=fs.readFileSync(root+'音频/'+(key==='dusk'?'dusk-piano':key)+'.mp3');
  assert(mp3.length>1200,key);
  snd[key]='data:audio/mpeg;base64,'+mp3.toString('base64')
 }
 console.log('Local assets:',Object.keys(art).length,'art,',expected.length-3,'lines, 3 themes');
 const performance=fs.readFileSync('voice/performance.js','utf8');
 code=code.replace(/if\(theme\)\{track\.src=[\s\S]*?(?=const node=)/,'')
 .replace(/function stage\(\)\{[\s\S]*?(?=function stop\(\))/,'')
 .replace(/function schedule\(\)\{[^\n]+/,()=>performance)
 .replace('function home(){stop();','function home(){silence();stop();')
 .replace("stop();panels('end');","silence();stop();panels('end');")
 .replace("data.last=snapshot();persist();music();schedule()","data.last=snapshot();persist();perform();schedule()")
 .replace("stop();pop=true;","stop();silence();music();pop=true;")
 .replace("on('bgm',()=>{data.music=!data.music;persist();music()});","on('bgm',soundPanel);")
 .replace("pact:'碰个杯吧'","pact:'碰个杯吧',lab:'深夜的实验室',path:'初雪的小路',fair:'冬季试玩会',march:'结束重复'")
 .replace("冬日篇　✧　五个星期四的恋爱练习","冬日篇　✧　有声版")
 .replace("冬日篇 · 单女主视觉小说","冬日篇 · 有声版 1.2　／　周粥与阿简由合成语音演绎")
 .replace("function toggle(){stop();clean=!clean;if(!clean){render();return}","function toggle(){stop();clean=!clean;if(!clean){for(const id of ['box','tools'])show(id,true);const credit=path.at(-1)==='winter'&&i===0;show('credit',credit);show('chapter',!credit);show('ask',i===node().lines.length);return}")
 .replace("if(clean){render();return}","if(clean){toggle();return}");
 assert(code.includes('persist();perform();schedule()')&&code.includes('function soundPanel()'));
 css=css.replace('<div id="box">','<div id="box"><button id="repeat" hidden title="重播本句 (R)">▷　重听</button>')
 .replace('</style>',()=>fs.readFileSync('voice/audio.css','utf8')+'</style>')
 .replace('♫ 配乐','♫ 声音');
 return {css,code,snd}
}

