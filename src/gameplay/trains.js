/* ---- intercity train ---- */
const trains=[0,.5].map(f=>({s:f*RL,v:0,wait:0,last:-1}));
function trainLife(dt){for(const t of trains){if(t.wait>0){t.wait-=dt;continue}let d=1e9,k=-1;STOPS.forEach((q,i)=>{const a=((q.s-t.s)%RL+RL)%RL;if(a<d&&i!==t.last){d=a;k=i}});
 t.v+=clamp(Math.max(4,Math.min(24,d*.45))-t.v,-10*dt,3*dt);if(d<=t.v*dt+.3){t.s=STOPS[k].s;t.v=0;t.wait=14;t.last=k;t.at=k}else t.s+=t.v*dt}}
const stoppedHere=()=>{for(const t of trains)if(t.wait>0){const q=STOPS[t.at];if(Math.abs(P.x-q.px)<60&&Math.abs(P.z-q.pz)<60&&P.y>.5&&P.y<2.2)return t}return null};
/* interior of a carriage: open windows so the world is visible */
const carriageM=part(g=>{g.box(0,.55,0,2.9,.1,16,0x8d9298);g.box(0,3.05,0,2.9,.12,16,0xeeece6,'flat',{bottom:1});for(const x of[-.6,.6])g.box(x,2.98,0,.14,.04,15,0xffffff,'lamp');
 for(const s of[-1.45,1.45]){g.box(s,1.05,0,.1,.95,16,0xe4e7e6);g.box(s,2.8,0,.1,.55,16,0xe4e7e6);for(let z=-8;z<=8;z+=2.66)g.box(s,2,z,.12,1.05,.42,0xd5d9da);
  for(let z=-6.7;z<=6.8;z+=2.66){g.box(s*.82,1.02,z,.5,.14,1.9,0x6cbf2f);g.box(s*.95,1.45,z,.1,.6,1.9,0x6cbf2f)}g.box(s*.96,2.8,0,.03,.34,12,0xffffff,'sign',{uv:signUV(29)})}
 for(const x of[-.55,.55]){g.tube([x,2.55,-7.8],[x,2.55,7.8],.025,.025,0xc9ced3,6,'paint');for(let z=-7;z<=7;z+=.9){g.tube([x,2.55,z],[x,2.3,z],.012,.012,0x999999,4);g.box(x,2.25,z,.12,.1,.03,0xdddddd)}}
 for(let z=-5.4;z<=5.4;z+=2.7)g.tube([0,.6,z],[0,3,z],.03,.03,0xc9ced3,6,'paint');for(const e of[-8,8]){g.box(e>0?-.95:-.95,1.8,e,1,2.5,.12,0xd5d9da);g.box(.95,1.8,e,1,2.5,.12,0xd5d9da)}});
