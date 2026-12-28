/* ---- crash, fire service ---- */
let crash=null;let CX=-120,CZ=-150;
const crashSites=[
 {x:-120,z:-150,used:false,name:['পুরান ঢাকার সড়ক','Old Dhaka road']},
 {x:-250,z:240,used:false,name:['উত্তরার বিমানপথ','Uttara flight path']},
 {x:120,z:-250,used:false,name:['শহরের বাইরের রানওয়ে এলাকা','Outer runway area']}
];
function startCrash(site=crashSites.find(q=>!q.used)){
 if(crash||!site||site.used)return;
 site.used=true;CX=site.x;CZ=site.z;crash={t:0,fire:1};
 P.gun=false;say(T('জরুরি বিমান দুর্ঘটনা! ফায়ার সার্ভিস ও উদ্ধারকারী দল আসছে','Emergency aircraft incident! Fire and rescue teams are responding'));
}
const debrisM=part(g=>{let s=9;const r=(a,b)=>{s=(s*16807)%2147483647;return b+s/2147483647*(a-b)};for(let i=0;i<110;i++){const x=r(9,-9),z=r(13,-13);g.ext([[0,0],[r(1.4,.4),r(.5,0)],[r(.6,-.2),r(1,.2)]],r(1.2,.2),[0xeeeeec,0x9aa0a6,0x33363a,0x7a1f1f][i%4],'paint');const q=g.m.paint;for(let j=q.length-264;j<q.length;j+=11)if(j>=0){q[j]+=x;q[j+1]+=.05;q[j+2]+=z}}
 g.tube([-2,1.3,-7],[1,1.6,3],1.5,1.5,0xe8e8e4,14,'paint');g.ball(1,1.6,3,1.5,1.4,1.2,0x2b2b2b,10);g.ext([[-6,1],[-9,5.5],[-10.5,5.5],[-9.5,.5]],.3,0x1c1f2a);g.tube([3,.6,7],[5,.5,9],1,1,0x555a60,12,'paint');g.box(-5,.6,4,9,.16,2,0xdfe3e8,'paint',{bottom:1})});
const flameM=part(g=>{g.tube([0,-.5,0],[0,1.3,0],.42,.02,0xff5a00,7,'lamp');g.tube([.22,-.4,.15],[.34,.8,.22],.24,.02,0xff9000,6,'lamp');g.tube([-.2,-.3,-.1],[-.28,1,-.16],.2,.02,0xffc400,6,'lamp')}),smokeM=part(g=>g.ball(0,0,0,.75,.65,.75,0x55565c,9)),dropM=part(g=>g.ball(0,0,0,.14,.14,.14,0x9fd8ff,5,'lamp'));
const truckM=part(g=>{g.box(0,1.75,-.9,2.5,2.1,4.6,0xc4151c,'paint');g.ext([[1.5,.8],[3.9,.8],[3.9,1.9],[3.4,2.95],[1.5,2.95]],2.45,0xc4151c,'paint');g.ext([[3.93,1.9],[3.45,2.85],[3.4,2.85],[3.88,1.9]],2.2,0x1d2b36,'glass');for(const s of[-1.27,1.27]){g.box(s,2.45,-.9,.04,.6,4.4,0xffffff,'sign',{uv:signUV(40)});g.box(s,2.3,2.4,.04,.7,1.1,0x1d2b36,'glass');g.box(s,1.3,-.9,.04,.1,4.6,0xf4c430);for(let z=-2.4;z<=.6;z+=1)g.box(s,1.65,z,.04,.55,.75,0xb9bec4,'paint')}
 g.box(0,3.1,2.4,1.6,.2,.4,0x2a6cff,'lamp');g.tube([-.6,2.95,-3],[-.6,2.95,1],.07,.07,0xcccccc,6);g.tube([.6,2.95,-3],[.6,2.95,1],.07,.07,0xcccccc,6);wheels(g,[-1.15,1.15],[2.7,-2.1],.55,.4);lights(g,.8,1.15,3.92,-3.22)});
let fireman,onlook;
function crashDraw(){const c=crash,t=c.t;fireman=fireman||person({skin:0xa66d48,shirt:0xe8641b,pant:0xe8641b,hair:0xf0f0f0});
 if(t<7){const u=t/7,y=lerp(55,1,u),z=lerp(CZ+190,CZ,u);draw(airlinerM,trs(CX,y,z,Math.PI,.26,Math.sin(t*3)*.12));for(let i=1;i<14;i++)draw(smokeM,trs(CX+Math.sin(i+t*5),y+4+i*.7,z+i*4,0,0,0,.6+i*.16));return}
 draw(debrisM,trs(CX,0,CZ));
 for(let i=0;i<34;i++){const a=i*2.4,q=(i%9)*.9+1,f=c.fire*(.7+.5*Math.sin(time*13+i*3));if(f>.12)draw(flameM,trs(CX+Math.cos(a)*q,.6+f*.7,CZ+Math.sin(a)*q*1.4,time+i,0,0,f*.95))}
 for(let i=0;i<22;i++){const u=(time*.22+i/22)%1;if(c.fire<.1&&i>7)break;draw(smokeM,trs(CX+Math.sin(i*5)*3+u*7,2+u*24,CZ+Math.cos(i*7)*4,i,0,0,(.6+u*2.4)*(.4+c.fire*.6)))}
 if(t<8.2)for(let i=0;i<14;i++){const a=i/14*TAU;draw(flameM,trs(CX+Math.cos(a)*(t-7)*9,2.5,CZ+Math.sin(a)*(t-7)*9,0,0,0,4))}
 if(t>9){const u=clamp((t-9)/8,0,1);for(const[s,o]of[[-3.6,0],[3.6,4]])draw(truckM,trs(CX+s,0,lerp(CZ+120,CZ+19+o,1-(1-u)**2),Math.PI))}
 if(t>17){const u=clamp((t-17)/4,0,1);for(let i=0;i<6;i++){const a=(i-2.5)*.42,fx=CX+Math.sin(a)*12,fz=CZ+Math.cos(a)*13,x=lerp(CX+(i%2?3:-3),fx,u),z=lerp(CZ+19,fz,u);drawPerson(fireman,x,0,z,Math.atan2(CX-x,CZ-z),time*9,u<1?.9:0,false,false,u>=1?'aim':null);
   if(u>=1&&c.fire>.02)for(let k=0;k<9;k++){const v=(k/9+time*1.6+i*.17)%1;draw(dropM,trs(lerp(x,CX,v*.85),1.1+Math.sin(v*Math.PI)*2.6,lerp(z,CZ,v*.85)))}}}
 for(let i=0;i<16;i++){const x=CX+(i%2?8.6:-8.6)+Math.sin(i*9),z=CZ+4+(i-8)*2.1;drawPerson(looks[i%10],x,0,z,Math.atan2(CX-x,CZ-z),time*2+i,0,false,false,i%3?'talk':null)}}
function crashLife(dt){if(!crash)return;const c=crash;c.t+=dt;if(c.t>=7&&c.t-dt<7){snd.boom();const d=Math.hypot(P.x-CX,P.z-CZ);if(d<8&&!P.veh&&!room)say(T('নিরাপদ দূরত্বে সরে যান','Move to a safe distance'))}
 if(c.t>22)c.fire=Math.max(0,c.fire-dt/24);if(c.t>9&&c.t<19)snd.siren();if(c.t>68){crash=null;say(T('আগুন নিভেছে, রাস্তা পরিষ্কার','Fire out, road cleared'))}}
