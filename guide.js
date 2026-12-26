const get = (id) => document.getElementById(id)
if (get('find')) {
  const input = get('find'),
    filters = [...get('filters').querySelectorAll('button')],
    shelves = [...document.querySelectorAll('.shelf')]
  let selected = 0
  function refresh() {
    const words = input.value.trim().toLowerCase().split(/\s+/)
    let total = 0
    for (const shelf of shelves) {
      let n = 0
      for (const link of shelf.querySelectorAll('.entry')) {
        link.hidden =
          (selected > 0 && +link.dataset.group !== selected - 1) ||
          words.some((w) => !link.dataset.terms.includes(w))
        if (!link.hidden) n++
      }
      total += n
      shelf.hidden = !n
    }
    get('count').textContent = total + (total === 1 ? ' note' : ' notes')
    get('none').hidden = total !== 0
    filters.forEach((b, j) => b.setAttribute('aria-pressed', String(j === selected)))
  }
  filters.forEach(
    (b, i) =>
      (b.onclick = () => {
        selected = i
        refresh()
      }),
  )
  get('clear').onclick = () => {
    selected = 0
    input.value = ''
    refresh()
    input.focus()
  }
  input.oninput = refresh
  addEventListener('hashchange', () => {
    if (shelves.some((e) => e.id === location.hash.slice(1))) {
      selected = 0
      input.value = ''
      refresh()
      get(location.hash.slice(1)).scrollIntoView()
    }
  })
}
const range = get('adjust')
if (range) {
  function calculate() {
    const n = +range.value
    const outputs = {
      landmarks: n + ' px · ' + ((Math.atan2(n, 100) * 180) / Math.PI).toFixed(1) + '°',
      joints: n + '° each · ' + (n * 4).toFixed(1) + '° at the top',
      recovery: n + ' ms · ' + (n >= 650 ? 'Return confirmed' : 'Waiting'),
      shell:
        n.toFixed(2) +
        ' mm · ' +
        (n > 0.05 ? (n - 0.05).toFixed(2) + ' mm interference' : (0.05 - n).toFixed(2) + ' mm left'),
      gaps: n + ' min · ' + Math.round(900 / n) + '% of observed time',
    }
    const val = outputs[range.dataset.model]
    get('result').value = val
    range.setAttribute('aria-valuetext', val)
    range.style.setProperty('--x', ((n - range.min) / (range.max - range.min)) * 100 + '%')
  }
  range.oninput = calculate
  calculate()
}
