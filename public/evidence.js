// The demonstrations use only static page content.
const angle = document.getElementById('azimuth')
if (angle) {
  const display = () => {
    const n=Number(angle.value), pct=Math.round(100*Math.sin(n*Math.PI/180))
    document.getElementById('orbitLens').setAttribute('transform','rotate('+(-n)+' 240 195)')
    document.getElementById('lensAngle').textContent=n+'° · '+(n===0?'front':n===90?'side':'diagonal')
    document.getElementById('share').textContent=pct+'%'
    document.getElementById('projected').value=pct
    const rad=n*Math.PI/180
    const cm=v=>Number((10*v).toFixed(2))+' cm'
    document.getElementById('distance').textContent=cm(Math.sin(rad))+' across · '+cm(Math.cos(rad))+' towards lens'
    const advice = n===0 ? 'Front view. A lean travels toward the lens. A fixed camera here cannot give Plavnomera a profile.'
      : n===90 ? 'Side view. Frame the near ear and shoulder. Your far hand may be hidden.'
      : 'Diagonal view. Some forward movement travels toward the lens. Move toward the side and check your profile.'
    document.getElementById('viewAdvice').textContent = advice
    wrap.querySelectorAll('[data-at]').forEach(b=>b.setAttribute('aria-pressed', String(Number(b.dataset.at) === n)))
    angle.setAttribute('aria-valuetext',n+' degrees, '+pct+' percent projected across the image')
  }
  angle.addEventListener('input',display)
  const wrap=angle.closest('.lensControl')
  wrap.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{
    angle.value=button.dataset.at
    display()
  }))
  wrap.hidden=false
  display()
}
const chart=document.querySelector('.readerChart')
if(chart){
  const tabs=chart.querySelectorAll('button'), panels=chart.querySelectorAll('.chartPane')
  tabs.forEach((b,i)=>b.addEventListener('click',()=>{
    tabs.forEach((t,n)=>t.setAttribute('aria-pressed',String(n===i)))
    panels.forEach((d,n)=>d.hidden=n!==i)
    chart.querySelector('.srMetric').textContent=panels[i].innerText
  }))
}
const need = document.querySelector('#need')
if (need){
  const choose=()=>document.querySelectorAll('[data-goal]').forEach(row=>row.hidden=need.value!==row.dataset.goal)
  need.addEventListener('change',choose)
  need.labels[0].hidden=need.hidden=false
  choose()
}
