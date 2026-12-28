const {spawn}=require('node:child_process'),fs=require('fs'),path=require('path'),os=require('os'),{pathToFileURL}=require('url'),assert=require('assert');
process.chdir(__dirname);
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'ZhouVN-'));
const browser=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-background-networking','--no-first-run','--disable-default-apps','--disable-extensions','--no-default-browser-check','--user-data-dir='+folder,'--remote-debugging-pipe','about:blank'],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let n=0,buf='',sid,callbacks={};
const call=(method,params={},sessionId=sid)=>new Promise((resolve,reject)=>{callbacks[++n]=[resolve,reject];browser.stdio[3].write(JSON.stringify({method,params,id:n,sessionId})+'\0')});
browser.stdio[4].setEncoding('utf8').on('data',d=>{buf+=d;while(buf.includes('\0')){let k=buf.indexOf('\0'),msg=JSON.parse(buf.slice(0,k));buf=buf.slice(k+1);if(msg.id){callbacks[msg.id][msg.error?1:0](msg.error||msg.result);delete callbacks[msg.id]}else if(msg.method==='Runtime.exceptionThrown')console.error(msg.params.exceptionDetails.exception.description)}});
async function run(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value}
const screen=async name=>{await wait(540);const x=await call('Page.captureScreenshot',{format:'jpeg',quality:92});fs.writeFileSync(path.join('work/check',name+'.jpg'),Buffer.from(x.data,'base64'))};
const size=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
(async()=>{
 const {targetId}=await call('Target.createTarget',{url:'about:blank'});sid=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId;
 await call('Runtime.enable');await call('Page.enable');await size(844,390);
  await call("Emulation.setTouchEmulationEnabled",{enabled:true});
 await call("Emulation.setUserAgentOverride",{userAgent:"Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36"});
 const server=require("http").createServer((req,res)=>{
    const file=path.basename(req.url);
    if(!/^(index\.html|[a-z]+\.png)$/.test(file)){res.writeHead(404);res.end();return;}
    res.writeHead(200,{"Content-Type":file==="index.html"?"text/html; charset=utf-8":"image/png"});res.end(fs.readFileSync("work/check/assets/"+file));
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));server.unref();
 await call("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/index.html"});
 await wait(1250);console.log(await run("[typeof story,document.title,$('view').naturalWidth]"));await screen('冬日篇-标题');
 await run("$('start').click();for(let a=0;a<8;a++)next()");await screen('冬日篇-琴房');
 await run("$('save').click();$('content').querySelectorAll('button')[1].click();next();$('read').click();$('content').querySelectorAll('button')[1].click()");assert.equal(await run('i'),8);
 await run("while(i<node().lines.length)next();");await screen('冬日篇-选择');
 await size(390,844);await screen('冬日篇-手机');await size(844,390);
 console.log(await run(`(()=>{
 const issues=[],endings=[],routes=[];
 function trace(id,p){let n=story[id];if(n.end)routes.push([p,n.end[0]]);if(n.next)trace(n.next,p);n.choices.forEach(([_,to],k)=>trace(to,[...p,k]))}
 trace('start',[]);trace('secret',[]);
 for(let [route,end] of routes){
  if(end==='07'&&!unlocked())throw Error('locked');
  load({path:[end==='07'?'secret':'start'],i:0});
  let count=0;
  while(mode==='play'&&count++<160){
   if($('line').textContent.includes('{{')||$('line').getBoundingClientRect().bottom>$('quick').getBoundingClientRect().top)issues.push(path.at(-1)+'/'+i);
   if(i===node().lines.length){const k=route.shift();$('ask').querySelectorAll('button')[k].click()}else next();
  }
  if(mode!=='end'||node().end[0]!==end)throw Error('end '+end);
  endings.push(end);$('endnav').firstChild.click();if($('ask').hidden)throw Error('previous');
 }
 return [endings.length,Object.keys(data.found),[...new Set(issues)],data.gallery,track.duration]
 })()`));
 await run("load({path:['start','redo','fork','coach','proof'],i:5})");await screen('冬日篇-私信');
 await run("album()");await screen('冬日篇-相册');
 await run("close();home()");await size(390,844);await screen('冬日篇-竖屏');
 assert.equal(await run("$('full').hidden && $('resume').disabled===false"),true);
 assert.equal(await run("$('prefs').click();gameBack()&&!pop&&!gameBack()"),true);
 assert.equal(await run("$('start').click();gameBack()&&mode==='home'"),true);
 console.log('all done');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await call('Browser.close');});

