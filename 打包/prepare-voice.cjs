const fs=require('fs'),vm=require('vm');
process.chdir(__dirname);
const root='../冬日篇/',read=name=>fs.readFileSync(root+name,'utf8').replace(/^\uFEFF/,'');
fs.mkdirSync('work/res/drawable-nodpi',{recursive:true});
fs.mkdirSync('work/voiced',{recursive:true});
fs.mkdirSync('work/classes',{recursive:true});
const art={};for(const n of ['diner','room','grin','phone','pact','reply','snow','song']){
 art[n]=n+'.png';fs.copyFileSync(root+'美术/'+art[n],'work/voiced/'+art[n]);
}
let css=read('frame.html');
let code=read('game.js')
.replace('进度保存在当前浏览器中。','进度保存在本设备中。')
.replace("v.style='max-height:62cqh;", "v.style='max-height:62vh;");
const glue=`
function gameBack(){
 if(pop){close();return true}
 if(clean){toggle();return true}
 if(mode!=='home'){home();return true}
 return false
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();persist()}});
if(/Android/i.test(navigator.userAgent)){
 show('full',false);
 const help=settings;
 settings=function(){help();$('content').querySelectorAll('p')[1].textContent='轻触画面继续，点选按钮决定剧情。系统返回键可关闭面板、回到标题或退出游戏。'};
 on('prefs',settings);
}else{
 document.addEventListener('keydown',e=>{if(e.key==='F11'){e.preventDefault();$('full').click()}});
 document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'⛶ 退出全屏':'⛶ 全屏'});
}
`;
const poly=`
if(!Array.prototype.at)Array.prototype.at=function(n){return this[n<0?this.length+n:n]};
if(!Array.prototype.findLastIndex)Array.prototype.findLastIndex=function(f){for(let j=this.length-1;j>=0;j--)if(f(this[j],j,this))return j;return -1};
if(!String.prototype.replaceAll)String.prototype.replaceAll=function(q,f){return this.split(q).join(typeof f==='function'?f():f)};
`;
const story=read('story.js').replace('n.choices??=[]','n.choices=n.choices||[]')+'\n'+read('sideb.js');
const adjusted=require('./voice/enhance.cjs')(root,art,story,css,code);css=adjusted.css;code=adjusted.code;const extra=`
button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
body{-webkit-user-select:none;-webkit-text-size-adjust:100%}
input{-webkit-user-select:text}
#home.won #signature{color:#fff}
@media (pointer:coarse) and (orientation:landscape){
 #quick{font-size:1.65cqw;bottom:.1cqw;gap:.2cqw}
 #quick button{padding:.7cqw 1cqw}
 #ask button{font-size:1.68cqw}
 #paper{font-size:1.7cqw}
 #content small{font-size:1.45cqw}
 #tools button{font-size:1.6cqw}
}
`;
css=css.replace('</style>',extra+'</style>');
const style=css.split('<style>')[1].split('</style>')[0];
const legacy=style.replace(/(\d*\.?\d+)cq([wh])/g,(_,num,d)=>'calc(var(--u'+d+') * '+num+')').replaceAll('dvh','vh');
css=css.replace('</style>','@supports not (width:1cqw){'+legacy+'}</style>');
const sizing=`
function fitGame(){const el=document.getElementById('stage');el.style.setProperty('--uw',el.clientWidth/100+'px');el.style.setProperty('--uh',el.clientHeight/100+'px')}
fitGame();window.addEventListener('resize',fitGame);
`;
let html=css.replace('<meta charset="utf-8">',`<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; media-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">`)
 .replace('__ASSETS__',()=>JSON.stringify(art)).replace('__MUSIC__',()=>JSON.stringify(adjusted.snd)).replace('__STORY__',()=>poly+sizing+story).replace('__GAME__',()=>code+glue);
new vm.Script(html.split('<script>')[1].split('</script>')[0]);
fs.writeFileSync('work/voiced/index.html',html);
