function extraButtons(list){
 const lot=!P.veh&&parked.find(v=>v.price&&Math.hypot(v.x-P.x,v.z-P.z)<5);if(lot)list.push([`${NM(lot.gi)} কিনুন ৳${lot.price}`,()=>{if(pay(lot.price)){lot.price=0;inv.own.push(lot.gi);keep();say('আপনার গাড়ি। এবার উঠুন')}}]);
 if(!P.veh&&Math.hypot(P.x+139,P.z-15)<7)list.push(['🔫 গুলি ও অস্ত্র কিনুন',gunMenu]);
 const car=parked.find(v=>v.type==='car'&&!v.price&&Math.hypot(v.x-P.x,v.z-P.z)<9),prey=!P.veh&&animals.find(a=>a.dead&&!a.gone&&Math.hypot(a.x-P.x,a.z-P.z)<4);
 if(prey){if(car)list.push([`📦 ${prey.k[0]} ডিকিতে ভরুন`,()=>{prey.gone=true;(car.cargo=car.cargo||[]).push(prey.k)}]);else list.push(['ডিকিতে ভরতে গাড়ি পাশে আনুন',()=>{}])}
 const load=parked.filter(v=>v.cargo&&v.cargo.length&&Math.hypot(v.x+380,v.z+300)<20);if(load.length&&dist(-380,-300)<20){const sum=load.reduce((s,v)=>s+v.cargo.reduce((t,k)=>t+k[1],0),0);list.push([`💰 পশু বিক্রি ৳${sum}`,()=>{money+=sum;load.forEach(v=>v.cargo=[]);keep()}])}}
