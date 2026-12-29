const fs=require('fs'),vm=require('vm'),assert=require('assert');
module.exports=function enhance(root,art,story,css,code){
 const snd={};
 for(const k of ['gentle','blush','shock','laugh','hurt','fair','lab','path','march','arc','jack','dorm','campus','june','keepsakes']){
  art[k]=k+'.png';
  fs.copyFileSync(root+'美术/追加/'+(k==='jack'?'knobs.png':art[k]),'work/voiced/'+art[k])
 }
 const script=vm.runInNewContext(story+';story');
 const songs=['winter','spark','dusk','arcade','buns','bells','foot','draft','bus'],expected=[...songs];
 const lines=require('./local-tts/dialogue.cjs');
 const voiceDir=root+'音频/千问/';
 const manifest=JSON.parse(fs.readFileSync(voiceDir+'manifest.json','utf8'));
 assert.deepStrictEqual(Object.keys(lines).sort(),Object.keys(manifest).sort());
 for(const [id,n] of Object.entries(script)){
  n.lines.forEach(([who,line],i)=>{
   if((who==='我'||who.startsWith('周粥'))&&!line.includes('.jpg')){ const k=id+'_'+i;expected.push(k);assert.equal(line,manifest[k].text,k);assert.equal(manifest[k].speaker,who==='我'?'Dylan':'Serena',k) }
  })
 }
 for(const key of expected){
  const isBgm=songs.includes(key);
  const mp3=fs.readFileSync(isBgm?root+'音频/'+key+'-ensemble.mp3':voiceDir+key+'.mp3');
  if(!isBgm)assert(manifest[key].duration>0,key);
  assert(mp3.length>1200,key);
  snd[key]='data:audio/mpeg;base64,'+mp3.toString('base64')
 }
 console.log('Local assets:',Object.keys(art).length,'art,',expected.length-songs.length,'lines,',songs.length,'themes');
 const performance=fs.readFileSync('voice/postcards.js','utf8')+'\n'+fs.readFileSync('voice/performance.js','utf8');
 const map=fs.readFileSync('voice/storymap.js','utf8');
 code=code.replace(/if\(theme\)\{track\.src=[\s\S]*?(?=const node=)/,'')
 .replace(/function stage\(\)\{[\s\S]*?(?=function stop\(\))/,'')
 .replace(/function schedule\(\)\{[^\n]+/,()=>performance)
 .replace('function home(){stop();','function home(){silence();stop();')
 .replace("stop();panels('end');","silence();stop();panels('end');")
 .replace("data.last=snapshot();persist();music();schedule()","data.last=snapshot();remember(data.last);persist();perform();schedule()")
 .replace(/home\(\);\s*$/,()=>map+"\nhome();")
 .replace("data.found[code]=snapshot();persist()", "data.found[code]=snapshot();rememberEnding(data.found[code]);persist()")
 .replace(/function toChoice\(index\)\{[^\n]+/,"function toChoice(index){rewindTo({path:path.slice(0,index+1),name:data.name})}")
 .replace("btn(bar,'冬日相册',album);","btn(bar,'故事线',storyMap);btn(bar,'冬日相册',album);")
 .replace("n.choices.forEach(([t,to],idx)=>btn($('ask'),format(t),()=>jump(to)));",`
   const visited=trails[trailKey(path)];
   n.choices.forEach(([t,to])=>{
     const option=btn($('ask'),format(t),()=>jump(to));
     if(visited&&visited.seen.includes(to)){option.classList.add('visited');option.title='此路线已选过'}
   });`)
 .replace("选择时可按数字键。","选择时可按数字键。按 T 或点「故事线」可回到之前的选择，✓ 表示这条路线已选过。")
 .replace("角色外貌、学校与恋爱经历均为虚构。')","角色外貌、学校与恋爱经历均为虚构。');make(c,'small','钢琴单音　Alexander Holm · Salamander Grand Piano（CC BY 3.0），经移调、力度、踏板与混响处理。github.com/Tonejs/audio/tree/master/salamander　creativecommons.org/licenses/by/3.0/ · 弦乐　Versilian Studios · VSCO 2 CE（CC0）。')")
 .replace("stop();pop=true;","stop();silence();music();pop=true;")
 .replace("on('bgm',()=>{data.music=!data.music;persist();music()});","on('bgm',soundPanel);")
 .replace("pact:'碰个杯吧'","pact:'碰个杯吧',lab:'深夜的实验室',path:'初雪的小路',fair:'冬季试玩会',march:'结束重复',arc:'连廊有回声',jack:'灰卫衣有六件',dorm:'六月的宿舍',campus:'九月的北航'")
 .replace("冬日篇　✧　五个星期四的恋爱练习","冬日篇　✧　有声版")
 .replace("冬日篇 · 单女主视觉小说","冬日篇 · 有声版 1.5.1　／　千问合成配音　周粥 · Serena　阿简 · Dylan")
 .replace("function toggle(){stop();clean=!clean;if(!clean){render();return}","function toggle(){stop();clean=!clean;if(!clean){for(const id of ['box','tools'])show(id,true);const credit=path.at(-1)==='winter'&&i===0;show('credit',credit);show('chapter',!credit);show('ask',i===node().lines.length);return}")
 .replace("if(clean){render();return}","if(clean){toggle();return}");
 assert(code.includes('persist();perform();schedule()')&&code.includes('function soundPanel()')&&code.includes('function storyMap()')&&code.includes('option.classList')&&code.includes('remember(data.last)')&&code.includes('rememberEnding(data.found[code])'));
 css=css.replace('<div id="box">','<aside id="attachment" hidden></aside><div id="box"><button id="repeat" hidden title="重播本句 (R)">▷　重听</button>')
 .replace('<div id="tools">','<div id="tools"><button id="timeline" title="故事线 (T)">◇ 故事线</button>')
 .replace('</style>',()=>fs.readFileSync('voice/audio.css','utf8')+fs.readFileSync('voice/storymap.css','utf8')+fs.readFileSync('voice/postcards.css','utf8')+'</style>')
 .replace('♫ 配乐','♫ 声音');
 return require('./sideb-ui.cjs')({css,code,snd})
}
