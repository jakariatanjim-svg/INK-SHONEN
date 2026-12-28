"use strict";
const $=id=>document.getElementById(id);
const cv=$('c');
const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(!gl){document.body.innerHTML='<p style="padding:20px">এই ব্রাউজারে WebGL2 নেই। Chrome ব্যবহার করুন।</p>';throw new Error('no webgl2')}
let qualityScale=1;try{const savedQuality=Number(localStorage.getItem('dhaka-world-quality'));if([1,1.5,2].includes(savedQuality))qualityScale=savedQuality}catch(e){}
function setQuality(v){qualityScale=v;try{localStorage.setItem('dhaka-world-quality',String(v))}catch(e){};document.querySelectorAll('[data-quality]').forEach(b=>b.classList.toggle('sel',Number(b.dataset.quality)===v));$('qualityInfo').textContent='বর্তমান সেটিং: '+(v===1?'স্মুথ · মোবাইল':v===1.5?'হাই · বিস্তারিত':'আল্ট্রা · সর্বোচ্চ')+' · ডিভাইস পিক্সেল রেশিও সর্বোচ্চ '+v+'x';}
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
let seed=7;const rnd=(a=1,b=0)=>{seed=(seed*16807)%2147483647;return b+(seed/2147483647)*(a-b)};
const pick=a=>a[Math.floor(rnd(a.length))%a.length];
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
