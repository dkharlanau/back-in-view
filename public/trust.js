// Progressive enhancement only. The table, links and drafts also work without JS.
;(() => {
  const choices = [...document.querySelectorAll('[data-choice]')]
  const results = [...document.querySelectorAll('[data-result]')]
  function choose(id) {
    choices.forEach(b => b.setAttribute('aria-pressed', b.dataset.choice === id))
    results.forEach(r => { r.hidden = r.dataset.result !== id })
  }
  if (choices.length) {
    choices[0].parentElement.hidden = false
    choices.forEach(b => b.addEventListener('click', () => choose(b.dataset.choice)))
    choose('0')
  }

  const copy = document.getElementById('copyMessage')
  if (!copy) return
  const topics = [...document.querySelectorAll('[data-topic]')]
  const drafts = [...document.querySelectorAll('[data-message]')]
  const status = document.getElementById('copyFeedback')
  const hint = status.textContent
  function topic(jump) {
    const active = drafts.find(d => d.id === location.hash.slice(1))
    topics.forEach(b => b.setAttribute('aria-pressed', b.dataset.topic === (active || drafts[0]).id))
    drafts.forEach(d => { d.hidden = d !== (active || drafts[0]) })
    status.textContent = hint
    if (active && jump) document.getElementById('message').scrollIntoView({ behavior: 'instant' })
  }
  topics[0].parentElement.hidden = copy.hidden = false
  topics.forEach(b => b.addEventListener('click', () => {
    history.replaceState(null, '', '#' + b.dataset.topic)
    topic(false)
  }))
  topic(true)
  window.addEventListener('hashchange', () => topic(true))
  copy.addEventListener('click', async () => {
    const note = drafts.find(d => !d.hidden).querySelector('p')
    try {
      await navigator.clipboard.writeText(note.textContent)
      status.textContent = 'Copied. Edit the brackets before sending on LinkedIn.'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(note)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      status.textContent = 'Copy the selected text manually. Nothing has been sent.'
    }
  })
})()
