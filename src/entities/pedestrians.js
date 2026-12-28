/* ---------- NPCs ---------- */
const npcs=[];
const looks=[];for(let i=0;i<10;i++){const fem=i%3===1;looks.push(person({skin:pick([0xb57a55,0xa66d48,0xc58e68,0x8f5b3c]),shirt:pick([0x3b6ea5,0xb23a48,0xe8e4da,0x2f7d5b,0x6a4c93,0xd9902f,0x333a44,0x7fb3c8]),pant:pick([0x222428,0x3b4252,0x54493c,0x1f2f4a]),hair:pick([0x15100d,0x0d0a09,0x2a1d14]),fem,scarf:pick([0xf2c14e,0xdddddd,0x2a9d8f]),beard:!fem&&rnd()<.35}))}
for(let i=0;i<70;i++){const side=rnd()<.5?-1:1;npcs.push({x:side*rnd(20,17.6),z:i<36?rnd(70,-70):rnd(390,-390),dir:rnd()<.5?1:-1,sp:rnd(1.6,.8),ph:rnd(9),l:pick(looks)})}
const police={l:person({skin:0xa66d48,shirt:0x9cc3e6,pant:0x1b2a4a,hair:0x1b2a4a})};
