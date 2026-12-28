/* sound */
let hac=null;function horn(){try{hac=hac||new AudioContext();for(const w of[0,.22]){const o=hac.createOscillator(),g=hac.createGain(),t=hac.currentTime+w;o.type='square';o.frequency.value=420;g.gain.value=.18;o.connect(g).connect(hac.destination);o.start(t);o.stop(t+.14)}}catch(e){}}
