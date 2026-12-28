// A direct chapter URL cues the frame. Playback always starts with the visitor.
;(()=>{
 const video=document.getElementById('player')
 const status=document.getElementById('watchStatus')
 const chapters=Array.from(document.querySelectorAll('.watchChapters [data-seconds]'))
 let last=-1
 function highlight(){
  const i=chapters.reduce((n,link,i)=>+link.dataset.seconds<=video.currentTime?i:n,0)
  if(i===last)return
  last=i
  chapters.forEach((link,k)=>k===i?link.setAttribute('aria-current','time'):link.removeAttribute('aria-current'))
 }
 function seek(t,play){
  if(video.error){status.textContent='Open the MP4 or use the descriptive transcript below.';return}
  video.currentTime=t
  if(play){
   video.focus({preventScroll:true})
   video.scrollIntoView({block:'center',behavior:'instant'})
   video.play().catch(()=>{status.textContent='Press Play on the video to continue.'})
  }
  highlight()
 }
 const requested=()=>new URLSearchParams(location.search).get('t')
 function cue(){
  const t=requested()
  if(t!==null&&/^\d{1,2}$/.test(t)&&+t<54)seek(+t,false)
  else highlight()
 }
 video.addEventListener('timeupdate',highlight)
 video.addEventListener('playing',()=>{status.textContent=''})
 video.addEventListener('error',()=>{status.textContent='Try the video download or read the transcript below.'})
 window.addEventListener('popstate',()=>{video.pause();seek(0,false);cue()})
 if(video.readyState)cue()
 else video.addEventListener('loadedmetadata',cue,{once:true})
 for(const link of document.querySelectorAll('[data-seconds]')){
  link.addEventListener('click',e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||video.error)return
   e.preventDefault()
   const t=+link.dataset.seconds
   // A shared chapter works after reload without adding extra canonical URLs.
   if(location.protocol!=='file:'&&requested()!==String(t))history.replaceState(null,'','?t='+t)
   seek(t,true)
  })
 }
})()
