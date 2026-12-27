/* The dial, light and timeline all follow the same pose as the desk film. */
;(() => {
  const point = (angle, radius) => {
    const radians = angle * Math.PI / 180
    return [(432 + radius * Math.sin(radians)).toFixed(2), (429 - radius * Math.cos(radians)).toFixed(2)]
  }
  const radius = 357
  const arc = (start, end) => 'M' + point(start, radius) + 'A357 357 0 0 1 ' + point(end, radius)
  el('ring').setAttribute('d', arc(-43,43))
  el('marks').setAttribute('d', Array.from({length:81}, (_,index) => {
    const a = index - 40
    return 'M' + point(a, radius+8) + 'L' + point(a, radius + (a%10===0 ? 34 : a%5===0 ? 25 : 16))
  }).join(''))
  el('signal').setAttribute('d', Array.from({length:67}, (_,index) => {
    const a = index * Math.PI / 66
    const height = (4 + (1-Math.cos(a))*5.4 + (index%6===0 ? 3 : 0)).toFixed(2)
    return 'M'+(6 + index*12)+' '+(20-height)+'v'+(height*2)
  }).join(''))
  const fill = el('played').firstElementChild
  window.drawDial = (amount, pose) => {
    const end = -12 + 30 * amount
    el('sweep').setAttribute('d',arc(-12,end))
    el('needle').setAttribute('transform','translate('+point(end,radius)+')')
    el('setup').style.setProperty('--load',amount.toFixed(3))
    fill.setAttribute('width', 8+pose*12)
  }
  const pose = Number(el('motion').value)
  window.drawDial((1-Math.cos(Math.PI * pose / 66))/2,pose)

  // Play one pass as the detail enters view. Resume after a pause, including after a dialog.
  const film = el('detailFilm')
  film.defaultPlaybackRate = film.playbackRate = .62
  const detail = bindPlayer('detailFilm', 'detailPlay','close-up')
  film.addEventListener('ended', () => detail.stop())
  const captions = [
    el('breakdown').textContent,
    'For 31 minutes the app had a usable view and detected no forward lean. That tells you nothing about comfort.',
    'The camera was off for five minutes. For one more minute, the app had no usable reference. Those six minutes stay out of the calculation.'
  ]
  const tally = el('tally')
  const bars = tally.querySelector('.minutes')
  // Explicitly grouped counts, never a fabricated sequence of events.
  for (let i = 0; i < 60; i++) {
    const bar = document.createElement('i')
    bar.className = 'bar' + (i < 23 ? 0 : i < 54 ? 1 : 2)
    bar.style.setProperty('--delay', i*13+'ms')
    bars.appendChild(bar)
  }
  const show = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    tally.classList.add('visible')
    show.disconnect()
  })
  show.observe(tally)
  selectGroup('segments', i => {
    tally.dataset.active = i
    el('breakdown').textContent = captions[i]
  })
  el('seeHour').addEventListener('click', () => {
    el('analytics').click()
    el('drill').lastElementChild.click()
    if (location.hash === '#analytics') followSection()
  })
})()

// Let the Mac screen settle into the same plane as the reader as it enters view.
;(() => {
  const appView = document.querySelector('.appGrid .app')
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const piece = entry.target
      entrance.unobserve(piece)
      if (reduced.matches) continue
      const isScreen = piece === appView
      const transition = piece.animate([
        { opacity: .52, transform: isScreen ? 'translateY(36px) rotateX(6deg)' : 'translateY(21px)' },
        { opacity: 1, transform: 'none' }
      ], {duration:isScreen ? 940 : 680,easing:'cubic-bezier(.21,.71,.19,1)'})
      transition.onfinish = () => active.delete(transition)
      active.add(transition)
    }
  }, {threshold:.2})
  const active = new Set()
  entrance.observe(appView)
  document.querySelectorAll('.landing h2').forEach(item=>entrance.observe(item))
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      active.forEach(a => a.cancel())
      active.clear()
    }
  })
})()
