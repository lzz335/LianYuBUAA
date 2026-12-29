// Local, isolated Chromium print and playback checks.
const {spawn}=require('node:child_process'),fs=require('fs'),path=require('path'),os=require('os'),{pathToFileURL}=require('url'),assert=require('assert');
process.chdir(__dirname);
const folder=fs.mkdtempSync(path.resolve('../../打包/work/keys/Chrome-'));
const browser=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-background-networking','--no-first-run','--disable-default-apps','--disable-extensions','--autoplay-policy=no-user-gesture-required','--user-data-dir='+folder,'--remote-debugging-pipe','about:blank'],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let n=0,buf='',sid,callbacks={};
const call=(method,params={},sessionId=sid)=>new Promise((resolve,reject)=>{callbacks[++n]=[resolve,reject];browser.stdio[3].write(JSON.stringify({method,params,id:n,sessionId})+'\0')});
browser.stdio[4].setEncoding('utf8').on('data',d=>{buf+=d;while(buf.includes('\0')){let k=buf.indexOf('\0'),msg=JSON.parse(buf.slice(0,k));buf=buf.slice(k+1);if(msg.id){callbacks[msg.id][msg.error?1:0](msg.error||msg.result);delete callbacks[msg.id]}}});
async function run(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value}
(async()=>{
 const {targetId}=await call('Target.createTarget',{url:'about:blank'});sid=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId;
 await call('Page.enable');
 await call('Page.navigate',{url:pathToFileURL(path.resolve('跟谱试听.html')).href});
 await wait(950);
 await run('document.fonts.ready.then(()=>true)');
 const data=await run('[rows[0].length,rows[1].length,audio.duration]');
 console.log('bars, playback length',data);
 assert(data[0]===32&&data[1]===32&&data[2]>90);
 const pdf=await call('Page.printToPDF',{preferCSSPageSize:true,displayHeaderFooter:false,printBackground:true});
 fs.writeFileSync('三月的空座-简谱与双手谱.pdf',Buffer.from(pdf.data,'base64'));
 await run('rows[0][16].click()');await wait(480);
 console.log(await run('[audio.currentTime,audio.paused,now]'));
 assert(await run('now===16 && audio.currentTime>44 && !audio.paused'));
 await run("get('full').click();rows[1][26].dispatchEvent(new MouseEvent('click'))");await wait(470);
 assert(await run('now===26 && audio.currentTime>70 && !audio.paused && page===1'));
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await run("audio.pause();get('simple').click();window.scrollTo(0,0)");await wait(270);
 assert(await run('document.documentElement.scrollWidth<=390'));
 console.log('Playback, score switch, measure seeking and 390px numbered layout passed');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{browser.kill()})
