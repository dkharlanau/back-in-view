// Keep the reference readable on disk and in browsers without clipboard access.
for (const block of document.querySelectorAll('.reference')) {
  const button = block.querySelector('button')
  const status = block.querySelector('[role=status]')
  const ref = block.querySelector('[data-ref]')
  if (!navigator.clipboard?.writeText) continue
  button.hidden = false
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(ref.textContent)
      status.textContent = 'Copied'
    } catch {
      const selection = window.getSelection()
      const range = document.createRange()
      range.selectNodeContents(ref)
      selection.removeAllRanges()
      selection.addRange(range)
      status.textContent = 'Reference selected. Use Copy.'
    }
  })
  block.addEventListener('toggle', () => { status.textContent = '' })
}
