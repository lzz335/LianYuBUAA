// Store each crossroads under its full prefix. The same scene can be reached
// with different earlier answers, in particular keep / redo before fork.
const trails=data.trails=data.trails||{};
const returns=data.returns=Array.isArray(data.returns)?data.returns:[];
const trailKey=p=>p.join('/');
function readable(r){
 if(!r||!Array.isArray(r.path)||!['start','secret','hello'].includes(r.path[0]))return false;
 if(r.path[0]==='secret'&&!unlocked())return false;
 return r.path.every((id,k)=>{
   const n=story[id],prev=story[r.path[k-1]];
   return !!n&&(!k||prev.next===id||prev.choices.some(c=>c[1]===id))
 });
}
function checkpoints(r){
 const list=[];
 if(readable(r))r.path.forEach((id,k)=>{
   const n=story[id];
   if(n.choices.length&&(k<r.path.length-1||r.i===n.lines.length)){
     const prefix=r.path.slice(0,k+1);
     list.push({path:prefix,key:trailKey(prefix),answer:r.path[k+1],name:r.name})
   }
 });
 return list
}
function remember(r){
 for(const point of checkpoints(r)){
   const rec=trails[point.key]||(trails[point.key]={path:point.path,seen:[]});
   rec.name=r.name;const to=point.answer;
   if(to&&!rec.seen.includes(to))rec.seen.push(to);
 }
}
// Different endings can use the same ending number or converge at a shared scene.
const destinations=data.destinations=data.destinations||{};
function rememberEnding(r){
 if(!readable(r))return;
 const last=checkpoints(r).at(-1);
 if(last&&last.answer&&story[r.path.at(-1)].end)destinations[last.key+'/'+last.answer]=r;
}
for(const rec of Object.values(data.found))rememberEnding(rec);
// Import accessible v1.2 checkpoints without modifying manual saves.
for(const rec of [...Object.values(data.found),...data.slots,data.last])remember(rec);
function mapRecord(){
 return mode==='home'?data.last:{...snapshot(),finished:mode==='end'}
}
function rewindTo(point,before=false){
 const from=mapRecord();
 const target={path:point.path.slice(),i:story[point.path.at(-1)].lines.length-(before?1:0),name:point.name||data.name};
 if(!readable(target))return;
 if(readable(from)&&(trailKey(from.path)!==trailKey(target.path)||from.i!==target.i||from.name!==target.name)){
    returns.push(from);if(returns.length>12)returns.shift();
 }
 load(target);
}
function undoRewind(){
 const previous=returns.pop();if(!readable(previous))return;
 load(previous);
 if(previous.finished&&node().end)finish();
}
function storyMap(){
 if(pop)return;
 const ref=mapRecord(),here=checkpoints(ref);
 const seen=Object.values(trails).filter(readable);
 const content=dialog('故事线',()=>{$('paper').classList.remove('mapPaper')});
 $('paper').classList.add('mapPaper');
 const tabs=make(content,'div','');tabs.className='mapTabs';
 const current=btn(tabs,'当前路线',()=>draw(false)),all=btn(tabs,'走过的分支',()=>draw(true));
 const undo=btn(tabs,'↶ 回到回溯前',undoRewind);
 undo.id='undoRewind';undo.disabled=!readable(returns.at(-1));
 if(!returns.length)undo.title='从故事线回溯之后，可在这里恢复进度';
 const area=make(content,'div','');area.className='mapArea';
 const hint=make(content,'small','');hint.className='mapHint';
 const shots={hello:'jack',canteen:'diner',ear:'arc',mixdesk:'arc',pad:'fair',start:'song',fork:'diner',coach:'lab',proof:'reply',film:'snow',private:'lab',snow:'path',fifth:'fair',chair:'pact',springEnd:'march',secretPick:'lab'};
 function card(item,container,tree){
   const id=item.path.at(-1),n=story[id],rec=trails[item.key]||item;
   const selected=here.find(j=>j.key===item.key);
   const card=make(container,'div','');card.className='mapCard'+(selected?' onRoute':'');
   const focus=selected&&selected.key===here.at(-1).key;
   if(focus)card.classList.add('focusCard');
   const shot=make(card,'img','');shot.alt='';shot.src=art[shots[id]||'room'];
   const info=make(card,'div','');info.className='mapInfo';
   const lead=make(info,'small',(n.number==='00'?'周粥视角':n.number==='06'?'尾声':'第 '+Number(n.number)+' 首')+'　·　'+n.place);
   if(focus)make(lead,'b',selected.answer?'最近选择':'正在选择');
   make(info,'strong',n.title);
   const answer=n.choices.find(c=>c[1]===(selected&&selected.answer));
   if(!tree)make(info,'div',answer?'「'+answer[0]+'」':'还没有作答').className='mapAnswer';
   const ops=make(card,'div','');ops.className='mapOps';
   const dest=selected||item;
   const jumpBtn=btn(ops,'回到选择',()=>rewindTo(dest));
   jumpBtn.className='mapJump';
   btn(ops,'前一句',()=>rewindTo(dest,true)).className='mapBefore';
   if(tree){
     const options=make(container,'div','');options.className='mapEdges';
     for(const [text,to] of n.choices){
       const edge=make(options,'div','');edge.className='mapEdge';
       if(!rec.seen.includes(to)){make(edge,'small','未探索').className='mapUnknown';continue}
       const on=selected&&selected.answer===to;
       const label=make(edge,'div',(on?'●　':'◇　')+text);label.className=on?'mapTaken':'mapVisited';
       const more=children.get(item.key+'/'+to);
       if(more)cardBranch(more,edge);
       else {
         const dest=destinations[item.key+'/'+to];
         if(readable(dest)){
           const end=story[dest.path.at(-1)].end;
           if(end)make(edge,'small','结局 '+end[0]+'　·　'+end[1]).className='mapEnd';
         }
       }
     }
   }
 }
 const children=new Map(),roots=[];
 for(const rec of seen){
   const r={...rec,key:trailKey(rec.path)};
   const k=r.path.slice(0,-1).findLastIndex(id=>story[id].choices.length);
   if(k<0)roots.push(r);else children.set(trailKey(r.path.slice(0,k+2)),r);
 }
 function cardBranch(point,parent){card(point,parent,true)}
 function draw(tree){
   current.setAttribute('aria-pressed',!tree);all.setAttribute('aria-pressed',tree);
   area.replaceChildren();area.classList.toggle('tree',tree);
   const list=tree?roots:here;
   if(!list.length){
     const empty=make(area,'div','');empty.className='mapEmpty';
     make(empty,'strong','还没有抵达选择点');
     make(empty,'div',seen.length?'可以切换到「走过的分支」查看其他路线。':'遇到第一个选项后，这里会记下你的故事。');
   }else{
     for(const item of list)card(item,area,tree);
     const id=ref&&ref.path.at(-1);
     if(!tree&&id&&story[id]&&here.at(-1).answer){
       const end=ref.finished&&story[id].end;
       make(area,'div',end?'结局 '+end[0]+'　·　'+end[1]:'读到这里　·　'+story[id].title).className='mapNow';
     }
   }
   hint.textContent=tree?'只显示走过的分支和结局。实心圆代表当前选择。':'回到选择可重新作答。前一句可重听选择前的对白。手动存档不受影响。';
   area.scrollTop=tree?0:area.scrollHeight
 }
 draw(!here.length&&seen.length>0);
}
on('timeline',storyMap);
document.addEventListener('keydown',ev=>{
 if(!ev.repeat&&!pop&&!clean&&!ev.ctrlKey&&!ev.altKey&&!ev.metaKey&&ev.key.toLowerCase()==='t'){ev.preventDefault();storyMap()}
});
