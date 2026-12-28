/* ===== গাড়ি, বন, রক্ত, অ্যাম্বুলেন্স ===== */
const bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,gmC={};
function gm(i){if(gmC[i])return gmC[i];const d=GD.v[i],g=new Geo();for(const[n,pv,prims]of d.parts)for(const[mt,p,nr,ix]of prims){const P2=new Int16Array(bin(p)),N=new Int8Array(bin(nr)),I=new Uint16Array(bin(ix)),col=GD.mats[mt][0].map(c=>Math.pow(c,.4545)),a=g.b('flat');
  for(const k of I){const j=k*3;g.v(a,[-(P2[j+2]/1000+pv[2]),P2[j+1]/1000+pv[1],P2[j]/1000+pv[0]],[-N[j+2]/127,N[j+1]/127,N[j]/127],[0,0],col)}}return gmC[i]=g.build()}
const NM=i=>GD.v[i].info.name||GD.v[i].name||'গাড়ি';
function put(i,x,z,h,extra){const cat=GD.v[i].cat,o=mk({car:'car',bike:'bike',heli:'heli',plane:'plane',jet:'plane',tank:'bus'}[cat],x,z,h,extra);o.m=gm(i);parked.push(o);return o}
inv.own=inv.own||[];if(!inv.gift){inv.gift=1;money+=3000;keep()}
GD.v.map((v,i)=>i).filter(i=>i<26).forEach((i,n)=>put(i,-466+(n%6)*10.5,-122+Math.floor(n/6)*10,0,{gi:i,price:inv.own.includes(i)?0:(GD.v[i].cat==='bike'?200:500)+i*20}));
put(27,-400,-60,0);put(28,-420,-165,1.57);
for(const q of[-18,0,18])put(26,-355,-100+q,1.57,{army:1});put(29,-325,-118,1.57,{army:1});
traffic.filter(t=>t.type==='car').slice(0,8).forEach((t,k)=>t.m=gm([0,2,4,8,9,16,19,20][k]));
PLACES.push(['সেনা ঘাঁটি',-295,-100],['গাড়ির মাঠ',-403,-100],['বন',-430,-300],['পশু বিক্রি',-373,-300],['গুলির দোকান',-134,15]);
const nearest0=nearest;nearest=function(){const v=nearest0();return v&&v.price?null:v};
