/* ---------- graphics quality controls ---------- */
setQuality(qualityScale);
$('bQ').onclick=()=>{$('qualityPop').style.display='flex';snd.start()};
$('qualityClose').onclick=()=>{$('qualityPop').style.display='none'};
document.querySelectorAll('[data-quality]').forEach(b=>b.onclick=()=>{setQuality(Number(b.dataset.quality));say(T('গ্রাফিক্স সেটিং পরিবর্তন হয়েছে','Graphics quality updated'))});
$('qualityPop').addEventListener('pointerdown',e=>{if(e.target===$('qualityPop'))$('qualityPop').style.display='none'});
