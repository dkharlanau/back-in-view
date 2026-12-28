const el = (id) => document.getElementById(id)

const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
  edition = 'assets/edition/'
const popup = el('viewer'),
  clip = el('film'),
  players = []
function bindPlayer(id, key, title, render) {
  const v = el(id),
    button = el(key)
  let wanted = !reduced.matches && !navigator.connection?.saveData,
    seen = false,
    frame = 0
  function draw() {
    if (render) render(v.currentTime)
    if (!v.paused && render) frame = requestAnimationFrame(draw)
  }
  function state() {
    const active = !v.paused
    button.setAttribute('aria-label', (active ? 'Pause ' : 'Play ') + title)
    button.classList.toggle('playing', active)
    cancelAnimationFrame(frame)
    if (active) draw()
  }
  function sync() {
    if (wanted && seen && !v.hidden && !document.hidden && !popup.open) {
      v.play().catch((e) => {
        if (e.name === 'NotAllowedError') {
          wanted = false
          state()
        }
      })
    } else v.pause()
    state()
  }
  const player = {
    sync,
    stop: () => {
      wanted = false
      sync()
    },
    pick(on) {
      wanted = on
      sync()
    },
  }
  players.push(player)
  v.onplay = v.onpause = state
  button.onclick = () => {
    wanted = v.paused
    sync()
  }
  new IntersectionObserver(
    ([entry]) => {
      seen = entry.isIntersecting && entry.intersectionRatio > 0.15
      sync()
    },
    { threshold: [0, 0.16] },
  ).observe(v)
  return player
}
function animatePose(id, key, range, label, reset, isHero) {
  const v = el(id),
    slider = el(range),
    text = el(label),
    h = document.querySelector('h1')
  function display(value, release = 0) {
    const desc = value < 5 ? 'At rest' : isHero && value >= 47 ? 'Forward lean' : 'Leaning in'
    if (+slider.value !== value) slider.value = value
    slider.style.setProperty('--x', (value * 100) / 66 + '%')
    if (text.textContent !== desc) text.textContent = desc
    slider.setAttribute('aria-valuetext', desc + ' (' + value + ' of 66)')
    if (isHero) {
      const amount = (1 - Math.cos((value * Math.PI) / 66)) * 0.5
      const far = amount >= 0.8
      el('setup').dataset.far = far
      const [height, shoulder] = measurements[value]
      el('headShift').textContent = height
      el('shoulderShift').textContent = shoulder
      const points = tracking[value].map(([x, y]) => [x * 10, y * 8.125])
      points.forEach(([x, y], index) => {
        const dot = el(index ? 'shoulder' : 'ear')
        dot.setAttribute('cx', x)
        dot.setAttribute('cy', y)
      })
      const path = points.join('L')
      el('trace').setAttribute('d', 'M' + path)
      el('cone').setAttribute('d', 'M126 289L' + path + 'Z')
      const t = reduced.matches ? 0 : amount + release
      h.style.setProperty('--tilt', -10 * t + 'deg')
      h.style.setProperty('--drift', 0.11 * t + 'em')
      window.drawDial?.(amount, value)
    }
  }
  let lastPose = -1
  const player = bindPlayer(id, key, isHero ? 'motion study' : 'simulation', (time) => {
    let f = time * 30
    if (isHero) {
      const speed = f > 78 && f < 107 ? 0.54 : f >= 107 ? 1 : 0.87
      if (Math.abs(v.playbackRate - speed) > 0.01) v.playbackRate = speed
    }
    const n = Math.round(Math.min(66, Math.max(0, Math.min(f - 14, 172 - f))))
    if (lastPose === n && f <= 160 && f > 1) return
    lastPose = n
    display(n, f > 160 ? -0.11 * Math.sin((f - 160) * 0.29) * Math.sin(((f - 160) * Math.PI) / 20) : 0)
  })
  function seek(val) {
    player.stop()
    lastPose = -1
    display(+val)
    if (v.readyState) v.currentTime = (14.25 + Number(val)) / 30
    else {
      v.onloadedmetadata = () => {
        v.currentTime = (14.25 + Number(slider.value)) / 30
        v.onloadedmetadata = null
      }
      v.preload = 'auto'
      if (v.networkState !== 2) v.load()
    }
  }
  slider.oninput = () => seek(slider.value)
  el(reset).onclick = () => {
    seek(0)
    slider.focus({ preventScroll: true })
  }
  display(+slider.value)
}
animatePose('openingFilm', 'start', 'motion', 'state', 'homePose', true)
animatePose('duet', 'auto', 'lean', 'result', 'reset', false)
const syncPage = () => players.forEach((p) => p.sync())
reduced.addEventListener('change', () => {
  if (reduced.matches) {
    players.forEach((p) => p.stop())
    clip.pause()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clip.pause()
  syncPage()
})

function selectGroup(id, fn) {
  const group = [...el(id).querySelectorAll('button')]
  group.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        group.forEach((b, x) => b.setAttribute('aria-pressed', String(x === i)))
        fn(i, btn)
      }),
  )
}
function changePhoto(node, src, desc) {
  node.src = src
  node.alt = desc
  if (!reduced.matches)
    node.animate([{ opacity: 0.28 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' })
}
const photos = [
  [
    'glow',
    'Amber glow',
    'Five ivory sections with light between them on a matte black base.',
    'A sliver of amber between each section makes the changing angles easy to see. The light inside the stack is a styling experiment.',
  ],
  [
    'day',
    'Daylight',
    'An upright ivory stack beside a monitor in a sunny room.',
    'In daylight the gaps do the work. Each shadow opens or narrows as the stack bends. This version needs no built-in light.',
  ],
  [
    'rear',
    'Backlight',
    'A lamp behind the base lights the wall and outlines the five-section stack.',
    'A lamp behind the base brings out the silhouette. It keeps wiring out of the moving joints. This is the direction in the current assembly plan.',
  ],
]
let light = 2
selectGroup('lighting', (i) => {
  light = i
  const [key, , alt, info] = photos[i]
  el('desk').dataset.light = key
  changePhoto(el('desk'), edition + key + '.webp', alt)
  el('lightCopy').textContent = info
})
const builds = [
  [
    'tracking',
    'Tracking',
    'A cue you can act on.',
    'Sit comfortably for three seconds to set your reference. When you lean in, the five segments on your Mac bend forward. Shift back and they straighten. If a lean lasts, the app can remind you to ease back.',
    'Recording of the Mac app following a 3D mannequin. Playback is sped up. The app loses sight of the near wrist and far elbow.',
    '3D mannequin · Replay',
  ],
  [
    'concentrate',
    'Focus',
    'Keep time in view.',
    'Start a 25-minute focus session or choose your own length. The shape turns violet as the timer runs. A short break is five minutes.',
    'Focus works with the camera off. The timer records the session you started.',
    'Focus timer · Camera off',
  ],
  [
    'breathing',
    'Breathing',
    'One breath at a time.',
    'The light rises as you breathe in and falls as you breathe out. This cycle takes four seconds in and six out.',
    'The app sets the pace. It doesn’t measure your breathing. You can change both intervals or add a pause.',
    'Breathing cycle · Camera off',
  ],
  [
    'analytics',
    'Analytics',
    'When does it happen most?',
    'The brighter part of each bar shows how much camera time you spent leaning forward. In this sample day, the largest share was at 14:00. That’s one place to try a break.',
    'Select 14:00 to see four shorter intervals. Time with a clear view can be shorter than time with the camera on.',
    'Example day · Synthetic data',
  ],
]
const app = el('appFilm'),
  chart = el('appImage'),
  controller = bindPlayer('appFilm', 'toggleApp', 'app replay')
let page = 0
const tabButtons = Array.from(el('views').querySelectorAll('button'))
selectGroup('drill', (i) => {
  changePhoto(
    chart,
    edition + (i ? 'hour' : 'analytics') + '.webp',
    i
      ? '14:00 in four fifteen-minute intervals'
      : 'Daily chart, showing the largest forward lean share at 14:00',
  )
  el('macHint').textContent = i
    ? 'Of 55 minutes with the camera on, 54 had a usable reference. The estimated lean occupied 23 of those 54 minutes.'
    : builds[3][4]
})
selectGroup('views', (i) => {
  if (i === page) return
  page = i
  const [file, name, head, desc, hint, mode] = builds[i],
    still = i === 3
  controller.stop()
  el('tourTitle').textContent = head
  el('tourBody').textContent = desc
  el('macHint').textContent = hint
  el('buildLabel').textContent = 'SPINE 1.0 · Build 9 · ' + mode
  el('nextApp').firstChild.nodeValue = 'Next · ' + builds[(i + 1) % 4][1] + ' '
  app.hidden = el('toggleApp').hidden = still
  chart.hidden = el('drill').hidden = !still
  if (still) el('drill').querySelector('button').click()
  else {
    app.poster = edition + file + '.webp'
    app.src = edition + file + '.mp4'
    app.setAttribute('aria-label', name + ' in the Mac prototype')
    app.load()
    controller.pick(!reduced.matches && !navigator.connection?.saveData)
  }
})
el('nextApp').onclick = () => tabButtons[(page + 1) % 4].click()
const viewport = popup.querySelector('.viewerContent')
function zoom(on) {
  viewport.classList.toggle('zoomed', on)
  el('magnify').setAttribute('aria-pressed', String(on))
  el('magnify').setAttribute('aria-label', on ? 'Zoom out' : 'Zoom in')
  if (on) {
    viewport.scrollTo(
      (viewport.scrollWidth - viewport.clientWidth) / 2,
      (viewport.scrollHeight - viewport.clientHeight) / 2,
    )
    viewport.focus({ preventScroll: true })
  }
}
el('magnify').onclick = () => zoom(!viewport.classList.contains('zoomed'))
function openPreview(title, subtitle, source, alt, movie) {
  el('compare').hidden = true
  zoom(false)
  el('viewerTitle').textContent = title
  el('viewerText').textContent = subtitle
  el('enlarge').hidden = !!movie
  clip.hidden = !movie
  el('play').hidden = !movie
  if (movie) {
    clip.src = movie
    clip.setAttribute('aria-label', title)
    clip.poster = source
    clip.load()
  } else {
    el('enlarge').src = source
    el('enlarge').alt = alt
  }
  if (!popup.open) popup.showModal()
  syncPage()
  if (movie)
    clip.play().catch(() => {
      el('play').textContent = 'Play'
    })
}
el('largeScene').onclick = () => {
  let [key, title, alt, info] = photos[light]
  openPreview(title + ' · Concept visualization', info, edition + key + '.webp', alt)
}
function showClip(i) {
  const [file, title, , , hint, mode] = builds[i]
  openPreview(
    title + ' · Mac app',
    'SPINE 1.0 · Build 9 · ' + mode + '. ' + hint,
    edition + file + '.webp',
    '',
    edition + file + '.mp4',
  )
}
el('zoomApp').onclick = () =>
  page === 3
    ? openPreview('Analytics · Sample data', el('macHint').textContent, chart.src, chart.alt)
    : showClip(page)
el('showTracking').onclick = el('openScreen').onclick = el('laptopHit').onclick = () => showClip(0)
const appSections = ['tracking', 'focus', 'breathing', 'analytics']
function followSection() {
  const key = location.hash.slice(1)
  if (key === 'readout' || key === 'status') {
    el(key).open = true
    el(key).scrollIntoView({ block: 'start' })
  }
  const target = appSections.indexOf(key)
  if (target >= 0) {
    tabButtons[target].click()
    el('mac').scrollIntoView({ block: 'start' })
  }
}
window.addEventListener('hashchange', followSection)
document.querySelector('.metricsLabel').addEventListener('click', () => {
  el('readout').open = true
})
followSection()
const samples = Array.from(document.querySelectorAll('[data-sample]'))
let activeSample = 0
function comparePose(index) {
  activeSample = (index + samples.length) % samples.length
  const btn = samples[activeSample]
  const label = btn.querySelector('span').textContent.trim()
  const caption = 'SPINE 1.0 · Build 9 · ' + btn.querySelector('small').innerText
  const image = btn.getAttribute('href')
  const description = 'Mac app replay. ' + btn.querySelector('img').alt
  if (!popup.open) openPreview(label + ' · Mac app', caption, image, description)
  else {
    el('viewerTitle').textContent = label + ' · Mac app'
    el('viewerText').textContent = caption
    el('enlarge').src = image
    el('enlarge').alt = description
  }
  el('compare').hidden = false
  el('sampleIndex').textContent = activeSample + 1 + ' / ' + samples.length
}
// Keep the original image link usable offline, with scripts off and in a new tab.
samples.forEach((link, i) => {
  if (typeof popup.showModal !== 'function') return
  link.setAttribute('aria-haspopup', 'dialog')
  link.setAttribute('aria-controls', 'viewer')
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    comparePose(i)
  })
})
const [prevPose, nextPose] = el('compare').querySelectorAll('button')
prevPose.onclick = () => comparePose(activeSample - 1)
nextPose.onclick = () => comparePose(activeSample + 1)
popup.addEventListener('keydown', (event) => {
  if (el('compare').hidden || viewport.classList.contains('zoomed')) return
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    comparePose(activeSample + (event.key === 'ArrowRight' ? 1 : -1))
  }
})
el('openSetup').onclick = () =>
  openPreview(
    'Camera settings',
    'SPINE 1.0 · Build 9 · External camera preset, input, model and direction.',
    edition + 'tracker.webp',
    'Tracking setup with the camera off',
  )
el('watch').onclick = () =>
  openPreview(
    'Plavnomera · Motion study',
    'Digital simulation of the proposed finish and motion.',
    'assets/cover.webp',
    '',
    'assets/gesture.mp4',
  )
el('close').onclick = () => popup.close()
popup.onclick = (e) => {
  if (e.target === popup) popup.close()
}
popup.onclose = () => {
  clip.pause()
  zoom(false)
  syncPage()
}
clip.onpause = () => (el('play').textContent = 'Play')
clip.onplay = () => (el('play').textContent = 'Pause')
el('play').onclick = () => (clip.paused ? clip.play().catch(() => {}) : clip.pause())

const figure = el('figure'),
  orbit = el('orbit'),
  dial = el('angle')
if (figure && orbit && dial) {
let current = 'inside',
  angle = 0
const layers = {
  case: [
    'The assembled column in its proposed ivory finish. The rectangular opening on the back belongs to the engineering model.',
    'Five ivory sections above the black base',
  ],
  inside: [
    'With the wraps and base walls removed, you can trace the path through the stack. The lower section stays fixed.',
    'Open frame of the five sections and drive',
  ],
  unit: [
    'The lowest section with its top plate lifted away. Three guide tubes keep the pull lines apart. The side walls support a thin outer wrap.',
    'A single section with posts and guides exposed',
  ],
  base: [
    'Three motor stations sit around the centre. Each would pull one line. The model shows their layout. Powered movement remains disabled.',
    'Three motor stations viewed from above',
  ],
}
const cache = new Map()
function file(mode, n) {
  return edition + mode + '-' + n + '.webp'
}
function prime() {
  if (cache.has(current) || navigator.connection?.saveData) return
  const imgs = Array.from({ length: 36 }, (_, i) => {
    const img = new Image()
    img.src = file(current, i)
    return img
  })
  cache.clear()
  cache.set(current, imgs)
}
function rotate(v) {
  angle = ((v % 36) + 36) % 36
  dial.value = angle
  dial.style.setProperty('--x', (100 * angle) / 35 + '%')
  dial.setAttribute('aria-valuetext', angle * 10 + ' degrees')
  figure.src = file(current, angle)
}
selectGroup('layers', (_, btn) => {
  const selected = btn.dataset.view
  if (selected === current) return
  const before = document.querySelector('[data-view="' + current + '"] svg')
  const after = btn.querySelector('svg')
  btn.appendChild(before)
  el('layers')
    .querySelector('[data-view="' + current + '"]')
    .appendChild(after)
  current = selected
  document.querySelector('.turn').dataset.mode = current
  figure.alt = layers[current][1]
  el('caption').textContent = layers[current][0]
  prime()
  rotate(angle)
  if (!reduced.matches) figure.animate([{ opacity: 0.22 }, { opacity: 1 }], { duration: 330 })
})
dial.oninput = () => rotate(+dial.value)
el('left').onclick = () => rotate(angle - 1)
el('right').onclick = () => rotate(angle + 1)
let drag
orbit.onpointerdown = (e) => {
  if (e.button !== 0) return
  prime()
  drag = [e.clientX, angle]
  orbit.setPointerCapture(e.pointerId)
}
orbit.onpointermove = (e) => {
  if (drag) rotate(drag[1] + Math.round(((e.clientX - drag[0]) * 36) / orbit.clientWidth))
}
orbit.onlostpointercapture = orbit.onpointercancel = () => {
  drag = null
}
const near = new IntersectionObserver(
  ([e]) => {
    if (e.isIntersecting) {
      prime()
      near.disconnect()
    }
  },
  { rootMargin: '300px' },
)
near.observe(orbit)
rotate(0)
}
