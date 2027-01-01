;for(const el of document.querySelectorAll("template[data-translation]"))el.replaceWith(el.content)
/* Text alignment belongs to the edition. The original zh/en nodes stay in the source. */
;(()=>{
'use strict'
const $=(root,s)=>root.querySelector(s), $$=(root,s)=>[...root.querySelectorAll(s)]
const cn=()=>document.documentElement.dataset.lang==='zh'
const label=(z,e)=>'<span class="zh" lang="zh-Hans">'+z+'</span><span class="en" lang="en">'+e+'</span>'
const glyph=lines=>'<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+lines+'</svg>'
const pair=glyph('<rect x="3" y="4.5" width="18" height="15" rx="1.4"/><path d="M12 5v14M6 9h3M6 12h2.5M15 9h3M15 12h2.5"/>')
const sectionStarts={
  rcc:['Within an admissible model','The target state’s smooth','We illustrate the framework','Finally, exact structural'],
  cwt:['This paper introduces Complexity','We derive a generalized','CWT not only offers'],
  'homological-observability':['For stationary Markov','Suppose m is the least','When this quantity','Under power-law sampling','We propose an equilibrium'],
  leo:['Taking the','To solve the distortion','On this basis,'],
  nonlocality:['By unifying the quantum','Our work not only defines'],
  emergence:['We propose the "Information','Building on this,','We discuss potential'],
  'self-organization':['First, we propose','Next, we extend','Based on this,','Through theoretical analysis']
}
const make=(el,cls)=>{const b=document.createElement(el);b.className=cls;return b}
const records=[]
for(const paper of $$(document,'article.paper[data-paper]')){
  const id=paper.dataset.paper,abstract=$(paper,'.abstract'),markers=sectionStarts[id]
  if(!abstract||!markers)continue
  const zh=$(abstract,':scope>.zh'), en=$(abstract,':scope>.en'), heading=$(abstract,'h2')
  if(!zh||!en||!heading)continue
  const original=en.textContent.trim(), start=[0,...markers.map(x=>original.indexOf(x)),original.length]
  if(start.some((v,i)=>i&&v<=start[i-1])||en.children.length!==1)continue
  const paragraphs=start.slice(1).map((end,i)=>{const p=make('p','');p.textContent=original.slice(start[i],end).trim();return p})
  const groups=[...zh.children].map(p=>[p])
  // The two Chinese paragraphs about the performance equation share one English passage.
  if(id==='nonlocality')groups.splice(1,2,groups[1].concat(groups[2]))
  if(groups.length!==paragraphs.length||paragraphs.map(p=>p.textContent).join(' ')!==original)continue
  en.replaceChildren(...paragraphs)
  // Visual emphasis stays inside the original language pair and survives closing and reopening it.
  // Do this after the boundary and text checks so indices and punctuation stay exact.
  const readingTurns={
    rcc:[1,1], nonlocality:[0,0], emergence:[0,0]
  }
  if(Object.prototype.hasOwnProperty.call(readingTurns,id)){
    const [a,b]=readingTurns[id]
    zh.children[a].classList.add('finding')
    paragraphs[b].classList.add('finding')
  }else{
    const marks={
      cwt:[2,'We derive a generalized',null],
      'homological-observability':[0,'A particle can complete','Even at thermal equilibrium'],
      leo:[2,'To solve the distortion','measurement distribution entropy'],
      'self-organization':[2,'Next, we extend','We explore']
    }
    const [j,startText,stopText]=marks[id]??[]
    const source=paragraphs[j]?.textContent||''
    const end=stopText?source.indexOf(stopText):source.length
    if(end>0&&source.startsWith(startText)){
      const focus=make('span','point')
      focus.textContent=source.slice(0,end).trimEnd()
      paragraphs[j].replaceChildren(focus,document.createTextNode(source.slice(focus.textContent.length)))
    }
  }
  const row=make('div','abstract-top'), b=make('button','pair-toggle')
  const dual=make('div','bilingual-copy'), endButton=make('button','pair-end')
  dual.hidden=true;dual.id='parallel-'+id;b.type=endButton.type='button'
  b.setAttribute('aria-controls',dual.id)
  const enable=label('中英对读','Compare with Chinese'), disable=label('收起对读','Close comparison')
  b.innerHTML=pair+enable;b.setAttribute('aria-pressed','false')
  endButton.innerHTML=label('收起对读','Close comparison')+'<span aria-hidden="true"> ↑</span>'
  heading.before(row);row.append(heading,b);abstract.append(dual)
  function build(){
    dual.replaceChildren()
    // Give the other edition's bibliographic title in the same space as its text.
    const captions=make('div','edition-titles')
    for(const lang of ['zh','en']){
      const title=make('div','pair-heading')
      title.lang=lang==='zh'?'zh-Hans':'en'
      const source=$(paper,'h1 .'+lang)
      const word=make('span','lang-code')
      word.textContent=lang==='zh'?'中文':'English'
      const text=make('span','paper-original')
      text.textContent=source.textContent.replace(/\s+/g,' ').trim()
      title.append(word,text);captions.append(title)
    }
    dual.append(captions)
    groups.forEach((cnParts,i)=>{
      const item=make('div','reading-pair')
      const a=make('div','column-zh'), z=make('div','column-en')
      a.lang='zh-Hans';z.lang='en'
      a.append(...cnParts.map(p=>p.cloneNode(true)));z.append(paragraphs[i].cloneNode(true))
      item.append(a,z);dual.append(item)
    })
    dual.append(endButton)
  }
  function set(on,where='silent'){
    if(on&&dual.childElementCount===0)build()
    zh.hidden=en.hidden=on;dual.hidden=!on
    b.setAttribute('aria-pressed',String(on))
    b.innerHTML=pair+(on?disable:enable)
    abstract.classList.toggle('is-paired',on)
    paper.classList.toggle('compare-paper',on)
    if(where==='button'){
      if(on&&row.getBoundingClientRect().top>innerHeight*.46)row.scrollIntoView({block:'start'})
      b.focus({preventScroll:true})
    }else if(where==='end'){
      const pdf=$(paper,'.tools .primary a')
      if(pdf){pdf.scrollIntoView({block:'center'});pdf.focus({preventScroll:true})}
    }else if(where==='key'){
      row.scrollIntoView({block:'start'});b.focus({preventScroll:true})
    }
  }
  b.addEventListener('click',()=>set(dual.hidden,'button'))
  endButton.addEventListener('click',()=>set(false,'end'))
  // The page router can restore a reading mode without simulating a button press.
  abstract.addEventListener('edition:parallel',e=>set(!!e.detail))
  records.push({abstract,dual,set})
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||document.querySelector('dialog[open],.view:not([hidden]) .citetools[open],.view:not([hidden]) .source-list[open]'))return
  for(const {dual,set} of records)if(!dual.hidden&&dual.getClientRects().length){
    const pos=dual.getBoundingClientRect()
    if(pos.top<innerHeight&&pos.bottom>0){e.preventDefault();set(false,'key')}
  }
})
// Reference numbers stay fixed when searching, even with discontinuous hits.
for(const list of $$(document,'.source-list')){
 const ol=$(list,'ol'),refs=$$(ol,'li'),bar=make('div','refs-filter')
 if(!refs.length)continue
 const values=refs.map((li,i)=>{li.value=i+1;return li.textContent})
 const fold=s=>s.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[.,·\s-]+/g,' ')
 const corpus=values.map(fold)
 const input=make('input','refs-needle'), reset=make('button','refs-clear'),status=make('span','refs-status')
 input.type='search';input.autocomplete='off';input.spellcheck=false
 input.setAttribute('aria-controls',list.querySelector('ol').id='ho-catalogue')
 const title=make('label','refs-input')
 title.innerHTML=glyph('<circle cx="10" cy="10" r="6.5"/><path d="m15 15 5.4 5.4"/>')
 title.append(input)
 status.setAttribute('aria-live','polite');status.setAttribute('role','status')
 reset.type='button';reset.innerHTML=label('清除','Clear')
 bar.append(title,status,reset);ol.parentNode.before(bar)
 const prompt=()=>{input.placeholder=cn()?'按作者、年份或序号查找':'Author, year or number';input.setAttribute('aria-label',cn()?'查找参考文献':'Find references')}
 function run(){
   const q=fold(input.value), num=/^\[?(\d{1,2})\]?$/.exec(q)
   let found=0
   refs.forEach((li,i)=>{
     const hit=!q||(num?i+1===+num[1]:q.split(' ').every(w=>corpus[i].includes(w)))
     li.hidden=!hit;if(hit)found++
   })
   reset.hidden=!input.value
   status.textContent=q?found+' / '+refs.length:''
   missing.hidden=!!found
 }
 const missing=make('p','no-refs')
 missing.innerHTML=label('没有匹配的文献。','No matching references.')
 bar.after(missing);prompt();run()
 new MutationObserver(prompt).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 input.addEventListener('input',run)
 input.addEventListener('keydown',e=>{if(e.key==='Escape'&&input.value){e.preventDefault();e.stopPropagation();input.value='';run()}})
 reset.addEventListener('click',()=>{input.value='';run();input.focus()})
 // A link to a particular item always takes precedence over a previous search.
 const restore=()=>{const i=/[#~]ho-ref-(\d+)$/.exec(location.hash);if(i&&input.value){input.value='';run()}}
 window.addEventListener('hashchange',restore,true)
 list.addEventListener('toggle',()=>{if(!list.open&&input.value){input.value='';run()}})
}
// Distances represent the original percentages and share one 0–100% scale.
for(const dd of $$(document,'.rates dl dd')){
 const rate=Number.parseFloat($(dd,'.zh')?.textContent||'')
 if(!Number.isFinite(rate)||rate<0||rate>100)continue
 dd.style.setProperty('--rate',rate+'%')
 dd.classList.add('has-rate')
}
})()

;
/* Small illustrations, integrated navigation and tools for long-form reading. */
;(()=>{
'use strict'
const root=document.documentElement
const all=(s,p=document)=>Array.from(p.querySelectorAll(s))
const one=(s,p=document)=>p.querySelector(s)
const cn=()=>root.dataset.lang==='zh'
const words=(z,e)=>'<span class="zh" lang="zh-Hans">'+z+'</span><span class="en" lang="en">'+e+'</span>'
function vignette(slug){
 const el=document.createElementNS('http://www.w3.org/2000/svg','svg')
 el.setAttribute('class','vignette')
 el.setAttribute('aria-hidden','true')
 el.setAttribute('focusable','false')
 el.setAttribute('viewBox','0 0 200 120')
 const use=document.createElementNS(el.namespaceURI,'use')
 use.setAttribute('href','#etch-'+slug)
 el.append(use)
 return el
}
// Repeat the specific notebook engraving beside the paper in wide bibliographies.
for (const work of all('.pub[data-paper]')){
 const slug=work.dataset.paper
 if(document.getElementById('etch-'+slug)) work.append(vignette(slug))
}
for(const item of all('.notebook .note-item')){
 const link=one('a.note-title',item)
 const slug=link.dataset.note.replace(/^note-/,'')
 if(!document.getElementById('etch-'+slug))continue
 item.classList.add('engraved')
 link.append(vignette(slug))
 const note=document.getElementById(link.dataset.note)
 const tail=note&&one('small.locator',note)
 if(tail)tail.before(vignette(slug))
}
for(const note of all('main[data-route^="notes/"] .note-copy')){
 const slug=note.closest('main').dataset.route.split('/').pop()
 const tail=one('small.locator',note)
 if(tail && document.getElementById('etch-'+slug))tail.before(vignette(slug))
}
for(const table of all('.work .windows table:not(.risk)')){
 const cells=all('td',table)
 const values=cells.map(e=>Number(e.textContent.replace(/%$/,'')))
 if(!values.length||!values.every(v=>Number.isFinite(v)&&v>=0)||Math.max(...values)===0)continue
 table.classList.add('intervals')
 cells.forEach((e,i)=>e.style.setProperty('--bar',values[i]*100/Math.max(...values)+'%'))
}
for(const n of all('.rates dd.has-rate')){
 n.parentElement.style.setProperty('--rate',n.style.getPropertyValue('--rate'))
 n.parentElement.classList.add('with-rule')
}

// In a narrow reader keep the path and the site menu on one line. Reuse the
// real links so the language, focus, current-page status and history all agree.
const narrow=matchMedia('screen and (max-width:740px)')
for(const grid of all('.readinggrid[data-essay]')){
 const view=grid.closest('.view'),path=one('.story-path',view),top=one('header .top',view)
 if(!path||!top)continue
 const nav=one('nav',top),original=nav.nextSibling,drawer=document.createElement('button')
 const summary=one('details.toc summary',grid)
 if(summary){
   const count=document.createElement('span')
   count.className='chapter-position';count.setAttribute('aria-hidden','true')
   summary.append(count)
   const links=all('.chap-list a:not(.jump-start,.toc-home)',grid),current=links.findIndex(a=>a.hasAttribute('aria-current'))
   if(current>=0)count.textContent=(current+1)+' / '+links.length
 }
 nav.id='menu-'+grid.dataset.essay
 drawer.setAttribute('aria-controls',nav.id)
 drawer.type='button';drawer.className='site-drawer'
 drawer.innerHTML='<svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M2.5 7H17.5"/><path d="M2.5 13H17.5"/></svg>'+words('全站','Menu')
 const setLabel=()=>drawer.setAttribute('aria-label',cn()?'全站导航':'Site menu')
 new MutationObserver(setLabel).observe(root,{attributes:true,attributeFilter:['lang']});setLabel()
 const open=()=>drawer.getAttribute('aria-expanded')==='true'
 function show(on,returnToControl=false){
   drawer.setAttribute('aria-expanded',String(on))
   nav.hidden=narrow.matches&&!on
   if(returnToControl)drawer.focus({preventScroll:true})
 }
 function layout(){
   const held=nav.contains(document.activeElement)||document.activeElement===drawer
   if(narrow.matches){
     path.append(drawer,nav);view.classList.add('slim-reader')
   }else{
     top.insertBefore(nav,original);drawer.remove();view.classList.remove('slim-reader')
   }
   show(false)
   if(held)(narrow.matches?drawer:one('a.sel',nav)||one('a',nav))?.focus({preventScroll:true})
 }
 drawer.onclick=()=>show(!open())
 const outside=e=>{if(open()&&!drawer.contains(e.target)&&!nav.contains(e.target))show(false)}
 document.addEventListener('pointerdown',outside)
 document.addEventListener('focusin',outside)
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&open()){e.preventDefault();show(false,true)}
 })
 nav.addEventListener('click',e=>{if(e.target.closest('a')&&narrow.matches)show(false,true)})
 window.addEventListener('hashchange',()=>{if(open())show(false)})
 narrow.addEventListener('change',layout);layout()
}
})()

;
/* The eight scientific figures share one set of radio values in both viewing sizes. */
;(()=>{
'use strict'
const many=(e,s)=>[...e.querySelectorAll(s)]
const label=(z,e)=>'<span class="zh" lang="zh-Hans">'+z+'</span><span class="en" lang="en">'+e+'</span>'
const cn=()=>document.documentElement.dataset.lang==='zh'
const icon=d=>'<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'
const add=icon('<path d="M5 12h14M12 5v14"/>'),minus=icon('<path d="M5 12h14"/>')
const lens=icon('<circle cx="10" cy="10" r="6.6"/><path d="m15 15 5.6 5.6M7 10h6M10 7v6"/>')
const close=icon('<path d="m5 5 14 14M5 19 19 5"/>')
const scaleIcon=icon('<path d="M3.5 9V4h5M15.5 4h5v5M20.5 15v5h-5M8.5 20h-5v-5"/>')
function localButton(content,zh,en){
 const b=document.createElement('button')
 b.type='button';b.innerHTML=content
 const update=()=>{b.title=cn()?zh:en;b.setAttribute('aria-label',b.title)}
 update()
 b.refreshText=update
 return b
}
const openers=[]
const languages=new MutationObserver(()=>openers.forEach(b=>b.refreshText()))
languages.observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
const displayName=(plate)=>plate.querySelector(cn()?'.figtitle>.zh':'.figtitle>.en')?.textContent||plate.querySelector('.figtitle').innerText
let active=null
function openLens(plate,b){
 if(active)return
 const modal=document.createElement('dialog')
 if(!modal.showModal)return
 modal.className='study-room'
 modal.setAttribute('aria-label',displayName(plate))
 const top=document.createElement('div');top.className='lens-nav'
 const h=document.createElement('h2');h.textContent=displayName(plate)
 const exit=localButton(close,'关闭大图','Close figure')
 const zoomIn=localButton(add,'放大','Zoom in'),zoomOut=localButton(minus,'缩小','Zoom out')
 const fit=localButton(scaleIcon,'适合窗口','Fit figure')
 const toolbar=document.createElement('div');toolbar.className='lens-tools'
 const stage=document.createElement('div');stage.className='lens-pan';stage.tabIndex=0
 stage.setAttribute('role','region');stage.setAttribute('aria-label',cn()?'查看图中细节':'Figure detail')
 const graph=plate.querySelector('.study').cloneNode(true)
 graph.removeAttribute('aria-hidden');graph.setAttribute('role','img')
 graph.setAttribute('aria-label',h.textContent)
 const holder=document.createElement('div');holder.className='lens-art'
 holder.append(graph);stage.append(holder)
 const area=document.createElement('div');area.className='lens-foot'
 const choices=plate.querySelector('.choices').cloneNode(true)
 const result=plate.querySelector('.readings').cloneNode(true)
 const caption=document.createElement('section')
 caption.id='chart-caption';caption.className='lens-caption'
 caption.setAttribute('aria-label',cn()?'图注':'Caption')
 caption.tabIndex=0
 const showText=document.createElement('button')
 showText.className='show-caption';showText.type='button'
 showText.textContent=cn()?'图注':'Caption'
 showText.setAttribute('aria-controls',caption.id)
 function updateCaption(){
   caption.replaceChildren(...many(plate,'.explanation>.caption,.explanation>.figsource').map(e=>e.cloneNode(true)))
   caption.scrollTop=0
 }
 function displayText(open){
   caption.hidden=!open;showText.setAttribute('aria-expanded',String(open))
   modal.classList.toggle('annotated',open)
 }
 showText.onclick=()=>displayText(caption.hidden)
 updateCaption();displayText(false)
 const original=many(plate,'.choices input')
 const inputs=many(choices,'input')
 for(const [i,control] of inputs.entries()){
   control.name='lens-state'
   control.checked=original[i].checked
   control.addEventListener('change',()=>{
     if(!control.checked)return
     original[i].checked=true
     original[i].dispatchEvent(new Event('change',{bubbles:true}))
     const next=plate.querySelector('.study')
     graph.replaceChildren(...[...next.childNodes].map(n=>n.cloneNode(true)))
     result.replaceChildren(...[...plate.querySelector('.readings').childNodes].map(n=>n.cloneNode(true)))
     updateCaption()
     graph.setAttribute('aria-label',h.textContent+' · '+control.parentElement.innerText.trim())
   })
 }
 graph.setAttribute('aria-label',h.textContent+' · '+plate.querySelector('.choices input:checked').parentElement.innerText.trim())
 const pct=document.createElement('output');pct.setAttribute('aria-live','polite')
 toolbar.append(zoomOut,pct,zoomIn,fit,showText)
 top.append(h,toolbar,exit)
 area.append(choices,result,caption)
 modal.append(top,stage,area)
 document.body.append(modal)
 active=modal
 modal.showModal();exit.focus({preventScroll:true})
 // A portrait screen often leaves room for the original caption under the
 // figure. Open it only when the complete drawing still fits at the same scale.
 if(innerWidth<760 && stage.clientHeight>stage.clientWidth*328/560+173){
   displayText(true)
   if(stage.clientHeight<stage.clientWidth*328/560+14)displayText(false)
 }
 let zoom=1
 function rescale(next,where){
   const oldWidth=holder.offsetWidth,oldHeight=holder.offsetHeight
   const x=where?where.x:stage.clientWidth/2, y=where?where.y:stage.clientHeight/2
   const cx=oldWidth?Math.min(1,Math.max(0,(x+stage.scrollLeft-holder.offsetLeft)/oldWidth)):.5
   const cy=oldHeight?Math.min(1,Math.max(0,(y+stage.scrollTop-holder.offsetTop)/oldHeight)):.5
   zoom=Math.min(4,Math.max(1,next))
   const base=Math.min(stage.clientWidth-12,(stage.clientHeight-16)*560/328)
   holder.style.width=(Math.max(40,base)*zoom)+'px'
   stage.dataset.large=zoom>1?'true':'false'
   pct.value=Math.round(zoom*100)+'%'
   zoomOut.disabled=zoom<=1;zoomIn.disabled=zoom>=4
   stage.scrollLeft=holder.offsetLeft+holder.offsetWidth*cx-x
   stage.scrollTop=holder.offsetTop+holder.offsetHeight*cy-y
 }
 const onResize=()=>rescale(zoom)
 const observer='ResizeObserver'in window?new ResizeObserver(onResize):null
 observer?.observe(stage)
 window.addEventListener('resize',onResize)
 rescale(1)
 zoomIn.onclick=()=>rescale(zoom+.5)
 zoomOut.onclick=()=>rescale(zoom-.5)
 fit.onclick=()=>rescale(1)
 caption.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();displayText(false);showText.focus({preventScroll:true})}
 })
 exit.onclick=()=>modal.close()
 modal.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return
   if(['+','=','-','0'].includes(e.key)){
     e.preventDefault();rescale(e.key==='0'?1:zoom+(e.key==='-'?-.5:.5))
   }
 })
 let start=null
 stage.addEventListener('pointerdown',e=>{
   if(e.button!==0||!e.isPrimary)return
   start={x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop,drag:false,id:e.pointerId}
   if(e.pointerType==='mouse'&&zoom>1)stage.setPointerCapture(e.pointerId)
 })
 stage.addEventListener('pointermove',e=>{
   if(!start||e.pointerId!==start.id)return
   const dx=e.clientX-start.x,dy=e.clientY-start.y
   if(Math.abs(dx)+Math.abs(dy)>6)start.drag=true
   if(start.drag&&zoom>1&&e.pointerType==='mouse'){stage.scrollLeft=start.left-dx;stage.scrollTop=start.top-dy}
 })
 stage.addEventListener('pointerup',e=>{
   if(!start||start.id!==e.pointerId)return
   if(!start.drag){
     const r=stage.getBoundingClientRect()
     rescale(zoom===1?2:1,{x:e.clientX-r.left,y:e.clientY-r.top})
   }
   start=null
 })
 stage.addEventListener('pointercancel',()=>start=null)
 modal.addEventListener('click',e=>{
   const r=modal.getBoundingClientRect()
   if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close()
 })
 modal.addEventListener('close',()=>{
   observer?.disconnect();window.removeEventListener('resize',onResize)
   modal.remove();active=null
   if(b.getClientRects().length)b.focus({preventScroll:true})
 },{once:true})
}
for(const [i,p] of many(document,'details.plate').entries()){
 const summary=p.querySelector('summary'),exp=p.querySelector('.experiment')
 if(!exp)continue
 p.dataset.topic=['rcc','cwt','homology'][i]
 const b=localButton(lens,'放大图解','Enlarge figure')
 b.className='study-enlarge';b.setAttribute('aria-haspopup','dialog')
 if(typeof HTMLDialogElement!=='undefined'&&HTMLDialogElement.prototype.showModal){exp.append(b);openers.push(b)}
 b.onclick=()=>openLens(p,b)
 const section=p.closest('.inquiry')
 function reveal(){
   if(!p.open||!p.getClientRects().length)return
   // The trigger is above the title and can be outside the summary box
   // when a neighbour has opened. Measure the new layout after the swap.
   const top=Math.min(...[summary.querySelector('.readplot'),section.querySelector('.discipline'),
     section.querySelector('h3')].filter(Boolean).map(n=>n.getBoundingClientRect().top))
   const end=Math.max(exp.getBoundingClientRect().bottom,
     p.querySelector('.readings')?.getBoundingClientRect().bottom||0)
   if(top>=12&&end<=innerHeight-16)return
   // Keep the controls in context even on screens shorter than the plot.
   const dy=top-16
   if(Math.abs(dy)>2)window.scrollBy(0,dy)
 }
 // Work only on a direct gesture. Returning to this page preserves its position.
 summary.addEventListener('click',()=>{if(!p.open)requestAnimationFrame(reveal)})
}
window.addEventListener('hashchange',()=>active?.close())
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||e.defaultPrevented||document.querySelector('dialog[open]'))return
 const p=document.querySelector('.view:not([hidden]) .plate[open]')
 if(p&&p.getBoundingClientRect().bottom>0&&p.getBoundingClientRect().top<innerHeight){
    p.open=false;p.querySelector('summary').focus({preventScroll:true})
 }
})
})()

;
(()=>{
'use strict'
const one=(s,root=document)=>root.querySelector(s)
const all=(s,root=document)=>Array.from(root.querySelectorAll(s))
const get=k=>{try{return localStorage.getItem('hliu-'+k)}catch{return null}}
const put=(k,v)=>{try{localStorage.setItem('hliu-'+k,String(v));return true}catch{return false}}
const html=document.documentElement
const views=[], isPreview=false
const preference='site-language'
const requested=new URLSearchParams(location.search).get('lang')
let current=null, size=19, night=false
let article=null, sections=[], menu=[], active=-1
let flow=[], readingMark=null, layoutWidth=innerWidth, turn=null
let hasLeaf=false
// One bookmark per browser visit, even when the same essay occurs twice.
// Single-file readers use hash routes. Leave multi-page navigation native.
const bookHistory=isPreview && window.history?.replaceState ? window.history : null
const visits=new Map()
const session=Date.now().toString(36)
let visit=null, serial=0
const setting=(v)=>v==='en'||v==='zh'

// Each public edition has its own address and a usable non-script link.
// Hydrate the parallel text before wiring chapters, citations and other controls.
const publicData=one('script#editions')
const edition=publicData?JSON.parse(publicData.textContent):null
const online=location.protocol==='http:'||location.protocol==='https:'
const scriptBase=edition?new URL('../',one('link[rel="stylesheet"]').href):null
const languagePath=lang=>new URL((lang==='zh'?'zh/':'')+edition.path,scriptBase)
const languageControls=()=>[...all('button.language'),...all('a.language')]
function staticMount(){
 for(const slot of all('template[data-translation]'))slot.replaceWith(slot.content)
 // Absolute URLs for shared files survive a language change at any depth.
 for(const [selector,attr] of [['img[src]','src'],['source[srcset]','srcset'],['[data-portrait]','data-portrait'],
   ['a.pdf[href]','href'],['link[rel="stylesheet"]','href'],['script[src]','src']]){
  for(const el of all(selector)){
   const src=el.getAttribute(attr)
   if(src&&!/^(?:data:|https?:|file:)/.test(src))el.setAttribute(attr,new URL(src,location.href).href)
  }
 }
 // Keep a language-neutral route for each internal page. Cross-language links
 // are siblings; ordinary "back" links keep their actual point of origin.
 for(const a of all('a[href]')){
   const rel=a.getAttribute('href')
   if(a.matches('a.language')||!/^(?:[./A-Za-z0-9_-]+\/)?index\.html(?:#.*)?$/.test(rel))continue
   const url=new URL(rel,location.href)
   if(url.href.startsWith(scriptBase.href)){
     a.dataset.localPath=url.href.slice(scriptBase.href.length).replace(/^zh\//,'').replace(/index\.html(?=#|$)/,'')
   }
 }
}
if(edition)staticMount()
function selectEdition(v){
 const obj=edition.locales[v]
 const info=obj.schema
 const alt=v==='zh'?'en':'zh'
 const loc=new URL(location.href)
 const follow=loc.searchParams.has('preview')
 const urlFor=(lang,path)=>{
   const dest=new URL((lang==='zh'?'zh/':'')+(path||''),scriptBase)
   if(!online)dest.pathname+='index.html'
   if(follow)dest.searchParams.set('preview','1')
   return dest.href
 }
 document.title=obj.social.title
 one('meta[name="description"]').content=info.description
 one('link[rel="canonical"]').href=info.url
 one('script[type="application/ld+json"]').textContent=JSON.stringify(info).replace(/</g,'\\u003c')
 for(const tag of all('meta[property^="og:"]')){
   const key=tag.getAttribute('property').slice(3)
   tag.content=obj.social[key]??info[key]??''
 }
 for(const a of all('a[data-local-path]')){
   const next=urlFor(v,a.dataset.localPath)
   if(a.dataset.originalHref)a.dataset.originalHref=next
   if(a.dataset.initial)a.dataset.initial=next
   if(a.dataset.originHref){
     const same=new URL(a.dataset.originHref).pathname===new URL(next).pathname
     a.dataset.fromOrigin=same?'1':'0'
     a.classList.toggle('retrace',same)
     a.setAttribute('href',same?a.dataset.originHref:next)
   }else if(a.dataset.fromOrigin!=='1')a.setAttribute('href',next)
 }
 const change=one('a.language')
 if(change){
   change.hreflang=alt==='zh'?'zh-Hans':'en'
   change.setAttribute('href',urlFor(alt,edition.path)+loc.hash)
 }
 if(online||location.protocol==='file:'){
   if(online)loc.pathname=languagePath(v).pathname
   if(online||v===html.dataset.default)loc.searchParams.delete('lang')
   else loc.searchParams.set('lang',v)
   if(window.history?.replaceState&&loc.href!==location.href){
     try{window.history.replaceState(window.history.state,'',loc.href)}catch{}
   }
 }
}

function language(v,remember=false){
 html.dataset.lang=v
 html.lang=v==='en'?'en':'zh-Hans'
 const saved=!isPreview && remember && put(preference,v)
 const isZh=v==='zh'
 for(const a of all('[data-title-zh]')){
   const label=a.hasAttribute('data-return')?one(isZh?'.zh':'.en',a):null
   a.title=label?label.textContent:(isZh?a.dataset.titleZh:a.dataset.titleEn)
 }
 for(const a of all('header .brand')){
   a.title=isZh?'返回首页':'Back to home'
   a.setAttribute('aria-label',isZh?'刘洪政 · 返回首页':'HongZheng Liu · Back to home')
 }
 for(const nav of all('header nav,.story-path nav'))nav.setAttribute('aria-label',isZh?'主导航':'Main navigation')
 if(isPreview){
   if(current)document.title=isZh?current.dataset.tabZh:current.dataset.tabEn
   const intro=one('meta[name="description"]')
   if(intro)intro.content=isZh?'刘洪政，独立研究者，主要从事理论物理研究。论文、研究札记、随笔、软件与数据。':'HongZheng Liu · Independent researcher in theoretical physics. Papers, research notes, essays, software and data.'
 }
 describeMode()
 for(const b of languageControls()) b.setAttribute('aria-label',v==='zh'?'Switch to English':'切换到中文')
 for(const jump of all('.toc a')){
   const title=one(v==='zh'?'.zh':'.en',jump)
   if(title)jump.setAttribute('aria-label',title.textContent)
 }
 for(const ctrl of all('[data-size]')){
   const inc=ctrl.dataset.size==='1'
   ctrl.setAttribute('aria-label',v==='zh'?(inc?'增大字号':'缩小字号'):(inc?'Larger type':'Smaller type'))
 }
 for(const link of all('a[target="_blank"]')){
   link.setAttribute('aria-description', v==='zh'?'在新标签页打开':'Opens in a new tab')
 }
 for(const el of all('[data-alt-en]')){
   const key=el.tagName==='IMG'?'alt':'aria-label'
   if(!el.dataset.altZh)el.dataset.altZh=el.getAttribute(key)
   el.setAttribute(key,v==='zh'?el.dataset.altZh:el.dataset.altEn)
 }
 if(edition){selectEdition(v);return}
 if(!isPreview){
   const carry=location.protocol==='file:'||(remember&&!saved)
   for(const anchor of all('a[href]')){
     const path=anchor.getAttribute('href')
     const [route,fragment]=path.split('#')
     if(/^[.a-zA-Z0-9_/-]*index\.html(\?lang=(en|zh))?$/.test(route))
       anchor.setAttribute('href',route.split('?')[0]+(carry?'?lang='+v:'')+(fragment?'#'+fragment:''))
   }
   if(remember && setting(requested) && location.protocol!=='file:' && window.history?.replaceState){
     const url=new URL(location.href)
     url.searchParams.set('lang',v)
     window.history.replaceState(window.history.state,'',url.href)
   }
 }
}
const preferred=isPreview||edition&&(location.pathname!=='/'||new URLSearchParams(location.search).has('preview'))?null:get(preference)
language([requested,preferred,html.dataset.default,isPreview?'zh':'en'].find(setting), !isPreview&&setting(requested))

// With each language on the same paragraph node, all reading tools can
// keep the same point in view, even on paragraphs longer than the screen.
function sightLine(){return Math.min(190,Math.max(82,innerHeight*.25))}
function positionInStory(){
 if(!article||window.scrollY<2)return null
 const line=sightLine()
 let lo=0,hi=flow.length
 while(lo<hi){
   const mid=(lo+hi)>>>1
   // A facsimile printed alongside the opening shares the final text
   // line of that opening. Otherwise the binary search sees inverted rows.
   let bottom=flow[mid].getBoundingClientRect().bottom
   if(hasLeaf&&flow[mid].dataset.plate==='perrin'){
     bottom=Math.max(bottom,flow[mid-1].getBoundingClientRect().bottom)
   }
   if(bottom<line)lo=mid+1
   else hi=mid
 }
 const target=flow[lo]
 if(!target)return null
 const r=target.getBoundingClientRect()
 // A chapter heading should keep its first line when translated or enlarged.
 const heading=target.tagName==='H2'?target:flow[lo-1]?.tagName==='H2'?flow[lo-1]:null
 if(heading){
    const top=heading.getBoundingClientRect().top
    if(top>=40&&top<=line+24)return {n:heading.dataset.para,part:0,line:top,heading:true}
 }
 if(r.top>line+Math.min(270,innerHeight*.32)||target.dataset.para==='0')return null
 const anchor=target.dataset.plate?{plate:target.dataset.plate}:{n:target.dataset.para}
 if(r.top>line)return {...anchor,part:0,line:r.top}
 return {...anchor,part:(line-r.top)/Math.max(1,r.height),line}
}
function returnToStory(pos){
 if(!pos||!article)return
 const block=pos.plate ? all('[data-plate]',article).find(el=>el.dataset.plate===pos.plate) :
    one('[data-para="'+pos.n+'"]',article)
 if(block){
   const rect=block.getBoundingClientRect()
   window.scrollBy(0,rect.top+pos.part*rect.height-pos.line)
 }
}
function adjust(fn){
 const mark=positionInStory()
 fn()
 returnToStory(mark)
 progress()
}
// Each preview is typeset in ordinary flow. The first lines unfold only
// once, as they first enter the viewport. No scroll listeners or height changes.
if('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion:no-preference)').matches){
 const reveal=new IntersectionObserver(entries=>{
  for(const e of entries){
   if(!e.isIntersecting || !e.boundingClientRect.width)continue
   reveal.unobserve(e.target)
   const page=e.target.closest('main')
   if(page?.querySelector(':focus') || window.scrollY<4 || e.boundingClientRect.top<innerHeight*.36) continue
   const link=e.target.parentNode
   link.classList.add('is-arriving')
   setTimeout(()=>link.classList.remove('is-arriving'),500)
  }
 },{rootMargin:'0px 0px -3% 0px'})
 for(const excerpt of all('[data-opening] .first-lines'))reveal.observe(excerpt)
}
// A local illustration can be read at fit or detail scale, without leaving the article.
for(const b of all('.enlarge')){
 const fig=b.closest('figure'),source=one('img',fig)
 if(typeof document.createElement!=='function')continue
 source.onclick=()=>b.click()
 b.onclick=()=>{
   const zh=html.dataset.lang==='zh'
   const dialog=document.createElement('dialog')
   if(typeof dialog.showModal!=='function'){
     const link=document.createElement('a')
     link.href=source.src;link.download=fig.dataset.plate==='chord'?'chord.svg':'illustration.webp';link.click()
     return
   }
   const label=one(zh?'figcaption .zh':'figcaption .en',fig).textContent
   dialog.setAttribute('aria-label',label);dialog.className='reader-dialog'
   dialog.dataset.illustration=fig.dataset.plate||'painting'
   const bar=document.createElement('div'),title=document.createElement('span')
   const zoom=document.createElement('button'),close=document.createElement('button')
   const stage=document.createElement('div'),img=document.createElement('img')
   bar.className='gallery-bar';stage.className='stage';stage.tabIndex=0
   title.textContent=label
   close.textContent=zh?'关闭 ×':'Close ×'
   close.autofocus=true
   img.alt=source.alt
   const portrait=source.dataset?.portrait?matchMedia('(max-aspect-ratio: 9/10)'):null
   function setPlate(){
     const tall=portrait?.matches
     img.width=tall?716:(source.naturalWidth||source.width||1774)
     img.height=tall?1836:(source.naturalHeight||source.height||887)
     img.src=tall?source.dataset.portrait:(source.currentSrc||source.src)
     if(portrait)dialog.dataset.layout=tall?'vertical':'horizontal'
     if(zoom.getAttribute('aria-pressed')==='true')scale()
   }
   zoom.textContent=zh?'放大':'Zoom in'
   zoom.setAttribute('aria-pressed','false')
   setPlate()
   portrait?.addEventListener?.('change',setPlate)
   stage.append(img);bar.append(title,zoom,close);dialog.append(bar,stage)
   function scale(x=.5,y=.5){
      const active=stage.classList.toggle('zoom')
      zoom.textContent=active?(zh?'全图':'Fit'):(zh?'放大':'Zoom in')
      zoom.setAttribute('aria-pressed',String(active))
      stage.scrollLeft=active?(stage.scrollWidth*x-stage.clientWidth/2):0
      stage.scrollTop=active?(stage.scrollHeight*y-stage.clientHeight/2):0
   }
   zoom.onclick=()=>scale()
   dialog.addEventListener('keydown',e=>{
     if(e.metaKey||e.ctrlKey||e.altKey)return
     const magnified=zoom.getAttribute('aria-pressed')==='true'
     if(['+','=','-','0'].includes(e.key)){
       e.preventDefault()
       if(magnified!==['+','='].includes(e.key))scale()
     }else if(magnified&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
       e.preventDefault()
       const dir=e.key.replace('Arrow','')
       stage.scrollBy(({Left:-1,Right:1}[dir]||0)*stage.clientWidth*.35,
                      ({Up:-1,Down:1}[dir]||0)*stage.clientHeight*.35)
     }
   })
   // Drag a magnified plate with a mouse. Touch screens use native scrolling.
   let drag=null, moved=false
   img.draggable=false
   img.onpointerdown=e=>{
     moved=false
     if(e.pointerType!=='mouse'||e.button!==0||zoom.getAttribute('aria-pressed')!=='true')return
     drag={x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop}
     img.setPointerCapture(e.pointerId)
   }
   img.onpointermove=e=>{
     if(!drag)return
     const dx=e.clientX-drag.x,dy=e.clientY-drag.y
     if(!moved&&Math.hypot(dx,dy)<4)return
     moved=true
     stage.scrollLeft=drag.left-dx;stage.scrollTop=drag.top-dy
   }
   img.onlostpointercapture=img.onpointerup=img.onpointercancel=()=>{drag=null}
   img.onclick=e=>{
     if(moved){moved=false;return}
     const r=img.getBoundingClientRect()
     scale((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
   }
   close.onclick=()=>dialog.close()
   stage.onclick=e=>{if(e.target===stage)dialog.close()}
   dialog.onclose=()=>{
     portrait?.removeEventListener?.('change',setPlate)
     dialog.remove()
     if(!b.closest('[hidden]'))b.focus({preventScroll:true})
   }
   document.body.append(dialog)
   dialog.showModal()
 }
}

const desk=matchMedia('(min-width:42rem)')
const rail=matchMedia('(min-width:60rem)')
let explicitSize=Number(get('size')) || 0
const preferredSize=()=>explicitSize || (desk.matches ? 20 : 19)
function resize(n,save=false){
 size=Number.isFinite(n)?Math.min(26,Math.max(16,n)):19
 html.style.setProperty('--fs',size/16+'rem')
 if(save){explicitSize=size;put('size',size)}
 all('[data-size]').forEach(el=>el.disabled=el.dataset.size==='1'?size>=26:size<=16)
}
function describeMode(){
 const zh=html.dataset.lang==='zh'
 for(const b of all('button.night:not(.site-mode)')){
   const label=night?(zh?'日间':'Day'):(zh?'夜读':'Night')
   const action=night?(zh?'切换到日间模式':'Switch to day mode'):(zh?'切换到夜读模式':'Switch to night mode')
   b.setAttribute('aria-label',action)
   b.title=action
   const el=one(zh?'.zh':'.en',b)
   if(el)el.textContent=label
 }
 for(const b of all('button.site-mode')){
   b.setAttribute('aria-label',zh?'夜读':'Night reading')
   b.setAttribute('title',zh?(night?'切换到日间':'切换到夜读'):(night?'Switch to day mode':'Switch to night mode'))
 }
}
function light(val,save=false){
 night=val
 html.dataset.reading=night?'night':'paper'
 if(save)put('night',night?'1':'0')
 one('meta[name="theme-color"]')?.setAttribute('content',night?'#101d26':'#fbfbf8')
 describeMode()
 all('button.night').forEach(el=>el.setAttribute('aria-pressed',String(night)))
}
resize(preferredSize())
desk.addEventListener?.('change',()=>{if(!explicitSize)adjust(()=>resize(preferredSize()))})
light(get('night')==='1')
function progress(){
 let percent=0
 if(article){
   if(layoutWidth===innerWidth && !turn)readingMark=positionInStory()
   const r=article.getBoundingClientRect()
   const visibleEnd=r.bottom-innerHeight
   percent=window.scrollY>0?Math.min(1,Math.max(0,window.scrollY/Math.max(window.scrollY+visibleEnd,1))):0
   let index=-1
   for(let i=0;i<sections.length;i++){
     if(sections[i].getBoundingClientRect().top>innerHeight*.32)break
     index=i
   }
   if(index!==active){
     menu[active]?.removeAttribute('aria-current')
     const selected=menu[index]
     selected?.setAttribute('aria-current','location')
     // Scroll only the list, and only when the reader isn't operating it.
     const list=selected?.closest?.('.toc')
     if(rail.matches && list?.open && !list.matches(':hover,:focus-within')){
       const item=selected.getBoundingClientRect(), box=list.getBoundingClientRect()
       if(item.top<box.top)list.scrollTop+=item.top-box.top-4
       else if(item.bottom>box.bottom)list.scrollTop+=item.bottom-box.bottom+4
     }
     active=index
     const progressText=one('.toc .chapter-position',rootNow())
     if(progressText)progressText.textContent=index<0?'':(index+1)+' / '+sections.length
   }
 }
 one('#progress').style.transform='scaleX('+percent+')'
 // The hash can change before the outgoing view receives its final scroll.
 if(visit && visit.hash===location.hash && !turn && (!article || layoutWidth===innerWidth)){
   if(visit.pin&&typeof visit.y==='number'&&Math.abs(window.scrollY-visit.y)>2){
     visit.pin=null
     visit.link=null
   }
   visit.y=window.scrollY
   visit.pos=article?readingMark:null
   if(!article)visit.parallel=!!one('.abstract.is-paired',rootNow())
 }
}
function findArticle(){
 const root=current||document
 const next=one('.prose',root)
 html.dataset.story=next?'on':'off'
 if(next!==article){
   menu[active]?.removeAttribute('aria-current')
   article=next
   flow=article?all('[data-para],[data-plate],.time-endnote',article):[]
   for(const v of flow)if(v.id==='time-note-1')v.dataset.para='endnote'
   if(article?.classList?.contains('note-copy')){
     flow=all('h1,.implication>p,.implication>h3,.implication>blockquote>p,small.locator',article)
     flow.forEach((p,i)=>p.dataset.para=String(i))
   }
   hasLeaf=!!(article&&one('.front-leaf',article))
   readingMark=turn=null
   layoutWidth=innerWidth
   menu=article?all('.toc a:not(.jump-start,.toc-home)',root):[]
   sections=article?all('h2[id]',article):[]
   active=-1
   const progressText=one('.toc .chapter-position',root)
   if(progressText)progressText.textContent=''
 }
}
// Reorder existing controls at a layout change, without trapping Tab or
// overriding native focus order. Older engines may blur a moved descendant.
function placeControl(node,parent,before){
 if(node.parentNode===parent && node.nextElementSibling===before)return
 const focus=node.contains(document.activeElement)?document.activeElement:null
 if(parent.moveBefore)parent.moveBefore(node,before)
 else parent.insertBefore(node,before)
 if(focus && focus!==document.activeElement)focus.focus({preventScroll:true})
}
// At the subgrid breakpoint the Perrin opening spans both columns. Keep its
// controls before the lower rail in natural Tab and screen-reader order.
// Move the one existing rail; controls, handlers and the open section survive.
if(window.CSS?.supports?.('grid-template-rows','subgrid')){
 const wideLeaf=matchMedia('screen and (min-width:66rem)')
 for(const grid of all('.readinggrid[data-essay="perrin"]')){
   const tools=one('aside',grid), prose=one('.prose',grid), rest=one('.after-leaf',grid)
   if(!tools||!rest||!prose)continue
   const alignRail=()=>{
     const parent=wideLeaf.matches?prose:grid, before=wideLeaf.matches?rest:prose
     placeControl(tools,parent,before)
   }
   alignRail()
   wideLeaf.addEventListener?.('change',alignRail)
 }
}
function mobileToc(){
 for(const toc of all('.toc')){
   const bar=toc.parentElement, controls=bar&&one('.type',bar)
   if(!rail.matches&&toc.open&&toc.contains?.(document.activeElement)){
     one('summary',toc)?.focus({preventScroll:true})
   }
   toc.open=!!rail.matches
   // The compact bar shows Contents on the left and type controls on the right.
   if(controls)placeControl(toc,bar,rail.matches?null:controls)
 }
}
mobileToc()
rail.addEventListener?.('change',mobileToc)
for(const toc of all('.toc')){
 toc.addEventListener('keydown',event=>{
   if(event.key==='Escape' && toc.open){
     toc.open=false
     one('summary',toc)?.focus({preventScroll:true})
   }
 })
}
// On a narrow screen the open list floats below the bar, leaving the text in place.
function closeListOutside(event){
 if(rail.matches)return
 const panel=one('aside .toc[open]',current||document)
 if(panel&&!panel.contains(event.target))panel.open=false
}
document.addEventListener?.('pointerdown',closeListOutside)
document.addEventListener?.('focusin',closeListOutside)
for(let a of all('.toc a')){
 if(isPreview&&!a.matches('.jump-start,.toc-home')){
   const k=a.closest('.view').dataset.view
   // Some hand-edited essays already contain their complete reading route.
   // Only qualify a bare section id, so a chapter can never acquire two paths.
   const fragment=a.getAttribute('href')
   if(/^#[^/~]+$/.test(fragment))a.setAttribute('href','#/'+k+'~'+fragment.slice(1))
 }
 a.addEventListener('click',()=>{
   if(!rail.matches)a.closest('.toc').open=false
 })
}
// Every visit owns its scroll position and the link that the reader used to leave.
// Real pages retain native navigation. Only same-tab, internal clicks can create
// a contextual return. Opening a bookmark or a new tab always has a real parent.
const pageNow=()=>current?.dataset.view||one('main[data-route]')?.dataset.route
const rootNow=()=>current||document
const routeKey='hl-academic-visit'
const prevKey='hl-internal-link'
const navAvailable=!!(window.history?.replaceState&&window.location&&document.body)
const pageLabel=()=>{
 const data=one('main[data-route]',rootNow())?.dataset
 return data?{p:data.route,zh:data.originZh,en:data.originEn}:null
}
function returnPath(path){
 if(!path||typeof path!=='string')return false
 try{
   const u=new URL(path,location.href)
   return u.origin===location.origin&&u.protocol===location.protocol&&
    (isPreview?u.pathname===location.pathname&&/^#\/[a-z0-9/-]+(?:~[a-z0-9-]+)?$/.test(u.hash||'#/home'):
    /(?:\/|\/index\.html)$/.test(u.pathname))
 }catch{return false}
}
function markOrigin(page,link){
 if(!page||!link)return null
 return {...page,path:location.href,hops:1}
}
function putArrival(dest,from){
 try{sessionStorage.setItem(prevKey,JSON.stringify({dest,from,when:Date.now()}))}catch{}
}
function takeArrival(){
 try{
  const raw=sessionStorage.getItem(prevKey)
  if(!raw)return null
  sessionStorage.removeItem(prevKey)
  const data=JSON.parse(raw)
  if(data.dest===location.href&&Date.now()-data.when<15000&&returnPath(data.from.path))return data.from
 }catch{}
 return null
}
function showWayBack(from){
 const sameTab=from&&returnPath(from.path)&&from.p!==pageNow()
 for(const link of all('a[data-retrace]',rootNow())){
   if(!link.dataset.initial)link.dataset.initial=link.getAttribute('href')
   const matches=sameTab&&link.dataset.retrace===from.p
   if(matches)link.dataset.originHref=from.path
   else delete link.dataset.originHref
   const applies=matches&&(!edition||new URL(from.path).pathname===new URL(link.dataset.initial,location.href).pathname)
   link.dataset.fromOrigin=applies?'1':'0'
   link.classList.toggle('retrace',!!applies)
   link.setAttribute('href',applies?from.path:link.dataset.initial)
 }
 const a=one('[data-return]',rootNow())
 if(!a)return
 if(!a.dataset.originalHref){
   a.dataset.originalHref=a.getAttribute('href')
   a.dataset.titleZh=one('.zh',a).textContent
   a.dataset.titleEn=one('.en',a).textContent
 }
 a.dataset.fromOrigin=sameTab?'1':'0'
 a.setAttribute('href',sameTab?from.path:a.dataset.originalHref)
 one('.zh',a).textContent=sameTab?from.zh:a.dataset.titleZh
 one('.en',a).textContent=sameTab?from.en:a.dataset.titleEn
 a.title=one(html.dataset.lang==='zh'?'.zh':'.en',a).textContent
 // Inside an essay the chapter menu remains within reach. Its last line returns
 // a reader to the paper or research note they came from, including its position.
 const exit=one('.toc .toc-home',rootNow())
 if(exit){
   if(!exit.dataset.siteHref){
     exit.dataset.siteHref=exit.getAttribute('href')
     exit.dataset.siteZh=one('.zh',exit).textContent
     exit.dataset.siteEn=one('.en',exit).textContent
   }
   const related=sameTab&&/^(papers|notes)\//.test(from.p)
   exit.setAttribute('href',related?from.path:exit.dataset.siteHref)
   exit.classList.toggle('retrace',!!related)
   one('.zh',exit).textContent=related?'返回'+from.zh:exit.dataset.siteZh
   one('.en',exit).textContent=related?'Back to '+from.en:exit.dataset.siteEn
   exit.setAttribute('aria-label',one(html.dataset.lang==='zh'?'.zh':'.en',exit).textContent)
 }
}
// Footnotes can be cited several times. Only a real call from the text
// installs a return, scoped to this specific history entry, never to a URL.
function citationReturn(id){
 const root=rootNow()
 const active=one('button.from-reference',root)
 if(active?.dataset.id===id)return
 active?.remove()
 if(!id||!/^thermal-ref-[1-8]$/.test(id))return
 const ref=document.getElementById(id)
 if(!ref||!root.contains(ref)||!ref.nextElementSibling?.classList.contains('source'))return
 const button=document.createElement('button')
 button.type='button'
 button.className='from-reference'
 button.dataset.id=id
 button.innerHTML='<span aria-hidden="true">↩</span> <span class="zh" lang="zh-Hans">返回引文</span><span class="en" lang="en">Back to text</span>'
 button.onclick=()=>{
  const trip=isPreview?visit:staticVisit
  if(trip?.cite!==id)return
  if(trip.repeat){
   const source=trip.repeat
   delete trip.cite
   delete trip.repeat
   citationReturn(null)
   restoreScreen(source)
   progress()
   if(isPreview)checkpoint()
   else keepStatic()
  }else if(window.history.length>1)window.history.back()
 }
 ref.nextElementSibling.append(button)
}
function visibleSource(parent,index){
 const a=Number.isInteger(index)?all('a[href]',parent)[index]:null
 if(!a||!a.isConnected)return null
 if(a.getClientRects().length)return a
 if(a.matches('.ref-mark')){
   // A paired paragraph may have been translated while reading the reference.
   const para=a.closest('[data-para]')
   if(para)return all('.ref-mark',para).find(b=>b.href===a.href&&b.getClientRects().length)
 }
 if(a.closest('.toc'))return one('summary',a.closest('.toc'))
 return null
}
function chooseFocus(parent,index){
 const a=visibleSource(parent,index)
 if(!a||!a.getClientRects().length)return false
 const box=a.getBoundingClientRect()
 if(box.bottom<0||box.top>innerHeight)return false
 a.focus({preventScroll:true})
 return document.activeElement===a
}
let returnedLink=null
function focusNearText(){
 const y=sightLine()
 const tree=rootNow()
 const near=article?flow.find(el=>el.getBoundingClientRect().bottom>y):
     all('h1,h2,h3,.claim,.abstract,.tools,.note-item,.work,.entryrow',tree)
          .find(el=>el.getBoundingClientRect().bottom>y&&el.getBoundingClientRect().top<innerHeight)
 if(near&&near.getBoundingClientRect().top<innerHeight&&!near.matches('a,button')){
  near.setAttribute('tabindex','-1')
  near.focus({preventScroll:true})
 }else one('main',tree)?.focus?.({preventScroll:true})
}
// A browser can restore an old link after the reader has already scrolled
// several screens away. Preserve native Tab order but restart it at the text.
document.addEventListener?.('keydown',e=>{
 if(e.key!=='Tab'||!returnedLink||e.ctrlKey||e.altKey||e.metaKey)return
 const last=returnedLink
 returnedLink=null
 if(document.activeElement!==last||last.closest('dialog,.toc'))return
 const box=last.getBoundingClientRect()
 if(box.bottom<0||box.top>innerHeight)focusNearText()
},true)
function restoreScreen(st,focus=true){
 if(!st)return
 if(st.fold){
  for(const [i,d] of all('details:not(.toc)',rootNow()).entries()){
   const open=st.fold.includes(i)
   if(d.open!==open)d.open=open
  }
 }
 window.scrollTo(0,st.y)
 returnToStory(st.pos)
 if(st.pin&&(!st.pos||!article)){
  const a=visibleSource(rootNow(),st.link)
  if(a?.getClientRects().length){
   let goal=st.pin.top
   if(innerHeight!==st.pin.h||innerWidth!==st.pin.w)goal=Math.min(innerHeight*.68,Math.max(54,goal))
   const delta=a.getBoundingClientRect().top-goal
   if(Math.abs(delta)>1)window.scrollBy(0,delta)
  }
 }
 if(focus){
  returnedLink=null
  if(chooseFocus(rootNow(),st.link))returnedLink=document.activeElement
  else if(navAvailable&&window.scrollY>innerHeight*.5&&typeof document.activeElement!=='undefined')focusNearText()
  else one('main',rootNow())?.focus?.({preventScroll:true})
 }
}
function saveDeparture(a){
 const link=all('a[href]',rootNow()).indexOf(a)
 const top=a.getBoundingClientRect().top
 const pin=a.getClientRects().length&&top<innerHeight&&top>-2?{top,h:innerHeight,w:innerWidth}:null
 const fold=all('details:not(.toc)',rootNow()).map((el,i)=>el.open?i:-1).filter(i=>i>=0)
 return {link,pin,fold,y:window.scrollY,pos:article?positionInStory():null,
   parallel:!!one('.abstract.is-paired',rootNow())}
}
let pending=null,staticVisit=null
function openVisit(reset){
 if(!bookHistory)return null
 const stored=bookHistory.state?.reading
 const page=current.dataset.view, hash=location.hash
 const known=stored && stored.page===page && stored.hash===hash
 const id=known?stored.id:session+'-'+(++serial)
 const saved=known&&!reset?(visits.get(id)||stored):null
 const arrival=known?stored:(pending?.hash===hash?pending:null)
 const from=arrival?.from||null
 pending=null
 visit={id,page,hash,from,cite:arrival?.cite,repeat:arrival?.repeat,y:0,pos:null}
 visits.delete(id)
 visits.set(id,visit)
 if(visits.size>96)visits.delete(visits.keys().next().value)
 return saved
}
function checkpoint(){
 if(!visit||visit.hash!==location.hash||turn)return
 try{
   const state=bookHistory.state
   bookHistory.replaceState({...state,reading:{...visit}},'')
 }catch{} // Plain anchor links remain operational in restricted file readers.
}
if(bookHistory){
 bookHistory.scrollRestoration='manual'
 window.addEventListener('pagehide',checkpoint)
 document.addEventListener('scrollend',checkpoint)
}
const sameDocument=(a)=>a.pathname===location.pathname&&a.search===location.search
const isPlainClick=e=>!e.defaultPrevented&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&!e.button
// An explicit Cite link opens that record immediately. Ordinary reading
// and links to the whole PDF / resources row never expand the panel.
function revealCitation(target){
 if(!target?.id?.startsWith('cite-')||!target.matches?.('summary'))return false
 const panel=target.closest('details.citetools')
 if(!panel)return false
 panel.open=true
 panel.closest('.tools').scrollIntoView({block:'start'})
 target.focus({preventScroll:true})
 return true
}
function beforeTravel(e){
 if(!isPlainClick(e))return
 const a=e.target.closest?.('a[href]')
 if(!a||a.target||a.hasAttribute('download'))return
 if(a.classList?.contains('skip')){
  e.preventDefault()
  const start=one('main',rootNow())
  start?.focus({preventScroll:true})
  start?.scrollIntoView({block:'start'})
  return
 }
 const route=pageNow()
 if(!route||!returnPath(a.href))return
 const memory=isPreview?visit:staticVisit
 if((a.hasAttribute('data-return')||a.classList?.contains('retrace'))&&memory?.from&&a.href===memory.from.path&&memory.from.hops>0&&memory.from.hops<window.history.length){
  const dest=memory.from
  e.preventDefault()
  progress()
  if(isPreview){Object.assign(visit,saveDeparture(a));checkpoint()}
  else saveStatic(a)
  window.history.go(-dest.hops)
  return
 }
 if(a.classList?.contains('cite-jump')&&sameDocument(a)&&location.hash===a.hash){
  if(revealCitation(document.getElementById(a.hash.split(/[~#]/).at(-1)))){
   e.preventDefault()
   progress()
   if(isPreview)checkpoint()
   else keepStatic()
   return
  }
 }
 const cite=a.matches('.ref-mark')?a.hash.split(/[~#]/).at(-1):null
 if(cite&&memory&&sameDocument(a)&&location.hash===a.hash){
  // The reader scrolled back without using Back, then followed the same
  // reference from another paragraph. The browser would not fire hashchange.
  e.preventDefault()
  memory.repeat=saveDeparture(a)
  memory.cite=cite
  citationReturn(cite)
  const target=document.getElementById(cite)
  target?.scrollIntoView()
  target?.focus({preventScroll:true})
  progress()
  if(isPreview)checkpoint()
  else keepStatic()
  return
 }
 if(isPreview&&sameDocument(a)&&location.hash===a.hash){
  e.preventDefault()
  go(true,true)
  return
 }
 const nextPage=isPreview?a.hash.slice(2).split('~')[0]:null
 const within=isPreview?nextPage===route:sameDocument(a)
 const from=within?(memory?.from?{...memory.from,hops:memory.from.hops+1}:null):markOrigin(pageLabel(),a)
 if(isPreview&&visit){
  progress()
  Object.assign(visit,saveDeparture(a))
  checkpoint()
  pending={hash:a.hash,from,cite}
 }else if(!isPreview){
  saveStatic(a)
  if(within)pending={hash:a.hash,from,cite}
  else if(from)putArrival(a.href,from)
 }
}
function keepStatic(){
 if(!staticVisit)return
 try{window.history.replaceState({...window.history.state,[routeKey]:staticVisit},'')}catch{}
}
function saveStatic(a){
 if(!staticVisit)return
 Object.assign(staticVisit,saveDeparture(a))
 keepStatic()
}
function departingPage(){
 if(!staticVisit||staticVisit.hash!==location.hash)return
 const y=window.scrollY
 if(staticVisit.y===undefined||Math.abs(y-staticVisit.y)>3){
  staticVisit.y=y
  staticVisit.pos=article?positionInStory():null
  staticVisit.fold=all('details:not(.toc)',rootNow()).map((d,i)=>d.open?i:-1).filter(i=>i>=0)
  staticVisit.pin=null
  staticVisit.link=null
  keepStatic()
 }
}
function landStatic(event){
 if(event?.type==="hashchange"&&followMovedNote())return
 if(event?.persisted){
  const storedLang=edition?html.dataset.lang:get(preference)
  const hasLang=new URLSearchParams(location.search).has('lang')
  if(!hasLang&&setting(storedLang)&&storedLang!==html.dataset.lang)language(storedLang)
  const savedLight=get('night'),savedSize=Number(get('size'))
  if(savedLight!==null)light(savedLight==='1')
  if(savedSize>=16&&savedSize<=26)resize(savedSize)
 }
 const stored=window.history.state?.[routeKey]
 const seen=stored&&stored.p===pageNow()&&stored.hash===location.hash
 const from=seen?stored.from:pending?.hash===location.hash?pending.from:null
 staticVisit=seen?stored:{p:pageNow(),hash:location.hash,from,cite:pending?.hash===location.hash?pending.cite:null}
 pending=null
 showWayBack(from)
 citationReturn(staticVisit.cite)
 if(seen&&stored.y!==undefined)restoreScreen(stored)
 else if(location.hash){
  const target=document.getElementById(location.hash.slice(1))
  if(target?.closest('details.source-list'))target.closest('details.source-list').open=true
  if(target&&!revealCitation(target)){target.setAttribute('tabindex','-1');target.focus({preventScroll:true})}
 }
 keepStatic()
 progress()
}
function followMovedNote(){
 if(isPreview||!pageNow()?.startsWith('papers/'))return false
 const id=pageNow().split('/')[1]
 if(!['#note-'+id,'#heading-'+id].includes(location.hash))return false
 const link=one('a.to-note')
 if(!link)return false
 const dest=new URL(link.href)
 if(new URL(location.href).searchParams.get('preview')==='1')dest.searchParams.set('preview','1')
 location.replace(dest.href)
 return true
}
if(followMovedNote())return
if(navAvailable){
 document.addEventListener('click',beforeTravel)
 if(!isPreview&&pageNow()){
  const origin=takeArrival()
  if(origin)pending={hash:location.hash,from:origin}
  window.addEventListener('pagehide',departingPage)
  window.addEventListener('pageshow',landStatic)
  window.addEventListener('hashchange',landStatic)
  if(edition)window.addEventListener('hashchange',()=>{
    const a=one('a.language')
    if(a)a.hash=location.hash
  })
 }
}


function go(moveFocus=false,ignoreRestore=false){
 const modal=one('.reader-dialog[open]')
 if(modal)modal.close()
 if(isPreview){
   let [route,to,oldTarget]=location.hash.slice(2).split('~')
   if(to==='/'+route&&oldTarget&&views.some(v=>v.dataset.view===route&&v.contains(document.getElementById(oldTarget)))){
     to=oldTarget
     try{bookHistory?.replaceState(null,'','#/'+route+'~'+to)}catch{}
   }
   if(route.startsWith('papers/')&&to==='note-'+route.split('/')[1]){
     const note='notes/'+route.split('/')[1]
     if(views.some(v=>v.dataset.view===note)){
       route=note
       to=null
       try{bookHistory?.replaceState(null,'','#/'+route)}catch{}
     }
   }
   const previous=current
   current=views.find(v=>v.dataset.view===route)||views[0]
   for(const view of views)view.hidden=view!==current
   // Decode the active reading view only. The last two essay covers must also
   // be present when jumping to a section, printing or viewing the full page.
   if(previous!==current)for(const image of all('img[loading="lazy"]',current)){
     if(image.getAttribute('src')?.startsWith('data:image/')){
       image.decoding='sync'
       image.loading='eager'
     }
   }
   html.dataset.story=one('.prose',current)?'on':'off'
   document.title=(html.dataset.lang==='zh'?current.dataset.tabZh:current.dataset.tabEn)||current.dataset.title
   const heading=to&&document.getElementById(to)
   const bibliography=heading?.closest?.('.source-list')
   const saved=openVisit(ignoreRestore)
   showWayBack(visit?.from)
   citationReturn(visit?.cite)
   const abstract=one('.paper .abstract',current)
   if(abstract&&(saved||previous!==current)){
     abstract.dispatchEvent(new CustomEvent('edition:parallel',{detail:!!saved?.parallel}))
   }
   if(!saved&&previous!==current){
     for(const panel of all('details[open]:not(.toc)',current))panel.open=false
     const toc=one('details.toc',current)
     if(toc)toc.open=!!rail.matches
   }
   if(saved&&current.dataset.view===saved.page){
     findArticle()
     restoreScreen(saved,moveFocus)
     if(saved.link!==undefined)Object.assign(visit,{link:saved.link,pin:saved.pin,fold:saved.fold,parallel:!!saved.parallel})
   }else if(heading&&current.contains(heading)&&revealCitation(heading)){
     // Focus remains on the native summary. Its next Tab goes to BibTeX.
   }else if(heading&&current.contains(heading)){
     if(bibliography)bibliography.open=true
     heading.scrollIntoView()
     // A shared link to a chapter or a paper's reading controls is also a
     // first arrival. Keep the next Tab at the destination, not at the masthead.
     heading.setAttribute?.('tabindex','-1')
     heading.focus?.({preventScroll:true})
   }else{
     if(moveFocus)one('main',current)?.focus?.({preventScroll:true})
     window.scrollTo(0,0)
   }
 }
 findArticle()
 progress()
 checkpoint()
}
window.addEventListener('scroll',progress,{passive:true})
window.addEventListener('hashchange',()=>go(true))
// A reader may pass through two layout breakpoints in one turn of a phone.
// Preserve a paragraph and a fraction inside it, not a page percentage. No disk log.
function reflow(){
 const width=innerWidth
 if(!article||width===layoutWidth){progress();return}
 const mark=turn?.mark||readingMark
 layoutWidth=width
 if(!mark){progress();return}
 const task=turn={mark,article}
 const sync=()=>{
   if(turn!==task||article!==task.article)return
   const y=mark.heading?Math.min(mark.line,sightLine()):sightLine()
   returnToStory({...mark,line:y})
 }
 sync()
 const settled=()=>{
   if(turn!==task)return
   sync()
   turn=null
   progress()
 }
 // Let the sticky table of contents and the new default font settle too.
 if(window.requestAnimationFrame)window.requestAnimationFrame(()=>window.requestAnimationFrame(settled))
 else settled()
}
window.addEventListener('resize',reflow)
window.addEventListener('load',progress)
go()
const pdf=one('#full-pdf')
if(pdf && typeof URL.createObjectURL==='function'){
 try{
   const bytes=Uint8Array.from(atob(pdf.textContent),s=>s.charCodeAt(0))
   const u=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
   for(let a of all('a.pdf')){a.href=u;a.target='_blank';a.rel='noopener'}
 }catch{} // The link still leads to the versioned repository record.
}
for(let b of languageControls())b.onclick=event=>{
 if(b.tagName==='A'){
   if(!isPlainClick(event))return
   event.preventDefault()
 }
 const section=b.closest?.('.implication')
 const top=section?.getBoundingClientRect().top
 adjust(()=>language(html.dataset.lang==='zh'?'en':'zh',true))
 if(section)window.scrollBy(0,section.getBoundingClientRect().top-top)
 progress()
}
for(let b of all('button.night'))b.onclick=()=>light(!night,true)
for(let b of all('.totop'))b.onclick=()=>{
 window.scrollTo(0,0)
 const start=all('.story-path [data-return],header .brand,header nav a,main',rootNow()).find(a=>a.getClientRects().length&&a.tagName!=='MAIN')||one('main',rootNow())
 start?.focus?.({preventScroll:true})
}
for(let b of all('[data-size]'))b.onclick=()=>{
 adjust(()=>resize(size+Number(b.dataset.size),true))
}
for(const panel of all('details.skim,details.citetools,details.calculation,details.archive,details.source-list')){
 panel.addEventListener('keydown',ev=>{
   if(ev.key!=='Escape'||!panel.open)return
   ev.preventDefault()
   panel.open=false
   one('summary',panel)?.focus()
 })
}
for(const b of all('button.copy-address')){
 const label=b.innerHTML
 let timer=null
 b.onclick=async()=>{
   const a=one('a[href^="mailto:"]',b.parentNode)
   if(!a)return
   let copied=false
   try{await navigator.clipboard.writeText(a.textContent);copied=true}
   catch{
     const range=document.createRange()
     range.selectNodeContents(a)
     const selection=window.getSelection()
     selection.removeAllRanges()
     selection.addRange(range)
     try{copied=document.execCommand('copy')}catch{}
   }
   b.innerHTML=copied?'<span class="zh" lang="zh-Hans">已复制</span><span class="en" lang="en">Copied</span>':'<span class="zh" lang="zh-Hans">请手动复制</span><span class="en" lang="en">Copy selection</span>'
   if(timer!==null)clearTimeout(timer)
   timer=setTimeout(()=>b.innerHTML=label,2100)
 }
}
for(let b of all('.bib')){
 const label=b.innerHTML
 let timer=null
 b.onclick=async()=>{
   const pre=one('pre',b.closest('.paper'))
   if(!pre)return
   let copied=false
   try{
     await navigator.clipboard.writeText(pre.textContent)
     copied=true
   }catch{
     const disclosure=pre.closest?.('details')||pre.parentNode
     disclosure.open=true
     const range=document.createRange()
     range.selectNodeContents(pre)
     const sel=window.getSelection()
     sel.removeAllRanges()
     sel.addRange(range)
     try{copied=document.execCommand('copy')}catch{}
     if(!copied)pre.scrollIntoView({block:'center'})
   }
   b.innerHTML=copied?'<span class="zh" lang="zh-Hans">已复制</span><span class="en" lang="en">Copied</span>':'<span class="zh" lang="zh-Hans">请手动复制</span><span class="en" lang="en">Copy selection</span>'
   if(timer!==null)clearTimeout(timer)
   timer=setTimeout(()=>b.innerHTML=label,2100)
 }
}
// The target, thermodynamic state and two histories remain fixed.
// Change the independently given support, the section or the recorder.
const plates=all('details.plate')
for(const plate of plates){
 const summary=one('summary',plate)
 const closeOthers=()=>{for(const other of plates)if(other!==plate&&other.open)other.open=false}
 summary?.addEventListener('click',()=>{
   if(plate.open)return
   // In a stacked list closing an earlier study may move this heading.
   const entry=plate.closest('.inquiry')
   const before=entry?.querySelector('h3')?.getBoundingClientRect().top
   closeOthers()
   if(Number.isFinite(before)){
     const drift=entry.querySelector('h3').getBoundingClientRect().top-before
     if(Math.abs(drift)>1)window.scrollBy(0,drift)
   }
 })
 plate.addEventListener?.('keydown',ev=>{
   if(plate.open&&ev.key==='Escape'){
     ev.preventDefault()
     plate.open=false
     summary?.focus({preventScroll:true})
   }
 })
 const controls=one('.experiment',plate)
 const radios=all('input[type="radio"]',controls)
 const layers=all('[data-layer]',plate),axes=all('[data-axis]',plate)
 const results=all('[data-result]',plate)
 function redraw(){
   const state=(plate.open?radios.find(r=>r.checked):radios.find(r=>r.defaultChecked))?.value||radios[0].value
   for(const layer of layers)layer.setAttribute('opacity',layer.dataset.layer===state?'1':'0')
   for(const axis of axes){
    const shown=state==='both'||axis.dataset.axis===state
    axis.setAttribute('opacity',shown?'1':'0')
   }
   for(const mark of all('[data-projections]',plate))mark.setAttribute('opacity',state==='energy'?'0':'1')
   for(const caption of all('[data-section]',plate))caption.hidden=caption.dataset.section!==state
   for(const text of results)text.hidden=text.dataset.result!==state
 }
 for(const radio of radios)radio.onchange=redraw
 controls.hidden=false
 plate.ontoggle=()=>{
   if(plate.open)closeOthers()
   redraw()
 }
 redraw()
}
})()

;
;(()=>{
 const works={"time": {"zh": ["上一刻的时间去哪了？宇宙是一台量子计算机", "https://yeruciwenrou-dotcom.github.io/zh/essays/time/"], "en": ["Where Did the Last Moment Go? The Universe Is a Quantum Computer", "https://yeruciwenrou-dotcom.github.io/essays/time/"]}, "perrin": {"zh": ["佩兰的三十秒——关于过去的可知性", "https://yeruciwenrou-dotcom.github.io/zh/essays/perrin/"], "en": ["Perrin’s Thirty Seconds — On the Knowability of the Past", "https://yeruciwenrou-dotcom.github.io/essays/perrin/"]}, "complexity": {"zh": ["何为复杂：从熵、涌现到量子电路复杂度", "https://yeruciwenrou-dotcom.github.io/zh/essays/complexity/"], "en": ["What Does It Mean to Be Complex? From Entropy and Emergence to Quantum Circuit Complexity", "https://yeruciwenrou-dotcom.github.io/essays/complexity/"]}, "thermal": {"zh": ["温度与虚时间：黑洞边缘的时间之环", "https://yeruciwenrou-dotcom.github.io/zh/essays/thermal/"], "en": ["Temperature and Imaginary Time: A Ring of Time at the Edge of a Black Hole", "https://yeruciwenrou-dotcom.github.io/essays/thermal/"]}, "lamp": {"zh": ["熵、信息、复杂度与一盏灯", "https://yeruciwenrou-dotcom.github.io/zh/essays/lamp/"], "en": ["Entropy, Information, Complexity and a Lamp", "https://yeruciwenrou-dotcom.github.io/essays/lamp/"]}, "insight": {"zh": ["从物理到信息，再到无所得之悟", "https://yeruciwenrou-dotcom.github.io/zh/essays/insight/"], "en": ["From Physics to Information and the Insight of Non-Attainment", "https://yeruciwenrou-dotcom.github.io/essays/insight/"]}},email="weiyouyeyu@foxmail.com"
 const panel=document.getElementById('share-essay')
 if(!panel)return
 const find=s=>panel.querySelector(s)
 const area=find('textarea'),status=find('[role=status]'),native=find('#native-send')
 let entry,opener,timer,zh
 const msg=(c,e)=>zh?c:e
 function say(v){
   clearTimeout(timer)
   status.textContent=v
   if(area.hidden)timer=setTimeout(()=>status.textContent='',3000)
 }
 function close(){
   if(typeof panel.close==='function')panel.close()
   else{panel.removeAttribute('open');opener?.focus()}
 }
 panel.addEventListener('close',()=>{area.hidden=true;area.value='';say('')})
 window.addEventListener('hashchange',()=>{if(panel.open)close()})
 find('.share-close').onclick=close
 panel.addEventListener('click',e=>{
   if(e.target!==panel)return
   const r=panel.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
 })
 find('#terms').onclick=e=>{
   const link=opener?.closest('.view')?.querySelector('footer .rights-link')||document.querySelector('footer .rights-link')
   if(link){e.preventDefault();e.stopPropagation();close();link.click()}else close()
 }
 function selectText(txt){
   area.hidden=false;area.value=txt;area.focus({preventScroll:true});area.select()
   area.setSelectionRange(0,txt.length)
 }
 for(const el of panel.querySelectorAll('[data-copy]')){
   el.onclick=async()=>{
     const type=el.dataset.copy,txt=entry[type],snapshot=entry
     say('')
     area.hidden=true;let success=false
     try{await navigator.clipboard.writeText(txt);success=true}catch{}
     if(!panel.open||entry!==snapshot)return
     if(!success){
       selectText(txt)
       try{success=document.execCommand('copy')}catch{}
     }
     if(success){
       area.hidden=true;el.focus({preventScroll:true})
       say(({url:msg('原文链接已复制','Link copied'),source:msg('出处已复制','Citation copied'),email:msg('邮箱已复制','Email copied')})[type])
     }else{
       say(msg('请手动复制','Copy selected text'))
       area.scrollIntoView({block:'nearest'})
     }
   }
 }
 native.onclick=async()=>{
   const {title,url}=entry
   try{await navigator.share({title,url})}catch(e){
     if(e.name!=='AbortError')say(msg('请复制原文链接','Please copy the link'))
   }
 }
 for(const b of document.querySelectorAll('[data-essay] .reprint')){
   b.onclick=()=>{
     opener=b;zh=document.documentElement.dataset.lang==='zh'
     const info=works[b.closest('[data-essay]').dataset.essay]
     const [title,url]=info[zh?'zh':'en']
     const source=msg('刘洪政：《'+title+'》','HongZheng Liu, “'+title+'”')+'\n'+url
     entry={title,url,source,email}
     const address=find('#share-address')
     const u=new URL(url),host=document.createElement('span')
     host.textContent=u.origin
     address.replaceChildren(host,document.createElement('wbr'),u.pathname)
     const subject=msg('商业使用授权 · 《'+title+'》','Commercial use of “'+title+'”')
     const body=msg('洪政，你好！\n\n我想与你商谈以下随笔的商业使用授权。\n\n'+source+'\n\n拟刊载平台或出版物：\n使用方式：\n署名及联系方式：','Dear HongZheng,\n\nI would like to discuss permission to use the following essay commercially.\n\n'+source+'\n\nPublication or platform: \nIntended use: \nName and contact details: ')
     find('#reprint-mail').href='mailto:'+email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body.replace(/\n/g,'\r\n'))
     const heading=b.closest('[data-essay]').querySelector(zh?'h1 .zh':'h1 .en')
     find('#share-name').replaceChildren(heading.cloneNode(true))
     find('.share-close').setAttribute('aria-label',msg('关闭','Close'))
     area.setAttribute('aria-label',msg('待复制的内容','Text to copy'))
     native.hidden=typeof navigator.share!=='function'
     area.hidden=true;say('')
     if(typeof panel.showModal==='function'){panel.showModal();find('button[data-copy=url]').focus({preventScroll:true})}
     else{panel.setAttribute('open','');find('button[data-copy=url]').focus()}
     panel.scrollTop=0
   }
 }
})()

;
;(() => {
  'use strict'
  const origin = 'https://yeruciwenrou-dotcom.github.io'
  if (location.origin !== origin || window.top !== window.self) return
  const path = location.pathname.replace(/index\.html$/, '').replace(/^\/zh\//, '/')
  if (!/^\/(?:rights\/|about\/|research\/|resources\/|(?:essays|papers|notes)\/(?:[a-z0-9-]+\/)?)?$/.test(path)) return
  const key = 'umami.disabled'
  const privateMode = navigator.globalPrivacyControl || navigator.doNotTrack === '1'
  function excluded() {
    try { return privateMode || !!localStorage.getItem(key) }
    catch { return true }
  }

  // Accessible even if the tracker is blocked. Opening the preference never counts.
  const preferences = path === '/about/' && location.hash === '#privacy'
  if (path === '/about/') {
    const panel = document.createElement('details')
    panel.id = 'privacy'
    panel.className = 'wrap'
    panel.style.cssText = 'margin-top:2rem;color:var(--soft);font:normal .875rem/1.7 var(--ui)'
    panel.innerHTML = `
      <summary style="text-decoration:underline;text-underline-offset:.25em;padding:.55rem 0">
        <span class="zh" lang="zh-Hans">隐私与访问统计</span><span class="en" lang="en">Privacy and analytics</span>
      </summary>
      <p style="max-width:66ch"><span class="zh" lang="zh-Hans">本站使用 Umami Cloud 统计页面浏览、显示语言、来源网站和部分链接点击，不使用统计 Cookie。下方选择只保存在当前浏览器中。</span><span class="en" lang="en">This site uses Umami Cloud to count page views, display languages, referring sites and selected link clicks without analytics cookies. Your choice applies only to this browser.</span></p>
      <label style="display:inline-block;padding:.65rem 0;cursor:pointer"><input type="checkbox">
        <span class="zh" lang="zh-Hans">不统计此浏览器的访问</span><span class="en" lang="en">Exclude my visits in this browser</span>
      </label>
      <p role="status"></p>`
    const box = panel.querySelector('input')
    const status = panel.querySelector('[role=status]')
    function sync() {
      box.checked = excluded()
      box.disabled = !!privateMode
      status.innerHTML = privateMode ? '<span class="zh" lang="zh-Hans">已遵循浏览器的隐私设置。</span><span class="en" lang="en">Your browser’s privacy setting is in effect.</span>' : ''
    }
    box.onchange = () => {
      try {
        if (box.checked) localStorage.setItem(key, '1')
        else localStorage.removeItem(key)
        sync()
      } catch {
        sync()
        status.innerHTML = '<span class="zh" lang="zh-Hans">浏览器无法保存设置。</span><span class="en" lang="en">This browser could not save the setting.</span>'
      }
    }
    window.addEventListener('pageshow', sync)
    window.addEventListener('storage', sync)
    sync()
    document.querySelector('footer.wrap')?.before(panel)
    if (preferences) { panel.open = true; panel.scrollIntoView() }
  }
  if (preferences || excluded() || new URLSearchParams(location.search).has('preview')) return

  // Never forward arbitrary query strings, fragments, link text or referrer paths.
  const lang = () => document.documentElement.dataset.lang === 'zh' ? 'zh' : 'en'
  const initial = lang()
  let referrer = ''
  try {
    const from = new URL(document.referrer)
    if (/^https?:$/.test(from.protocol) && from.origin !== origin) referrer = from.origin + '/'
  } catch {}
  const tracker = document.createElement('script')
  tracker.src = 'https://cloud.umami.is/script.js'
  tracker.async = true
  tracker.referrerPolicy = 'no-referrer'
  tracker.dataset.websiteId = '410793b0-874d-42ed-9ada-18872c3910a1'
  tracker.dataset.autoTrack = 'false'
  tracker.dataset.domains = location.hostname
  tracker.dataset.doNotTrack = 'true'
  function send(name, data = {}, language = lang()) {
    if (excluded()) return
    try {
      const result = window.umami.track(props => ({
        website: props.website, hostname: location.hostname, title: document.title,
        url: path + '?lang=' + language, referrer, language: props.language, screen: props.screen,
        ...(name ? { name, data: { ...data, lang: language } } : {})
      }))
      result?.catch?.(() => {})
    } catch {} // Analytics must never block navigation or reading.
  }
  function action(event) {
    if (event.type === 'auxclick' && event.button !== 1) return
    const link = event.target.closest?.('a[href], button')
    if (!link) return
    if (link.matches('.language')) return send('language-switch')
    if (link.matches('button.bib')) return send('citation-click', { action: 'copy' })
    if (link.matches('a[download$=".bib"]')) return send('citation-click', { action: 'export' })
    if (!link.href || !/^https?:$/.test(link.protocol)) return
    const dest = link.pathname.replace(/index\.html$/, '').replace(/^\/zh\//, '/')
    if (link.origin === origin) {
      if (/\.pdf$/i.test(dest)) return send('pdf-click', { target: dest })
      if (path.startsWith('/essays/') && dest.startsWith('/papers/')) {
        const position = link.matches('.companion-title') ? 'opening' :
          link.matches('.bridge') ? 'note' : 'abstract'
        return send('essay-to-paper', { target: dest, position })
      }
      if (path.startsWith('/papers/') && dest.startsWith('/essays/') && dest !== '/essays/')
        return send('paper-to-essay', { target: dest })
      return
    }
    const host = link.hostname
    if (host === 'arxiv.org' && dest.startsWith('/pdf/')) return send('pdf-click', { target: dest })
    if (host === 'github.com' && dest.startsWith('/yeruciwenrou-dotcom/'))
      return send('code-click', { target: dest })
    if (host === 'doi.org' && dest.startsWith('/10.5281/zenodo.'))
      return send('zenodo-click', { target: dest })
    if (['ieeexplore.ieee.org','www.alphaxiv.org','arxiv.org','doi.org'].includes(host))
      return send('record-click', { host })
  }
  tracker.onload = () => {
    if (typeof window.umami?.track !== 'function') return
    // A diagnostic event checks delivery without manufacturing a pageview.
    if (path === '/about/' && location.hash === '#analytics-check') return send('site-check')
    send(null, {}, initial)
    document.addEventListener('click', action)
    document.addEventListener('auxclick', action)
  }
  document.head.appendChild(tracker)
})()

/* Controls for the standalone plate. No network or storage. */
;(()=>{
  const root=document.querySelector('[data-route="resources"]')
  if(!root)return
  const zh=()=>document.documentElement.dataset.lang==='zh'
  const count=n=>n.toLocaleString('en-US')
  const swap=(selector,flag,callback)=>{
    const figure=root.querySelector(selector),button=figure?.querySelector('.vi-swap')
    if(!button)return
    button.hidden=false
    button.addEventListener('click',()=>{
      const current=figure.classList.toggle(flag)
      if(callback)callback(figure,current)
    })
  }
  swap('figure.reset','linear')
  swap('figure.crossing','has-counts')
  const petalBox=root.querySelector('.vi-pairs')
  if(petalBox){
    const readBtn=petalBox.closest('figure').querySelector('button.vi-swap')
    petalBox.classList.add('vi-switchable')
    petalBox.addEventListener('click',()=>{if(!window.getSelection()?.toString())readBtn.click()})
  }
  swap('figure.island','sampled',(graphic,sampled)=>graphic.classList.toggle('reveal',!sampled))
  const chip=root.querySelector('figure.wiring')
  if(chip) {
    const layers=chip.querySelector('.vi-layers')
    layers.hidden=false
    const keys=[...layers.querySelectorAll('button')],out=layers.querySelector('output')
    function view(el){
      const index=el.dataset.layer
      for(const button of keys)button.setAttribute('aria-pressed',String(el===button))
      for(const trace of chip.querySelectorAll('[data-trace]'))trace.classList.toggle('fade',index!=='0' && index!==trace.dataset.trace)
      for(const pin of chip.querySelectorAll('[data-qubit]'))pin.classList.toggle('fade',index!=='0' && !pin.dataset.in.includes(index))
      out.textContent=el.dataset.total+' CZ'
    }
    for(const key of keys){
      key.addEventListener('click',()=>view(key))
      key.addEventListener('keydown',e=>{
        if(!['Home','End','ArrowRight','ArrowLeft'].includes(e.key))return
        e.preventDefault()
        const step=e.key==='ArrowRight'?1:-1
        const next=keys[e.key==='Home'?0:e.key==='End'?keys.length-1:(keys.indexOf(key)+keys.length+step)%keys.length]
        next.focus({preventScroll:true});view(next)
      })
    }
  }
  const fig=root.querySelector('figure.spectrum')
  if(!fig)return
  const rows=JSON.parse(fig.dataset.counts)
  const totals=rows.map(row=>row.reduce((a,b)=>a+b,0))
  const surface=fig.querySelector('.vi-inspect'),slider=surface.querySelector('input')
  const panel=fig.querySelector('.vi-probe'),readings=panel.querySelectorAll('b'),announcer=panel.querySelector('output')
  const pages=[...fig.querySelectorAll('.vi-bins')],buttons=panel.querySelectorAll('button')
  let active=0,preview=0,press=null
  const clamp=v=>Math.min(52,Math.max(0,Math.round(v)))
  function show(k,commit=true,announce=false) {
    k=clamp(k)
    const a=count(rows[0][k]),b=count(rows[1][k])
    if(commit)active=k
    preview=k
    const report=zh()?'未通过 '+k+' 项，图态 '+a+' 条，参考 '+b+' 条。':'W = '+k+', graph state '+a+', reference '+b+'.'
    slider.value=k;slider.setAttribute('aria-valuetext',report)
    if(announce)announcer.textContent=report
    for(const page of pages){
      const {origin,step,zero,unit}=page.dataset,base=zero.split(',').map(Number)
      const cursor=page.querySelector('.vi-cursor')
      cursor.setAttribute('transform','translate('+(+origin+k*step)+' 0)')
      cursor.setAttribute('visibility','visible')
      for(const node of cursor.querySelectorAll('[data-lane]')){
        const j=+node.dataset.lane
        const h=rows[j][k]*100*unit/totals[j]
        node.setAttribute('cy',base[j]-h)
        page.querySelector('[data-tracker="'+j+'"]').setAttribute('d','M0 '+(base[j]+3.5)+'v-'+(h+5.5))
      }
    }
    readings[0].textContent=k;readings[1].textContent=a;readings[2].textContent=b
    for(const btn of buttons)btn.setAttribute('aria-disabled',String(clamp(k+Number(btn.dataset.shift))===k))
  }
  const point=e=>{
    const p=pages.find(el=>el.getBoundingClientRect().width>0)
    if(!p)return active
    const box=p.getBoundingClientRect()
    return clamp(((e.clientX-box.left)*p.viewBox.baseVal.width/box.width-p.dataset.origin)/p.dataset.step)
  }
  surface.hidden=false;panel.hidden=false
  for(const button of buttons)button.addEventListener('click',()=>show(active+Number(button.dataset.shift),true,true))
  slider.addEventListener('input',()=>show(Number(slider.value)))
  slider.addEventListener('keydown',e=>{if(e.key==='Escape'){show(0);slider.blur()}})
  surface.addEventListener('click',e=>e.preventDefault())
  surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    if(e.pointerType==='mouse'){e.preventDefault();slider.focus({preventScroll:true})}
    press={id:e.pointerId}
    surface.setPointerCapture(e.pointerId)
    show(point(e),false)
  })
  surface.addEventListener('pointermove',e=>{
    if((!press&&e.pointerType!=='mouse')||!e.isPrimary)return
    const k=point(e);if(preview!==k)show(k,false)
  })
  surface.addEventListener('pointerup',e=>{
    if(press?.id!==e.pointerId)return
    press=null;show(point(e),true,e.pointerType!=='mouse')
  })
  surface.addEventListener('pointerleave',()=>{if(!press)show(active)})
  surface.addEventListener('pointercancel',()=>{press=null;show(active)})
  slider.addEventListener('focus',()=>show(active))
  new MutationObserver(()=>{announcer.textContent='';show(active)}).observe(document.documentElement,{attributes:true,attributeFilter:['data-lang']})
  show(0)
})()

