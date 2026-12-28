/* ---------- people ---------- */
function part(fn){const g=new Geo();fn(g);return g.build()}
const pcache={};
function person(o){const key=JSON.stringify(o);if(pcache[key])return pcache[key];const{skin,shirt,pant,hair,fem}=o;
 const torso=part(g=>{g.tube([0,.92,0],[0,1.2,0],fem?.155:.16,fem?.135:.15,shirt,10);g.tube([0,1.2,0],[0,1.45,0],fem?.135:.15,fem?.17:.205,shirt,10);g.ball(0,1.45,0,fem?.17:.205,.07,.13,shirt,10);g.tube([0,.9,0],[0,.99,0],.163,.163,0x2a211c,10);g.tube([0,1.46,0],[0,1.58,0],.055,.05,skin,8);
  g.ball(0,1.69,0,.11,.135,.115,skin,12);g.ball(0,1.675,.108,.022,.035,.025,skin,6);for(const s of[-1,1]){g.ball(s*.042,1.71,.102,.017,.011,.01,0x1b120c,6);g.box(s*.043,1.738,.108,.045,.011,.012,hair);g.ball(s*.112,1.69,0,.018,.032,.02,skin,6)}g.box(0,1.625,.104,.055,.014,.012,0x8a3f38);
  g.ball(0,1.755,-.018,.122,.095,.128,hair,12);g.ball(0,1.69,-.06,.112,.12,.08,hair,10);
  if(o.beard){g.ball(0,1.605,.06,.08,.05,.062,hair,10)}
  if(fem){g.ball(0,1.56,-.1,.13,.2,.07,hair,10);g.tube([0,.62,0],[0,1.05,0],.25,.16,shirt,12);g.tube([-.17,1.45,.11],[.1,.95,.19],.045,.045,o.scarf,6)}else{g.box(0,1.36,.168,.012,.3,.012,0xdddddd)}});
 const arm=s=>part(g=>{g.ball(0,0,0,.065,.065,.065,shirt);g.tube([0,0,0],[s*.03,-.3,0],.062,.048,shirt);g.tube([s*.03,-.3,0],[s*.045,-.56,.03],.045,.033,skin);g.ball(s*.048,-.62,.035,.035,.06,.045,skin)});
 const leg=()=>part(g=>{g.tube([0,0,0],[0,-.43,0],.092,.066,pant,12)}),shin=part(g=>{g.ball(0,0,0,.066,.066,.066,pant,10);g.tube([0,0,0],[0,-.2,-.008],.064,.06,pant,12);g.tube([0,-.2,-.008],[0,-.43,0],.06,.046,pant,12);g.ball(0,-.46,.05,.065,.05,.14,0x231a15,10)});
 return pcache[key]={torso,al:arm(1),ar:arm(-1),ll:leg(),lr:leg(),shin}}
const CHARS=[{n:['আরিফ','Arif'],skin:0xc08a66,shirt:0xaaa69d,pant:0x174a91,hair:0x594536,beard:0},{n:['নুসরাত','Nusrat'],skin:0xc08a66,shirt:0x8e2438,pant:0x20242c,hair:0x120c0a,fem:1,scarf:0xe2b04a},{n:['ইমরান','Imran'],skin:0x9c6644,shirt:0x3f5c3a,pant:0x4a4339,hair:0x0f0b08}];
function drawPerson(pm,x,y,z,h,ph,amp,sit,down,act){const R=down?trs(x,y+.16,z,h,-Math.PI/2):trs(x,y+(sit?-.42:Math.abs(Math.cos(ph))*.035*amp),z,h,0,0,1.08),at=(m,ox,oy,rx)=>draw(m,mul(R,trs(ox,oy,0,0,rx)));
 draw(pm.torso,R);const s=Math.sin(ph)*amp,c=Math.cos(ph)*amp;let al=sit?-.9:-s*.7,ar=sit?-.9:s*.7;
 if(act==='talk'){ar=-.75+Math.sin(time*4+x)*.35;al=-.15}else if(act==='punch'){ar=-1.45+Math.max(0,Math.sin(time*9+z))*-.35+.2;al=-.9-Math.max(0,Math.sin(time*9+z+2))*.7}else if(act==='aim'){al=ar=-1.35}
 at(pm.al,.22,1.41,al);at(pm.ar,-.22,1.41,ar);
 for(const[ox,sw,k,leg]of[[.095,s,c,pm.ll],[-.095,-s,-c,pm.lr]]){const M=mul(R,trs(ox,.93,0,0,sit?-1.45:sw*.65));draw(leg,M);draw(pm.shin,mul(M,trs(0,-.43,0,0,sit?1.45:Math.max(0,-k)*1.1)))}}
