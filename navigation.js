const menu = document.querySelector('.mobile')
const nav = document.getElementById('nav')
const links = Array.from(nav.querySelectorAll('a'))
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('open', open)
}
menu.addEventListener('click', (event) => {
  const opening = !nav.classList.contains('open')
  toggleMenu(opening)
  if (opening && event.detail === 0) links[0].focus()
})
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) toggleMenu(false)
})
document.addEventListener('keydown', (e) => {
  if (!nav.classList.contains('open')) return
  if (e.key === 'Escape') {
    toggleMenu(false)
    menu.focus()
    return
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    const active = links.indexOf(document.activeElement)
    const index =
      active < 0 ? (e.key === 'ArrowDown' ? 0 : links.length - 1) : active + (e.key === 'ArrowDown' ? 1 : -1)
    links[(index + links.length) % links.length].focus()
  }
})
document.addEventListener('focusin', (e) => {
  if (!menu.contains(e.target) && !nav.contains(e.target)) toggleMenu(false)
})
matchMedia('(max-width:650px)').addEventListener('change', () => toggleMenu(false))
