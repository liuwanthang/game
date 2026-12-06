// Mô phỏng một người chơi tự động chơi cả game (mua đồ, đi vùng, săn cá huyền thoại, lấp bách khoa)
// để đo mốc thời gian tiến trình và độ khó (r = lực cá / độ bền cần) theo từng 10 phút.
// Chạy:  node _src/ngu-ong-song-nuoc/test/mo-phong.cjs [hạt_ngẫu_nhiên] [số_phút]
const JS = require('path').join(__dirname, '../../../ngu-ong-song-nuoc/js/');
require(JS + 'data.js'); require(JS + 'logic.js');
const N=globalThis.NGO, G=N.G, B=N.BAL;
const SEED=+process.argv[2]||1; let s=SEED; Math.random=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};
const MAXMIN=+process.argv[3]||420;
N.loadGame();
const dt=1/20; let t=0; const marks=[]; function mark(m){marks.push([Math.round(t/60), m]);}
const skill={delay:0.35,hi:70,lo:35,noise:30};
let hist=[], holding=false, castTarget=0, depthTarget=0, waitT=0, reactT=-1, lastZoneMax=0;
let catches=0, escapes=0, misses=0, perZone={};
const wish=()=>{
  const S=G.save; const L=[];
  // mồi theo thứ tự, cần, phương tiện, phụ kiện
  N.BAITS.forEach(b=>L.push(['bait',b.id]));
  N.RODS.forEach(r=>L.push(['rod',r.id]));
  N.VEHICLES.forEach(v=>L.push(['veh',v.id]));
  N.GEAR.forEach(g=>L.push(['gear',g.id]));
  return L.filter(([k,i])=>!N.owns(k,i)).sort((a,b)=>N.itemOf(a[0],a[1]).price-N.itemOf(b[0],b[1]).price);
};
function shop(){
  let bought=true;
  while(bought){ bought=false; const w=wish(); if(w.length && N.canBuy(w[0][0],w[0][1])){ N.buy(w[0][0],w[0][1]); mark('mua '+N.itemOf(w[0][0],w[0][1]).name); bought=true;
    if(w[0][0]==='veh'){ N.travel(+w[0][1]); mark('>> tới vùng '+N.ZONES[+w[0][1]].name);} } }
}
function chooseBait(){
  let best='giun',bv=-1;
  G.save.baits.forEach(b=>{ let v=0; N.FISH.forEach(f=>{ if(f.zone===G.save.zone&&f.rarity<5&&N.fishAvailableNow(f)&&f.baits.includes(b)) v+=(B.RARITY_WEIGHT[f.rarity])*(f.price)*(G.save.codex[f.id]?1:3);}); if(v>bv){bv=v;best=b;} });
  N.selectBait(best);
}
function legendPlan(){
  // tìm cá huyền thoại có thể câu
  for(const f of N.FISH){ if(f.rarity!==5||G.save.codex[f.id]) continue;
    if(G.save.vehicle<N.ZONES[f.zone].vehicle||!N.legendUnlocked(f.zone)) continue;
    if(f.power*1.0 > N.rod().strength*(N.hasGear('gang')?1.15:1)*1.1) continue;
    if((giveup[f.id]||0) > 1800) continue;
    if(!G.save.baits.includes(f.baits[0])) continue;
    return f; }
  return null;
}
let huntTarget=null; const giveup={}; let legendTarget=null, legendStart=0;
const done={}; const rs={}; const evc={};
while(t<MAXMIN*60){
  // events
  for(const e of G.events){ evc[e.type]=(evc[e.type]||0)+1;
    if(e.type==='catch'){catches++; const z=e.data.sp.zone; perZone[z]=(perZone[z]||0)+1; if(e.data.sp.rarity===5) mark('*** HUYỀN THOẠI '+e.data.sp.name+' (săn '+Math.round((giveup[e.data.sp.id]||0)/60)+' phút-ish)'); if(e.data.isNew && N.zoneCodexCount(-1)===66) mark('ĐỦ 66 LOÀI');}
    if(e.type==='escape') escapes++;
    if(e.type==='hook'){ const z=G.save.zone; const b=Math.floor(t/600); const k=b; rs[k]=rs[k]||[]; rs[k].push(G.reel.r); }
    if(e.type==='miss') misses++;
    if(e.type==='quest') mark('nv: '+e.data.q.text+' +'+e.data.q.reward);
  }
  G.events.length=0;
  for(let z=0;z<6;z++) if(!done['c'+z] && N.legendUnlocked(z)){done['c'+z]=1; mark('đủ 10 loài vùng '+z);}
  const fs=G.fs;
  if(fs==='card'){ N.pressDown(); shop(); 
    // legend
    const lf=legendPlan();
    if(lf){ if(G.save.zone!==lf.zone) N.travel(lf.zone); legendTarget=lf; }
    else legendTarget=null;
    let hunt=null;
    if(!lf && wish().filter(w=>w[0]!=='gear').length===0){ // săn bách khoa
      hunt=N.FISH.find(f=>f.rarity<5&&!G.save.codex[f.id]);
      if(hunt && G.save.zone!==hunt.zone) N.travel(hunt.zone);
    }
    huntTarget=hunt;
    if(!lf && !hunt){ // về vùng cao nhất
      const zmax=G.save.vehicle; if(G.save.zone!==zmax && !legendTarget) N.travel(zmax);
    }
  }
  else if(fs==='idle'){
    if(legendTarget){ giveup[legendTarget.id]=(giveup[legendTarget.id]||0)+30; } if(legendTarget && !N.fishAvailableNow(legendTarget)) { N.waitHours(); }
    if(huntTarget && !N.fishAvailableNow(huntTarget)) N.waitHours();
    chooseBait(); if(legendTarget) N.selectBait(legendTarget.baits[0]); if(huntTarget) N.selectBait(huntTarget.baits.find(b=>G.save.baits.includes(b))||'giun');
    let cands=G.fishes.filter(f=>f.state==='swim'&&N.likesBait(f.sp)); const hc=cands.filter(f=>(huntTarget&&f.sp===huntTarget)||(legendTarget&&f.sp===legendTarget)); if(hc.length) cands=hc; if(cands.length&&Math.random()<0.8){const f=cands[Math.floor(Math.random()*cands.length)]; castTarget=N.clamp((f.x-0.18)/0.77,0,1); depthTarget=f.y;} else {castTarget=Math.random(); depthTarget=Math.random()*0.95;} N.pressDown(); waitT=0; reactT=-1;
  }
  else if(fs==='charge'){ if(G.power>=castTarget-0.02||G.powerDir<0) N.pressUp(); }
  else if(fs==='sink'||fs==='wait'){
    waitT+=dt;
    const tg=G.target;
    if(tg && tg.state==='bite'){ if(reactT<0) reactT=0.25+Math.random()*0.55; reactT-=dt; if(reactT<=0){N.pressDown(); hist=[]; holding=true;} }
    else if(fs==='sink' && G.hook.y>=depthTarget) N.pressDown();
    else if(fs==='wait' && !tg && waitT>14) N.pressDown();
  }
  else if(fs==='reel'){
    hist.push(G.reel.t);
    const seen=hist[Math.max(0,hist.length-1-Math.round(skill.delay/dt))];
    const hi=skill.hi+(Math.random()-0.5)*skill.noise, lo=skill.lo+(Math.random()-0.5)*skill.noise;
    if(holding&&seen>hi){holding=false;N.pressUp();} else if(!holding&&seen<lo){holding=true;G.holding=true;}
  }
  N.update(dt); t+=dt;
}
for(const m of marks) if(!/^nv/.test(m[1])) console.log(String(m[0]).padStart(4)+'m  '+m[1]);
console.log(JSON.stringify(evc)); for(const k in rs){const a=rs[k].sort((x,y)=>x-y); console.log('phút '+k*10+'-'+(k*10+10)+': n='+a.length+' r median '+a[a.length>>1].toFixed(2)+' p90 '+a[Math.floor(a.length*0.9)].toFixed(2)+' max '+a[a.length-1].toFixed(2));}console.log('missing',N.FISH.filter(f=>!G.save.codex[f.id]).map(f=>f.id).join(' '));console.log('catches',catches,'escapes',escapes,'misses',misses,'money',G.save.money,'codex',N.zoneCodexCount(-1),'perZone',JSON.stringify(perZone));
