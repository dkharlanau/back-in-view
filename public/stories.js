;(() => {
  // Optional enhancements. The complete article and initial examples are static.
  const links = [...document.querySelectorAll('.storyIndex ol a')]
  const sections = links.map((link) => document.getElementById(link.hash.slice(1)))
  function highlight() {
    const current = sections.findLastIndex(
      (heading) => heading.getBoundingClientRect().top <= innerHeight * 0.28,
    )
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
    })
  }
  if (Array.prototype.findLastIndex) {
    let queue = false
    addEventListener(
      'scroll',
      () => {
        if (queue) return
        queue = true
        requestAnimationFrame(() => {
          highlight()
          queue = false
        })
      },
      { passive: true },
    )
    highlight()
  }
  const range = document.getElementById('assumed')
  if (range) {
    const update = () => {
      const x = Number(range.value)
      range.setAttribute('aria-valuetext', x + ' of 6 minutes')
      document.getElementById('wholeHour').value =
        `With ${x} extra minute${x === 1 ? '' : 's'}, the hypothetical full hour is ${23 + x} of 60, or ${(((23 + x) * 100) / 60).toFixed(1)}%.`
    }
    range.hidden = false
    range.addEventListener('input', update)
    update()
  }
  const sideways = document.getElementById('sideShift')
  if (sideways) {
    const update = () => {
      const shift = Number(sideways.value)
      const diagonal = Number(((4 - shift) / Math.SQRT2).toFixed(2))
      const label = (shift > 0 ? '+' : '') + shift + ' cm'
      document.getElementById('offsetReadout').textContent = label
      sideways.setAttribute('aria-valuetext', label + ' sideways')
      document.getElementById('diagonalBar').value = diagonal
      document.getElementById('diagonalValue').textContent = diagonal + ' cm'
      document.getElementById('mixResult').value = (diagonal === 0
        ? 'At +4 cm sideways the movements cancel at 45°.'
        : 'At ' + label + ' sideways the diagonal view shows ' + diagonal + ' cm.') +
        ' The side view still shows 4 cm.'
    }
    document.getElementById('mixControl').hidden = false
    sideways.addEventListener('input', update)
    update()
  }
  const holds = document.getElementById('holds')
  if (holds) {
    const descriptions = {
      2: 'All three movements qualify. Two would be false alarms for this habit.',
      5: 'Both the laugh and the chin rest qualify. Only the chin rest belongs in this journal.',
      10: 'Only the chin rest qualifies in this example. A shorter rest could be missed.',
      20: 'No movement qualifies. The 14-second chin rest would be missed.',
    }
    function update() {
      const seconds = Number(holds.querySelector(':checked').value)
      document.getElementById('holdCaption').textContent = `Illustrative ${seconds}-second hold`
      document.querySelectorAll('[data-duration]').forEach((cell) => {
        cell.textContent = Number(cell.dataset.duration) >= seconds ? 'Yes' : 'No'
      })
      document.getElementById('holdResult').textContent = descriptions[seconds]
    }
    holds.hidden = false
    holds.addEventListener('change', update)
    update()
  }
})()
