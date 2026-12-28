/* passenger ride: the driver takes you there */
const DEST=[['মেট্রো স্টেশন','Metro station',11,90],['ঢাকা সিটি মল','City mall',-124,40],['ব্যাংক','Bank',-124,80],['তারা মসজিদ','Star mosque',-124,130],['বিমানবন্দর','Airport',-124,205],['সিলেট মাজার গেট','Sylhet gate',-124,-235],['স্মৃতিসৌধ','Memorial',-276,3],['হাতিরঝিল','Hatirjheel',52,-3],['পুরান ঢাকা','Old Dhaka',-11,-200]];
const road=(x,z)=>x<-106&&x>-134?'W':Math.abs(x)<=17?'M':'C';
function route(x,z,tx,tz){const pts=[],a=road(x,z),b=road(tx,tz);if(a==='M')x=clamp(x,-13,13);
 const join=(r,x,z)=>r==='M'?[x>0?11:-11,z]:r==='W'?[-120,z]:[x,x<0||x>16?0:z];
 pts.push(join(a,x,z));if(a!==b){const J={M:[0,0],W:[-120,0]};if(J[a])pts.push([a==='M'?pts[0][0]:-120,0]);if(a==='M'&&b==='W')pts.push([-120,0]);if(a==='W'&&b==='M')pts.push([tx>0?11:-11,0]);if(a==='C'&&b==='W')pts.push([-120,0]);if(a==='C'&&b==='M')pts.push([tx>0?11:-11,0]);if(J[b]&&b==='M')pts.push([tx,0]);if(a!=='C'&&b==='C')pts.push([a==='W'?-120:0,0])}
 else if(a==='C'){pts.push([x,0]);pts.push([tx,0])}pts.push([tx,tz]);return pts}
function hail(){if(P.pass){P.pass.stop=true;return}const n=nearest();if(!n||['heli','boat','plane','canoe'].includes(n.type))return;
 menu(T('ড্রাইভার কোথায় নিয়ে যাবে?','Where should the driver take you?'),DEST.map(d=>[T(d[0],d[1]),()=>{const fare=20+Math.round(Math.hypot(n.x-d[2],n.z-d[3])/10);if(!pay(fare))return;const i=traffic.indexOf(n);if(i>=0){traffic.splice(i,1);parked.push(n)}P.veh=n;P.cock=true;camP=.08;P.pass={pts:route(n.x,n.z,d[2],d[3]),i:0,v:0,name:d};camY=n.h;say(T('ভাড়া ৳'+fare+'। যাত্রা শুরু','Fare ৳'+fare))}]))}
function autodrive(dt,v){const q=P.pass,t=q.pts[q.i],dx=t[0]-v.x,dz=t[1]-v.z,d=Math.hypot(dx,dz),last=q.i===q.pts.length-1;
 const want=q.stop?0:Math.min(KIND[v.type].max*.75,last?Math.max(2,d*.6):16);q.v+=clamp(want-q.v,-18*dt,6*dt);
 if(d>.01){const th=Math.atan2(dx,dz);let e=th-v.h;e=Math.atan2(Math.sin(e),Math.cos(e));v.h+=clamp(e,-6*dt,6*dt);const st=Math.min(d,q.v*dt);v.x+=dx/d*st;v.z+=dz/d*st}
 v.v=q.v;P.x=v.x;P.z=v.z;P.y=v.y;P.h=v.h;
 if(d<1.2||q.stop&&q.v<.2){if(d<1.2&&!last){q.i++;return}v.v=0;q.v=0;const stopped=q.stop;P.pass=null;P.cock=false;P.veh=null;const s=v.x<-100?-1:1;P.x=v.x+Math.cos(v.h)*2.4;P.z=v.z-Math.sin(v.h)*2.4;if(hit(P.x,P.z,.35)){P.x=v.x-Math.cos(v.h)*2.4;P.z=v.z+Math.sin(v.h)*2.4}P.y=floorAt(P.x,P.z,0);say(stopped?T('নেমে গেছেন','Dropped off'):T('গন্তব্যে পৌঁছেছেন','You have arrived'))}}
function flyPlane(dt,v,ix,iy,up,down){const air=v.y>.3,thr=clamp(iy+(held.gas&&!air?1:0),-1,1);v.v=clamp(v.v+(thr*14-(air?0:v.v*.15))*dt,air?22:0,70);
 if(v.v>24&&up)v.y+=14*dt;if(down)v.y-=12*dt;v.y=clamp(v.y,0,160);v.h-=ix*(air?.7:.9)*dt*(v.v>2?1:0);
 const nx=v.x+Math.sin(v.h)*v.v*dt,nz=v.z+Math.cos(v.h)*v.v*dt;if(hit(nx,nz,2.5,v.y)||nx<-520||nx>190||nz<-950||nz>750){if(v.y>.3){v.h+=Math.PI*.9*dt;v.y+=10*dt}else v.v=0}else{v.x=nx;v.z=nz}
 P.x=v.x;P.z=v.z;P.y=v.y;P.h=v.h}
