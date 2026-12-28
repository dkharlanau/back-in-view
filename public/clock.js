;(() => {
  const get = id => document.getElementById(id)
  const cue = get('cueType')
  const control = get('tickButton')
  const face = get('timer')
  const original = document.title
  const durations = [...face.querySelectorAll('[data-seconds]')]
  const questions = {
    pause:['What would make this a good place to pause?', 'spot-the-swap.html', 'Try a fresh puzzle'],
    read:['Did a detail pull you closer? Try the next line one size larger.', 'spot-the-swap.html', 'Compare two text sizes'],
    switch:['Which two windows made you turn most? Try both on one screen.', 'two-screen-desk.html', 'Read the two-screen story'],
  }
  const setCueFromLink=()=>{
    const hash=location.hash.slice(1)
    if (Object.hasOwn(questions,hash)) cue.value=hash
  }
  setCueFromLink()
  let minutes = 20
  let total = minutes*60000
  let remaining = total
  let end = 0
  let lastTick = 0
  let interval
  let state = 'ready'
  const stop = () => {clearInterval(interval); interval=undefined}
  function paint(){
    const n=Math.ceil(remaining/1000)
    const pad=x=>String(x).padStart(2,'0')
    const display=pad(Math.floor(n/60))+':'+pad(n%60)
    get('digits').textContent=display
    get('dialProgress').setAttribute('stroke-dashoffset',1-remaining/total)
    document.title=state==='done'?'Time to pause · Plavnomera':state==='ready'?original:
      display+(state==='paused'?' paused':'')+' · Plavnomera'
  }
  function show(next){
    state=next
    face.dataset.state=state
    const active=state==='running' || state==='paused'
    control.textContent={ready:'Start timer',running:'Pause',paused:'Resume',done:'Start again'}[state]
    get('clockState').textContent=total===10000 && state!=='done'?'10 sec · '+state:
      {ready:'Ready',running:'In progress',paused:'Paused',done:'Time to pause'}[state]
    durations.forEach(btn=>{
      btn.disabled=active
      btn.setAttribute('aria-pressed',String(+btn.dataset.seconds===minutes*60))
    })
    get('tickDemo').hidden=active
    cue.disabled=active
    get('tickDone').hidden=state!=='done'
    const [prompt,url,label]=questions[cue.value]
    get('dialCue').textContent=state==='done'?'Your cue is below':cue.selectedOptions[0].textContent
    get('clockNotice').textContent=state==='done'?prompt:
      state==='paused'?'Timer paused.':state==='running'? (total===10000?'Preview started.':'Timer started.'):''
    get('afterTick').href=url
    get('afterTick').textContent=label
    get('tickDone').lastElementChild.href=cue.value==='switch'?'access.html#screens':'access.html#manual'
    paint()
  }
  function tick(){
    if(state!=='running') return
    // Wall time catches up after sleep. Monotonic elapsed time keeps the
    // countdown moving if the system clock goes back. Never add time.
    const now=performance.now()
    const elapsed=Math.max(0,now-lastTick)
    lastTick=now
    remaining=Math.max(0,Math.min(remaining-elapsed,end-Date.now()))
    if(!remaining){ stop(); show('done') }
    else paint()
  }
  function reset(){
    stop()
    remaining=total=minutes*60000
    show('ready')
  }
  function run(){
    end=Date.now()+remaining
    lastTick=performance.now()
    show('running')
    stop()
    interval=setInterval(tick,250)
  }
  durations.forEach(btn=>btn.addEventListener('click',()=>{
    minutes=Number(btn.dataset.seconds)/60
    reset()
  }))
  control.addEventListener('click',()=>{
    if(state==='running'){
      tick()
      if(state==='running'){ stop(); show('paused') }
    } else {
      if(state==='done') reset()
      run()
    }
  })
  get('tickReset').addEventListener('click',reset)
  get('tickDemo').addEventListener('click',()=>{
    remaining=total=10000
    run()
    control.focus({preventScroll:true})
  })
  cue.addEventListener('change',reset)
  document.addEventListener('visibilitychange',tick)
  window.addEventListener('hashchange',()=>{
    if(state==='ready'){setCueFromLink();paint();get('dialCue').textContent=cue.selectedOptions[0].textContent}
  })
  window.addEventListener('pageshow',tick)
  get('tickControls').hidden=false
  reset()
})()
