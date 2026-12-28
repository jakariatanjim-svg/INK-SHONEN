/* ---------- state ---------- */
let CH=0,LANG=0;const T=(a,b)=>LANG?b:a;
const P={x:19,y:0,z:-20,h:0,vy:0,ph:0,amp:0,veh:null,ride:false};
let playerHP=200;let money=0,clock=9*60,rainOn=false,rain=0,flash=0,job=null,camY=0,camP=.22,camT=0,time=0,started=false;
const PTS=[[19,-60,'নিউ ঢাকা ফার্মেসি','Pharmacy'],[-19,60,'ভাই ভাই বিরিয়ানি','Biryani house'],[19,180,'উত্তরা','Uttara'],[-19,-200,'পুরান ঢাকা','Old Dhaka'],[57,12,'হাতিরঝিল ঘাট','Hatirjheel jetty'],[-19,-20,'রহিম স্টোর','Rahim store']];
function newJob(){const a=Math.floor(Math.random()*PTS.length);let b;do{b=Math.floor(Math.random()*PTS.length)}while(b===a);job={a,b,got:false}}
newJob();
try{const s=JSON.parse(localStorage.getItem('dhaka1')||'null');if(s){money=+s.money||0;CH=s.ch|0;LANG=s.lang|0}}catch(e){}
const save=()=>{try{localStorage.setItem('dhaka1',JSON.stringify({money,ch:CH,lang:LANG}))}catch(e){}};
let msgT;function say(s){const m=$('msg');m.textContent=s;m.style.opacity=1;clearTimeout(msgT);msgT=setTimeout(()=>m.style.opacity=0,2800)}
