(() => {
  const root = document.querySelector('.indexGrid')
  const field = document.getElementById('problemSearch')
  const sections = [...root.querySelectorAll('.problemGroup')]
  const controls = [...root.querySelectorAll('[data-filter]')]
  const issues = [...root.querySelectorAll('.issue')]
  const reset = document.getElementById('resetList')
  const simple = text => text.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim()
  const text = issues.map(el => simple([el.dataset.terms, el.closest('section').querySelector('h2').textContent,
    ...[...el.querySelectorAll('.question, .answerGrid p, .problemLinks')].map(n=>n.textContent)].join(' ')))
  let topic = 'all'
  function filter() {
    const terms = simple(field.value).split(' ').filter(Boolean)
    let hits = 0
    issues.forEach((el,i) => {
      el.hidden = (topic!=='all' && el.dataset.topic!==topic) || !terms.every(t => text[i].includes(t))
      if (!el.hidden) hits++
    })
    controls.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter===topic)))
    sections.forEach(s => s.hidden = !s.querySelector('.issue:not([hidden])'))
    root.classList.toggle('filtered', !!terms.length || topic!=='all')
    reset.hidden = !terms.length && topic==='all'
    document.getElementById('found').textContent = hits+' of '+issues.length+' problems'
    document.getElementById('nothingFound').hidden = hits!==0
  }
  function toList() {
    if (root.getBoundingClientRect().top < -16) document.getElementById('browse').scrollIntoView({behavior:'instant'})
  }
  function clear() {
    field.value = ''
    topic = 'all'
    filter()
  }
  function clearTarget() {
    if (location.hash && location.hash!=='#browse') {
      try { history.replaceState(null,'','#browse') } catch {
        // File previews can deny replaceState. Filtering does not depend on it.
      }
    }
  }
  controls.forEach(b => b.onclick=()=>{
    clearTarget()
    topic=b.dataset.filter
    filter()
    toList()
  })
  field.addEventListener('input',()=>{clearTarget();filter();toList()})
  reset.onclick = document.getElementById('showEverything').onclick = () => {
    clearTarget()
    clear()
    toList()
    field.focus({preventScroll:true})
  }
  // Resolve deep links first, including a target currently excluded by a search.
  function focusIssue(id) {
    const issue = issues.find(i => i.id===id)
    if (!issue) return
    clear()
    issue.open = true
    // Set focus synchronously so the next Tab or slider key cannot be
    // stolen by a delayed summary focus after following a deep link.
    issue.querySelector('summary').focus({preventScroll:true})
    issue.scrollIntoView({block:'start',behavior:'instant'})
  }
  window.addEventListener('hashchange',()=>focusIssue(location.hash.slice(1)))
  document.querySelectorAll('.pin,.problemMeta a').forEach(a=>a.addEventListener('click',()=>{
    if (location.hash===a.hash) focusIssue(a.hash.slice(1))
  }))
  // A direct link always opens the requested item without requiring a second tap.
  filter()
  focusIssue(location.hash.slice(1))
})()

;(() => {
  function connectSlider(key, outputId, unit, callback) {
    const input = document.getElementById(key)
    const output = document.getElementById(outputId)
    function update() {
      const value = input.valueAsNumber
      input.style.setProperty('--x',100*(value-input.min)/(input.max-input.min)+'%')
      output.textContent=value+unit
      input.setAttribute('aria-valuetext',output.textContent)
      callback(value)
    }
    input.oninput=update
    update()
  }
  connectSlider('textScale','scaleReadout','%',size=>{
    document.getElementById('lineSample').style.fontSize=(size*.14).toFixed(1)+'px'
  })
  connectSlider('visibleMins','minutesReadout',' min',minutes=>{
    document.getElementById('leanMath').textContent=Math.round(2300/minutes)+'% of observed time · '+(60-minutes)+' min unknown'
  })
  const states=['Preview visible. Tracking on.', 'Preview hidden. Tracking still on.', 'Preview off. Tracking stopped.']
  const buttons=Array.from(document.querySelectorAll('.cameraOptions button'))
  buttons.forEach((b,index)=>b.onclick=()=>{
    buttons.forEach((node,i)=>node.setAttribute('aria-pressed',String(i===index)))
    document.getElementById('lensState').textContent=states[index]
  })
  document.querySelectorAll('.deskExample').forEach(node=>{node.hidden=false})
})()
