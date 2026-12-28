;(() => {
  const byId = (id) => document.getElementById(id)
  const input = byId('mapFind')
  const results = byId('mapResults')
  const clear = byId('allPages')
  const sections = [...document.querySelectorAll('#mapLists section')]
  const stop = new Set(
    'a an any are as at be before by can could did do does for from get has have how i if in is it me my number of on or our should so that the this to use using what when where which who why will with would you your'.split(
      ' ',
    ),
  )
  const vocabulary = new Map()
  for (const group of [
    'adjust adjustment adjusting adjustments',
    'two dual',
    'app apps',
    'mistake mistakes mistaken false',
    'confirm confirms confirmed confirmation confirming',
    'occlusion occluded hidden hides hiding hide',
    'camera cameras webcam webcams',
    'microphone microphones mic mics',
    'screen screens monitor monitors display displays',
    'degree degrees deg',
    'distance far spacing',
    'lean leaning leans',
    'side sides sideways',
    'hand hands',
    'readings reading',
    'picture pictures photo photos image images',
    'typing type keyboard',
    'place placement position positioning',
    'arms arm',
    'block blocks blocking blocked',
    'zoom zoomed zooms zooming',
    'switch switched switching',
    'recalibrate recalibration calibrate calibration',
    'angle angles',
    'wrist wrists',
    'shoulder shoulders',
    'missing lost miss misses disappear disappears',
    'reminder reminders prompt prompts nudges cue cues',
    'team teams company companies makers maker',
    'download downloads installer install',
    'findings results evidence',
    'data dataset datasets',
    'percent percentage percentages',
    'mirror mirrors mirrored mirroring reflected reflections',
    'film video tutorial walkthrough lesson movie clip',
    'crop cropped crops cropping',
    'frame framing framed',
    'estimate estimates estimation estimating',
    'mac macos',
    'develop developer develops built build builds makes',
    'reproduce replication reproducible reproducing replicate reproduced',
    'benchmark benchmarks test tests',
    'contact reach email',
    'citing citation citations cite bibtex',
  ]) {
    const [term, ...aliases] = group.split(' ')
    for (const alias of aliases) vocabulary.set(alias, term)
  }
  function tokens(text) {
    const list =
      text
        .toLowerCase()
        .replace(/°/g, ' degrees ')
        .replace(/\bset[ -]+up\b/g, ' setup ')
        .replace(/\b(?:did (?:you|we) (?:use|test)|(?:you|we) (?:used|tested)|(?:was|were) (?:used|tested))\b/g, ' test setup ')
        .replace(/%/g, ' percent ')
        .replace(/\bfield[- ]of[- ]view\b/g, ' fov ')
        .replace(/\bhow far( away)?\b/g, ' distance ')
        .replace(/\b(?:get|save|print) (?:a |the )?pdf\b/g, 'download pdf')
        .replace(/\b\d{3,4}p\b/g, ' resolution ')
        .replace(/['’]s\b/g, '')
        .match(/[a-z0-9]+/g) || []
    return [...new Set(list.filter((w) => !stop.has(w)).map((w) => vocabulary.get(w) || w))]
  }
  const frequency = new Map()
  const entries = [...document.querySelectorAll('#mapLists li')].map((li) => {
    const title = tokens(li.dataset.terms + ' ' + li.textContent)
    const question = tokens(li.dataset.question)
    const summary = tokens(li.dataset.summary)
    const answer = tokens(li.dataset.answer || '')
    const chapters = JSON.parse(li.dataset.chapters).map(([id, name, excerpt='', start]) => ({
      id, name, excerpt, start, words: tokens(name), details: tokens(excerpt),
    }))
    const section = li.closest('section').querySelector('h2').lastChild.textContent.trim()
    const words = new Set([
      ...title,
      ...question,
      ...summary,
      ...answer,
      ...chapters.flatMap(c => [...c.words,...c.details]),
      ...tokens(section),
    ])
    for (const word of words) frequency.set(word, (frequency.get(word) || 0) + 1)
    return { li, section, parent: li.parentNode, title, question, summary, answer, chapters, words: [...words] }
  })
  const match = (list, term) => list.some((w) => w === term || (term.length >= 3 && w.startsWith(term)))
  // Count a word once per page. Specific terms such as “diagonal” carry more weight than “camera”.
  function rank(entry, terms, prefix) {
    let hits = 0,
      score = 0
    const chapterScores = entry.chapters.map(() => 0)
    let answerHits = 0, passageOnly = 0
    for (const term of terms) {
      if (!match(entry.words, term)) continue
      const weight = 1 + Math.log((entries.length + 1) / ((frequency.get(term) || 0) + 1))
      hits++
      const inTitle = match(entry.title, term)
      const inQuestion = match(entry.question, term)
      const inSummary = match(entry.summary, term)
      const inAnswer = match(entry.answer,term)
      if (inAnswer) answerHits++
      let inChapter = false, inExcerpt = false
      entry.chapters.forEach((c, i) => {
        if (match(c.words, term)) {
          chapterScores[i]++
          inChapter = true
        } else if (match(c.details,term)) {
          inExcerpt = true
          chapterScores[i] += weight > 3.5 ? 1 : 0.65
        }
      })
      if (!inQuestion && !inTitle && !inChapter && !inSummary && (inAnswer || inExcerpt)) passageOnly++
      score += weight * (inQuestion ? 3.6 : inTitle ? 3 : inChapter ? 2.7 : inSummary ? 1.6 : inExcerpt && weight>3.5 ? 2 : 0.7)
    }
    const best = Math.max(0, ...chapterScores)
    // Prefer an exact chapter title. Keep details such as model numbers searchable without
    // letting a passing mention outrank a page devoted to the subject.
    // A heading like “What’s on your mind?” retains only one term after filtering.
    const exact = entry.chapters.find(c => terms.length >= 2
      ? c.words.length === terms.length && c.words.every((word,i) => word === terms[i])
      : c.name.toLowerCase().replaceAll('’', "'") === input.value.trim().toLowerCase().replaceAll('’', "'"))
    const chapter = exact || (best >= 2 ? entry.chapters[chapterScores.indexOf(best)] : null)
    const question = entry.li.dataset.question.toLowerCase()
    const phrase = prefix && question.startsWith(prefix)
    // Common two-word searches lose the intent once stop words are removed.
    // Keep a matching question opener ahead of an incidental phrase in the title.
    const intent = terms.length >= 2 && terms.length <= 3 && prefix?.match(/^(why|when|where|who|which) /)?.[0]
    const sameIntent = intent && question.startsWith(intent)
    const inName = terms.length>1 && (' '+entry.title.join(' ')+' ').includes(' '+terms.join(' ')+' ')
    const answer = chapter?.excerpt || (answerHits >= 2 && !chapter ? entry.li.dataset.answer : '')
    return { entry, chapter, answer, hits, exact: Boolean(exact), score: score * (1 + (hits - passageOnly * 0.5) / terms.length) * (phrase ? 1.8 : sameIntent ? 1.55 : inName ? 1.4 : 1) + best * 2 }
  }
  function render({ entry, chapter, answer }) {
    const { li, section } = entry
    const label = document.createElement('span')
    label.className = 'mapCategory'
    label.textContent = section
    const note = document.createElement('p')
    note.textContent = answer || li.dataset.summary
    li.prepend(label)
    li.append(note)
    if (chapter) {
      const link = document.createElement('a')
      link.href = li.querySelector('a').getAttribute('href') + '#' + chapter.id
      link.className = 'mapChapter'
      link.textContent = 'Jump to “' + chapter.name + '”'
      if (Number.isInteger(chapter.start)) {
        const time = '0:' + String(chapter.start).padStart(2, '0')
        link.textContent = 'Transcript at ' + time + ' · ' + chapter.name
      }
      li.append(link)
    }
    results.append(li)
  }
  function filterPages() {
    const terms = tokens(input.value)
    const active = terms.length > 0
    // Keep the directory links intact. Resetting a search also restores their editorial order.
    if (results.children.length) {
      for (const { li, parent } of entries) {
        if (li.parentNode === results)
          li.querySelectorAll('.mapCategory,p,.mapChapter').forEach((el) => el.remove())
        parent.append(li)
      }
    }
    for (const group of sections) group.hidden = active
    document.querySelector('.mapJump').hidden = active
    if (active) {
      const prefix = input.value
        .trim()
        .toLowerCase()
        .match(/^[a-z]+ [a-z]+\b/)?.[0]
      const matches = entries.map((entry) => rank(entry, terms, prefix)).sort((a, b) => Number(b.exact)-Number(a.exact) || b.score - a.score)
      const minHits = Math.min(3, Math.max(1, Math.ceil(terms.length / 2)))
      const ranked = matches.filter((row) => row.hits >= minHits && row.score >= matches[0].score * 0.32)
      for (const row of ranked) render(row)
    }
    const found = active ? results.children.length : entries.length
    results.hidden = !active || !found
    clear.hidden = !input.value
    byId('mapHint').hidden = !!found
    byId('mapCount').textContent = found
      ? found + ' of ' + entries.length + ' pages' + (active && found > 1 ? ' · Best matches first' : '')
      : 'No matching pages'
  }
  document.querySelector('.mapSearch').hidden = false
  input.addEventListener('input', filterPages)
  function reset() {
    input.value = ''
    filterPages()
    input.focus()
  }
  clear.addEventListener('click', reset)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') reset()
  })
  window.addEventListener('pageshow', filterPages)
  window.addEventListener('hashchange', () => {
    // A section selected through the browser history must still be reachable after a search.
    if (sections.some((section) => section.hidden && '#' + section.id === location.hash)) {
      input.value = ''
      filterPages()
      byId(location.hash.slice(1)).scrollIntoView()
    }
  })
  filterPages()
})()
