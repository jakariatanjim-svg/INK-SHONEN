/* ---------- HUD ---------- */
const mg=$('map').getContext('2d');
function hud(){
 const hh=Math.floor(clock/60),mm=Math.floor(clock%60),area=areaName(),zone=area?area:P.x>50&&Math.abs(P.z)<170?T('হাতিরঝিল','Hatirjheel'):P.z>130?T('উত্তরা','Uttara'):P.z<-130?T('পুরান ঢাকা','Old Dhaka'):T('মিরপুর রোড','Mirpur Road');
 const t=PTS[job.got?job.b:job.a],dist=Math.round(Math.hypot(P.x-t[0],P.z-t[1]));
 $('hud').innerHTML=`<b>${zone}</b>${wanted?' · '+'★'.repeat(wanted):''} · ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} · ৳${money} · ❤️ ${playerHP}/200 HP<br>📦 ${job.got?T('পৌঁছে দিন','Deliver to'):T('তুলে নিন','Pick up at')}: ${T(t[2],t[3])} (${dist} m)${P.veh?`<br>🚘 ${T(...KIND[P.veh.type].name)} · ${Math.round(Math.abs(P.veh.v)*3.6)} km/h`:''}`;
 const n=!P.veh&&!P.ride&&nearest();
 const sp=!P.veh&&!P.ride&&!P.train&&!P.fly&&spotNear(),ts=!P.veh&&!P.ride&&!P.train&&stoppedHere();$('bE').textContent=P.train||P.fly?T('নামুন','Exit'):ts?T('ট্রেনে উঠুন','Board'):P.sit?T('উঠুন','Stand'):P.veh||P.ride?T('নামুন','Exit'):sp?T(...sp.label):atPlatform()?T('ট্রেন','Train'):n?(['car','bus','cng','rick','bike'].includes(n.type)?T('চালান','Drive'):T('উঠুন','Enter')):'E / ঢুকুন';
 const drv=P.veh&&!P.pass&&!['heli','plane'].includes(P.veh.type);$('drive').style.display=drv?'flex':'none';$('joy').style.display=drv||P.pass?'none':'';
 $('bU').textContent=drv?T('গ্যাস','Gas'):'▲';$('bD').textContent=drv?T('পিছে','Rev'):'▼';
 const foot=!P.veh&&!P.ride&&!P.train&&!P.fly&&!room;$('sprint').style.display=foot?'':'none';$('bW').style.display=foot?'':'none';if(P.train||P.fly||P.ride)$('joy').style.display='none';$('bG').style.display=$('bF').style.display=foot?'':'none';$('bP').style.display=foot&&n&&!['heli','boat','plane','canoe'].includes(n.type)||P.pass?'':'none';
 $('cross').style.display=P.gun&&foot?'block':'none';
 $('bJ').textContent=P.veh&&P.veh.type!=='plane'?(P.veh.type==='heli'?T('ওপরে','Up'):T('ব্রেক','Brake')):T('লাফ','Jump');
 const air=P.veh&&['heli','plane'].includes(P.veh.type);$('bU').style.display=$('bD').style.display=air||drv?'':'none';$('bJ').style.display=air||P.pass?'none':'';
 const g=mg,s=.55,X=x=>55-(x-P.x)*s,Y=z=>55-(z-P.z)*s;g.clearRect(0,0,110,110);g.save();g.translate(55,55);g.rotate(-camY);g.translate(-55,-55);
 fill(g,'#2d6f8a',X(LAKE.x1),Y(LAKE.z1),(LAKE.x1-LAKE.x0)*s,(LAKE.z1-LAKE.z0)*s);fill(g,'#777',X(16),-60,32*s,230);fill(g,'#777',X(-113),Y(300),14*s,560*s);fill(g,'#777',X(-90),Y(6),190*s,12*s);for(const z of CROSS)fill(g,'#777',X(58),Y(z+6),148*s,12*s);fill(g,'#2e9e6a',X(1.5),-60,3*s,230);
 for(const v of parked){g.fillStyle='#6cf';g.fillRect(X(v.x)-2,Y(v.z)-2,4,4)}g.fillStyle='#f4a';g.fillRect(X(19)-3,Y(STATION-15)-3,6,6);
 let mx=X(t[0])-55,my=Y(t[1])-55;const ml=Math.hypot(mx,my);if(ml>48){mx*=48/ml;my*=48/ml}g.fillStyle='#ffd400';g.beginPath();g.arc(55+mx,55+my,5,0,TAU);g.fill();g.restore();
 g.save();g.translate(55,55);g.rotate(camY-P.h);g.fillStyle='#fff';g.beginPath();g.moveTo(0,-7);g.lineTo(5,6);g.lineTo(-5,6);g.fill();g.restore();
}
