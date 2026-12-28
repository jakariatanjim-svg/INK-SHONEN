/* start choice, sword and fight buttons */
const mkb=(id,t,fn,css)=>{const b=document.createElement('button');b.id=id;b.textContent=t;b.style.cssText=css||'';if(fn)b.addEventListener('pointerdown',e=>{e.preventDefault();fn()});document.body.appendChild(b);return b};
const sel=document.createElement('div');['🥷 ছেলে নিনজা','🥷 মেয়ে নিনজা'].forEach((t,i)=>{const b=document.createElement('button');b.textContent=t;b.style.margin='6px';b.onclick=()=>{CHN=i;[...sel.children].forEach((q,j)=>q.style.background=i===j?'#0a7d4b':'')};sel.appendChild(b)});$('go').before(sel);sel.children[0].onclick();
const bf=mkb('bFi','💥 ফাইট',()=>{if(NS.d>=1&&!NS.cut)NS.cut=1},'position:fixed;right:14px;bottom:200px;z-index:6;display:none;padding:14px');
mkb('bSw','⚔️ তলোয়ার',()=>{sword=!sword;bf.style.display=sword?'block':'none'},'position:fixed;right:14px;bottom:145px;z-index:6;padding:12px');
/* map: tap the round map; top map button removed */
$('bM').style.display='none';$('map').style.pointerEvents='auto';$('map').addEventListener('click',()=>{if(!editing)openMap()});
$('big').width=1800;$('big').height=1120;$('big').style.cssText+=';width:1500px;max-width:none;height:auto';$('mapPop').style.overflow='auto';
/* movable buttons */
let editing=false,dr=null;const IDS=['sprint','bE','bJ','bU','bD','bW','bG','bF','bV','bP','bSw','bFi','joy','map'];
const place=(e,x,y)=>{e.style.position='fixed';e.style.left=x*100+'vw';e.style.top=y*100+'vh';e.style.right=e.style.bottom='auto';e.style.margin=0};
let lay={};try{lay=JSON.parse(localStorage.getItem('dhakaLayout'))||{}}catch(e){}for(const i in lay)if($(i))place($(i),...lay[i]);
const save2=mkb('bSave','✅ সেভ করুন',()=>{editing=false;save2.style.display='none';try{localStorage.setItem('dhakaLayout',JSON.stringify(lay))}catch(e){}say('বাটনের জায়গা সেভ হয়েছে')},'position:fixed;left:50%;top:60px;z-index:99;display:none;padding:12px');
const cz=document.createElement('button');cz.textContent='🛠 কাস্টমাইজ';cz.onclick=()=>{editing=true;$('qualityPop').style.display='none';save2.style.display='block';say('বাটন টেনে সরান, তারপর সেভ চাপুন')};$('qualityPop').appendChild(cz);
for(const t of['pointerdown','pointermove','pointerup'])addEventListener(t,e=>{if(!editing||e.target===save2)return;e.stopImmediatePropagation();e.preventDefault();if(t==='pointerdown')dr=IDS.map($).find(q=>q&&q.contains(e.target));else if(t==='pointerup')dr=null;else if(dr){const x=clamp((e.clientX-dr.offsetWidth/2)/innerWidth,0,.92),y=clamp((e.clientY-dr.offsetHeight/2)/innerHeight,0,.9);place(dr,x,y);lay[dr.id]=[x,y]}},true);
PLACES.push(['বড় হাসপাতাল',hx+15,hz],['নতুন মসজিদ',mxq+10,mz]);
