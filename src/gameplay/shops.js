/* ========== v3 gameplay ========== */
inv.guns=inv.guns||[0];inv.gun=inv.gun||0;
const WPN=[['পিস্তল','Pistol',0,2,40,.35],['AK-47','AK-47',900,2,60,.12],['Kar98','Kar98',700,4,90,1.1],['AWM','AWM',1800,8,150,1.6],['M82B','M82B',2500,10,170,1.8],['SCAR','SCAR',1100,2,75,.1]];
/* ---- shops open and close ---- */
const openNow=S=>clock>=480&&clock<S.close;
const SHOPTYPE=[0,1,2,3,4,5,6,7];
function enterShop(S){if(S.close&&!openNow(S))return say(T('দোকান বন্ধ। সকাল ৮টায় খুলবে','Closed until 8 am'));enterRoom({kind:'shop',type:S.type,id:S.id,out:[S.x,S.z]},0)}
function enterHome(D,k){enterRoom({kind:'home',D,id:D.id,out:[D.x,D.z]},k)}
