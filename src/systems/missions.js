// Sloppy Sly — Cooper Van Job Board (6 Jobs), ThiefNet Shop, Binocucom Scanner, World Loops & HUD
import { $, say, SFX } from '../audio.js';

export function initMissions(G) {
  const {
    T, scene, camera, isLowGfx,
    solids, tunnels, boostRings, cannons,
    vaults, vaultLight, COOPER_VAULT_POS, exteriorLasers, vaultGlowMeshes, vaultBeam,
    museumArtifacts, fireworkCrates, fwRockets, fwSparks,
    thermals, emberData, emberGeo, embers, RAIN_N, rainDrops, rainGeo, rainLines, rainSplashes,
    pigeons, clockHands, bellPos, bellRingMesh, smokePuffs,
    vanPos, vanBeacon, goalPos, goal, beam,
    crates, searchlights, barrels, healthCharms, DASH_COORDS, dashRingMesh,
    bottles, shards, shardGeo, shatterBottle,
    spires, rails, pipes, hooks, flagpoles, sparkleAnims, sparkleGeo, sparklePoints,
    bootSpark, zipSpark, tripleRing, dustRing, slamRing,
    rig, hitSpark, snapBurst, sonarRing, sonarBeacon, smokeRing, lureRing, surgeAura, tagMarkers, tagDiaGeo, tagDiaMat,
    guards, snipers, sniperBolts, inspector, resetInspector, blimp,
    P, UPGRADES, smoothstep, setCaneBack, triggerDust, startSpinAttack, saveProgress, showToast, spawnPopup, addStyle, hurtPlayer,
    toastEl, hintEl, popups, _popV, _tmpV1, _tmpV2, wrap,
    jb, gb, swBtn,
    groundAt, setGlide, detachNav, triggerSnapBurst, clearTrail,
  } = G;

function renderThiefNet(){
  $('tnGold').textContent = '● ' + P.gold;
  const brokenCrates = crates.reduce((a,c)=>a+(c.broken?1:0),0);
  const relaysDown   = searchlights.reduce((a,s)=>a+(s.active?0:1),0);
  const ownedUpgs    = UPGRADES.reduce((a,u)=>a+(P.upg[u.id]?1:0),0);
  const bossDone     = (P.bossKOs > 0 || inspector.defeated) ? 1 : 0;
  const vaultsDone   = vaults.reduce((a,v)=>a+(v.safeBroken?1:0),0);
  const snipersDone  = snipers.reduce((a,s)=>a+(s.dead?1:0),0);
  const totalGoals   = bottles.length + guards.length + searchlights.length + crates.length + vaults.length + snipers.length + UPGRADES.length + 1;
  const curDone      = P.coins + P.pickCount + relaysDown + brokenCrates + vaultsDone + snipersDone + ownedUpgs + bossDone;
  const pct          = Math.min(100, Math.round((curDone / totalGoals) * 100));
  $('tnPct').textContent = pct + '%';
  $('tnProgFill').style.width = pct + '%';
  $('tnStats').innerHTML =
    '<span>Clues <b>'+P.coins+'/'+bottles.length+'</b></span>'+
    '<span>Pickpockets <b>'+P.pickCount+'/'+guards.length+'</b></span>'+
    '<span>Guards <b>'+P.koCount+'/'+guards.length+'</b></span>'+
    '<span>Relays <b>'+relaysDown+'/'+searchlights.length+'</b></span>'+
    '<span>Crates <b>'+brokenCrates+'/'+crates.length+'</b></span>'+
    '<span>Inspector Foxx <b>'+(P.bossKOs>0 ? (P.bossKOs+' K.O.') : 'Active')+'</b></span>'+
    '<span>Vaults <b>'+vaultsDone+'/'+vaults.length+'</b></span>'+
    '<span>Crow Snipers <b>'+snipersDone+'/'+snipers.length+'</b></span>'+
    (P.bestGoal>0 ? '<span>Best Sprint <b>'+P.bestGoal.toFixed(1)+'s</b></span>' : '')+
    (P.bestHeistRank ? '<span>Best Heist <b>Rank '+P.bestHeistRank+'</b></span>' : '');
  const grid=$('tnGrid');
  grid.innerHTML='';
  for(const u of UPGRADES){
    const owned = !!P.upg[u.id];
    const canBuy = !owned && P.gold >= u.cost;
    const card=document.createElement('div');
    card.className='tnItem'+(owned?' owned':'');
    card.innerHTML='<div><h3>'+u.name+'</h3><p>'+u.desc+'</p></div>';
    const btn=document.createElement('button');
    btn.className='tnBuy'+(owned?' owned':(canBuy?'':' cant'));
    btn.textContent = owned ? '✓ EQUIPPED' : ('BUY · ● '+u.cost);
    if(canBuy){
      btn.addEventListener('click',()=>{
        if(P.gold < u.cost || P.upg[u.id]) return;
        P.gold -= u.cost; P.upg[u.id] = true;
        SFX.buy(); saveProgress(); renderThiefNet();
        showToast('UNLOCKED: '+u.name.toUpperCase()+'!', 'em', 2.0);
      });
    }
    card.appendChild(btn);
    grid.appendChild(card);
  }
}
function toggleThiefNet(force){
  const next = (force===undefined) ? !P.tnOpen : !!force;
  if(next===P.tnOpen) return;
  if(next && P.bino) toggleBinocucom(false);
  P.tnOpen = next;
  $('thiefNet').classList.toggle('on', next);
  SFX.setPaused(next);
  if(next){toastEl.classList.remove('on'); renderThiefNet(); SFX.scopeToggle(true);}
  else SFX.scopeToggle(false);
}


function triggerClueSonar(){
  SFX.sonar();
  sonarRing.position.set(P.pos.x, P.pos.y + 0.14, P.pos.z);
  sonarRing.scale.setScalar(0.6);
  P.sonarRingT = 0.72;
  let best=null, bestD2=1e12;
  for(const bt of bottles){
    if(bt.got) continue;
    const dx=bt.g.position.x-P.pos.x, dy=bt.g.position.y-P.pos.y, dz=bt.g.position.z-P.pos.z;
    const d2=dx*dx+dy*dy+dz*dz;
    if(d2<bestD2){bestD2=d2; best=bt;}
  }
  if(!best){
    P.sonarTarget = COOPER_VAULT_POS.clone();
    P.sonarT = 4.5;
    showToast('ALL 30/30 CLUES — VAULT OPEN!', 'em', 2.4);
    return;
  }
  P.sonarTarget = best.g.position;
  P.sonarT = 4.6;
  const dx=best.g.position.x-P.pos.x, dz=best.g.position.z-P.pos.z;
  const dist=Math.round(Math.hypot(dx,dz));
  const dy=best.g.position.y-P.pos.y;
  const dirs=['N','NE','E','SE','S','SW','W','NW'];
  const ang=(Math.atan2(dx, -dz) + Math.PI*2) % (Math.PI*2);
  const compass=dirs[Math.round(ang/(Math.PI/4))%8];
  const elev = dy > 2.5 ? ' ↑' : (dy < -2.5 ? ' ↓' : '');
  showToast('CLUE SONAR: '+dist+'m '+compass+elev, 'em', 2.4);
}


// Thief Gadget 3: First-Person Binocucom Scope (B / Scope)
function toggleBinocucom(force){
  const next = (force===undefined) ? !P.bino : !!force;
  if(next===P.bino) return;
  P.bino = next;
  $('bino').classList.toggle('on', next);
  if(next) toastEl.classList.remove('on');
  $('scopeBtn').classList.toggle('on', next);
  $('joy').style.display = next ? 'none' : '';
  $('pad').style.display = next ? 'none' : '';
  $('gadgets').style.display = next ? 'none' : '';
  rig.visible = !next;
  if(next){
    P.binoFov = 26;
    G.camYaw = wrap(P.face + Math.PI);
    G.camPitch = 0.08;
    SFX.scopeToggle(true);
  } else {
    $('binoRing').classList.remove('locked'); $('binoCross').classList.remove('locked');
    G.camPitch = Math.max(0.14, Math.min(0.65, G.camPitch));
    SFX.scopeToggle(false);
  }
}

function tagBinocucomTarget(){
  if(!P.bino || !P.binoTarget) return;
  const tgt=P.binoTarget;
  // Avoid duplicating tag on same target
  for(const tm of tagMarkers){
    if(tm.ref === tgt.ref){tm.age = 0; SFX.scopeTag(); showToast('TAG REFRESHED: '+tgt.label, 'em', 1.4); return;}
  }
  const meshT=new T.Mesh(tagDiaGeo, tagDiaMat.clone());
  meshT.material.color.setHex(tgt.col || 0x64ffa8);
  scene.add(meshT);
  tagMarkers.push({m:meshT, ref:tgt.ref, getPos:tgt.getPos, alive:tgt.alive, age:0, dur:24.0});
  if(tagMarkers.length > 6){const old=tagMarkers.shift(); scene.remove(old.m);}
  SFX.scopeTag();
  showToast('TAGGED: '+tgt.label, 'em', 1.5);
}


// Cooper Van Mission Board (4 Multi-Layer Heist & Parkour Jobs!)
function toggleJobBoard(force){
  const next = (force===undefined) ? !P.jbOpen : !!force;
  if(next===P.jbOpen) return;
  if(next && P.bino) toggleBinocucom(false);
  if(next && P.tnOpen) toggleThiefNet(false);
  P.jbOpen = next;
  $('jobBoard').classList.toggle('on', next);
  SFX.setPaused(next);
  SFX.scopeToggle(next);
}
function startJob(type){
  toggleJobBoard(false);
  const H=P.heist;
  H.active=true; H.type=type; H.stage=1; H.relaysHit=0; H.ringIdx=0; H.escT=65.0; H.startT=performance.now()/1000;
  for(const sl of searchlights) sl.objDia.visible=false;
  dashRingMesh.visible=false;
  $('heistBtn').classList.add('on');
  $('heistBar').classList.add('on');
  $('heistBar').classList.remove('urgent');
  SFX.heistStage();
  if(type==='vault'){
    for(const sl of searchlights){
      sl.active=true; sl.cone.visible=true; sl.pool.visible=true;
      sl.rLed.material.color.setHex(0xff4438); sl.rCoil.visible=true; sl.lensM.color.setHex(0xfff0aa); if(sl.cableMat) sl.cableMat.color.setHex(0x4ce8ff);
      sl.objDia.visible=true;
    }
    showToast('HEIST 1/3: SMASH 3 SECURITY RELAYS!', '', 2.4);
  } else if(type==='tunnels'){
    for(const cr of crates){
      if(cr.isSafe && cr.y < -5){cr.broken=false; cr.hp=cr.maxHp||3; cr.g.visible=true;}
    }
    showToast('TUNNEL SWEEP: CRACK 3 TUNNEL SAFES!', 'cy', 2.4);
  } else if(type==='snipers'){
    for(const sn of snipers){
      sn.hp=sn.maxHp; sn.dead=false; sn.koT=0; sn.stunT=0; sn.state='sweep'; sn.lockT=0; sn.shotCd=1.2;
      sn.g.position.copy(sn.pos); sn.g.scale.set(1,1,1); sn.g.visible=true; sn.laserLine.visible=true;
    }
    showToast('SNIPER PURGE: KO ALL 5 CROW SNIPERS!', 'rd', 2.4);
  } else if(type==='rings'){
    H.escT = 75.0;
    dashRingMesh.visible=true;
    const r0 = DASH_COORDS[0];
    dashRingMesh.position.set(r0[0], r0[1], r0[2]);
    showToast('SKYLINE DASH: RACE ALL 10 RINGS!', 'cy', 2.4);
  } else if(type==='clockwork'){
    if(G.clockworkVault){
      G.clockworkVault.safeHp = G.clockworkVault.safeMaxHp || 5; G.clockworkVault.safeBroken = false;
      G.clockworkVault.sDoor.rotation.y = 0; G.clockworkVault.sLoot.visible = true;
      for(const ls of G.clockworkVault.lasers){if(ls.mesh) ls.mesh.visible = true;}
    }
    showToast('CLOCKWORK HEIST: CRACK THE CHRONOMETER SAFE!', 'cy', 2.5);
  } else if(type==='museum'){
    for(const art of museumArtifacts){art.stolen = false; art.artG.visible = true; art.caseM.visible = true;}
    if(G.museumOverride){G.museumOverride.disabled = false; G.museumOverride.ledM.color.setHex(0xff3848);}
    if(G.museumVault){G.museumVault.lasersOff = false; for(const ls of G.museumVault.lasers) if(ls.mesh) ls.mesh.visible = true;}
    showToast("PALAIS D'ART: STEAL ALL 3 PRICELESS ARTIFACTS!", 'cy', 2.5);
  }
}
function toggleHeistJob(){
  const H=P.heist;
  if(H.active){
    H.active=false; H.stage=0; dashRingMesh.visible=false;
    $('heistBtn').classList.remove('on');
    $('heistBar').classList.remove('on','urgent');
    for(const sl of searchlights) sl.objDia.visible=false;
    showToast('JOB ABORTED — FREE ROAM', '', 1.4);
    return;
  }
  toggleJobBoard();
}

function advanceHeistRelay(){
  if(!P.heist.active || P.heist.stage!==1) return;
  P.heist.relaysHit++;
  if(P.heist.relaysHit >= 3){
    P.heist.stage = 2;
    for(const sl of searchlights) sl.objDia.visible=false;
    SFX.heistStage();
    showToast('RELAYS DOWN! CLAIM THE VAULT RELIC!', 'em', 2.6);
  } else {
    SFX.heistStage();
    showToast('RELAY '+P.heist.relaysHit+'/3 SMASHED!', 'cy', 1.6);
  }
}


const _scanV = new T.Vector3();
const _hudC  = {state:'',speed:'',clue:'',gold:'',style:'',surge:'',guard:'',pips:'',hp:'',jb:'',gb:'',act:'',sb:'',lb:'',binoH:'',binoS:'',bossHp:'',bossPct:-1};
const _elSpdFx=$('speedFx'), _elSlyM=$('slyMeter'), _elHpArc=$('slyHpArc'), _elJumpArc=$('slyJumpArc'), _elState=$('state'), _elSpeed=$('speed'), _elClue=$('clueNum'), _elGold=$('goldHud'), _elStyle=$('styleHud'), _elSurge=$('surgeHud'), _elGuard=$('guardHud'), _elSmoke=$('smokeBtn'), _elLure=$('lureBtn'), _elSneak=$('sneakBtn'), _elComp=$('compass'), _elCompLbl=$('compLbl'), _elCompTrk=$('compTrack'), _elBoss=$('bossBar'), _elBossTxt=$('bossHpTxt'), _elBossFill=$('bossFill');

  function updateWorldAndMissions(dt, t) {
    const p = P.pos;
    const nav = P.nav;

 // Animate Palais d'Art Artifacts, Bentley Cannons & Parisian Fireworks Rockets/Sparks!
 for(const art of museumArtifacts){
   if(!art.stolen){
     art.artG.rotation.y = t*1.8 + art.ph;
     art.artG.position.y = 1.62 + Math.sin(t*2.8 + art.ph)*0.08;
   }
 }
 for(const cn of cannons){
   if(cn.cd > 0) cn.cd = Math.max(0, cn.cd - dt);
   const charging = P.nav.mode==='cannon' && P.nav.obj===cn;
   if(charging){
     const cu = 1 - Math.max(0, P.nav.snapT) / Math.max(1e-4, P.nav.snapDur);
     const pulse = Math.sin(cu * Math.PI * 5) * 0.06 + cu * 0.14;
     cn.barrelG.scale.set(1 + pulse, 1 - pulse*0.55, 1 + pulse);
   } else if(cn.recoilT > 0){
     cn.recoilT = Math.max(0, cn.recoilT - dt);
     const rw = Math.sin((cn.recoilT/0.42)*Math.PI);
     cn.barrelG.scale.set(1 + rw*0.18, 1 - rw*0.26, 1 + rw*0.18);
   } else if(cn.barrelG.scale.y !== 1){
     cn.barrelG.scale.set(1,1,1);
   }
 }
 for(const fw of fireworkCrates) if(fw.cd > 0) fw.cd = Math.max(0, fw.cd - dt);
 for(let i=fwRockets.length-1;i>=0;i--){
   const rk = fwRockets[i];
   rk.fuse -= dt; rk.vy -= 9.5*dt;
   rk.m.position.x += rk.vx*dt; rk.m.position.y += rk.vy*dt; rk.m.position.z += rk.vz*dt;
   if(rk.fuse <= 0){
     const org = rk.m.position.clone();
     rk.m.material.dispose(); scene.remove(rk.m); fwRockets.splice(i,1);
     SFX.fireworkBoom();
     for(let j=0;j<16;j++){
       const a = Math.random()*Math.PI*2, el = (Math.random()-.5)*Math.PI;
       const spd = 6.5 + Math.random()*8.5;
       const sm = new T.Mesh(shardGeo, new T.MeshBasicMaterial({color:rk.col, transparent:true, opacity:1}));
       sm.position.copy(org); sm.scale.setScalar(1.4 + Math.random()*0.9);
       scene.add(sm);
       fwSparks.push({m:sm, vx:Math.cos(a)*Math.cos(el)*spd, vy:Math.sin(el)*spd+2.0, vz:Math.sin(a)*Math.cos(el)*spd, age:0, dur:1.05+Math.random()*0.35});
     }
   }
 }
 for(let i=fwSparks.length-1;i>=0;i--){
   const spF = fwSparks[i]; spF.age += dt;
   if(spF.age >= spF.dur){spF.m.material.dispose(); scene.remove(spF.m); fwSparks.splice(i,1); continue;}
   spF.vy -= 9.0*dt; spF.vx *= Math.exp(-1.8*dt); spF.vz *= Math.exp(-1.8*dt);
   spF.m.position.x += spF.vx*dt; spF.m.position.y += spF.vy*dt; spF.m.position.z += spF.vz*dt;
   spF.m.material.opacity = 1 - spF.age/spF.dur;
 }

 // Update 8 Spinning Golden Skyline Boost-Rings (Free-Roam Aerial Flow & Speed Bursts!)
 for(const br of boostRings){
   if(br.cd > 0) br.cd = Math.max(0, br.cd - dt);
   const ready = br.cd <= 0;
   br.mOut.rotation.z = t*(ready ? 2.4 : 0.6) + br.ph;
   br.mIn.rotation.z  = -t*(ready ? 3.8 : 0.9) - br.ph;
   br.g.position.y    = br.y + Math.sin(t*2.6 + br.ph)*0.18;
   br.outM.color.setHex(ready ? 0xffdf4a : 0x3b6e88);
   br.outM.opacity = ready ? 0.92 : 0.28;
   br.inM.opacity  = ready ? 0.78 : 0.16;
   if(ready && nav.mode==='none' && !P.bino && Math.hypot(p.x - br.x, p.z - br.z) < 2.25 && Math.abs((p.y+0.9) - br.y) < 2.25){
     br.cd = 8.0;
     const hSp = Math.hypot(P.vel.x, P.vel.z);
     const dirX = hSp > 1.5 ? P.vel.x/hSp : Math.sin(P.face);
     const dirZ = hSp > 1.5 ? P.vel.z/hSp : Math.cos(P.face);
     const boostSpd = Math.min(26.0, Math.max(15.5, hSp + 6.5));
     P.vel.x = dirX * boostSpd; P.vel.z = dirZ * boostSpd;
     P.vel.y = Math.max(P.vel.y, P.gliding ? 7.8 : 11.8);
     P.jumps = Math.min(P.jumps, 1); P.flip = P.gliding ? 0 : 1.05; P.sq = -0.24;
     P.gold += 5; saveProgress();
     P.chain++; P.chainT = 3.6; addStyle(2);
     triggerSnapBurst(_tmpV1.set(br.x, br.y, br.z));
     SFX.boostRing();
     showToast('TURBO BOOST RING! +5 GOLD', 'cy', 1.25);
     spawnPopup(_tmpV1.set(br.x, br.y+1.2, br.z), 'BOOST! +5G', 'cy');
   }
 }

 // Toast, Hint, Cooldowns, Surge, Style Combo & Floating Popups
 if(G.toastT > 0){G.toastT -= dt; if(G.toastT <= 0) toastEl.classList.remove('on');}
 if(G.hintT > 0){G.hintT -= dt; if(G.hintT <= 0) hintEl.style.opacity = '0';}
 if(P.smokeCd > 0) P.smokeCd = Math.max(0, P.smokeCd - dt);
 if(P.lureCd > 0)  P.lureCd  = Math.max(0, P.lureCd - dt);
 if(P.wallKickCd > 0) P.wallKickCd = Math.max(0, P.wallKickCd - dt);
 if(P.wallKickAnim > 0) P.wallKickAnim = Math.max(0, P.wallKickAnim - dt);
 if(P.rollCd > 0) P.rollCd = Math.max(0, P.rollCd - dt);
 if(G.rollHeld && !P.bino && P.nav.mode==='none' && !P.gliding && P.grounded){
   G.rollHoldT += dt;
   if(G.rollHoldT >= 0.16 && !P.ballRoll){
     P.ballRoll = true; P.rollT = 0; P.atk = 0; P.atkUp = false; P.atkAir = false; clearTrail();
     setCaneBack(true);
     const h0 = Math.hypot(P.vel.x, P.vel.z);
     if(h0 < 10.5){P.vel.x = Math.sin(P.face)*10.5; P.vel.z = Math.cos(P.face)*10.5;}
     gb.classList.add('ball');
     SFX.roll(true);
     triggerDust(P.pos.x, P.pos.y, P.pos.z, 1.15);
   }
 }
 if(P.spinCd > 0) P.spinCd = Math.max(0, P.spinCd - dt);
 if(G.swingHeld && !P.bino && P.spinCd <= 0 && (P.nav.mode==='none'||P.nav.mode==='spire'||P.nav.mode==='rail')){
   const prevH = G.swingHoldT;
   G.swingHoldT += dt;
   if(prevH < 0.14 && G.swingHoldT >= 0.14){swBtn.classList.add('charging'); SFX.spinCharge();}
   if(G.swingHoldT >= 0.30){
     G.swingHeld = false; G.swingHoldT = 0; swBtn.classList.remove('charging');
     startSpinAttack();
   }
 } else {
   swBtn.classList.remove('charging');
 }
 if(P.invulnT > 0) P.invulnT = Math.max(0, P.invulnT - dt);
 if(P.gadgetT > 0){P.gadgetT = Math.max(0, P.gadgetT - dt); if(P.gadgetT<=0) P.gadgetAnim='';}
 if(P.surgeT > 0)  P.surgeT  = Math.max(0, P.surgeT - dt);
 if(P.chainT > 0){
   const onActiveParkour = (P.nav.mode !== 'none' && P.nav.mode !== 'wall' && P.nav.mode !== 'barrel');
   if(!onActiveParkour){
     P.chainT -= dt * (P.grounded && P.nav.mode==='none' ? 2.1 : 0.38);
     if(P.chainT <= 0){P.chainT = 0; P.chain = 0;}
   }
 }
 if(P.coinChainT > 0){P.coinChainT -= dt; if(P.coinChainT <= 0) P.coinChain = 0;}
 if(P.styleT > 0){
   P.styleT -= dt;
   if(P.styleT <= 0){
     if(P.styleCombo >= 5){
       const bonus = Math.min(25, P.styleCombo);
       P.gold += bonus; saveProgress();
       SFX.coinCollect(6);
       showToast('STYLE CASH-OUT! +'+bonus+' GOLD', 'em', 1.6);
       spawnPopup(_tmpV1.set(P.pos.x, P.pos.y+2.1, P.pos.z), 'STYLE +'+bonus+'G!', 'gd');
     }
     P.styleCombo = 0; P.stylePaidS = false; P.stylePaidM = false;
   }
 }
  }

  function updateDistrictAndWorld(dt, t) {
    const p = P.pos;
    const nav = P.nav;

 // Parisian District Nameplate Detection (8 iconic districts across the 23 rooftops!)
 {
   let dName='';
   for(const tn of tunnels){
     if(P.pos.x>=tn.minX && P.pos.x<=tn.maxX && P.pos.z>=tn.minZ && P.pos.z<=tn.maxZ && P.pos.y<tn.ceilY-0.2){dName=tn.name; break;}
   }
   if(dName){}
   else if(P.pos.x > 60.5 && P.pos.x < 91.5 && P.pos.z > -185.5 && P.pos.z < -141.5 && P.pos.y >= 19.5 && P.pos.y < 35.8) dName = 'Cooper Vault Interior';
   else if(P.pos.x > 70.5 && P.pos.x < 85.5 && P.pos.z > -37.5 && P.pos.z < -18.5 && P.pos.y < 16.4) dName = 'Clockwork Archive';
   else if(P.pos.x > -41.5 && P.pos.x < -26.5 && P.pos.z > -35.5 && P.pos.z < -20.5 && P.pos.y < 2.8) dName = "Palais d'Art Museum";
   else if(P.pos.x > 46 && P.pos.z < -114) dName = 'Cooper Vault Fortress';
   else if(P.pos.y < -5.8) dName = 'Parisian Streets';
   else if(P.pos.x < -50 && P.pos.z < -146) dName = 'Northwest Observatory';
   else if(P.pos.x < -50 && P.pos.z < -108) dName = 'Montmartre Bastion';
   else if(P.pos.x < -52 && P.pos.z > -28 && P.pos.z < 2) dName = 'Château Bistro Terrace';
   else if(P.pos.z < -158) dName = "Tour d'Or Citadel";
   else if(P.pos.z < -134 && Math.abs(P.pos.x) < 22) dName = 'Summit Goal Plaza';
   else if(P.pos.x > 60) dName = 'Grand Sky-Run Promenade';
   else if(P.pos.x < -58) dName = 'Montmartre Windmill';
   else if(P.pos.x < -32 && P.pos.z > 4) dName = 'Le Château Noir';
   else if(P.pos.x > 30 && P.pos.z > 16) dName = 'Parisienne Opera';
   else if(P.pos.x < -14 && P.pos.z < -2 && P.pos.z > -98) dName = 'Tightrope Quarter';
   else if(P.pos.x < -22) dName = 'Clocktower Quarter';
   else if(P.pos.x > 28) dName = 'East Belfry';
   else dName = 'Cooper Alley';
   if(dName && dName !== P.district){
     P.district = dName;
     P.distBannerT = 2.6;
     $('distBanner').textContent = dName;
     $('distBanner').classList.add('on');
   }
   if(P.distBannerT > 0){
     P.distBannerT -= dt;
     if(P.distBannerT <= 0) $('distBanner').classList.remove('on');
   }
   const hasBossBar = !P.bino && !inspector.defeated && inspector.engaged;
   const bothTopBars = P.heist.active && hasBossBar;
   $('distBanner').classList.toggle('low', (P.heist.active || hasBossBar) && !bothTopBars);
   $('distBanner').classList.toggle('low2', bothTopBars);
 }
 if(P.camShake > 0) P.camShake = Math.max(0, P.camShake - dt*1.35);
 surgeAura.material.opacity = P.surgeT > 0 ? (0.55 + 0.35*Math.sin(t*18)) : 0;
 surgeAura.scale.setScalar(0.85 + Math.sin(t*14)*0.22);


    G.updateCombatGadgets(dt, t);

 // Update 6 Rooftop Searchlights & Security Relays
 for(const sl of searchlights){
   if(sl.objDia.visible){sl.objDia.rotation.y = t*3.2; sl.objDia.position.y = 3.1 + Math.sin(t*4.5)*0.22;}
   if(!sl.active) continue;
   const yaw = sl.baseYaw + Math.sin(t*sl.sweepSpd + sl.ph)*sl.sweepAmp;
   sl.headG.rotation.y = yaw;
   sl.rCoil.rotation.z = t*4.5;
   if(sl.cableMat) sl.cableMat.color.setHex((Math.floor(t*4 + sl.ph)%2===0) ? 0x54ecff : 0xffcf54);
   const reach = 7.4;
   sl.px = sl.sx + Math.sin(yaw)*reach;
   sl.pz = sl.sz + Math.cos(yaw)*reach;
   sl.pool.position.set(sl.px, sl.sy + 0.045, sl.pz);
   sl.pool.rotation.y = yaw;
   if(sl.alertCd > 0) sl.alertCd -= dt;
   const inBeam = !P.stealthed && !P.bino && P.invulnT<=0 && Math.abs(P.pos.y - sl.sy) < 2.2 && Math.hypot(P.pos.x - sl.px, P.pos.z - sl.pz) < 2.35;
   if(inBeam){
     sl.coneM.color.setHex(0xff3828); sl.poolM.color.setHex(0xff3828);
     if(sl.alertCd <= 0){
       sl.alertCd = 2.6;
       SFX.alert();
       showToast('SPOTLIGHT ALERT! SMASH THE RELAY!', 'rd', 1.6);
       for(const g of guards){
         if(!g.dead && Math.abs(g.pos.y - sl.sy) < 2.4 && Math.hypot(g.pos.x - sl.px, g.pos.z - sl.pz) < 18){
           g.alertT = Math.max(g.alertT, 5.5);
         }
       }
     }
   } else {
     sl.coneM.color.setHex(0xffdc6e); sl.poolM.color.setHex(0xffdc6e);
   }
 }

 // Animate Mini-Safe gems & physical cane-impact hit jolts
 for(const cr of crates){
   if(cr.broken) continue;
   if(cr.safeGem) cr.safeGem.rotation.y = t*3.2 + cr.ph;
   if(cr.hitT > 0){
     cr.hitT = Math.max(0, cr.hitT - dt);
     const jw = Math.sin((cr.hitT/0.16)*Math.PI);
     cr.g.scale.set(1 + jw*0.11, 1 - jw*0.10, 1 + jw*0.11);
     cr.g.rotation.z = Math.sin(cr.hitT*95)*0.06*jw;
   } else if(cr.g.scale.y !== 1){cr.g.scale.set(1,1,1); cr.g.rotation.z = 0;}
 }

 // Update 3 Smashable Skylight Laser Vaults (lasers, hazard checks, interior lighting & safe animation!)
 let activeVault = null;
 for(const v of vaults){
   if(v.sGem) v.sGem.rotation.y = t*2.8;
   if(v.safeHitT > 0){
     v.safeHitT = Math.max(0, v.safeHitT - dt);
     const jw = Math.sin((v.safeHitT/0.16)*Math.PI);
     v.safeG.scale.set(1 + jw*0.09, 1 - jw*0.08, 1 + jw*0.09);
     v.safeG.rotation.z = Math.sin(v.safeHitT*95)*0.05*jw;
   } else if(v.safeG.scale.y !== 1){v.safeG.scale.set(1,1,1); v.safeG.rotation.z = 0;}
   if(v.chandelier){v.chandelier.rotation.z = Math.sin(t*1.15 + v.hx)*0.055; v.chandelier.rotation.x = Math.cos(t*0.95 + v.hz)*0.04;}
   if(v.sLoot && v.sLoot.visible) v.sLoot.rotation.y = t*3.4;
   if(!v.broken && v.glassMat) v.glassMat.emissiveIntensity = 0.56 + 0.16*Math.sin(t*2.6 + v.hx);
   if(v.exitInds){for(let ei=0;ei<v.exitInds.length;ei++){const ind=v.exitInds[ei]; ind.m.position.y = ind.baseY + Math.sin(t*4.2 + ei*1.5)*0.16; ind.m.rotation.y = t*2.6;}}
   const inside = (P.pos.x > v.vMinX-0.3 && P.pos.x < v.vMaxX+0.3 && P.pos.z > v.vMinZ-0.3 && P.pos.z < v.vMaxZ+0.3 && P.pos.y < v.roofTop - 0.35 && P.pos.y >= v.floorY - 1.2);
   if(inside) activeVault = v;
   if(v.laserHitCd > 0) v.laserHitCd -= dt;
   if(!v.safeBroken && !v.lasersOff){
     for(const ls of v.lasers){
       let hitLaser = false;
       if(ls.type==='rotCross' || ls.type==='rotBar'){
         ls.ang += ls.spd * dt;
         ls.hub.rotation.y = ls.ang;
         if(inside){
           const dx=P.pos.x - ls.cx, dz=P.pos.z - ls.cz;
           const ca=Math.cos(ls.ang), sa=Math.sin(ls.ang);
           const axes = ls.type==='rotCross' ? [[ca,-sa],[sa,ca]] : [[ca,-sa]];
           for(const [ax,az] of axes){
             const proj = dx*ax + dz*az;
             const perp = Math.abs(dx*(-az) + dz*ax);
             const slyTopL = P.pos.y + (P.ballRoll ? 0.86 : ((P.sneaking || P.rollT > 0) ? 1.10 : 1.55));
             if(Math.abs(proj) < ls.halfLen && perp < 0.38 && P.pos.y < ls.y + 0.12 && slyTopL > ls.y - 0.12){
               hitLaser = true; break;
             }
           }
         }
       } else if(ls.type==='sweepZ'){
         const u = 0.5 + 0.5*Math.sin(t*ls.spd + ls.ph);
         ls.curZ = ls.minZ + u*(ls.maxZ - ls.minZ);
         ls.mesh.position.z = ls.curZ;
         const slyTopL = P.pos.y + (P.ballRoll ? 0.86 : ((P.sneaking || P.rollT > 0) ? 1.10 : 1.55));
         if(inside && Math.abs(P.pos.x - ls.cx) < ls.halfLen && Math.abs(P.pos.z - ls.curZ) < 0.36 && P.pos.y < ls.y + 0.14 && slyTopL > ls.y - 0.14){
           hitLaser = true;
         }
       } else if(ls.type==='sweepY'){
         const u = 0.5 + 0.5*Math.sin(t*ls.spd + ls.ph);
         ls.curY = ls.minY + u*(ls.maxY - ls.minY);
         ls.mesh.position.y = ls.curY;
         const slyTopL = P.pos.y + (P.ballRoll ? 0.86 : ((P.sneaking || P.rollT > 0) ? 1.10 : 1.55));
         if(inside && Math.abs(P.pos.x - ls.cx) < ls.halfLen && Math.abs(P.pos.z - ls.cz) < 0.38 && P.pos.y < ls.curY + 0.16 && slyTopL > ls.curY - 0.16){
           hitLaser = true;
         }
       } else if(ls.type==='pulseBar'){
         const cyc = ((t + ls.phase) % ls.period) / ls.period;
         const onBeam = cyc >= 0.45;
         const warnBeam = cyc >= 0.25 && cyc < 0.45;
         ls.activeNow = onBeam;
         ls.mesh.children[0].visible = onBeam || warnBeam;
         if(warnBeam){ls.mat.color.setHex(0xff2a38); ls.mat.opacity = 0.22 + 0.16*Math.sin(t*36);}
         else if(onBeam){ls.mat.color.setHex(0xff1424); ls.mat.opacity = 0.92;}
         const slyTopL = P.pos.y + (P.ballRoll ? 0.86 : ((P.sneaking || P.rollT > 0) ? 1.10 : 1.55));
         if(inside && onBeam && Math.abs(P.pos.x - ls.cx) < ls.halfLen && Math.abs(P.pos.z - ls.cz) < 0.36 && P.pos.y < ls.y + 0.15 && slyTopL > ls.y - 0.15){
           hitLaser = true;
         }
       }
       if(hitLaser && v.laserHitCd <= 0 && P.invulnT <= 0 && P.hurtCd <= 0 && !P.bino){
         v.laserHitCd = 1.1;
         const dxH = v.hx - P.pos.x, dzH = v.hz - P.pos.z, dH = Math.hypot(dxH, dzH) || 1;
         const pushX = v.grandCooper ? 0.0 : (dxH/dH);
         const pushZ = v.grandCooper ? 1.0 : (dzH/dH);
         hurtPlayer(1, pushX*7.5, 5.2, pushZ*7.5, 'LASER TRIPPED! JUMP, CROUCH OR ROLL!');
       }
     }
   }
 }
 let activeTunnel = null;
 for(const tn of tunnels){
   if(P.pos.x >= tn.minX && P.pos.x <= tn.maxX && P.pos.z >= tn.minZ && P.pos.z <= tn.maxZ && P.pos.y >= tn.floorY - 0.8 && P.pos.y < tn.ceilY - 0.2){
     activeTunnel = tn; break;
   }
 }
 // Update Cooper Vault Exterior Forecourt Pulsing Laser Gates!
 for(const el of exteriorLasers){
   if(!el.mesh.visible) continue;
   if(el.hitCd > 0) el.hitCd -= dt;
   const cyc = ((t + el.phase) % el.period) / el.period;
   const onB = cyc >= 0.46, warnB = cyc >= 0.26 && cyc < 0.46;
   el.activeNow = onB;
   el.mesh.children[0].visible = onB || warnB;
   if(warnB){el.mat.color.setHex(0xff2a38); el.mat.opacity = 0.22 + 0.16*Math.sin(t*36);}
   else if(onB){el.mat.color.setHex(0xff1424); el.mat.opacity = 0.92;}
   const slyTopE = P.pos.y + (P.ballRoll ? 0.86 : ((P.sneaking || P.rollT > 0) ? 1.10 : 1.55));
   if(onB && el.hitCd <= 0 && P.invulnT <= 0 && P.hurtCd <= 0 && !P.bino && Math.abs(P.pos.x - el.cx) < el.halfLen && Math.abs(P.pos.z - el.cz) < 0.38 && P.pos.y < el.y + 0.16 && slyTopE > el.y - 0.16){
     el.hitCd = 1.1;
     hurtPlayer(1, 0, 5.4, 7.6, 'FORECOURT LASER! JUMP, CROUCH OR SMASH RELAY!');
   }
 }
 if(activeVault){
   vaultLight.color.setHex(activeVault.lightCol);
   if(activeVault.grandCooper){
     vaultLight.distance = 36;
     vaultLight.intensity = 1.75;
     vaultLight.position.set(P.pos.x, Math.min(activeVault.roofTop - 1.5, P.pos.y + 4.8), P.pos.z);
   } else {
     vaultLight.distance = 18;
     vaultLight.intensity = 1.55;
     vaultLight.position.set(activeVault.vx, activeVault.floorY + 4.3, activeVault.vz);
   }
 } else if(activeTunnel){
   vaultLight.color.setHex(activeTunnel.glowCol);
   vaultLight.intensity = 1.35;
   vaultLight.position.set(P.pos.x, activeTunnel.ceilY - 0.7, P.pos.z);
 } else {
   vaultLight.intensity = 0;
 }

 // Update Cooper Van Mission Board Jobs (Vault Heist, Tunnel Safe Sweep, Crow Sniper Purge & Skyline Ring Dash!)
 if(P.heist.active){
   const H=P.heist, hb=$('heistBar');
   const finishJob=(title, reward, rank='S')=>{
     const totalT = (performance.now()/1000 - H.startT).toFixed(1);
     H.active = false; H.stage = 0; dashRingMesh.visible = false;
     $('heistBtn').classList.remove('on'); hb.classList.remove('on','urgent');
     P.gold += reward;
     const rOrd={S:3,A:2,B:1};
     if(!P.bestHeistRank || (rOrd[rank]||0)>(rOrd[P.bestHeistRank]||0)) P.bestHeistRank = rank;
     saveProgress();
     SFX.heistWin();
     showToast(title+' · RANK '+rank+' ('+totalT+'s) +'+reward+'G!', 'em', 3.4);
   };
   if(H.type === 'vault'){
     if(H.stage === 1){
       hb.textContent = 'HEIST 1/3 · SMASH 3 SECURITY RELAYS ('+H.relaysHit+'/3)';
     } else if(H.stage === 2){
       hb.textContent = 'HEIST 2/3 · INFILTRATE THE COOPER VAULT SANCTUM (NE)!';
       if(Math.hypot(P.pos.x - COOPER_VAULT_POS.x, P.pos.z - COOPER_VAULT_POS.z) < 3.6 && Math.abs(P.pos.y - COOPER_VAULT_POS.y) < 3.2){
         H.stage = 3; H.escT = 75.0; hb.classList.add('urgent');
         if(G.cooperVault && !G.cooperVault.broken){G.cooperVault.broken=true; G.cooperVault.glassMesh.visible=false; G.cooperVault.lidSolid.disabled=true; G.cooperVault.shaftBeam.material.opacity=0.18;}
         SFX.allClues(); P.camShake = Math.max(P.camShake, 0.28);
         resetInspector(true);
         showToast('RELIC STOLEN! SOAR OUT SKYLIGHT TO COOPER VAN!', 'rd', 3.0);
       }
     } else if(H.stage === 3){
       H.escT -= dt;
       hb.textContent = 'HEIST 3/3 · ESCAPE TO COOPER VAN!  '+Math.max(0,H.escT).toFixed(1)+'s';
       if(Math.hypot(P.pos.x - vanPos.x, P.pos.z - vanPos.z) < 4.4 && Math.abs(P.pos.y - vanPos.y) < 3.2){
         finishJob('VAULT HEIST', 50, H.escT > 32 ? 'S' : (H.escT > 16 ? 'A' : 'B'));
       } else if(H.escT <= 0){
         H.active = false; H.stage = 0; $('heistBtn').classList.remove('on'); hb.classList.remove('on','urgent');
         SFX.hurt(); showToast('ESCAPE TIME UP!', 'rd', 2.4);
       }
     }
   } else if(H.type === 'tunnels'){
     let doneT = 0;
     for(const cr of crates) if(cr.isSafe && cr.y < -5 && cr.x > -42 && cr.x < 12 && cr.broken) doneT++;
     if(H.stage === 1){
       hb.textContent = 'TUNNEL SWEEP · CRACK 3 TUNNEL SAFES ('+doneT+'/3)';
       if(doneT >= 3){H.stage = 3; SFX.heistStage(); showToast('SAFES CRACKED! EXTRACT TO COOPER VAN!', 'em', 2.6);}
     } else {
       hb.textContent = 'TUNNEL SWEEP · EXTRACT TO COOPER VAN!';
       if(Math.hypot(P.pos.x - vanPos.x, P.pos.z - vanPos.z) < 4.4 && Math.abs(P.pos.y - vanPos.y) < 3.2){
         const el = performance.now()/1000 - H.startT;
         finishJob('TUNNEL SWEEP', 65, el < 75 ? 'S' : (el < 120 ? 'A' : 'B'));
       }
     }
   } else if(H.type === 'snipers'){
     const koS = snipers.reduce((a,s)=>a+(s.dead?1:0), 0);
     hb.textContent = 'SNIPER PURGE · ELIMINATE CROW SNIPERS ('+koS+'/'+snipers.length+')';
     if(koS >= snipers.length){
       const el = performance.now()/1000 - H.startT;
       finishJob('SNIPER PURGE', 75, el < 80 ? 'S' : (el < 130 ? 'A' : 'B'));
     }
   } else if(H.type === 'rings'){
     H.escT -= dt;
     hb.textContent = 'SKYLINE DASH · RING '+(H.ringIdx+1)+'/'+DASH_COORDS.length+' · '+Math.max(0,H.escT).toFixed(1)+'s';
     if(H.escT < 15) hb.classList.add('urgent');
     dashRingMesh.visible = true;
     dashRingMesh.rotation.y = t*2.4;
     const rc = DASH_COORDS[H.ringIdx];
     if(rc){
       dashRingMesh.position.set(rc[0], rc[1] + Math.sin(t*3.5)*0.22, rc[2]);
       if(Math.hypot(P.pos.x - rc[0], P.pos.z - rc[2]) < 2.65 && Math.abs((P.pos.y+0.9) - rc[1]) < 2.5){
         SFX.ringPass(H.ringIdx);
         triggerSnapBurst(_tmpV1.set(rc[0], rc[1], rc[2]));
         addStyle(2);
         H.ringIdx++;
         if(H.ringIdx >= DASH_COORDS.length){
           finishJob('SKYLINE RING DASH', 60, H.escT > 26 ? 'S' : (H.escT > 10 ? 'A' : 'B'));
         } else {
           showToast('RING '+H.ringIdx+'/'+DASH_COORDS.length+'!', 'cy', 0.9);
         }
       }
     }
     if(H.active && H.escT <= 0){
       H.active = false; H.stage = 0; dashRingMesh.visible = false;
       $('heistBtn').classList.remove('on'); hb.classList.remove('on','urgent');
       SFX.hurt(); showToast('RING DASH TIME UP!', 'rd', 2.4);
     }
   } else if(H.type === 'clockwork'){
     if(H.stage === 1){
       hb.textContent = 'CLOCKWORK HEIST · ASCEND GEARS & CRACK CHRONOMETER SAFE (EAST AVE)';
       if(G.clockworkVault && G.clockworkVault.safeBroken){
         H.stage = 3; H.escT = 65.0; hb.classList.add('urgent');
         SFX.heistStage(); showToast('CHRONOMETER LOOTED! ESCAPE TO COOPER VAN!', 'em', 2.6);
       }
     } else {
       H.escT -= dt;
       hb.textContent = 'CLOCKWORK HEIST · ESCAPE TO COOPER VAN!  '+Math.max(0,H.escT).toFixed(1)+'s';
       if(Math.hypot(P.pos.x - vanPos.x, P.pos.z - vanPos.z) < 4.4 && Math.abs(P.pos.y - vanPos.y) < 3.2){
         finishJob('CLOCKWORK HEIST', 80, H.escT > 34 ? 'S' : (H.escT > 16 ? 'A' : 'B'));
       } else if(H.escT <= 0){
         H.active = false; H.stage = 0; $('heistBtn').classList.remove('on'); hb.classList.remove('on','urgent');
         SFX.hurt(); showToast('CLOCKWORK ESCAPE TIME UP!', 'rd', 2.4);
       }
     }
   } else if(H.type === 'museum'){
     const stolenN = museumArtifacts.reduce((a,r)=>a+(r.stolen?1:0), 0);
     if(H.stage === 1){
       hb.textContent = "PALAIS D'ART · STEAL PRICELESS ARTIFACTS ("+stolenN+"/3)";
       if(stolenN >= 3){
         H.stage = 3; H.escT = 55.0; hb.classList.add('urgent');
         SFX.heistStage(); showToast('ALL 3 ARTIFACTS STOLEN! ESCAPE TO COOPER VAN!', 'em', 2.6);
       }
     } else {
       H.escT -= dt;
       hb.textContent = "PALAIS D'ART · ESCAPE TO COOPER VAN!  "+Math.max(0,H.escT).toFixed(1)+'s';
       if(Math.hypot(P.pos.x - vanPos.x, P.pos.z - vanPos.z) < 4.4 && Math.abs(P.pos.y - vanPos.y) < 3.2){
         finishJob("PALAIS D'ART HEIST", 85, H.escT > 28 ? 'S' : (H.escT > 12 ? 'A' : 'B'));
       } else if(H.escT <= 0){
         H.active = false; H.stage = 0; $('heistBtn').classList.remove('on'); hb.classList.remove('on','urgent');
         SFX.hurt(); showToast('MUSEUM ESCAPE TIME UP!', 'rd', 2.4);
       }
     }
   }
 }
 vanBeacon.material.opacity = (P.heist.active && P.heist.stage===3) ? (0.20 + 0.08*Math.sin(t*6)) : 0;
 vanBeacon.rotation.y = t*1.6;

 // Update Holographic Binocucom Tag Markers
 for(let i=tagMarkers.length-1;i>=0;i--){
   const tm=tagMarkers[i]; tm.age += dt;
   if(tm.age >= tm.dur || !tm.alive()){tm.m.material.dispose(); scene.remove(tm.m); tagMarkers.splice(i,1); continue;}
   const tp=tm.getPos();
   tm.m.position.set(tp.x, tp.y + Math.sin(t*5+i)*0.16, tp.z);
   tm.m.rotation.y = t*3.4;
 }

 // Distance-culled Parisian Twilight Embers & Thermal Updraft Ribbons
 const cullR = isLowGfx() ? 66 : 118, cullR2 = cullR * cullR;
 if(embers.visible){
   const ep = emberGeo.attributes.position.array;
   for(let i=0;i<emberData.length;i++){
     const e=emberData[i];
     ep[i*3]   = e.bx + Math.sin(t*e.sp + e.ph)*e.rad;
     ep[i*3+1] = e.by + Math.sin(t*e.sp*0.7 + e.ph*1.4)*1.15;
     ep[i*3+2] = e.bz + Math.cos(t*e.sp*0.85 + e.ph)*e.rad;
   }
   emberGeo.attributes.position.needsUpdate = true;
 }
 for(const th of thermals){
   const d2t = (th.x-p.x)*(th.x-p.x) + (th.z-p.z)*(th.z-p.z);
   th.grp.visible = d2t < cullR2 * 1.25;
   if(!th.grp.visible) continue;
   for(const r of th.rings){
     const u = (r.ph + t*0.52) % 1;
     r.m.position.y = u * th.h;
     r.m.scale.setScalar(0.85 + Math.sin(u*Math.PI)*0.35);
     r.m.material.opacity = Math.sin(u*Math.PI)*0.28;
   }
 }
 // Animate Binocucom Clue-Bottle Sonar Ring & Sky-Beacon
 if(P.sonarRingT > 0){
   P.sonarRingT = Math.max(0, P.sonarRingT - dt);
   const u = 1 - P.sonarRingT / 0.72;
   sonarRing.scale.setScalar(0.8 + u*22.0);
   sonarRing.material.opacity = (1 - u)*0.72;
 } else sonarRing.material.opacity = 0;
 if(P.sonarT > 0 && P.sonarTarget){
   P.sonarT = Math.max(0, P.sonarT - dt);
   sonarBeacon.visible = P.sonarT > 0;
   sonarBeacon.position.set(P.sonarTarget.x, P.sonarTarget.y + 17, P.sonarTarget.z);
   sonarBeacon.rotation.y = t*2.4;
   sonarBeacon.material.opacity = Math.min(1, P.sonarT)*0.26*(0.75 + 0.25*Math.sin(t*7));
 } else sonarBeacon.visible = false;

 // --- Single-Draw-Call Batched Blue Parkour Sparkles (distance-culled for 60 FPS!) ---
 {
   const spArr = sparkleGeo.attributes.position.array;
   const spMax2 = (isLowGfx() ? 64 : 108) ** 2;
   for(let i=0;i<sparkleAnims.length;i++){
     const sa = sparkleAnims[i], idx = i*3;
     let sx, sy, sz;
     if(sa.type==='spireOrb'){
       const dx=sa.pos.x-p.x, dz=sa.pos.z-p.z;
       if(dx*dx+dz*dz > spMax2){spArr[idx+1]=-999; continue;}
       const a=t*2.1 + sa.ang;
       sx = sa.pos.x + Math.cos(a)*0.16; sy = sa.pos.y + 0.08 + Math.sin(t*3.8+sa.ph)*0.08; sz = sa.pos.z + Math.sin(a)*0.16;
     } else if(sa.type==='rail'){
       const u=(sa.u + t*sa.spd) % 1;
       sx = sa.a.x + (sa.b.x - sa.a.x)*u; sy = sa.a.y + (sa.b.y - sa.a.y)*u + 0.05 + Math.sin(t*5+sa.ph)*0.04; sz = sa.a.z + (sa.b.z - sa.a.z)*u;
       const dx=sx-p.x, dz=sz-p.z;
       if(dx*dx+dz*dz > spMax2){spArr[idx+1]=-999; continue;}
     } else {
       const dx=sa.x-p.x, dz=sa.z-p.z;
       if(dx*dx+dz*dz > spMax2){spArr[idx+1]=-999; continue;}
       const u=(sa.u + t*0.24) % 1, ang=t*2.6 + sa.ph;
       sx = sa.x + sa.nx*0.17 + Math.cos(ang)*0.09; sy = sa.botY + u*(sa.topY-sa.botY); sz = sa.z + sa.nz*0.17 + Math.sin(ang)*0.09;
     }
     spArr[idx]=sx; spArr[idx+1]=sy; spArr[idx+2]=sz;
   }
   sparkleGeo.attributes.position.needsUpdate = true;
   sparklePoints.material.opacity = 0.74 + 0.20*Math.sin(t*4.5);
   sparklePoints.material.size = (isLowGfx() ? 0.56 : 0.64) + 0.08*Math.sin(t*5.2);
 }
 if(P.nav.burstT>0){
   P.nav.burstT-=dt;
   const u=1-Math.max(0,P.nav.burstT)/0.22;
   snapBurst.scale.setScalar(0.35 + u*1.15);
   snapBurst.material.opacity=(1-u)*0.82;
 } else snapBurst.material.opacity=0;
 if(P.nav.mode!=='hang'){zipSpark.material.opacity=0;}
 if(!(P.nav.mode==='rail' && P.nav.grinding)){bootSpark.material.opacity=0;}
 if(P.nav.mode!=='hang' && !(P.nav.mode==='rail' && P.nav.grinding) && !(P.nav.mode==='pipe' && (P.nav.climbVel < -1.2 || P.nav.climbVel > 9.5))){SFX.setZip(0);}
 // Animate 30 Green Clue Bottles, touch-shatter check, proximity Sly 2 clink audio & flying glass shards!
 let nearBottleDist = 999;
 for(const bt of bottles){
   if(bt.got) continue;
   bt.g.rotation.y = t*1.7 + bt.ph;
   if(bt.grounded){
     bt.g.rotation.z = Math.sin(t*2.8 + bt.ph)*0.05;
     bt.g.position.y = bt.baseY;
   } else {
     bt.g.position.y = bt.baseY + Math.sin(t*3.0 + bt.ph)*0.14;
   }
   bt.glow.material.opacity = 0.30 + 0.24*Math.abs(Math.sin(t*3.4 + bt.ph));
   const dx=bt.g.position.x-P.pos.x, dy=(bt.g.position.y+0.48)-(P.pos.y+0.95), dz=bt.g.position.z-P.pos.z;
   const d2 = dx*dx + dy*dy + dz*dz;
   if(d2 < nearBottleDist) nearBottleDist = d2;
   // Touch / run / zip / jump through bottle shatters & collects it immediately!
   if(d2 < 1.55){
     shatterBottle(bt);
   }
 }
 // Subtle rhythmic Sly 2 glass clink-clink proximity audio cue when near an unbroken clue bottle!
 P.clinkT -= dt;
 if(P.clinkT <= 0 && nearBottleDist < 150){
   const distB = Math.sqrt(nearBottleDist);
   const vol = Math.max(0.012, (1 - distB/12.5)*0.055);
   SFX.bottleClink(vol);
   P.clinkT = 1.45 + (distB/12.5)*0.95;
 }
 // Update shattering emerald glass shards & floating clue scrolls
 for(let i=shards.length-1;i>=0;i--){
   const sh=shards[i];
   sh.age += dt;
   if(sh.age >= sh.dur){sh.m.material.dispose(); scene.remove(sh.m);shards.splice(i,1);continue;}
   sh.vy -= (sh.isPaper ? 4.5 : 22.0)*dt;
   sh.m.position.x += sh.vx*dt; sh.m.position.y += sh.vy*dt; sh.m.position.z += sh.vz*dt;
   sh.m.rotation.x += sh.rx*dt; sh.m.rotation.y += sh.ry*dt;
   const fade = 1 - sh.age/sh.dur;
   sh.m.material.opacity = fade * 0.92;
   if(!sh.isPaper) sh.m.scale.multiplyScalar(1 - dt*0.6);
 }

 if(P.hitSparkT>0){
   P.hitSparkT-=dt;
   const u=1-Math.max(0,P.hitSparkT)/0.21;
   hitSpark.scale.setScalar((0.58 + u*1.42) * (P.hitSparkScale || 1));
   hitSpark.material.opacity=(1-u)*0.96;
   hitSpark.material.rotation=u*2.1;
 } else {
   hitSpark.material.opacity=0;
   P.hitSparkScale = 1;
 }
 G.updateImpactSparks(dt);

 if(P.dustT>0){
   P.dustT-=dt;
   const u=1-Math.max(0,P.dustT)/0.24;
   dustRing.scale.setScalar(0.5 + u*1.9);
   dustRing.material.opacity=(1-u)*0.45;
 } else dustRing.material.opacity=0;

 if(P.hitPunch>0) P.hitPunch=Math.max(0, P.hitPunch-dt);
 if(P.nav.cd>0) P.nav.cd-=dt;
 if(P.nav.ledgeCd>0) P.nav.ledgeCd-=dt;


    G.frameMeta.activeTunnel = activeTunnel;
    return activeVault;
  }

  function updateLandmarksAndVaultDoors(dt, t, activeVault) {
    const p = P.pos;
    const nav = P.nav;
    const sp = Math.hypot(P.vel.x, P.vel.z);
    const cullR = isLowGfx() ? 66 : 118, cullR2 = cullR * cullR;
 // Animate Emerald-Gold Triple-Jump Aerial Shockwave Ring!
 if(P.tripleFx>0){
   P.tripleFx-=dt;
   const u=1-Math.max(0,P.tripleFx)/0.36;
   tripleRing.scale.setScalar(0.6 + u*3.1);
   tripleRing.material.opacity=(1-u)*0.88;
 } else tripleRing.material.opacity=0;

 // Animate Parisian Landmarks (Clocktower hands, Belfry Bell, Montmartre Windmill, Chimney Smoke & Opening Cooper Vault!)
 for(const ch of clockHands){ch.m.rotation.z = -t*0.18; ch.h.rotation.z = -t*0.015 - 1.1;}
 if(G.bellRingCd > 0) G.bellRingCd = Math.max(0, G.bellRingCd - dt);
 if(G.bellSwingAmp > 0) G.bellSwingAmp = Math.max(0, G.bellSwingAmp - dt*0.24);
 if(G.belfryBell) G.belfryBell.rotation.z = Math.sin(t*(1.4 + G.bellSwingAmp*4.8))*(0.16 + G.bellSwingAmp*0.88);
 if(G.bellWaveT > 0){
   G.bellWaveT = Math.max(0, G.bellWaveT - dt);
   const bu = 1 - G.bellWaveT/1.05;
   bellRingMesh.scale.setScalar(1.0 + bu*28.0);
   bellRingMesh.material.opacity = (1 - bu)*0.68;
 } else bellRingMesh.material.opacity = 0;
 if(window._windmillToy){
   if(window._windmillToy.cd > 0) window._windmillToy.cd = Math.max(0, window._windmillToy.cd - dt);
   if(window._windmillToy.t > 0) window._windmillToy.t = Math.max(0, window._windmillToy.t - dt);
   window._windmillToy.arm.rotation.x += ((window._windmillToy.t>0 ? 0.62 : -0.35) - window._windmillToy.arm.rotation.x)*(1-Math.exp(-8*dt));
 }
 if(G.moulinBlades) G.moulinBlades.rotation.z -= dt * ((window._windmillToy && window._windmillToy.t > 0) ? 2.65 : 0.58);
 for(const fp of flagpoles){
   const spinningThis = (nav.mode==='bar' && nav.obj===fp);
   fp.flag.rotation.y = Math.sin(t*(spinningThis ? 14.0 : 4.2) + fp.ph)*(spinningThis ? 0.44 : 0.22);
   fp.flag.rotation.x = Math.cos(t*(spinningThis ? 11.0 : 3.1) + fp.ph)*(spinningThis ? 0.22 : 0.10);
 }
 for(const hk of hooks){
   hk.g.rotation.z = Math.sin(t*1.65 + hk.ph)*0.045;
   hk.g.rotation.x = Math.cos(t*1.35 + hk.ph)*0.032;
   if(nav.mode==='hook' && nav.obj===hk){
     const apexGlow = smoothstep(Math.PI*0.42, Math.PI*0.75, Math.abs(nav.pendAng));
     hk.ring.scale.setScalar(1.0 + apexGlow*0.26);
   } else {
     hk.ring.scale.setScalar(1.0);
   }
 }
 // Animate Living Cel-Shaded Parisian Pigeons (calm when sneaking slowly, scatter upward if Sly sprints close!)
 {
   let spookedNow = false;
   for(const pg of pigeons){
     if(pg.state === 'perch'){
       const peck = Math.pow(Math.max(0, Math.sin(t*2.8 + pg.ph)), 10);
       pg.hd.position.y = 0.11 - peck*0.05;
       pg.hd.position.z = 0.12 + peck*0.04;
       pg.wL.rotation.z = 0; pg.wR.rotation.z = 0;
       const dxB = p.x - pg.g.position.x, dzB = p.z - pg.g.position.z, dyB = Math.abs(p.y - pg.homeY);
       if(dyB < 1.8 && (dxB*dxB + dzB*dzB) < 7.2 && sp > 3.4){
         pg.state = 'fly'; pg.flyT = 3.2 + Math.random()*1.4;
         const dB = Math.hypot(dxB, dzB) || 1;
         pg.vx = (-dxB/dB)*4.2 + (Math.random()-.5)*2.5;
         pg.vz = (-dzB/dB)*4.2 + (Math.random()-.5)*2.5;
         pg.vy = 4.6 + Math.random()*1.8;
         pg.g.rotation.y = Math.atan2(pg.vx, pg.vz);
         spookedNow = true;
       }
     } else {
       pg.flyT -= dt;
       const fl = Math.sin(t*26 + pg.ph)*0.85;
       pg.wL.rotation.z = fl; pg.wR.rotation.z = -fl;
       pg.g.position.x += pg.vx*dt; pg.g.position.y += pg.vy*dt; pg.g.position.z += pg.vz*dt;
       pg.vy *= Math.exp(-0.55*dt);
       if(pg.flyT <= 0){
         pg.state = 'perch';
         pg.g.position.set(pg.homeX, pg.homeY, pg.homeZ);
         pg.g.rotation.y = Math.random()*6.28;
       }
     }
   }
   if(spookedNow){
     SFX.pigeonScatter();
     for(const g of guards){
       if(!g.dead && g.alertT<=0 && !g.airborne && Math.abs(g.pos.y - p.y)<3.0 && Math.hypot(g.pos.x - p.x, g.pos.z - p.z) < 16.0){
         g._lureV.copy(p); g.lurePos = g._lureV;
         g.lureT = 3.6; g.waitT = 0;
       }
     }
   }
 }
 if(!isLowGfx()){
   for(const sm of smokePuffs){
     const d2s = (sm.bx-p.x)*(sm.bx-p.x) + (sm.bz-p.z)*(sm.bz-p.z);
     sm.sp.visible = d2s < cullR2;
     if(!sm.sp.visible) continue;
     const u=(sm.ph + t*0.14) % 1;
     sm.sp.position.set(sm.bx + Math.sin(t*0.9 + sm.ph*6)*0.45*u, sm.by + u*3.8, sm.bz + Math.cos(t*0.7 + sm.ph*5)*0.35*u);
     sm.sp.scale.setScalar(0.65 + u*1.9);
     sm.sp.material.opacity = Math.sin(u*Math.PI)*0.24;
   }
 }
 // Grand Cooper Vault Doors swing smoothly INWARD with stone-gate rumble when Sly approaches (always enterable!)
 const nearGate = (Math.hypot(p.x - 76.0, p.z - (-141.5)) < 16.0 && p.y > 19.0) || (activeVault && activeVault.grandCooper);
 const tgtVault = (nearGate || P.tripleUnlocked || (P.heist.active && P.heist.stage >= 2)) ? 1 : 0;
 if(tgtVault === 1 && !P.vaultGateWasOpen && nearGate){P.vaultGateWasOpen = true; SFX.vaultDoor(); P.camShake = Math.max(P.camShake, 0.10);}
 else if(tgtVault === 0 && G.vaultOpen < 0.15){P.vaultGateWasOpen = false;}
 G.vaultOpen += (tgtVault - G.vaultOpen)*(1 - Math.exp(-3.6*dt));
 if(G.vaultDoorL) G.vaultDoorL.rotation.y =  G.vaultOpen * 1.62;
 if(G.vaultDoorR) G.vaultDoorR.rotation.y = -G.vaultOpen * 1.62;
 if(G.vaultRelic){
   G.vaultRelic.rotation.y = t*(P.tripleUnlocked ? 2.4 : 1.1);
   G.vaultRelic.position.y = 28.6 + 2.05 + G.vaultOpen*0.42 + Math.sin(t*3.2)*0.14;
   G.vaultRelic.scale.setScalar(0.95 + G.vaultOpen*0.25);
   if(!P.relicFound && Math.hypot(p.x - COOPER_VAULT_POS.x, p.z - COOPER_VAULT_POS.z) < 2.8 && Math.abs(p.y - COOPER_VAULT_POS.y) < 2.6){
     P.relicFound = true;
     P.gold += 40; saveProgress();
     triggerSnapBurst(COOPER_VAULT_POS);
     SFX.allClues(); addStyle(4);
     showToast('ANCESTRAL COOPER RELIC DISCOVERED! +40 GOLD', 'em', 2.8);
     spawnPopup(_tmpV1.set(COOPER_VAULT_POS.x, COOPER_VAULT_POS.y+2.6, COOPER_VAULT_POS.z), 'HERITAGE +40G!', 'gd');
   }
 }
 const beamVis = (P.tripleUnlocked || (P.heist.active && P.heist.stage === 2)) ? 1 : 0.38;
 vaultBeam.material.opacity = beamVis * (0.14 + 0.05*Math.sin(t*3.6));
 vaultBeam.rotation.y = t*0.9;

  }

  function updateCompassAndHUD(dt, t, anyGuardAlert) {
    const p = P.pos;
    const nav = P.nav;
    const sp = G.frameMeta.sp;
    const mag = G.frameMeta.mag;
    const onNav = nav.mode !== 'none';
    const onSpire = nav.mode === 'spire';
    const onRail = nav.mode === 'rail';
    const onHang = nav.mode === 'hang';
    const onHook = nav.mode === 'hook';
    const onBar = nav.mode === 'bar';
    const onPipe = nav.mode === 'pipe';
    const onLedge = nav.mode === 'ledge';
    const onMantle = nav.mode === 'mantle';
    const canePulling = onNav && nav.snapT > 0 && nav.canePull > 0;
    const upAtk = P.atk > 0 && P.atkUp;
    const airAtk = P.atk > 0 && P.atkAir && !P.atkUp;
    const gndAtk = P.atk > 0 && !P.atkAir && !P.atkUp;
    const isSpin = P.atk > 0 && P.atkSpin;
    const isBackhand = !P.atkSpike && !isSpin && ((gndAtk && P.combo === 1) || (airAtk && P.airCombo === 1));
    const isFinisher = !isSpin && ((gndAtk && P.combo === 2) || (P.atk > 0 && P.atkSpike));
    const isSlidingNow = (nav.mode === 'rail' && nav.grinding) || (nav.mode === 'hang' && nav.obj && Math.abs(nav.obj.dir.y) > 0.04);
 // Dynamic Stealth/Heist Tension Pulse Audio
 const tension = (P.heist.active && P.heist.stage===3) ? 1.0 : ((inspector.engaged && !inspector.defeated) ? 0.85 : (anyGuardAlert ? 0.65 : 0));
 SFX.tickTension(dt, tension);

 // Update 3D-Projected Floating Action/Loot Popups
 for(let i=popups.length-1;i>=0;i--){
   const pp=popups[i]; pp.age += dt;
   if(pp.age >= pp.dur){pp.el.remove(); popups.splice(i,1); continue;}
   _popV.copy(pp.pos); _popV.y += pp.age*1.25;
   _popV.project(camera);
   if(_popV.z > 1){pp.el.style.opacity='0'; continue;}
   const sxP = (_popV.x*0.5 + 0.5)*innerWidth;
   const syP = (-_popV.y*0.5 + 0.5)*innerHeight;
   pp.el.style.left = sxP.toFixed(1)+'px';
   pp.el.style.top  = syP.toFixed(1)+'px';
   pp.el.style.opacity = String(Math.max(0, 1 - Math.pow(pp.age/pp.dur, 1.8)));
 }

 // --- FROSTED-GLASS TOP COMPASS RIBBON ---
 {
   _elComp.classList.toggle('hide', P.bino);
   _elComp.classList.toggle('underHeist', P.heist.active);
   if(!P.bino){
     const camFwdX = -Math.sin(G.camYaw), camFwdZ = -Math.cos(G.camYaw);
     const camAng  = Math.atan2(camFwdX, -camFwdZ);
     const deg = Math.round(((camAng*180/Math.PI)+360)%360);
     const dirs=['N','NE','E','SE','S','SW','W','NW'];
     const cLbl = String(deg).padStart(3,'0')+'° '+dirs[Math.round(deg/45)%8];
     if(_hudC.compL!==cLbl){_hudC.compL=cLbl; _elCompLbl.textContent=cLbl;}
     let pipsHtml='';
     const addPip=(tx,tz,cls)=>{
       const ang = Math.atan2(tx - p.x, -(tz - p.z));
       const diff = wrap(ang - camAng);
       const pct = 50 + (diff / 1.25) * 46;
       if(pct >= 4 && pct <= 96) pipsHtml += '<span class="cpip '+cls+'" style="left:'+pct.toFixed(1)+'%"></span>';
     };
     addPip(COOPER_VAULT_POS.x, COOPER_VAULT_POS.z, 'vlt');
     addPip(vanPos.x, vanPos.z, 'van');
     if(!inspector.defeated) addPip(inspector.pos.x, inspector.pos.z, 'boss');
     for(const sn of snipers) if(!sn.dead && sn.state==='lock') addPip(sn.pos.x, sn.pos.z, 'boss');
     if(P.heist.active && P.heist.type==='rings' && DASH_COORDS[P.heist.ringIdx]){
       addPip(DASH_COORDS[P.heist.ringIdx][0], DASH_COORDS[P.heist.ringIdx][2], 'vlt');
     }
     if(P.heist.active && P.heist.type==='vault' && P.heist.stage===1){
       for(const sl of searchlights) if(sl.active) addPip(sl.rx, sl.rz, 'rly');
     }
     if(P.heist.active && P.heist.type==='tunnels' && P.heist.stage===1){
       for(const cr of crates) if(cr.isSafe && cr.y < -5 && cr.x > -42 && cr.x < 12 && !cr.broken) addPip(cr.x, cr.z, 'safe');
     }
     if(P.heist.active && P.heist.type==='clockwork' && P.heist.stage===1) addPip(78.0, -28.0, 'safe');
     if(P.heist.active && P.heist.type==='museum' && P.heist.stage===1) addPip(-34.0, -28.0, 'safe');
     if(P.heist.active && P.heist.type==='snipers'){
       for(const sn of snipers) if(!sn.dead) addPip(sn.pos.x, sn.pos.z, 'boss');
     }
     if(P.sonarT>0 && P.sonarTarget) addPip(P.sonarTarget.x, P.sonarTarget.z, 'snr');
     for(const tm of tagMarkers){const tp=tm.getPos(); addPip(tp.x, tp.z, 'tag');}
     if(_hudC.compP!==pipsHtml){_hudC.compP=pipsHtml; _elCompTrk.innerHTML=pipsHtml;}
   }
 }

 // --- ZERO-CHURN CACHED HUD ---
 const jbLbl = onLedge ? 'MANTLE' : 'JUMP';
 if(_hudC.jb!==jbLbl){_hudC.jb=jbLbl; jb.setAttribute('aria-label', jbLbl);}
 const gTxt = '● ' + P.gold;
 if(_hudC.gold!==gTxt){_hudC.gold=gTxt; _elGold.textContent=gTxt;}
 const stRank = P.styleCombo>=22?' ★':(P.styleCombo>=16?' S':(P.styleCombo>=12?' A':(P.styleCombo>=8?' B':(P.styleCombo>=5?' C':' D'))));
 const stTxt = P.styleCombo >= 2 ? ('×'+P.styleCombo+stRank) : '';
 if(_hudC.style!==stTxt){_hudC.style=stTxt; _elStyle.textContent=stTxt;}
 const suTxt = P.surgeT > 0 ? ('★ '+Math.ceil(P.surgeT)+'s') : '';
 if(_hudC.surge!==suTxt){_hudC.surge=suTxt; _elSurge.textContent=suTxt;}
 {
   _elSmoke.classList.toggle('cd', P.smokeCd > 0);
   const sbH = P.smokeCd > 0 ? ('SMOKE<br>'+Math.ceil(P.smokeCd)+'s') : 'SMOKE<span class="kh"><br>[G]</span>';
   if(_hudC.sb!==sbH){_hudC.sb=sbH; _elSmoke.innerHTML=sbH;}
   _elLure.classList.toggle('cd', P.lureCd > 0);
   _elSneak.classList.toggle('on', P.sneakToggle || P.sneakHeld);
   const lWord = P.upg.alarm ? 'ALARM' : 'LURE';
   const lbH = P.lureCd > 0 ? (lWord+'<br>'+Math.ceil(P.lureCd)+'s') : (lWord+'<span class="kh"><br>[R]</span>');
   if(_hudC.lb!==lbH){_hudC.lb=lbH; _elLure.innerHTML=lbH;}
 }
 const pipeBoostSpd = onPipe ? Math.abs(nav.climbVel) : 0;
 const navLabel = nav.mode==='cannon' ? 'Cannon Fuse' : (nav.mode==='wall' ? (nav.wallPeek ? 'Corner Peek' : 'Wall Sneak') : (nav.mode==='barrel' ? 'Barrel Stealth' : (canePulling ? 'Cane Hook!' : (nav.mode==='takedown' ? 'Dive Takedown!' : (onBar ? 'Pole Spin!' : (onHook ? 'Lamp Swing!' : (onSpire ? 'Spire Perch' : (onRail ? (nav.grinding?'Boot Slide':(G.rbHeld && sp>6.5 ? 'Wire Sprint':'Tightrope')) : (onHang ? (Math.abs(nav.obj.dir.y)>0.04?'Cane Zipline':(Math.abs(nav.pendAng)>0.16?'Wire Swing':'Cane Hang')) : (onPipe ? (nav.climbVel < -10.5 ? 'Power Slide!' : (nav.climbVel < -0.8 ? 'Pipe Slide' : (nav.climbVel > 9.5 ? 'Pipe Boost!' : 'Climbing Pipe'))) : (onLedge ? (nav.cornerT>0?'Corner Wrap':(nav.shimmyDir?'Ledge Shimmy':'Ledge Hang')) : (onMantle ? 'Mantling' : (P.gliding ? (G.rbHeld ? 'Turbo Dash' : (P.upg.glider?'Turbo Glide':'Paragliding')) : '')))))))))))));
 const atkLabel = upAtk ? 'Up-Hit' : (P.atk>0 && P.atkSpin ? 'Cane Cyclone!' : (P.atk>0 && P.atkSpike ? 'Slam Spike!' : (airAtk ? 'Air Slash' : (gndAtk ? (isFinisher ? 'Slam!' : (isBackhand ? 'Backhand' : 'Swing')) : ''))));
 const speedOp = (!P.bino && (isSlidingNow || P.gliding || P.ballRoll || (onRail && !nav.grinding && G.rbHeld && sp > 9.5) || (pipeBoostSpd > 10.5) || (!P.grounded && sp > 13.0))) ? Math.min(0.92, Math.max(pipeBoostSpd > 10.5 ? (pipeBoostSpd - 10.0)/13.0 : 0, (P.gliding && G.rbHeld) ? 0.52 : 0, (sp - 12.2)/8.5)) : 0;
 _elSpdFx.style.opacity = speedOp > 0.02 ? speedOp.toFixed(2) : '0';
 const snStrafing = P.sneakW > 0.45 && sp > 0.25 && ((P.vel.x*Math.sin(P.face) + P.vel.z*Math.cos(P.face))/sp) < 0.35;
 const sTxt = (P.bino ? 'Binocucom' : (P.ballRoll ? (sp>20 ? 'Turbo Ball!' : 'Ball Roll!') : (P.rollT>0 ? (P.upg.roll?'Shadow Roll!':'Dodge Roll') : (P.diving ? 'Dive-Slam!' : (atkLabel || navLabel || (P.pivotT>0 ? 'Pivot Turn!' : (P.skidT>0 ? 'Skid Stop' : (P.stealthed ? 'Smoke Stealth' : (P.shadowCover ? 'Shadow Sneak' : (!P.grounded?(P.jumps>=3?'Triple Jump!':(P.jumps===2?'Double jump':P.vel.y>0?'Jumping':'Falling')):(P.sneakW>0.45?(snStrafing?'Sneak Strafe':(sp>0.2?'Sneaking':'Sneak Crouch')):(mag?(sp>5.6?'Running':'Walking'):'Idle'))))))))))));
 if(_hudC.state!==sTxt){_hudC.state=sTxt; _elState.textContent=sTxt;}
 const spTxt = sp.toFixed(1)+' m/s';
 if(_hudC.speed!==spTxt){_hudC.speed=spTxt; _elSpeed.textContent=spTxt;}
 const cTxt = P.coins+'/'+bottles.length;
 if(_hudC.clue!==cTxt){_hudC.clue=cTxt; _elClue.textContent=cTxt;}
 const kTxt = P.koCount>0 ? ('⚡ '+P.koCount+'/'+guards.length) : '';
 if(_hudC.guard!==kTxt){_hudC.guard=kTxt; _elGuard.textContent=kTxt;}
 {
   _elSlyM.classList.toggle('hide', P.bino);
   _elSlyM.classList.toggle('lowHp', P.hp <= 1);
   const hpKey = P.hp + '/' + P.maxHp;
   if(_hudC.hp !== hpKey){
     _hudC.hp = hpKey;
     const hf = Math.max(0, Math.min(1, P.hp / Math.max(1, P.maxHp)));
     if(hf <= 0.001){
       _elHpArc.setAttribute('d', '');
     } else {
       // Upper 288° arc: sweeps clockwise from 126° (bottom-left) over the top to 54° (bottom-right)!
       const a0 = 126 * Math.PI/180;
       const span = 288 * hf * Math.PI/180;
       const a1 = a0 + span;
       const x0 = (110 + 145*Math.cos(a0)).toFixed(1), y0 = (62 + 145*Math.sin(a0)).toFixed(1);
       const x1 = (110 + 145*Math.cos(a1)).toFixed(1), y1 = (62 + 145*Math.sin(a1)).toFixed(1);
       const large = span > Math.PI ? 1 : 0;
       _elHpArc.setAttribute('d', 'M 110,62 L '+x0+','+y0+' A 145,145 0 '+large+',1 '+x1+','+y1+' Z');
     }
   }
   const maxJ = P.tripleUnlocked ? 3 : 2;
   const jLeft = Math.max(0, maxJ - P.jumps);
   const jKey = jLeft + '/' + maxJ;
   if(_hudC.pips !== jKey){
     _hudC.pips = jKey;
     const jf = jLeft / maxJ;
     if(jf <= 0.001){
       _elJumpArc.setAttribute('d', '');
     } else {
       // Wider lower 116° orange wedge: fills left-to-right from 148° (bottom-left) counter-clockwise toward 32° (bottom-right)!
       const a0 = 148 * Math.PI/180;
       const a1 = (148 - 116*jf) * Math.PI/180;
       const x0 = (110 + 145*Math.cos(a0)).toFixed(1), y0 = (62 + 145*Math.sin(a0)).toFixed(1);
       const x1 = (110 + 145*Math.cos(a1)).toFixed(1), y1 = (62 + 145*Math.sin(a1)).toFixed(1);
       _elJumpArc.setAttribute('d', 'M 110,62 L '+x0+','+y0+' A 145,145 0 0,0 '+x1+','+y1+' Z');
     }
   }
 }
 // Zero-Churn Boss Health Bar (only appears when actively dueling or pursued by Inspector Foxx!)
 {
   const showBoss = !P.bino && !inspector.defeated && inspector.engaged;
   _elBoss.classList.toggle('on', showBoss);
   _elBoss.classList.toggle('underHeist', P.heist.active);
   if(showBoss){
     const cRegen = (inspector.regenIdleT >= 10.0 && inspector.hp < inspector.maxHp);
     const bTxt = (cRegen ? 'REGEN · ' : (inspector.phase===2 ? 'AIR SUPPORT · ' : '')) + inspector.hp + '/' + inspector.maxHp;
     const bPct = Math.round((inspector.hp / inspector.maxHp) * 100);
     _elBossFill.classList.toggle('regen', cRegen);
     if(_hudC.bossHp!==bTxt){_hudC.bossHp=bTxt; _elBossTxt.textContent=bTxt;}
     if(_hudC.bossPct!==bPct){_hudC.bossPct=bPct; _elBossFill.style.width=bPct+'%';}
   }
 }
 if(G.msgT>0){G.msgT-=dt;if(G.msgT<=0)say('')}
  }

  Object.assign(G, {
    _scanV, _hudC, _elSpdFx,
    renderThiefNet, toggleThiefNet,
    triggerClueSonar, toggleBinocucom, tagBinocucomTarget,
    toggleJobBoard, startJob, toggleHeistJob, advanceHeistRelay,
    updateWorldAndMissions, updateDistrictAndWorld,
    updateLandmarksAndVaultDoors, updateCompassAndHUD,
  });
}
