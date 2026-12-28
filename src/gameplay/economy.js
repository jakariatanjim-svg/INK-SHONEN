/* ========== v2 gameplay ========== */
const inv={food:null,shirt:null,phone:false};let wanted=0,calm=0;const cops=[];
try{const q=JSON.parse(localStorage.getItem('dhaka2')||'null');if(q){inv.shirt=q.shirt;inv.phone=q.phone;inv.bank=q.bank}}catch(e){}
inv.bank=inv.bank||0;
const keep=()=>{save();try{localStorage.setItem('dhaka2',JSON.stringify(inv))}catch(e){}};
const me=()=>({ninja:CHN});
const insideB=(x,z,y)=>ROOMS.some(b=>x>b[0]&&x<b[3]&&z>b[2]&&z<b[5]&&y>b[1]-.3&&y<b[4]);
function spotNear(){
 let b=null,bd=1e9;
 if(P.roofD&&P.y>P.roofD.roof-.5&&!P.inside&&Math.hypot(P.x-P.roofD.cx,P.z-P.roofD.cz)<Math.max(P.roofD.w,P.roofD.d))
  return{label:['নিচে নামুন','Go down'],fn:()=>{const D=P.roofD;P.roofD=null;enterHome(D,Math.max(0,D.floors-1))}};
 const list=room?intSpots:spots;
 for(const s of list){
  if(Math.abs(P.y-s.y)>1.25)continue;
  const d=Math.hypot(P.x-s.x,P.z-s.z);
  /* Entrances have a wider approach zone so mobile players can activate them reliably. */
  const limit=s.door?5.2:(s.r||1.3);
  if(d<limit&&d<bd){bd=d;b=s}
 }
 return b
}
function menu(title,items){$('popT').textContent=title;const L=$('list');L.innerHTML='';for(const[label,fn]of items){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{$('pop').style.display='none';fn()};L.appendChild(b)}$('pop').style.display='flex';for(const k in keys)keys[k]=0;joy.x=joy.y=0}
$('popX').onclick=()=>$('pop').style.display='none';
$('wheelClose').onclick=()=>{$('gearWheel').style.display='none'};
$('wheelBag').onclick=()=>{$('gearWheel').style.display='none';bag()};
$('wheelPhoto').onclick=()=>{$('gearWheel').style.display='none';P.cock=!P.cock;camT=0;say(T('ক্যামেরা ভিউ পরিবর্তন','Camera view changed'))};
$('wheelMap').onclick=()=>{$('gearWheel').style.display='none';openMap()};
$('wheelHome').onclick=()=>{$('gearWheel').style.display='none';goTo(-136,-70);say(T('বাড়িতে যাচ্ছেন','Returning home'))};
$('wheelWave').onclick=()=>{$('gearWheel').style.display='none';say(T('👋 অভিবাদন','👋 Greeting'))};
$('wheelSettings').onclick=()=>{$('gearWheel').style.display='none';$('qualityPop').style.display='flex'};

function pay(c){if(money<c){say(T('টাকা নেই। ডেলিভারি করুন বা ব্যাংক থেকে তুলুন','Not enough money'));return false}money-=c;keep();return true}
const FOOD=[['কাচ্চি বিরিয়ানি','Kacchi',180],['ভাত-মাছ','Rice & fish',120],['খিচুড়ি','Khichuri',90]],SNACK=[['চা','Tea',10],['সিঙ্গারা','Singara',15],['ফুচকা','Fuchka',40]],
WEAR=[['লাল পাঞ্জাবি','Red panjabi',350,0xa3202e],['সাদা শার্ট','White shirt',300,0xeeeae0],['সবুজ টি-শার্ট','Green tee',200,0x1f7a4c],['কালো জ্যাকেট','Black jacket',500,0x191b1f]],TECH=[['স্মার্টফোন','Smartphone',600],['হেডফোন','Headphones',150]],GROC=[['পানি','Water',20],['বিস্কুট','Biscuits',30],['আপেল','Apples',80]];
function shop(list){menu(T('কী কিনবেন? (আপনার কাছে ৳'+money+')','Buy (you have ৳'+money+')'),list.map(it=>[T(it[0],it[1])+' ৳'+it[2],()=>{if(!pay(it[2]))return;if(list===WEAR){inv.shirt=it[3];keep();say(T('পোশাক পরেছেন','Wearing it now'))}else if(list===TECH){inv.phone=true;keep();say(T('কেনা হয়েছে','Bought'))}else{inv.food=it;say(T('কিনেছেন। চেয়ারে বসে খান','Bought. Sit down to eat'))}}]))}
function sit(x,y,z,h){P.sit=true;P.x=x;P.y=y;P.z=z;P.h=h;P.vy=0;P.amp=0;if(inv.food){say(T('খাচ্ছেন: '+inv.food[0],'Eating '+inv.food[1]));inv.food=null}}
function bankMenu(){menu(T(`হাতে ৳${money} · ব্যাংকে ৳${inv.bank}`,`Cash ৳${money} · Bank ৳${inv.bank}`),[[T('সব জমা দিন','Deposit all'),()=>{inv.bank+=money;money=0;keep()}],[T('৳৫০০ তুলুন','Withdraw ৳500'),()=>{const a=Math.min(500,inv.bank);inv.bank-=a;money+=a;keep()}],[T('৳৫০০০ লোন নিন','Take ৳5000 loan'),()=>{if(inv.loan)return say(T('আগের লোন শোধ করুন','Repay first'));inv.loan=5500;money+=5000;keep();say(T('লোন পেলেন। ফেরত দিতে হবে ৳৫৫০০','Loan given. Repay ৳5500'))}],[T('লোন শোধ (বাকি ৳'+(inv.loan||0)+')','Repay loan (৳'+(inv.loan||0)+')'),()=>{const a=Math.min(money,inv.loan||0);money-=a;inv.loan-=a;keep();say(T('শোধ হলো ৳'+a,'Repaid ৳'+a))}],[T('ডেমো বোনাস ৳২০০০','Demo bonus ৳2000'),()=>{money+=2000;keep()}]])}
function buyCar(c,open,cost){if(!pay(cost))return;const o=mk(open?'open':'car',-124,-35,0);o.m=carM(c,open);parked.push(o);say(T('গাড়ি শোরুমের সামনের রাস্তায়','Your car is on the road outside'))}
function ticket(){if(!pay(300))return;menu(T('কোথায় উড়বেন?','Fly where?'),[[T('সিলেট','Sylhet'),()=>{goTo(-150,-205);say(T('সিলেটে পৌঁছেছেন','Arrived in Sylhet'))}],[T('মিরপুর রোড','Mirpur Road'),()=>{goTo(19,-30);say(T('ঢাকায় ফিরেছেন','Back in Dhaka'))}]])}
/* lift: ride to any floor */
function liftMenu(n){menu(T('কত তলায় যাবেন?','Which floor?'),Array.from({length:n},(_,k)=>[k?T(k+' তলা','Floor '+k):T('নিচতলা','Ground'),()=>rideLift(k)]))}
function rideLift(k){P.y=k*4+(k?0:.03);P.vy=0;P.sit=false;say(T(k?k+' তলায় পৌঁছেছেন':'নিচতলায় পৌঁছেছেন','Floor '+k))}
function goTo(x,z){if(room&&x<1500){leaveMesh();room=null;P.inside=false}P.veh=null;P.pass=null;P.ride=false;P.cock=false;P.sit=false;P.x=x;P.z=z;P.vy=0;P.y=floorAt(x,z,0)}
/* fighting: no blood, people get knocked down and get up again */
function carjack(n){if(n.lane==null)return;npcs.push({x:n.x+(n.x>0?3:-3),z:n.z,dir:1,sp:1.4,ph:0,l:looks[3],free:true});const d=npcs[npcs.length-1];d.x=clamp(n.x>0?18:-18,-20,20);wanted=Math.max(wanted,1);calm=0;say(T('গাড়ি ছিনতাই! পুলিশ আসছে','Carjacking! Police alerted'))}
