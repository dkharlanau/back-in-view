(() => {
  const id = key => document.getElementById(key)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const canPlay = () => !reduce.matches && !navigator.connection?.saveData
  const panel = document.querySelector('.demoPanel')
  const status = id('resultDemo')

  // Both proposed timelines and both contact drafts are readable without scripts.
  function group(control,content,attr,field){
    const choices=Array.from(document.querySelectorAll(control))
    const values=Array.from(document.querySelectorAll(content))
    function pick(value){
      if(!choices.some(b=>b.dataset[attr]===value))return
      for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset[attr]===value))
      for(const el of values)el.hidden=el.dataset[field]!==value
      id('copyStatus').textContent=''
    }
    for(const b of choices)b.addEventListener('click',()=>pick(b.dataset[attr]))
    const first=choices.find(b=>b.getAttribute('aria-pressed')==='true')
    if(first){pick(first.dataset[attr]);first.parentElement.hidden=false}
    return pick
  }
  if(id('takeResult')){
    group('[data-case]','[data-scene]','case','scene')
    const choose=group('[data-choice]','[data-intro-text]','choice','introText')
    id('copyNote').hidden=false
    const sync=()=>{if(/^#(health-ai|microphones)$/.test(location.hash))choose(location.hash.slice(1))}
    sync()
    window.addEventListener('hashchange',sync)
    for(const link of document.querySelectorAll('[data-intro]')){
      link.addEventListener('click',()=>choose(link.dataset.intro))
    }
  }

  // A visitor can copy an example. The site never sends or stores a message.
  id('copyNote').addEventListener('click', async () => {
    const draft = document.querySelector('[data-intro-text]:not([hidden])') || id('draft')
    const hint = id('copyStatus')
    try {
      await navigator.clipboard.writeText(draft.textContent)
      hint.textContent = 'Copied. Edit it in LinkedIn.'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(draft)
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      hint.textContent = 'Select Copy to use the highlighted text.'
    }
  })

  function onePass(film, control) {
    let pending = canPlay(), inView = false
    const label = () => {
      if (!control) return
      control.setAttribute('aria-label', (film.paused ? 'Play' : 'Pause') + ' motion concept')
      control.classList.toggle('playing', !film.paused)
    }
    const update = () => {
      if (inView && pending && !film.hidden && !document.hidden) {
        film.play().catch(label)
      } else film.pause()
    }
    new IntersectionObserver(([e])=>{
      inView=e.isIntersecting && e.intersectionRatio >= .3
      update()
    },{threshold:[0,.3]}).observe(film)
    film.addEventListener('ended',()=>{pending=false;label()})
    film.addEventListener('play',label)
    film.addEventListener('pause',label)
    document.addEventListener('visibilitychange',update)
    reduce.addEventListener('change',()=>{
      if(reduce.matches) {pending=false;update()}
    })
    if (control) control.onclick=()=>{pending=film.paused;update()}
    return visible=>{
      if (visible && !film.hidden) return
      film.hidden=control.hidden=!visible
      if(visible && film.readyState) film.currentTime=0
      pending=visible && canPlay()
      update()
    }
  }
  if (id('stripFilm')) onePass(id('stripFilm'))
  if (!panel) return

  if (panel.dataset.demo === 'habit') {
    const buttons=[...id('habitButtons').querySelectorAll('button')]
    const initial=status.textContent
    for(const button of buttons) button.onclick=()=>{
      const action=button.dataset.action
      const logged=action==='accept'
      const declined=action==='reject'
      id('askHabit').textContent=logged?'Added to your journal.':declined?'Nothing logged.':'Resting your chin?'
      id('demoCount').textContent=logged?'1 entry':'0 entries'
      panel.dataset.action=action
      status.textContent=logged?'You chose to count it. Undo removes the entry if you change your mind.':
        declined?'It was just your glasses. Dismissing the cue leaves the count unchanged.':
        action==='undo'?'Entry removed. You can decide again.':initial
      const next=logged?['undo']:declined?['again']:['accept','reject']
      buttons.forEach(b=>{b.hidden=!next.includes(b.dataset.action)})
      buttons.find(b=>!b.hidden).focus({preventScroll:true})
    }
    return
  }
  const vision = panel.dataset.demo==='vision'
  const animation = vision ? null : onePass(id('objectClip'),id('objectPlay'))
  const labels = ['Reference','Pause feedback','Check the view']
  const messages = vision ? [
    status.textContent,
    'The shoulder is hidden. Withhold new posture cues and mark this time as unknown.',
    'Confirm a fresh, stable view before resuming. Leave the gap in the record.'
  ] : [
    status.textContent,
    'The light could stay visible during a call. Would its meaning be clear without a label?',
    'The proposed object echoes the lean. Would the extra motion help or distract?'
  ]
  const controls = [...panel.querySelectorAll('.demoTabs button')]
  controls.forEach((button,index)=>button.onclick=()=>{
    controls.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    panel.dataset.mode=index
    if (vision) id('visionLabel').textContent=labels[index]
    else {
      panel.querySelectorAll('.objectSample img').forEach((img,i)=>{img.hidden=i!==index})
      animation(index===2)
    }
    status.textContent=messages[index]
  })
})()
