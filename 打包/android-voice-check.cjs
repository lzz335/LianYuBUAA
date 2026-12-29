const {spawn}=require('node:child_process'),fs=require('fs'),path=require('path'),os=require('os'),{pathToFileURL}=require('url'),assert=require('assert');
process.chdir(__dirname);
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'ZhouVN-'));
const browser=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--mute-audio','--disable-background-networking','--no-first-run','--disable-default-apps','--disable-extensions','--no-default-browser-check','--user-data-dir='+folder,'--remote-debugging-pipe','about:blank'],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let n=0,buf='',sid,callbacks={};
const call=(method,params={},sessionId=sid)=>new Promise((resolve,reject)=>{callbacks[++n]=[resolve,reject];browser.stdio[3].write(JSON.stringify({method,params,id:n,sessionId})+'\0')});
browser.stdio[4].setEncoding('utf8').on('data',d=>{buf+=d;while(buf.includes('\0')){let k=buf.indexOf('\0'),msg=JSON.parse(buf.slice(0,k));buf=buf.slice(k+1);if(msg.id){callbacks[msg.id][msg.error?1:0](msg.error||msg.result);delete callbacks[msg.id]}else if(msg.method==='Runtime.exceptionThrown')console.error(msg.params.exceptionDetails.exception.description)}});
async function run(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value}
const screen=async name=>{await wait(540);const x=await call('Page.captureScreenshot',{format:'jpeg',quality:92});fs.writeFileSync(path.join('work/check151',name+'.jpg'),Buffer.from(x.data,'base64'))};
const size=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
(async()=>{
 const {targetId}=await call('Target.createTarget',{url:'about:blank'});sid=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId;
 await call('Runtime.enable');await call('Page.enable');await size(844,390);
  await call("Emulation.setTouchEmulationEnabled",{enabled:true});
 await call("Emulation.setUserAgentOverride",{userAgent:"Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36"});
 const server=require("http").createServer((req,res)=>{
    const file=path.basename(req.url);
    if(!/^(index\.html|[a-z]+\.png)$/.test(file)){res.writeHead(404);res.end();return;}
    res.writeHead(200,{"Content-Type":file==="index.html"?"text/html; charset=utf-8":"image/png"});res.end(fs.readFileSync("work/check151/assets/"+file));
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));server.unref();
 await call("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/index.html"});
 await wait(1250);console.log(await run("[typeof story,document.title,$('view').naturalWidth]"));await screen('冬日篇-标题');
 const tap=async selector=>{
   const point=await run("(()=>{const b=document.querySelector('"+selector+"').getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()");
   await call("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[point]});await call("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await wait(120)
 };
 assert(await run("data.name==='杰克·苏'&&Object.keys(musicTitles).length===9"));
 await tap('#timeline');assert(await run("pop&&!!document.querySelector('.mapEmpty')"));await tap('#x');
 // Load an old save format. 'keep' and 'redo' lead to the same fork, but their histories differ.
 await run(`delete data.v151;delete data.v14;delete data.trails;delete data.returns;Object.assign(data,{name:'小简',found:{},gallery:{},slots:[{path:['start','redo','fork','film'],i:2,name:'阿简'},{path:['hello'],i:20},{path:['hello'],i:7},{path:['win'],i:10}],last:{path:['start','keep','fork','snow','dating','winter','spring','springEnd','once'],i:0,name:'小简'}});persist()`);
 await call("Page.reload");await wait(1200);
 assert(await run("data.slots[1].i===story.hello.meeting&&data.slots[2].i===0&&data.slots[3].i===10+story.win.extra"));
 await tap('#timeline');await screen('故事线-横屏');console.log(await run("[data.last,Object.keys(trails)]"));
 assert(await run("pop&&document.querySelectorAll('.mapCard').length===4&&trails['start/redo/fork'].seen.join()==='film'"));
 await tap('.mapTabs button:nth-child(2)');await screen('所有分支');
 assert(await run("document.querySelectorAll('.mapCard').length===5&&document.querySelector('.mapUnknown')&&!$('content').textContent.includes(story.secretPick.title)"));
 await tap('.mapTabs button:first-child');await size(390,844);await screen('故事线-竖屏');
 assert(await run("document.querySelector('.mapArea').scrollWidth<=document.querySelector('.mapArea').clientWidth+1"));
 await tap('.focusCard .mapBefore');
 assert(await run("!pop&&path.at(-1)==='springEnd'&&i===node().lines.length-1&&data.name==='小简'"));
 await tap('#line');await tap('#ask button:last-child');assert(await run("path.at(-1)==='forever'"));
 await call('Page.reload');await wait(1100);await tap('#timeline');await tap('#undoRewind');
 assert(await run("mode==='play'&&path.at(-1)==='once'&&i===0&&data.slots[0].name==='杰克·苏'&&returns.length===0"));
 await tap('#timeline');await run("document.querySelectorAll('.mapJump')[1].click()");
 assert(await run("path.join('/')==='start/keep/fork'&&!$('ask').hidden&&$('ask').querySelectorAll('.visited').length===1"));
 await tap('#ask button:nth-of-type(1)');assert(await run("path.at(-1)==='coach'&&path.includes('keep')&&!path.includes('snow')"));
 await run("document.dispatchEvent(new KeyboardEvent('keydown',{key:'t'}))");
 assert(await run('pop&&gameBack()&&!pop'));
 await run('home()');await size(844,390);
 console.log('Legacy save, route prefix, undo across reload, keyboard and spoiler checks passed');
 await run("data.name='杰克·苏'");await tap("#start");assert(await run("path[0]==='hello'&&active==='arcade'"));
 for(const key of ['broken','address','letter','typing','pair','meet','tea']){
   await run("load({path:['hello'],i:story.hello.lines.findIndex(x=>x[2]==='"+key+"')})");
   assert(await run("!$('attachment').hidden&&$('attachment').dataset.key==='"+key+"'&&$('attachment').getBoundingClientRect().bottom<$('box').getBoundingClientRect().top"));
   await screen(key);
   if(key==='address'){
     await tap('#attachment button');await screen('address-big');assert(await run("pop&&i===16"));await tap('#x');
     await run("toggle()");assert(await run("$('attachment').hidden"));await run("toggle()");assert(await run("!$('attachment').hidden"));
     await size(390,844);await screen('address-phone');await size(844,390);
   }
 }
 await run("load({path:['hello'],i:story.hello.meeting})");await screen('包邮九月到');assert(await run("voiceKey==='hello_'+i&&$('view').dataset.key==='jack'"));
 await run("while(path[0]==='hello')next();prev();if(path[0]!=='hello')throw Error('prologue');next()");await tap("#line");await wait(400);
 const state=await run("[mode,i,active,voiceKey,voice.currentTime,decks[active].currentTime]");
 console.log(state);assert(state[1]===1&&state[3]==="start_1"&&state[4]>0&&state[5]>0);
 await tap("#repeat");assert(await run("voice.currentTime<.48"));await tap("#line");
 await wait(260);assert(await run("voiceKey==='start_2' && talking==='jian'"));
 await tap("#bgm");await screen("声音面板");
 await tap(".mixer label:nth-child(2) button");await tap(".listenbar button:nth-child(3)");await wait(520);assert(await run("!volumes.zhou&&active==='dusk'&&decks.dusk.currentTime>0"));
 await tap("#x");await tap("#line");assert(await run("i===3&&!talking"));
 await tap("#bgm");await tap(".mixer label:nth-child(2) button");await tap("#x");
 await run("load({path:['start'],i:9});$('auto').click()");
 await wait(3600);assert(await run("i===9&&auto&&talking==='zhou'"));
 await wait(4400);assert(await run("i>9"));
 await run("stop();home()");
 const decoded=await run("(async()=>{const ctx=new AudioContext();let count=0;for(const [key,url] of Object.entries(theme)){const data=atob(url.split(',')[1]);const a=Uint8Array.from(data,c=>c.charCodeAt(0));const v=await ctx.decodeAudioData(a.buffer);if(v.duration<.18||!v.getChannelData(0).some(s=>Math.abs(s)>.002))throw Error(key);count++}await ctx.close();return count})()");
 console.log("Decoded non-silent clips",decoded);assert.equal(decoded,Object.keys(require("./voice/local-tts/dialogue.cjs")).length+9);
 for(const [id,j] of [['chair',3],['win',14],['ear',4],['start',15],['start',17],['secret',4],['fifth',2],['springEnd',0],['snow',1]]){
   await run("load({path:['"+id+"'],i:"+j+"})");await screen(id+j);
 }
 await run("volumes.zhou=0;volumes.jian=0;home()");
 await run("$('start').click();while(path[0]==='hello')next();for(let a=0;a<8;a++)next()");await screen('冬日篇-琴房');
 await run("$('save').click();$('content').querySelectorAll('button')[1].click();if(!pop||data.slots[0].i!==2)throw Error('old slot not protected');$('content').querySelectorAll('button')[1].click();next();$('read').click();$('content').querySelectorAll('button')[1].click()");assert.equal(await run('i'),8);
 await run("while(i<node().lines.length)next();");await screen('冬日篇-选择');
 await size(390,844);await screen('冬日篇-手机');await size(844,390);
 for(const [id,bgm,word] of [['bell','bells','车铃'],['steps','foot','球鞋']]){
   await run("load({path:['start','keep','fork','film','ear','"+id+"','mixdesk'],i:1})");await wait(630);
   assert(await run("active==='"+bgm+"'&&decks[active].currentTime>0&&$('line').textContent.includes('"+word+"')"));
 }
 const allRoutes=await run(`(()=>{
 const issues=[],endings=[],routes=[];
 function trace(id,p){let n=story[id];if(n.end)routes.push([p,n.end[0]]);if(n.next)trace(n.next,p);n.choices.forEach(([_,to],k)=>trace(to,[...p,k]))}
 trace('hello',[]);trace('secret',[]);
 for(let [route,end] of routes){
  if(end==='07'&&!unlocked())throw Error('locked');
  load({path:[end==='07'?'secret':'hello'],i:0});
  let count=0;
  while(mode==='play'&&count++<240){
   if($('line').textContent.includes('{{')||$('line').getBoundingClientRect().bottom>$('quick').getBoundingClientRect().top)issues.push(path.at(-1)+'/'+i);
   if(i===node().lines.length){const k=route.shift();$('ask').querySelectorAll('button')[k].click()}else next();
  }
  if(mode!=='end'||node().end[0]!==end)throw Error('end '+end);
  endings.push(end);
  const original=path.join('/'),before=Object.keys(data.found).length;
  $('endnav').querySelectorAll('button')[Array.from($('endnav').children).findIndex(b=>b.textContent==='故事线')].click();
  const lastChoice=document.querySelector('.focusCard .mapJump');
  if(!lastChoice)throw Error('missing checkpoint');
  lastChoice.click();
  if($('ask').hidden||mode!=='play')throw Error('bad rewind');
  storyMap();$('undoRewind').click();
  if(mode!=='end'||original!==path.join('/')||Object.keys(data.found).length!==before)throw Error('undo');
  $('endnav').firstChild.click();if($('ask').hidden||!returns.at(-1).finished)throw Error('previous');
 }
 return [endings.length,Object.keys(data.found),[...new Set(issues)],data.gallery,track.duration]
 })()`);
 console.log(allRoutes);assert(allRoutes[0]===50&&allRoutes[1].length===13&&allRoutes[2].length===0);
 await run("storyMap();document.querySelectorAll('.mapTabs button')[1].click()");
 assert(await run("document.querySelectorAll('.mapCard').length===Object.keys(trails).length && !document.querySelector('.mapUnknown') && document.querySelectorAll('.mapEnd').length===50"));
 await screen("完整分支");await tap('#x');
 await run("load({path:['start','redo','fork','coach','proof'],i:5})");await screen('冬日篇-私信');
 await run("album()");await screen('冬日篇-相册');
 await run("document.querySelector('.littleAlbum button').click()");
 assert(await run("!!document.querySelector('.inscription')"));
 await run("document.querySelector('.inscription button').click()");
 assert(await run("document.querySelectorAll('#content .grid:first-of-type button:enabled').length===13&&document.querySelectorAll('#content .grid img').length===14&&document.querySelectorAll('.littleAlbum button').length===12"));
 await run("document.querySelectorAll('#content .grid button')[11].click()");
 assert(await run("path.at(-1)==='onepair'&&active==='bus'&&i===0"));
 await run("close();home()");await size(390,844);await screen('冬日篇-竖屏');
 assert.equal(await run("$('full').hidden && $('resume').disabled===false"),true);
 assert.equal(await run("$('prefs').click();gameBack()&&!pop&&!gameBack()"),true);
 assert.equal(await run("$('start').click();gameBack()&&mode==='home'"),true);
 console.log('all done');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await call('Browser.close');});
