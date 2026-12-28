/* ===== নিনজা সংস্করণ ===== */
let CHN=0,sword=false,NS={d:0,cut:0,sp:0,last:0,c:[0,0,0,0,0]},KO=null,hornT=0,wx=0;
const NJ=[0,1].map(f=>{const s=f?0x2a2038:0x161c2a,ar=f?0x4a3566:0x2c3850,ac=f?0xd92d6a:0x1597c9,gl=f?0xff5c9d:0x3fe0ff,lt=0x2b2019,sk=f?0xd6a17d:0xb9825c,p=fn=>part(fn);return{f,
torso:p(g=>{g.tube([0,.93,0],[0,1.14,0],f?.12:.145,f?.11:.14,s,16);g.tube([0,1.14,0],[0,1.42,0],f?.11:.14,f?.17:.2,s,16);g.ball(0,1.42,0,f?.17:.2,.08,.12,s,16);g.tube([0,.98,0],[0,1.05,0],.155,.155,lt,16);g.ball(0,.95,0,f?.15:.14,.09,.11,s,14);for(const k of[-1,1]){g.tube([k*.14,1.45,.09],[-k*.08,1.07,.135],.016,.016,lt,8);g.ball(k*.07,1.36,.12,.07,.045,.03,ar,12);if(f)g.ball(k*.062,1.29,.085,.065,.062,.055,s,12)}
 g.ball(0,1.25,-.18,.13,.17,.075,lt,16);g.ball(0,1.19,-.23,.09,.085,.045,ar,12);g.tube([-.14,1.06,-.2],[.14,1.06,-.2],.045,.045,ac,12);g.tube([-.3,1.56,-.27],[.2,.86,-.27],.024,.019,0x0c0c10,10);if(f)g.tube([0,1.02,0],[0,.76,0],.14,.22,ar,24)}),
head:p(g=>{g.tube([0,-.16,0],[0,-.05,0],.055,.055,s,10);g.ball(0,0,0,.092,.118,.1,sk,20);g.ball(0,.03,-.014,.112,.12,.114,s,24);g.ball(0,-.052,.018,.1,.072,.098,s,20);for(const k of[-1,1]){g.ball(k*.033,.006,.096,.015,.008,.007,0xf0ece6,10);g.ball(k*.033,.006,.103,.0055,.0055,.003,f?0x6a2f86:0x17708f,8);g.tube([k*.012,.026,.108],[k*.058,.032,.096],.004,.003,0x120a08,6)}g.tube([-.09,.058,.07],[0,.066,.118],.012,.012,ac,8);g.tube([0,.066,.118],[.09,.058,.07],.012,.012,ac,8);g.box(0,.064,.128,.055,.022,.008,0xdfe6ee,'flat');g.tube([0,-.11,0],[0,-.14,0],.095,.11,ac,20);if(f)g.tube([0,.08,-.1],[.03,-.3,-.17],.042,.012,0x1c0f18,10)}),
ua:p(g=>{g.ball(0,0,0,.08,.065,.08,ar,14);g.tube([0,0,0],[0,-.29,0],.056,.043,s,12)}),
fa:p(g=>{g.ball(0,0,0,.045,.045,.045,s,10);g.tube([0,0,0],[0,-.27,0],.046,.029,s,12);g.tube([0,-.1,0],[0,-.23,0],.048,.035,lt,12);g.ball(0,-.3,0,.028,.045,.035,lt,10)}),
th:p(g=>{g.tube([0,0,0],[0,-.44,0],.088,.055,s,14);g.box(0,-.18,.0,.19,.1,.05,lt,'flat')}),
sh:p(g=>{g.ball(0,0,0,.056,.056,.056,s,10);g.tube([0,0,0],[0,-.42,0],.056,.038,s,14);g.ball(0,-.02,.042,.04,.055,.025,ar,10);for(let i=0;i<4;i++)g.tube([0,-.22-i*.045,0],[0,-.245-i*.045,0],.055-i*.003,.053-i*.003,i%2?lt:ac,14);g.ball(0,-.46,.045,.055,.045,.12,lt,12);g.box(0,-.497,.045,.095,.018,.22,0x0b0b0d,'flat')}),
strip:p(g=>g.box(0,-.055,0,.065,.118,.008,ac,'flat')),
hilt:p(g=>{g.tube([-.39,1.66,-.27],[-.29,1.55,-.27],.018,.018,lt,8);g.ball(-.39,1.66,-.27,.024,.024,.024,0xdfe6ee,8)}),
sw:p(g=>{g.tube([0,.1,0],[0,-.1,0],.018,.018,lt,10);g.box(0,-.11,0,.075,.014,.075,0xdfe6ee,'flat');g.box(0,-.48,0,.01,.72,.034,0xe8eef5,'flat');g.box(0,-.48,.019,.012,.7,.004,gl,'flat')})}});
const _person=person,_dp=drawPerson;person=o=>o.ninja!==undefined?NJ[o.ninja]:_person(o);
const mx=(a,b,t)=>a+(b-a)*t,sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const inW=(x,z)=>WATER.some(w=>x>w[0]&&x<w[1]&&z>w[2]&&z<w[3])||inLake(x,z,0);
drawPerson=function(n,x,y,z,h,ph,amp,sit,down){if(!n.sw)return _dp.apply(null,arguments);
 const now=time,dt=clamp(now-NS.last,0,.05);NS.last=now;const swim=!room&&!sit&&!down&&y<.6&&inW(x,z),mv=clamp(amp*1.6,0,1);NS.sp+=((mv>.1&&held.sprintMode?1:0)-NS.sp)*Math.min(1,dt*6);const rn=NS.sp;
 NS.d=clamp(NS.d+(sword?dt:-dt)*1.5,0,1);NS.cut=Math.max(0,NS.cut-dt*2);const d=NS.d,c=1-NS.cut,A=mx(.45,.9,rn)*mv,lean=swim||down?0:rn*.24;
 let R=trs(x,y+(sit?-.42:Math.abs(Math.cos(ph))*mx(.025,.065,rn)*mv),z,h,0,0,n.f?1:1.05);
 if(down)R=trs(x,y+.16,z,h,-1.57);if(swim)R=mul(trs(x,y-.05+Math.sin(time*3)*.03,z,h,0),mul(trs(0,0,0,0,1.35),trs(0,-1.05,0,0,0)));
 const at=(M,m,ox,oy,oz,rx=0,rz=0)=>{const K=mul(M,trs(ox,oy,oz,0,rx,rz));draw(m,K);return K};
 const C=mul(R,mul(trs(0,.96,0,0,lean),trs(0,-.96,0)));draw(n.torso,C);if(d<.45)draw(n.hilt,C);at(C,n.head,0,1.66,0,-lean*.7);
 for(const[i,ox]of[[0,-.04],[1,.04],[2,.0]]){let K=mul(C,trs(ox,i<2?1.53:1.01,i<2?-.11:-.13,0,0));for(let j=0;j<(i<2?5:3);j++){const a=j?Math.sin(time*(3+mv*9)-j)*(.05+mv*.12+rn*.15):.15+mv*.4+rn*.8;K=mul(K,trs(0,j?-.11:0,0,0,a));draw(n.strip,K)}}
 for(const s of[-1,1]){const q=ph+(s>0?Math.PI:0),sw=sit?-1.45:swim?Math.sin(time*7+s*1.6)*.35:Math.sin(q)*A,kn=sit?1.45:swim||down?.1:Math.max(0,-Math.cos(q))*mx(.95,1.8,rn)*mv+.05;const T=at(R,n.th,s*.09,.94,0,sw);at(T,n.sh,0,-.44,0,kn)}
 for(const s of[-1,1]){const q=ph+(s<0?Math.PI:0);let ax=sit?-.9:Math.sin(q)*A*.85,el=sit?-.3:mx(-.15,-1.5,rn),az=s*.12,blade=null;
  if(swim){ax=-((time*4+(s>0?Math.PI:0))%TAU);el=-.3}
  if(s<0&&d>0){const re=sm(d/.45),out=sm((d-.45)/.55);let rx=mx(mx(-.25,.05,mv),.8,rn),e=mx(-.35,-.15,rn),rz=-.18,f=mx(mx(-.8,.55,mv),1.3,rn);
   if(NS.cut){const w=sm(c/.35),hh=sm((c-.38)/.16),bk=sm((c-.72)/.28),go=(a,u,dn)=>mx(mx(mx(a,u,w),dn,hh),a,bk);rx=go(rx,-2.35,-.75);e=go(e,-1.15,-.2);rz=go(rz,.25,.55);f=go(f,-3.9,-.85)}
   ax=mx(ax,mx(-2.75,rx,out),re);az=mx(az,mx(0,rz,out),re);el=mx(el,mx(-2.2,e,out),re);blade=mx(2.7,f,out)-ax-el-lean}
  if(s>0&&NS.cut&&d>=1){const t=sm(c/.2)*(1-sm((c-.82)/.18)),w=sm(c/.35),hh=sm((c-.38)/.16);ax=mx(ax,mx(mx(-1,-2.35,w),-.75,hh),t);el=mx(el,mx(-.9,-.6,hh),t);az=mx(az,-.55,t)}
  const U=at(C,n.ua,s*(n.f?.19:.22),1.43,0,ax,az),F=at(U,n.fa,0,-.29,0,el);if(blade!==null&&d>.45)at(F,n.sw,0,-.3,0,blade)}};
