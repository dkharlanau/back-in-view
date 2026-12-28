;(() => {
  // The date selects public, fictional invoice rows. A shared date recreates both
  // sheets without storing any answers. Each changed row swaps two unequal digits.
  const today = new Date().toISOString().slice(0,10)
  const daily = document.getElementById('invoice').cloneNode(true)
  daily.id='dailySheet'
  daily.dataset.puzzle='daily'
  daily.querySelector('.proofPass a').remove()
  document.getElementById('play').prepend(daily)
  const dateFromHash=()=>{
    const date=location.hash.slice('#daily-'.length)
    if(/^#daily-\d{4}-\d\d-\d\d$/.test(location.hash)){
      const parsed=new Date(date+'T00:00:00Z')
      if(Number.isFinite(+parsed) && parsed.toISOString().startsWith(date))return date
    }
    return today
  }
  function buildDay(date){
    const day=Math.floor(Date.parse(date+'T00:00:00Z')/86400000)+1000000
    const readable=new Date(date+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
    daily.dataset.date=date
    daily.querySelector('.proofName').textContent='Daily invoice · '+readable
    for(const sheet of daily.querySelectorAll('[data-sheet]')){
      const n=Number(sheet.dataset.sheet)
      const changed=(day+Math.floor(day/3)+n*(1+day%2))%3
      sheet.querySelectorAll('.proofRow').forEach((row,i)=>{
        const raw=String(100000+(day*7381+n*39437+i*12347)%900000)
        const chars=[...raw]
        const k=1+(day+i+n)%2
        if(chars[k]===chars[k+1])chars[k+1]=String((+chars[k]+1)%10)
        const format=()=>chars[0]+','+chars.slice(1,4).join('')+'.'+chars.slice(4).join('')
        row.children[1].textContent=format()
        if(i===changed)[chars[k],chars[k+1]]=[chars[k+1],chars[k]]
        row.children[2].textContent=format()
      })
    }
    document.querySelector('[data-topic="daily"]').textContent=date===today?'Today':'Daily'
  }
  document.querySelector('[data-topic="daily"]').hidden=false
  const tabs=[...document.querySelectorAll('[data-topic]')]
  const decks=[...document.querySelectorAll('[data-puzzle]')]
  const responses = {
    compact:['Try one size up.','You noticed moving closer on the compact sheet. See whether it happens again with a fresh line.'],
    large:['Look beyond size.','You moved closer on the larger sheet. Did the extra width make it harder to compare the ends of the lines?'],
    both:['Try one window.','Both sheets drew you in. Bring the two items you compare into one window and see what changes.'],
    none:['Keep what worked.','Neither sheet drew you in. Try the same check during a real task that usually brings you closer.'],
    skip:['Take another look.','It’s easy to miss the moment you move. Try another category or check a familiar task later.'],
  }
  const sheets = panel=>[...panel.querySelectorAll('[data-sheet]')]
  let current, order, right
  function focus(item){
    item.focus({preventScroll:true})
    const box=item.closest('.proofBook').getBoundingClientRect()
    if(box.top<0 || box.bottom>innerHeight) item.closest('.proofBook').scrollIntoView({block:'start',behavior:'instant'})
  }
  function reset(panel,reverse=false){
    current=panel
    if(panel===daily)buildDay(dateFromHash())
    right=0
    decks.forEach(d=>d.hidden=d!==panel)
    tabs.forEach(t=>{
      if(t.dataset.topic===panel.dataset.puzzle)t.setAttribute('aria-current','true')
      else t.removeAttribute('aria-current')
    })
    order=sheets(panel)
    if(reverse)order.reverse()
    order.forEach((s,i)=>{
      s.hidden=i!==0
      s.querySelector('.proofLine span').textContent='Sheet 0'+(i+1)+' / 02'
      s.querySelector('.proofReply').textContent='Compare the left and right in each row.'
      const next=s.querySelector('[data-next]')
      next.hidden=true
      next.firstChild.textContent=i?'Compare the two ':'Next sheet '
      s.querySelectorAll('.proofRow').forEach(btn=>{btn.disabled=false; delete btn.dataset.mark})
    })
    panel.querySelector('[data-summary]').hidden=true
    panel.querySelector('[data-notice]').hidden=true
    panel.querySelector('textarea').hidden=true
    panel.querySelector('.proofPass p').textContent=''
  }
  function choose(row){
    const sheet=row.closest('[data-sheet]')
    const rows=[...sheet.querySelectorAll('.proofRow')]
    const changed=rows.find(btn=>btn.children[1].textContent!==btn.children[2].textContent)
    right+=Number(row===changed)
    rows.forEach(btn=>btn.disabled=true)
    row.dataset.mark='chosen'
    changed.dataset.mark='changed'
    const [id,a,b]=[...changed.children].map(el=>el.textContent)
    const reply=sheet.querySelector('.proofReply')
    reply.textContent=(row===changed?'You found it. ':'Look at row '+id+'. ')+a+' became '+b+'.'
    const next=sheet.querySelector('[data-next]')
    next.hidden=false
    focus(next)
  }
  function advance(sheet){
    sheet.hidden=true
    const target=order[0]===sheet?order[1]:current.querySelector('[data-notice]')
    target.hidden=false
    focus(target.querySelector('h3'))
  }
  function respond(choice){
    const result=current.querySelector('[data-summary]')
    current.querySelector('[data-notice]').hidden=true
    result.hidden=false
    const [title,hint]=responses[choice]
    result.querySelector('h3').textContent=title
    result.querySelector('[data-matches]').textContent=right+' of 2 swaps found. You’re the only observer here.'
    result.querySelector('[data-response]').textContent=hint
    focus(result.querySelector('h3'))
  }
  async function copy(panel){
    const url=document.querySelector('link[rel="canonical"]')?.href
    const lines=[...panel.querySelectorAll('[data-sheet="0"] .proofRow')].map(row=>
      [...row.children].map(n=>n.textContent).join('   ')).join('\n')
    const variant=panel===daily?'daily-'+daily.dataset.date:panel.dataset.puzzle
    const message='Spot the swap · Plavnomera\nWhich row changed? Did you lean closer?\n'+lines+
      (url?'\n'+url+'#'+variant:'')
    const status=panel.querySelector('.proofPass p')
    const field=panel.querySelector('textarea')
    field.hidden=true
    try{
      await navigator.clipboard.writeText(message)
      status.textContent='Puzzle copied. Your answers are private.'
    }catch{
      field.value=message
      field.hidden=false
      field.focus()
      field.select()
      status.textContent='Puzzle selected. Use Copy on your device.'
    }
  }
  for(const panel of decks){
    panel.querySelector('[data-copy]').hidden=false
    panel.addEventListener('click',e=>{
      const button=e.target.closest('button')
      if(!button || button.disabled)return
      if(button.matches('.proofRow'))choose(button)
      if(button.matches('[data-next]'))advance(button.closest('[data-sheet]'))
      if(button.matches('[data-choice]'))respond(button.dataset.choice)
      if(button.matches('[data-copy]'))copy(panel)
      if(button.matches('[data-replay]')){
        reset(panel,order[0].dataset.sheet==='0')
        focus(order[0].querySelector('h3'))
      }
    })
  }
  const fromHash=()=>location.hash.startsWith('#daily-')?daily:decks.find(d=>'#'+d.dataset.puzzle===location.hash) || daily
  tabs.forEach(tab=>tab.addEventListener('click',event=>{
    event.preventDefault()
    const panel=decks.find(d=>d.dataset.puzzle===tab.dataset.topic)
    try { history.replaceState(null,'','#'+panel.dataset.puzzle) } catch { /* File previews can restrict history changes. */ }
    reset(panel)
    focus(order[0].querySelector('h3'))
  }))
  window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#daily-')||decks.some(d=>'#'+d.dataset.puzzle===location.hash))reset(fromHash())})
  reset(fromHash())
})()
