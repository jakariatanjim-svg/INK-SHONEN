/* ---- synthesised sound ---- */
const snd=(()=>{let ac=null,out,noise,beds={},on=true,last={};
 const src=(type,f,q,g)=>{const s=ac.createBufferSource();s.buffer=noise;s.loop=true;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const gn=ac.createGain();gn.gain.value=g;s.connect(fl).connect(gn).connect(out);s.start();return{g:gn,f:fl}};
 const tone=(f,d,v,type='sine',when=0,f2)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+when;o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.linearRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)};
 const burst=(f,d,v)=>{const s=ac.createBufferSource();s.buffer=noise;const fl=ac.createBiquadFilter();fl.type='lowpass';fl.frequency.value=f;const g=ac.createGain(),t=ac.currentTime;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d)};
 const every=(k,ms)=>{const n=performance.now();if(n-(last[k]||0)<ms)return false;last[k]=n;return true};
 return{
  start(){if(ac)return ac.resume();try{ac=new AudioContext();out=ac.createGain();out.gain.value=1;out.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   beds.city=src('lowpass',260,.5,.12);beds.rain=src('highpass',1800,.5,0);beds.crowd=src('bandpass',520,3,0);beds.train=src('lowpass',140,1,0);beds.engine=src('bandpass',90,4,0)}catch(e){ac=null}},
  toggle(){on=!on;if(out)out.gain.value=on?1:0;return on},
  shot(i){if(ac&&on){burst(i>1&&i<5?900:2500,i>1&&i<5?.5:.14,.8);tone(140,.12,.3,'square',0,50)}},
  boom(){if(ac&&on){burst(400,2.2,1.4);tone(60,1.5,.8,'sine',0,25)}},
  siren(){if(ac&&every('s',1100)){tone(600,.55,.14,'sawtooth',0,900);tone(900,.55,.14,'sawtooth',.55,600)}},
  tick(){if(!ac||!on)return;const night=clock>1350||clock<300,inside=!!room;let talk=0,fight=false;for(const g of groups)if(Math.hypot(g.x-P.x,g.z-P.z)<14){talk++;if(g.type==='fight')fight=true}
   const set=(b,v)=>b.g.gain.setTargetAtTime(v,ac.currentTime,.3);set(beds.city,inside?.05:night?.09:.32);set(beds.rain,rain*(inside?.03:.14));
   set(beds.crowd,Math.min(.22,(talk*.05+(room&&intPeople.length?.04:0))*(.5+Math.random())));beds.crowd.f.frequency.setTargetAtTime(350+Math.random()*600,ac.currentTime,.08);
   let td=Math.abs(P.z-train.z)+Math.abs(P.x)*2;for(const t of trains){const q=railAt(t.s);if(t.v>1)td=Math.min(td,Math.hypot(q.x-P.x,q.z-P.z))}set(beds.train,P.train||P.ride?.35:Math.max(0,.3-td/400));
   const v=P.veh?Math.abs(P.veh.v):0;set(beds.engine,P.veh?.12+v*.004:P.fly?.5:0);beds.engine.f.frequency.setTargetAtTime(P.fly?220:70+v*5,ac.currentTime,.1);
   /* Ambient one-shot chimes removed: no random "টং টং" tones.
      Keep low city, crowd, rain, train and vehicle ambience only. */
   if(fight&&every('f',800))burst(600,.09,.12);}}})();
