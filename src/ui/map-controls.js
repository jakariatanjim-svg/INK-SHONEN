/* বড় ম্যাপ: ফাঁকা লেখা, জুম, টেনে দেখা */
{const c=$('big'),w=document.createElement('div');let z=1.6;c.width=3600;c.height=2240;c.parentNode.insertBefore(w,c);w.appendChild(c);
 w.style.cssText='width:94vw;height:62vh;flex:none;overflow:auto;touch-action:pan-x pan-y;border-radius:10px';
 const set=()=>{c.style.cssText=`width:${94*z}vw;min-width:${900*z}px;max-width:none;max-height:none;height:auto;touch-action:pan-x pan-y`};set();
 const row=document.createElement('div');row.style.cssText='display:flex;gap:8px;flex:none;justify-content:center';$('mapPop').appendChild(row);
 for(const[t,k]of[['＋',1.4],['－',1/1.4]]){const b=document.createElement('button');b.textContent=t;b.onclick=()=>{z=clamp(z*k,.6,4);set()};row.appendChild(b)}
 row.prepend($('goHome'),$('gig'));row.appendChild($('mapX'));
 $('bM').addEventListener('click',()=>setTimeout(()=>{w.scrollLeft=MX(P.z)/900*c.clientWidth-w.clientWidth/2;w.scrollTop=MZ(P.x)/560*c.clientHeight-w.clientHeight/2},50))}
/* শুরুতে শুধু নিনজা ছেলে/মেয়ে, চাপলেই খেলা শুরু */
{const bs=[...document.querySelectorAll('button')],go=$('go');for(const b of bs){const t=b.textContent.trim();if(['আরিফ','নুসরাত','ইমরান'].includes(t))b.style.display='none';if(t.includes('নিনজা')&&!b.id)b.addEventListener('click',()=>setTimeout(()=>go.click(),0))}go.style.display='none'}
