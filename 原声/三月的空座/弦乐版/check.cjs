// Local, isolated Chromium print and playback checks.
const {spawn}=require('node:child_process'),fs=require('fs'),path=require('path'),os=require('os'),{pathToFileURL}=require('url'),assert=require('assert');
process.chdir(__dirname);
const folder=fs.mkdtempSync(path.resolve('../../../打包/work/keys/Chrome-'));
const browser=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-background-networking','--no-first-run','--disable-default-apps','--disable-extensions','--autoplay-policy=no-user-gesture-required','--user-data-dir='+folder,'--remote-debugging-pipe','about:blank'],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let n=0,buf='',sid,callbacks={};
const call=(method,params={},sessionId=sid)=>new Promise((resolve,reject)=>{callbacks[++n]=[resolve,reject];browser.stdio[3].write(JSON.stringify({method,params,id:n,sessionId})+'\0')});
browser.stdio[4].setEncoding('utf8').on('data',d=>{buf+=d;while(buf.includes('\0')){let k=buf.indexOf('\0'),msg=JSON.parse(buf.slice(0,k));buf=buf.slice(k+1);if(msg.id){callbacks[msg.id][msg.error?1:0](msg.error||msg.result);delete callbacks[msg.id]}}});
async function run(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value}
(async()=>{
 const {targetId}=await call('Target.createTarget',{url:'about:blank'});sid=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId;
 await call('Page.enable');
 const snap=async(name,w,h,mobile=false)=>{
  await call('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile});
  await wait(200)
  const result=await call('Page.captureScreenshot',{format:'png'})
  fs.writeFileSync('../../../打包/work/keys/strings/'+name+'.png',Buffer.from(result.data,'base64'))
 }
 await call('Page.navigate',{url:pathToFileURL(path.resolve('分轨试听.html')).href});
 await wait(450)
 for(let i=0;i<60;i++){if(await run("typeof ready!=='undefined' && ready"))break;await wait(200)}
 console.log(await run('parts.map(p=>[p.sampleRate,p.length,p.duration,p.numberOfChannels])'))
 assert(await run('ready&&parts.length===3 && parts.every(p=>p.duration>96&&p.length===parts[0].length)'))
 await run("all('#segments button')[2].click()");await wait(470);
 assert(await run('now()>44.4 && playing'))
 await run("all('[data-set]')[0].click()");await wait(310);
 assert(await run('playing && now()>44.8 && gain[2].gain.value<.001 && gain[0].gain.value===1'))
 await run("all('[data-set]')[1].click()");await wait(300)
 assert(await run('playing && gain[1].gain.value>.99'))
 await run('stop();update()')
 await snap('desktop',1050,850)
 await snap('mobile',390,846,true)
 assert(await run('document.documentElement.scrollWidth<=390'))
 await run("all('.channel button')[1].click();const vi=all('.channel input')[2];vi.value=65;vi.dispatchEvent(new Event('input'))")
 assert(await run('levels[1]===0 && levels[2]===.65'))
 const output=await run("(async()=>{const audio=await ctx.decodeAudioData(await wav().arrayBuffer());return [audio.length,audio.numberOfChannels,audio.sampleRate,Math.max(...audio.getChannelData(0).slice(45*44100,46*44100))]})()")
 console.log('export',output)
 assert(output[0]>4200000&&output[1]===2&&output[3]>.05)
 console.log('seek, seamless mute and presets, narrow view, WAV export decoding passed')
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{browser.kill()})
