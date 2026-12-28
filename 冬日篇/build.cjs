const fs=require('fs'),vm=require('vm'),assert=require('assert');
process.chdir(__dirname);
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const raw=read('story.js'),story=vm.runInNewContext(raw+';story');
const seen=new Set(),ends={},paths=[];
function visit(id,visited){
 assert(!visited.includes(id));const n=story[id];assert(n&&n.lines.length,id);seen.add(id);
 const route=[...visited,id];assert.equal(+!!n.end + +!!n.next + +!!n.choices.length,1);
 if(n.end){ends[n.end[0]]=(ends[n.end[0]]||0)+1;paths.push(route)}
 if(n.next)visit(n.next,route);
 n.choices.forEach(([t,d])=>{assert(t);visit(d,route)})
}
visit('start',[]);visit('secret',[]);assert.equal(seen.size,Object.keys(story).length);assert.equal(Object.keys(ends).length,9);
console.log(seen.size,'scenes',paths.length,'paths',ends,'lines',Object.values(story).reduce((c,n)=>c+n.lines.length,0));
const uri=(name,mime)=>'data:'+mime+';base64,'+fs.readFileSync(name).toString('base64');
const images={};for(const name of fs.readdirSync('美术').filter(n=>n.endsWith('.png')))images[name.slice(0,-4)]=uri('美术/'+name,'image/png');
assert.equal(Object.keys(images).length,8);
const music=fs.existsSync('theme.mp3')?uri('theme.mp3','audio/mpeg'):fs.existsSync('theme.wav')?uri('theme.wav','audio/wav'):'';
const html=read('frame.html').replace('__ASSETS__',()=>JSON.stringify(images)).replace('__MUSIC__',()=>JSON.stringify(music)).replace('__STORY__',()=>raw).replace('__GAME__',()=>read('game.js'));
new vm.Script(html.split('<script>')[1].split('</script>')[0]);
fs.writeFileSync('../第五首之后，还来吗？-冬日篇.html',html);
console.log('Built',html.length,'music',music.length);

