// These tools use only the current page and lose their state on reload.
;(() => {
  const byId = id => document.getElementById(id)
  const text = (id, value) => { byId(id).textContent = value }
  const panel = document.querySelector('.workPanel')
  if (!panel) return
  function wire(ids, update) {
    const inputs = ids.map(byId)
    inputs.forEach(input => input.addEventListener('input', update))
    const reset = panel.querySelector('[data-reset]')
    if (reset) {
      reset.hidden = false
      reset.addEventListener('click', () => {
        if (panel.id === 'timeStudy') byId('lean').max = byId('seen').defaultValue
        for (const field of inputs) {
          if (field.tagName === 'SELECT') field.selectedIndex = 0
          else field.value = field.defaultValue
        }
        update()
        inputs[0].focus()
      })
    }
    panel.querySelector('.workFields').hidden = false
    update()
  }
  if (panel.id === 'setupCheck') {
    const keys = ['machine','display','source','space']
    wire(keys, () => {
      const [machine,display,source,space] = keys.map(id => byId(id).value)
      const follow=byId('setupNext')
      const eligible=machine==='silicon' && display && source==='usb' && space==='clear'
      const timed=source==='off' || space==='none' || space==='blocked'
      follow.href=eligible ? (display==='dual'?'access.html#screens':'access.html#side')
        : timed?'break-timer.html':'spot-the-swap.html'
      follow.firstChild.textContent=(eligible?'Ask to test this setup':timed?'Start a camera-free timer':'Try the reading challenge')+' '
      const result = (heading, advice, hint, link, label) => {
        text('verdict',heading)
        text('advice',advice)
        text('displayHint',hint)
        const route = byId('checkRoute')
        route.href = link
        route.firstChild.textContent = label + ' '
      }
      const tips = {
        laptop:'Leave the camera on a separate support so opening the lid does not change the angle.',
        monitor:'Keep the webcam independent of the monitor. Recheck the reference after moving your chair.',
        dual:'Face the display you use most. Check that your shoulder stays visible when you turn toward the second screen.',
      }
      const hint = tips[display] || 'Choose your display to see a placement tip.'
      if (machine === 'other') return result('Mac app only','There is no release for other computers. You can still explore the desk simulation in this browser.','The demo uses no live video.','index.html#setup','See the demo')
      if (machine === 'intel') return result('Intel Mac unverified','The private test setup uses Apple silicon. Ask about your model before choosing any hardware.','You can try the recorded demo on this site.','access.html','Check testing details')
      if (source === 'off') return result('Use a camera-free routine','Use timers and manual entries in the Mac prototype. Automatic lean detection needs a live side view.','The sample hour also works with your camera off.','desk-habit-analyzer.html','Explore a sample hour')
      if (space === 'none' || space === 'blocked') return result('Check the line of sight','Look for a clear view of your near ear and shoulder on either side of the chair. If neither side works, use manual entries.',hint,'why-side-camera.html#simulator','Compare camera angles')
      if (source === 'fixed') return result('The view is head-on','A camera in the screen faces you from the front. The private tracker is designed for a separate camera at the side.',hint,'why-side-camera.html#simulator','See the difference')
      if (machine && display && source && space) return result('Ready to check framing','Your answers match the intended setup. Verify the image in the Mac app before calibration. Device support still needs testing.',hint,'guide/external-webcam.html','Follow the setup guide')
      result('Check the view first','For tracking, start with a Mac and a separate webcam beside your chair. Choose all four answers for a setup plan.',hint,'guide/external-webcam.html','Read the setup guide')
    })
  }
  if (panel.id === 'timeStudy') {
    const seen = byId('seen'), lean = byId('lean')
    const update = () => {
      const n = Number(seen.value)
      lean.max = String(n)
      lean.value = String(Math.min(n, Number(lean.value)))
      lean.disabled = n === 0
      const a = Number(lean.value), missing = 60 - n
      text('rate', n ? Math.round(100 * a / n) + '%' : '—')
      text('fraction', n ? a + ' of ' + n + ' observed min' : 'No observed time')
      for (const input of [seen,lean]) {
        text(input.id + 'Value', input.value + ' min')
        input.setAttribute('aria-valuetext', input.value + ' minutes')
      }
      const parts = [a,n-a,missing]
      const names = [' leaning',' other',' unknown']
      panel.querySelectorAll('.timeStrip span').forEach((bar,i) => {
        bar.style.width = (parts[i] / 60 * 100) + '%'
        text(['leanKey','otherKey','gapKey'][i],parts[i]+names[i])
      })
      text('hourDetail', !n ? 'No percentage is available. All 60 minutes are unknown.' : missing
        ? missing + ' min outside the observed interval. No position is assigned to that time.'
        : 'All 60 minutes are accounted for in this example.')
    }
    wire(['seen','lean'],update)
    panel.querySelectorAll('[data-sample]').forEach(b => b.addEventListener('click', () => {
      const [n,a] = b.dataset.sample.split(',')
      seen.value = n
      lean.max = n
      lean.value = a
      update()
    }))
  }
  if (panel.id === 'testRequest') {
    const note = byId('requestText')
    const copy = byId('copyNote')
    copy.hidden = false
    const chooseInterest=()=>{
      const topic=location.hash.slice(1)
      if([...byId('interest').options].some(o=>o.value===topic)){
        byId('interest').value=topic
        byId('interest').dispatchEvent(new Event('input'))
      }
    }
    addEventListener('hashchange',chooseInterest)
    wire(['interest'], () => {
      const goal = byId('interest').selectedOptions[0].textContent.toLowerCase()
      note.value = 'Hi Metalhatscats, I’d like to test Plavnomera for Mac. I’m interested in ' + goal + '. Could you let me know if a testing spot opens?'
      text('copyResult','This page never sends or saves your note. A request does not reserve a place.')
    })
    chooseInterest()
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(note.value)
        text('copyResult','Copied. Open LinkedIn and paste the note if you want to send it.')
      } catch {
        note.focus()
        note.select()
        text('copyResult','Note selected. Use Copy on your device, then paste the note in LinkedIn.')
      }
    })
  }
})()
