const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.resolve(__dirname,'../../../冬日篇');
const story=vm.runInNewContext(['story','sideb'].map(x=>fs.readFileSync(path.join(root,x+'.js'),'utf8')).join('\n')+';story');
const rows={};
for(const [id,n] of Object.entries(story)){
 n.lines.forEach(([who,text],i)=>{
  if((who==='我'||who.startsWith('周粥'))&&!text.includes('.jpg')){
   const speaker=who==='我'?'Dylan':'Serena';
   const spoken=text.replace(/^？+/,'').replace(/？+/g,'？').replace(/^哈哈哈+。$/,'哈哈哈哈！').replace(/^\{\{name\}\}，/,'').replace(/^……/,'').replace(/……$/,'。').replace(/……/g,'，').replace(/[“”「」]/g,'');
   if(/[{}]/.test(spoken))throw Error(id+i);
   rows[id+'_'+i]={speaker,text,spoken}
  }
 })
}
if(require.main===module)process.stdout.write(JSON.stringify(rows));
module.exports=rows;
