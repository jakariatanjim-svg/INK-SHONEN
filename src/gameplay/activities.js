/* ===== যোগ করা গেমপ্লে (গ্রাফিক্স অপরিবর্তিত) ===== */
let crimeAt=null,fare=null,shoes=false,casting=false,lastAz=-1,shotAt=0;
inv.ammo=inv.ammo||0;inv.fish=inv.fish||0;inv.bait=inv.bait||0;
const hospPlace=()=>PLACES.find(p=>p[0]==='বড় হাসপাতাল');
function tone(f,d,type='sine',vol=.08){try{tone.a=tone.a||new AudioContext();const a=tone.a,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=f;g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.001,a.currentTime+d);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+d)}catch(e){}}
function shotSound(){tone(110,.15,'square',.15)}
const bar=document.createElement('div');bar.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(56px + env(safe-area-inset-top,0px));z-index:6;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-width:80vw';document.body.appendChild(bar);
const stat=document.createElement('div');stat.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(6px + env(safe-area-inset-top,0px));z-index:6;color:#fff;background:#0008;padding:4px 10px;border-radius:10px;font:600 13px sans-serif;pointer-events:none;white-space:nowrap';document.body.appendChild(stat);
let sig='';function buttons(list){const s=list.map(a=>a[0]).join();if(s===sig)return;sig=s;bar.innerHTML='';for(const[t,f]of list){const b=document.createElement('button');b.textContent=t;b.style.cssText='width:auto;height:auto;padding:10px 14px;border-radius:12px;font-size:14px';b.onclick=()=>{f();sig='x'};bar.appendChild(b)}}
const nearWater=()=>WATER.some(w=>P.x>w[0]-4&&P.x<w[1]+4&&P.z>w[2]-4&&P.z<w[3]+4);
const dist=(x,z)=>Math.hypot(P.x-x,P.z-z);
function takeFare(){const c=PLACES.filter(p=>dist(p[1],p[2])>60),p=c[Math.random()*c.length|0];fare={n:p[0],x:p[1],z:p[2],pay:Math.round(100+dist(p[1],p[2]))};say(`যাত্রী: “${p[0]} যাব।” ভাড়া ৳${fare.pay}`)}
setInterval(()=>{const open=$('mapPop').style.display==='flex';bar.style.display=open?'none':'flex';if(!started||open){stat.hidden=true;return}stat.hidden=false;
 const az={300:'ফজর',780:'জোহর',990:'আসর',1080:'মাগরিব',1170:'এশা'};for(const k in az)if((clock-k+1440)%1440<3&&lastAz!=k){lastAz=k;announce(az[k]+'ের আজানের সময় হয়েছে');tone(440,2)}
 if(wanted){crimeAt=crimeAt||{x:P.x,z:P.z};if(dist(crimeAt.x,crimeAt.z)>150){wanted=0;say('সীমার বাইরে চলে এসেছেন। পালাতে পেরেছেন')}
  else{tone(Date.now()%1600<800?700:950,.3,'triangle',.05);if(cops.some(c=>!(c.down>0)&&dist(c.x,c.z)<14&&Math.abs(c.y-P.y)<3)){playerHP-=6;shotSound()}}}else crimeAt=null;
 if(playerHP<=0){playerHP=200;wanted=0;fare=null;money=Math.max(0,money-500);const h=hospPlace();goTo(h[1],h[2]);say('আপনাকে হাসপাতালে আনা হয়েছে। চিকিৎসা ৳৫০০');keep()}
 const v=P.veh,list=[];
 if(v&&['car','open','cng','rick'].includes(v.type)){
  if(fare&&dist(fare.x,fare.z)<18&&Math.abs(v.v)<2){money+=fare.pay;say('ভাড়া পেলেন ৳'+fare.pay);fare=null;keep()}
  if(!fare&&Math.abs(v.v)<1)list.push(['🙋 যাত্রী নিন',takeFare]);
  if(parked.includes(v)&&dist(-127,-35)<22&&Math.abs(v.v)<1)list.push(['💰 গাড়ি বিক্রি ৳৫০০',()=>{parked.splice(parked.indexOf(v),1);P.veh=null;P.cock=false;P.y=floorAt(P.x,P.z,0);money+=500;keep();say('গাড়ি বিক্রি হলো')}])}
 if(!v&&!P.ride&&!P.fly){
  if(nearWater()){if(!inv.rod)list.push(['🎣 বড়শি কিনুন ৳৩০০',()=>{if(pay(300)){inv.rod=1;keep()}}]);else{list.push(['🪱 ৫টি খাবার ৳৫০',()=>{if(pay(50)){inv.bait+=5;keep()}}]);
    if(inv.bait&&!casting)list.push(['🎣 ছিপ ফেলুন',()=>{casting=true;inv.bait--;keep();say('অপেক্ষা করুন…');setTimeout(()=>{casting=false;if(!nearWater())return;if(Math.random()<.7){inv.fish++;say('মাছ ধরেছেন! 🐟')}else say('মাছ পালিয়ে গেল');keep()},4000)}])}}
  if(inv.fish&&(dist(-19,-20)<10||dist(19,-60)<10))list.push([`🐟 মাছ বিক্রি ৳${inv.fish*150}`,()=>{money+=inv.fish*150;inv.fish=0;keep()}]);
  const m=PLACES.filter(p=>p[0].includes('মসজিদ')).some(p=>dist(p[1],p[2])<20);if(!m)shoes=false;else if(!shoes)list.push(['👞 জুতা খুলুন',()=>{shoes=true;P.sit=true;say('জুতা খুলছেন…');setTimeout(()=>{P.sit=false;say('এবার ভিতরে যান')},1500)}])}
 extraButtons(list);buttons(list);
 stat.textContent=`❤ ${Math.max(0,playerHP)}  🔫 ${inv.ammo}  🐟 ${inv.fish}`+(fare?`  🚕 ${fare.n}: ${dist(fare.x,fare.z)|0} মি.`:'')},300);
