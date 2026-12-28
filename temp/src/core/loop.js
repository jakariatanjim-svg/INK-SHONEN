let last=performance.now(),acc=0,renderAcc=0,frameHandle=0;
const mobileDevice=matchMedia('(pointer:coarse)').matches;
function frame(now){
 if(document.hidden){last=now;frameHandle=requestAnimationFrame(frame);return}
 const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
 if(started)update(dt);else{time+=dt;camY=Math.sin(time*.1)*.5}
 renderAcc+=dt;
 const renderStep=mobileDevice?.0333:.0167;
 if(renderAcc>=renderStep){render();renderAcc=0}
 acc+=dt;if(acc>.18){acc=0;hud()}
 frameHandle=requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>{last=performance.now()});
