(()=>{
'use strict'
const one=(s,root=document)=>root.querySelector(s)
const all=(s,root=document)=>Array.from(root.querySelectorAll(s))
const get=k=>{try{return localStorage.getItem('hliu-'+k)}catch{return null}}
const put=(k,v)=>{try{localStorage.setItem('hliu-'+k,String(v));return true}catch{return false}}
const html=document.documentElement
const views=all('.view'), isPreview=views.length>0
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

// Each public URL supplies its own text, navigation and metadata, even without JavaScript.
// Keep the in-place switch so a reader can change language mid-paragraph.
const edition=one('#editions')
const editions=edition?JSON.parse(edition.textContent):null
const web=location.protocol==='https:'||location.protocol==='http:'
const langPath=v=>(v==='zh'?'/zh':'')+editions.route
function selectEdition(v){
 if(v!==html.dataset.default){
   for(const slot of all('template[data-translation]'))slot.replaceWith(slot.content)
 }
 const [title,desc]=editions.titles[v]
 document.title=title
 one('meta[name="description"]').content=desc
 const next=v==='zh'?'en':'zh'
 const label=v==='zh'?'Switch to English':'切换到中文'
 for(const b of all('.language'))b.setAttribute('aria-label',label)
 const alternate=one('a.language')
 alternate.hreflang=next==='en'?'en':'zh-Hans'
 if(!web){
   for(const a of all('a[href]')){
     const [path,fragment]=a.getAttribute('href').split('#')
     if(!/^([.a-zA-Z0-9_/-]+\/)(?:index\.html)?(?:\?lang=(?:en|zh))?$/.test(path))continue
     a.setAttribute('href',path.split('?')[0].replace(/index\.html$/,'')+'index.html?lang='+(a===alternate?next:v)+(fragment?'#'+fragment:''))
   }
   return
 }
 const loc=new URL(location.href)
 const preview=loc.searchParams.has('preview')
 if(loc.pathname.replace(/index\.html$/,'')!==langPath(v)||setting(requested)&&loc.searchParams.has('lang')){
   // Pin non-page resources before changing base directory. Article and note links
   // are already relative to the current language directory.
   for(const [sel,attr] of [['img[src]','src'],['source[srcset]','srcset'],['[data-portrait]','data-portrait'],['a.pdf[href]','href'],['link[rel="stylesheet"]','href'],['script[src*="assets/site.js"]','src']]){
     for(const node of all(sel)){
       const resource=node.getAttribute(attr)
       if(!resource.startsWith('http')&&!resource.startsWith('data:'))
         node.setAttribute(attr,new URL(resource,location.href).href)
     }
   }
   loc.pathname=langPath(v)
   if(setting(requested))loc.searchParams.delete('lang')
   window.history.replaceState(window.history.state,'',loc.href)
   const canonical=one('link[rel="alternate"][hreflang="'+(v==='en'?'en':'zh-Hans')+'"]').href
   one('link[rel="canonical"]').href=canonical
   for(const [key,value] of Object.entries({title,description:desc,url:canonical,site_name:v==='zh'?'刘洪政':'HongZheng Liu'})){
     one('meta[property="og:'+key+'"]').content=value
   }
 }
 alternate.setAttribute('href',langPath(next)+(preview?'?preview=1':'')+location.hash)
 if(preview){
   for(const a of all('a[href]')){
     const href=a.getAttribute('href')
     if(!/^[.a-zA-Z0-9_/-]+\/(?:#.*)?$/.test(href))continue
     a.setAttribute('href',href.replace(/\/(?=#|$)/,'/?preview=1'))
   }
 }
}

function language(v,remember=false){
 html.dataset.lang=v
 html.lang=v==='en'?'en':'zh-Hans'
 const saved=!isPreview && remember && put(preference,v)
 for(const b of all('button.language')) b.setAttribute('aria-label',v==='zh'?'Switch to English':'切换到中文')
 for(const el of all('[data-alt-en]')){
   const key=el.tagName==='IMG'?'alt':'aria-label'
   if(!el.dataset.altZh)el.dataset.altZh=el.getAttribute(key)
   el.setAttribute(key,v==='zh'?el.dataset.altZh:el.dataset.altEn)
 }
 if(editions){selectEdition(v);return}
 if(!isPreview){
   const carry=location.protocol==='file:'||(remember&&!saved)
   for(const anchor of all('a[href]')){
     const path=anchor.getAttribute('href')
     const [route,fragment]=path.split('#')
     if(/^[.a-zA-Z0-9_/-]+\/(?:index\.html)?(?:\?lang=(?:en|zh))?$/.test(route)){
       // The public links exactly match the slash URLs in the sitemap.
       // A desktop file reader needs an explicit index file.
       const dir=route.split('?')[0].replace(/index\.html$/,'')
       const entry=location.protocol==='file:'?'index.html':''
       anchor.setAttribute('href',dir+entry+(carry?'?lang='+v:'')+(fragment?'#'+fragment:''))
     }
   }
   if(remember && setting(requested) && location.protocol!=='file:' && window.history?.replaceState){
     const url=new URL(location.href)
     url.searchParams.set('lang',v)
     window.history.replaceState(window.history.state,'',url.href)
   }
 }
}
// The static pages carry normal fragment links. In the private offline proof,
 // enhance plain routes only when the script is running.
if(isPreview){
 for(const link of all('a[data-note]')){
   link.setAttribute('href',link.getAttribute('href')+'~'+link.dataset.note)
   link.addEventListener('click',()=>{
     if(location.hash===link.getAttribute('href'))go(true,true)
   })
 }
}
const preferred=isPreview?null:get(preference)
const useSaved=!editions||(location.pathname==='/'&&!new URLSearchParams(location.search).has('preview'))
language([requested,useSaved?preferred:null,html.dataset.default,isPreview?'zh':'en'].find(setting), !isPreview&&setting(requested))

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
 const anchor=target.id==='time-note-1'?{endnote:true}:target.dataset.plate?{plate:target.dataset.plate}:{n:target.dataset.para}
 if(r.top>line)return {...anchor,part:0,line:r.top}
 return {...anchor,part:(line-r.top)/Math.max(1,r.height),line}
}
function returnToStory(pos){
 if(!pos||!article)return
 const block=pos.endnote ? one('#time-note-1',article) : pos.plate ? all('[data-plate]',article).find(el=>el.dataset.plate===pos.plate) :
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
function light(val,save=false){
 night=val
 html.dataset.reading=night?'night':'paper'
 if(save)put('night',night?'1':'0')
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
   percent=Math.min(1,Math.max(0,(innerHeight-r.top)/Math.max(r.height,1)))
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
   }
 }
 one('#progress').style.transform='scaleX('+percent+')'
 // The hash can change before the outgoing view receives its final scroll.
 if(visit && visit.hash===location.hash && !turn && (!article || layoutWidth===innerWidth)){
   visit.y=window.scrollY
   visit.pos=article?readingMark:null
 }
}
function findArticle(){
 const root=current||document
 const next=one('.prose',root)
 html.dataset.story=next?'on':'off'
 if(next!==article){
   menu[active]?.removeAttribute('aria-current')
   article=next
   flow=article?all('[data-para],[data-plate]',article):[]
   const endnote=article&&one('#time-note-1',article)
   if(endnote)flow.push(endnote)
   hasLeaf=!!(article&&one('.front-leaf',article))
   readingMark=turn=null
   layoutWidth=innerWidth
   menu=article?all('.toc a',root):[]
   sections=article?all('h2[id]',article):[]
   active=-1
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
 if(isPreview){
   const k=a.closest('.view').dataset.view
   a.setAttribute('href','#/'+k+'~'+a.getAttribute('href').slice(1))
 }
 a.addEventListener('click',()=>{
   if(!rail.matches)a.closest('.toc').open=false
 })
}
// A Back action has no link click. Remember each scroll locally and give each
// history entry its own key. A quick Back/Forward need not wait for scrollend.
// No extra navigation steps, URL parameters, network or persistent storage.
function openVisit(reset){
 if(!bookHistory)return null
 const stored=bookHistory.state?.reading
 const page=current.dataset.view, hash=location.hash
 const known=stored && stored.page===page && stored.hash===hash
 const id=known?stored.id:session+'-'+(++serial)
 const saved=known&&!reset?(visits.get(id)||stored):null
 visit={id,page,hash,y:0,pos:null}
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
 }catch{} // Restricted local-file readers can still follow ordinary anchors.
}
if(bookHistory){
 bookHistory.scrollRestoration='manual'
 document.addEventListener('click',event=>{
   const dest=event.target.closest?.('a[href^="#/"]')
   if(!dest||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return
   if(location.hash===dest.getAttribute('href')){
     if(!dest.dataset.note)go(true,true)
     return
   }
   progress()
   checkpoint()
 })
 window.addEventListener('pagehide',checkpoint)
 // Use one write at rest, never one per wheel/touch frame.
 document.addEventListener('scrollend',checkpoint)
}
function go(moveFocus=false,ignoreRestore=false){
 const modal=one('.reader-dialog[open]')
 if(modal)modal.close()
 if(isPreview){
   const [route,to]=location.hash.slice(2).split('~')
   current=views.find(v=>v.dataset.view===route)||views[0]
   for(const view of views)view.hidden=view!==current
   document.title=current.dataset.title
   const heading=to&&document.getElementById(to)
   const saved=openVisit(ignoreRestore)
   if(saved&&current.dataset.view===saved.page){
     findArticle()
     window.scrollTo(0,saved.y)
     returnToStory(saved.pos)
     if(moveFocus)one('main',current)?.focus?.({preventScroll:true})
   }else if(heading&&current.contains(heading)){
     heading.scrollIntoView()
     if(moveFocus){heading.setAttribute?.('tabindex','-1');heading.focus?.({preventScroll:true})}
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
for(let b of all('button.language, a.language'))b.onclick=event=>{
 if(b.tagName==='A'){
   if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button>0)return
   event.preventDefault()
 }
 const section=b.closest?.('.implication')
 const top=section?.getBoundingClientRect().top
 adjust(()=>language(html.dataset.lang==='zh'?'en':'zh',true))
 if(section)window.scrollBy(0,section.getBoundingClientRect().top-top)
 progress()
}
for(let b of all('button.night'))b.onclick=()=>light(!night,true)
for(let b of all('.totop'))b.onclick=()=>window.scrollTo(0,0)
for(let b of all('[data-size]'))b.onclick=()=>{
 adjust(()=>resize(size+Number(b.dataset.size),true))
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
     pre.parentNode.open=true
     const range=document.createRange()
     range.selectNodeContents(pre)
     const sel=window.getSelection()
     sel.removeAllRanges()
     sel.addRange(range)
     try{copied=document.execCommand('copy')}catch{}
     if(!copied)pre.scrollIntoView({block:'center'})
   }
   b.textContent=html.dataset.lang==='zh'?(copied?'已复制':'请复制选中的文字'):(copied?'Copied':'Copy selected text')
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
   const state=radios.find(r=>r.checked)?.value||radios[0].value
   for(const layer of layers)layer.setAttribute('opacity',layer.dataset.layer===state?'1':'0')
   for(const axis of axes)axis.setAttribute('opacity',state==='both'||axis.dataset.axis===state?'1':'.13')
   for(const text of results)text.hidden=text.dataset.result!==state
 }
 for(const radio of radios)radio.onchange=redraw
 controls.hidden=false
 plate.ontoggle=()=>{
   if(plate.open)closeOthers()
   else for(const radio of radios)radio.checked=radio.defaultChecked
   redraw()
 }
 redraw()
}
})()

// Public edition only. The two offline readers never include this module.
;(() => {
  'use strict'
  const origin = 'https://yeruciwenrou-dotcom.github.io'
  if (location.origin !== origin || window.top !== window.self) return
  const path = location.pathname.replace(/index\.html$/, '').replace(/^\/zh\//, '/')
  if (!/^\/(?:about\/|research\/|resources\/|(?:essays|papers)\/(?:[a-z0-9-]+\/)?)?$/.test(path)) return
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
