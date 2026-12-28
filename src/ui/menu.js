/* ---------- menu ---------- */
function lang(){document.querySelectorAll('[data-bn]').forEach(e=>e.textContent=T(e.dataset.bn,e.dataset.en));$('bL').textContent=LANG?'বাং':'EN';
 $('chars').innerHTML='';CHARS.forEach((c,i)=>{const b=document.createElement('button');b.textContent=T(...c.n);if(i===CH)b.className='sel';b.onclick=()=>{CH=i;save();lang()};$('chars').appendChild(b)})}
lang();
$('go').onclick=async()=>{snd.start();try{if(document.documentElement.requestFullscreen&&!document.fullscreenElement)await document.documentElement.requestFullscreen();if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape')}catch(e){}started=true;$('start').style.display='none';$('rot').classList.remove('on');say(T('হলুদ চিহ্নে গিয়ে পার্সেল তুলুন','Go to the yellow marker'))};
$('bL').onclick=()=>{LANG^=1;save();lang()};$('bR').onclick=()=>{rainOn=!rainOn;say(rainOn?T('বৃষ্টি শুরু','Rain on'):T('বৃষ্টি থামছে','Rain off'))};$('bT').onclick=()=>{clock=(clock+180)%1440};
$('skip').onclick=()=>$('rot').classList.remove('on');
