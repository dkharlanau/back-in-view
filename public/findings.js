// Interactive readers enhance the same tables used in the script-free articles.
;(() => {
 const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector))
 const byId=id=>document.getElementById(id)
 const enable=(root)=>all('[hidden]',root).forEach(el=>{ el.hidden=false })
 const output=(id,items)=>{
  const nodes=items.map((text,i)=>{
   const part=document.createElement(i?'span':'strong')
   part.textContent=text
   return part
  })
  byId(id).replaceChildren(...nodes)
 }
 const buttons=all('[data-quality]')
 if(buttons.length){
  function choose(value){
   for(const button of buttons)button.setAttribute('aria-pressed',button.dataset.quality===value)
   for(const section of all('[data-setting]'))section.hidden=section.dataset.setting!==value
  }
  for(const b of buttons)b.addEventListener('click',()=>choose(b.dataset.quality))
  buttons[0].parentElement.hidden=false
  choose('86')
 }
 if(byId('findSource')){
  const root=document.querySelector('.sourceFilters')
  root.hidden=false
  const search=byId('findSource')
  const cards=all('[data-category]')
  const options=all('[data-filter]')
  let category='all'
  const words=text=>text.toLowerCase().replace(/°/g,' degrees ').replace(/%/g,' percent ')
   .replace(/field of view/g,' fov ').replace(/how far(?: away)?/g,' distance ')
   .replace(/side[ -]on/g,'side').replace(/forward lean(?:ing)?/g,'lean')
   .replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean)
  const stop=new Set(words('a an any are as at be by can could did do does for from give has have how i in is it me my of on or our should the to up use using what when where which who why will with would you your'))
  const synonyms=[
   'camera cameras webcam webcams','degree degrees deg','side sideways','distance far spacing',
   'resolution pixels sizes size larger sharper sharpness',
   'mirror mirrored mirroring reflection reflected reflections','joint joints elbow elbows',
   'jpeg jpg compression','benchmark experiments measurements tests test','screen screens monitor monitors displays display',
   'missing misses miss lost lose loses disappears disappear','shoulder shoulders','wrist wrists','hand hands',
   'lean leaning leans','recalibrate calibration calibrate recalibration','setup place placement position put',
   'adjusting adjustment','reminder reminders nudges alerts prompts','stop off disable','author built makes maker team',
   'percent percentage percentages','install installer download available','two second 2'
  ].map(words)
  const simple=word=>synonyms.find(group=>group.includes(word))?.[0]||word
  const tokens=text=>Array.from(new Set(words(text).filter(w=>!stop.has(w)).map(simple)))
  const searchable=cards.map(card=>{
   const heading=tokens(card.querySelector('h3').textContent)
   const content=tokens(all('h3,p,.eyebrow',card).map(el=>el.textContent).join(' ')+' '+card.id.slice(7))
   return {card,content,heading}
  })
  function filter(){
   const query=tokens(search.value)
   const scored=searchable.map(({card,content,heading})=>{
    const matches=(w,pool)=>pool.some(s=>s===w||(w.length>=4&&s.startsWith(w)))
    const hits=query.filter(w=>matches(w,content)).length
    const score=hits*2+query.filter(w=>matches(w,heading)).length
    const qualifies=hits>=Math.ceil(query.length*.65)&&(hits>0||!query.length)
    card.hidden=!qualifies||(category!=='all'&&category!==card.dataset.category)
    return {card,score}
   })
   const list=document.querySelector('.recordList')
   const order=scored.sort((a,b)=>b.score-a.score)
   if(order.some((s,i)=>list.children[i]!==s.card))for(const {card} of order)list.append(card)
   const count=cards.filter(c=>!c.hidden).length
   for(const b of options)b.setAttribute('aria-pressed',category===b.dataset.filter)
   byId('nothingFound').hidden=!!count
   byId('sourceCount').textContent=count+' of '+cards.length+' questions'
  }
  for(const card of cards){
   const button=card.querySelector('[data-reuse]')
   const feedback=card.querySelector('.answerFeedback')
   const title=card.querySelector('h3').textContent
   button.hidden=false
   button.setAttribute('aria-label','Copy answer with source. '+title)
   button.addEventListener('click',async()=>{
    const text=[title,card.querySelector('p').textContent,card.querySelector('.scopeNote').textContent,card.querySelector('[data-ref]').textContent].join('\n\n')
    feedback.hidden=false
    feedback.replaceChildren()
    try{
     await navigator.clipboard.writeText(text)
     feedback.textContent='Copied the answer, its limits and the source.'
    }catch{
     const area=document.createElement('textarea')
     area.setAttribute('aria-label','Answer, limitations and source')
     area.value=text
     area.readOnly=true
     area.rows=7
     feedback.textContent='Use Copy on the selected text.'
     feedback.append(area)
     area.focus()
     area.select()
    }
   })
  }
  search.addEventListener('input',filter)
  for(const b of options)b.addEventListener('click',()=>{category=b.dataset.filter;filter()})
  function reset(){category='all';search.value='';filter()}
  byId('restoreSources').addEventListener('click',()=>{reset();search.focus()})
  window.addEventListener('hashchange',()=>{
   const card=cards.find(c=>'#'+c.id===location.hash)
   if(card&&card.hidden){reset();card.scrollIntoView()}
  })
  filter()
 }
 function attach(id,draw){
  const root=byId(id+'Tool')
  if(!root)return
  const controls=all('input,select',root)
  const defaults=controls.map(el=>el.tagName==='SELECT'?
   Array.from(el.options).find(o=>o.defaultSelected)?.value||el.options[0].value:el.defaultValue)
  const share=id==='field'&&byId('shareField')
  const status=id==='field'&&byId('sharedField')
  function refresh(){
   if(share){share.disabled=false;status.replaceChildren()}
   for(const el of controls){
    if(el.type==='number'&&(!el.validity.valid||!Number.isFinite(el.valueAsNumber))){
     if(share)share.disabled=true
     if(id==='field')byId('framing').hidden=true
     output(id+'Result',['Check the value','Enter '+el.min+' to '+el.max+' for '+el.labels[0].textContent.toLowerCase()+'.'])
     return
    }
   }
   draw(...controls.map(el=>el.type==='number'?el.valueAsNumber:el.value))
  }
  root.addEventListener('input',refresh)
  root.addEventListener('change',refresh)
  root.querySelector('[data-reset]').addEventListener('click',()=>{
   controls.forEach((el,i)=>{el.value=defaults[i]})
   refresh()
  })
  enable(root)
  if(share){
   const canonical=document.querySelector('link[rel=canonical]')?.href
   // Fragments stay in the browser. Ignore stale or malformed combinations as a unit.
   const receive=()=>{
    if(!location.hash.startsWith('#frame='))return
    const parts=location.hash.slice(7).split(',')
    const invalid=parts.length!==controls.length||controls.some((el,i)=>{
     if(el.tagName==='SELECT')return !Array.from(el.options).some(o=>o.value===parts[i])
     return !/^\d{1,3}(?:\.\d{1,12})?$/.test(parts[i])||+parts[i]<+el.min||+parts[i]>+el.max
    })
    if(!invalid){
     controls.forEach((el,i)=>{el.value=parts[i]})
     refresh()
     status.textContent='Loaded the shared measurements.'
    }else{
     controls.forEach((el,i)=>{el.value=defaults[i]})
     refresh()
     status.textContent='This shared setup is incomplete. Showing the original example.'
    }
    root.scrollIntoView({block:'start',behavior:'instant'})
   }
   window.addEventListener('hashchange',receive)
   if(!canonical)share.textContent='Copy measurements'
   share.addEventListener('click',async()=>{
    const parts=controls.map(el=>el.tagName==='SELECT'?el.value:String(Number(el.valueAsNumber.toFixed(12))))
    const text=canonical?canonical+'#frame='+parts.join(','):[parts[0]+' cm high',parts[1]+'° '+parts[2],parts[3],byId('fieldResult').firstChild.textContent+' away'].join(' · ')
    try{
     await navigator.clipboard.writeText(text)
     status.textContent=canonical?'Link copied with the four settings.':'Measurements copied.'
    }catch{
     const input=document.createElement('input')
     input.value=text
     input.readOnly=true
     input.setAttribute('aria-label',canonical?'Setup link':'Measurements')
     status.textContent='Copy the selected text.'
     status.append(input)
     input.focus()
     input.select()
    }
   })
   if(location.hash.startsWith('#frame=')){receive();return}
  }
  refresh()
 }
 const cm=n=>(n<0.1?'<0.1':n.toFixed(1))+' cm'
 attach('field',(height,angle,axis,aspect)=>{
  const [w,h]=aspect.split(':').map(Number)
  const result=window.deskGeometry.field(angle,axis,w/h,height)
  const layout=window.deskGeometry.sketch(result.distance,height)
  byId('framing').hidden=false
  byId('beam').setAttribute('points',layout.triangle)
  byId('cameraOrigin').setAttribute('transform',layout.lens)
  for(const [id,value] of [['centre',layout.centre],['plumb',layout.plumb],['distanceBar',layout.range]])byId(id).setAttribute('d',value)
  byId('frameCaption').textContent=cm(result.distance)+' across · '+cm(height)+' high'
  output('fieldResult',[cm(result.distance),'Lens to subject · '+(result.distance/2.54).toFixed(1)+' in',
   'Framed area · '+cm(result.width)+' wide × '+cm(height)+' high',
   'Vertical view · '+result.verticalAngle.toFixed(1)+'°'])
 })
 attach('ruler',(distance,seen,target)=>{
  const result=window.deskGeometry.measured(distance,seen,target)
  output('rulerResult',[cm(result),'Lens to subject · '+(result/2.54).toFixed(1)+' in',
   'Test distance × target height ÷ visible height',''+distance+' × '+target+' ÷ '+seen])
 })
 attach('counts',(model,number)=>{
  const id=model+'-'+number
  const row=byId('count-'+id)
  const [label,counts,left,,right]=Array.from(row.cells,cell=>cell.textContent)
  const [good,total]=counts.split('/').map(Number)
  const range=value=>{
   const [a,b]=window.deskGeometry.countRange(total,good,Number.parseInt(value,10))
   return (a===b?a:a+'–'+b)+(a===b&&a===1?' frame':' frames')
  }
  output('countsResult',[range(right),'Right arm · '+right+' reported · '+label,
   'Left arm · '+left+' reported · '+range(left),
   good+' usable profiles out of '+total+' processed frames.'])
  byId('rawLink').href='benchmarks.html#'+id
 })
})()
