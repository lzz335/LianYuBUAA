import os,re,base64,json
from score import *
os.chdir(WORK)
import verovio
verovio.setDefaultResourcePath('lib/verovio/data')
tk=verovio.toolkit()
tk.setOptions({'pageWidth':2060,'pageHeight':3200,'scale':40,'breaks':'encoded','adjustPageHeight':True,'header':'none','footer':'none','pageMarginTop':10,'pageMarginBottom':10,'pageMarginLeft':10,'pageMarginRight':10,'font':'Bravura','spacingStaff':8,'spacingSystem':4,'spacingLinear':.5,'spacingNonLinear':.55,'svgViewBox':True,'svgHtml5':True,'justifyVertically':False})
s=STEM.with_suffix('.musicxml').read_text('utf8').replace('new-system','new-page')
assert tk.loadData(s)
print('pages',tk.getPageCount())
svgs=[]
for i in range(tk.getPageCount()):
    svg=tk.renderToSVG(i+1)
    print(i+1,svg[:140],svg.count('class="measure"'))
    (WORK/f'{i}.svg').write_text(svg,'utf8')
    svgs.append(svg)

assert len(svgs)==8
titles=['楼下','假如你回头','想说的话','空座']
phrases=['我有次在你楼下坐了四十分钟。','想着等你跑完一轮，我就说，真巧啊。','你怎么没上来？','……你也一直没改啊。']
def number(n):
    if n=='-':return '0'
    s,a,oct,k=pitch(n)
    degree='FGABCDE'.index(s)+1
    alter=a+int(s=='B')
    sign=['','♯','♭'][alter]
    return ('<sup>'+sign+'</sup>' if sign else '')+str(degree)+('<i></i>' if k>=77 else '')
def numbered(i):
    chord,_,_,rh,_=bars[i]
    html=f'<button class="cell" data-b="{i}"><label>{chord.replace("Bb","B♭")}</label>'
    beat=0
    for ns,d in rh:
        if beat%3==0:html+='<span class="beat">'
        if d==6:html+='<b>'+number(ns[-1])+'</b><b>–</b><b>–</b>'
        else:
            style=('short' if d==1 else 'long' if d==2 else 'dotted')
            html+=f'<b class="{style}">'+number(ns[-1] if ns else '-')+('·' if d==3 else '')+'</b>'
        beat+=d
        if beat%3==0:html+='</span>'
    return html+'</button>'
def section(i):
    return f'<div class="part"><strong>0{i+1}　{titles[i]}</strong><span>「{phrases[i]}」</span></div>'
def head(t,k):
    return f'<header><p>恋与 BUAA　 /　冬日篇　　 <span>PIANO　·　0{k}</span></p><h1>三月的空座</h1><div>{t}　 ·　 6/8　 ·　 附点四分音符 ≈ 43　 ·　 自由速度</div></header>'
def foot(a,k):
    return f'<footer><span>{a}</span><b>0{k}　/　03</b></footer>'
pages=['<article id="number">'+head('旋律简谱　 1 = F',1)]
for j in range(8):
    if j%2==0:pages.append(section(j//2))
    pages.append(f'<div class="line"><em>{4*j+1}</em>'+''.join(numbered(i) for i in range(j*4,j*4+4))+'</div>')
pages.append(foot('数字上点升高八度，下划线为八分音符。只记旋律最高音，双手声部见后两页。',1)+'</article>')
for p in range(2):
    pages.append('<article class="staves">'+head('双手钢琴谱　 d 小调',p+2))
    for j in range(p*4,p*4+4):
        if j%2==0:pages.append(section(j//2))
        pages.append('<div class="staff">'+svgs[j]+'</div>')
    pages.append(foot(['轻踩延音踏板，和声改变时换踏板。右手像在低声排练一句问候。','第 24 小节让尾音完全散去。最后两小节右手独奏，最后一音自然消失。'][p],p+2)+'</article>')
audio=base64.b64encode(STEM.with_suffix('.mp3').read_bytes()).decode()
template=(ROOT/'player.html.in').read_text('utf-8-sig')
text=template.replace('@@TIMES@@',(WORK/'times.json').read_text()).replace('@@PAGES@@',''.join(pages)).replace('@@AUDIO@@',audio)
(ROOT/'跟谱试听.html').write_text(text,'utf-8')
