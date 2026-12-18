// Sloppy Sly — Cane Combos, Air/Uppercut/Spin Attacks, Parries, Gadgets, Pickpocketing & Takedowns
import { SFX } from '../audio.js';

export function initCombat(G) {
  const {
    T, scene, world, solids, P,
    ATK_DUR, ATK_FIN_DUR, ATK_AIR_DUR, ATK_UP_DUR,
    goldM, goldEdgeM, ironM, addInkOutline, sparkleTex,
    gb, swBtn, _tmpV1, _tmpV2, wrap,
    setCaneBack, triggerDust, showToast, spawnPopup, addStyle, saveProgress, hurtPlayer,
    triggerSmear, clearTrail, hitSpark, spawnImpactSparks, snapBurst, slamRing, smokeRing, lureRing, smokePuffTex,
    smokeClouds, lureCoins, coinGeo, coinMat,
    guards, snipers, inspector, foxBolts, blimpMines, damageInspector, koCrowSniper,
    bottles, shards, shardGeo, shatterBottle, crates, splinters, splinterGeo, splinterWoodM, splinterGoldM, lootCoins, spawnLootCoins, healthCharms, spawnHealthCharm,
    searchlights, vaults, exteriorLasers, museumArtifacts, fireworkCrates, fwRockets,
    bellPos, bellRingMesh,
  } = G;

  const fwRocketGeo = new T.SphereGeometry(0.16, 6, 6);

// Unified combat impact feedback: radial 3D spark burst, tinted comic starburst, hit-stop, directional camera recoil & FOV punch
function triggerCombatImpact(x, y, z, col=0xffe478, sparkCnt=9, sparkSpd=6.8, stopDur=0.044, shake=0.14, recoil=0.22, fovKick=-1.6, scale=1.05){
  hitSpark.position.set(x, y, z);
  hitSpark.material.color.setHex(col);
  P.hitSparkT = Math.max(P.hitSparkT, 0.21);
  P.hitSparkScale = Math.max(P.hitSparkScale, scale);
  P.hitPunch = Math.max(P.hitPunch, 0.14);
  if(stopDur > 0){
    P.hitStop = Math.max(P.hitStop, stopDur);
    P.hitStopMax = Math.max(0.03, P.hitStop);
  }
  if(shake > 0) P.camShake = Math.max(P.camShake, shake);
  if(recoil !== 0){
    const fxI = Math.sin(P.face), fzI = Math.cos(P.face);
    P.camKickX = Math.max(-0.55, Math.min(0.55, P.camKickX - fxI * recoil));
    P.camKickZ = Math.max(-0.55, Math.min(0.55, P.camKickZ - fzI * recoil));
  }
  if(fovKick !== 0) P.camFovKick = Math.max(-4.5, Math.min(3.5, Math.min(P.camFovKick, fovKick)));
  spawnImpactSparks(x, y, z, col, sparkCnt, sparkSpd, scale);
}

// Acrobatic Dodge-Roll / Shadow Roll (Triggered by ROLL/GLIDE button or C/Shift while grounded!)
function startDodgeRoll(){
  if(P.bino || P.tnOpen || !P.grounded || P.nav.mode!=='none' || P.rollT>0 || P.rollCd>0) return;
  const shadow = !!P.upg.roll;
  P.sneakToggle = false;
  P.rollDur = shadow ? 0.38 : 0.34;
  P.rollT   = P.rollDur;
  P.rollCd  = shadow ? 0.50 : 0.62;
  P.invulnT = shadow ? 0.44 : 0.28;
  P.atk = 0; P.atkUp = false; P.atkAir = false; P.atkBuf = 0; P.atkBufType = ''; clearTrail();
  P.rollDirX = Math.sin(P.face); P.rollDirZ = Math.cos(P.face);
  const spd = shadow ? 17.5 : 14.8;
  P.vel.x = P.rollDirX * spd; P.vel.z = P.rollDirZ * spd;
  triggerDust(P.pos.x, P.pos.y, P.pos.z, shadow ? 1.25 : 0.9);
  if(shadow){
    snapBurst.position.set(P.pos.x, P.pos.y+0.5, P.pos.z);
    snapBurst.material.color.setHex(0xb876ff);
    P.nav.burstT = 0.22;
  }
  SFX.roll(shadow);
  addStyle(1);
}

// Guard Pickpocket Cane-Snag (Classic Sly Cooper stealth loot!)
function stealMuseumArtifact(art){
  if(!art || art.stolen) return;
  art.stolen = true;
  art.artG.visible = false;
  art.caseM.visible = false;
  P.gold += 25; saveProgress();
  P.gadgetAnim = 'pick'; P.gadgetDur = 0.28; P.gadgetT = 0.28;
  spawnLootCoins(art.x, art.y + 0.8, art.z, 6);
  G.triggerSnapBurst(_tmpV1.set(art.x, art.y + 1.5, art.z));
  SFX.treasure(); addStyle(3);
  showToast('STOLEN: '+art.name.toUpperCase()+'! +25G', 'em', 2.2);
  spawnPopup(_tmpV1.set(art.x, art.y + 2.4, art.z), '+25G ARTIFACT!', 'gd');
}
function doPickpocket(g){
  if(!g || g.dead || !g.hasLoot) return;
  g.hasLoot = false;
  if(g.pouch) g.pouch.visible = false;
  P.pickCount++;
  const reward = g.heavy ? 25 : 15;
  P.gold += reward;
  saveProgress();
  // Face the guard cleanly & trigger right-hand golden cane snag animation!
  P.face = Math.atan2(g.pos.x - P.pos.x, g.pos.z - P.pos.z);
  P.gadgetAnim = 'pick'; P.gadgetDur = 0.30; P.gadgetT = 0.30;
  spawnLootCoins(g.pos.x, g.pos.y + 0.6, g.pos.z, g.heavy ? 6 : 4);
  if(P.hp < P.maxHp) spawnHealthCharm(g.pos.x, g.pos.y + 0.2, g.pos.z);
  snapBurst.position.set(g.pos.x, g.pos.y + 0.95, g.pos.z);
  snapBurst.material.color.setHex(0xffdf58);
  P.nav.burstT = 0.24;
  spawnImpactSparks(g.pos.x, g.pos.y + 1.0, g.pos.z, 0xffe466, 8, 5.4, 0.95);
  SFX.pickpocket();
  addStyle(2);
  showToast('PICKPOCKET! +'+reward+' GOLD', 'em', 1.65);
  spawnPopup(_tmpV1.set(g.pos.x, g.pos.y + 2.0, g.pos.z), 'LOOT +'+reward+'G', 'gd');
}

// Thief Gadget 1: Smoke Bomb Escape (G / SMOKE)
function useSmokeBomb(){
  if(P.bino || P.tnOpen || P.smokeCd > 0) return;
  const mg = !!P.upg.gadgets;
  P.smokeCd = mg ? 4.5 : 7.0;
  P.gadgetAnim = 'smoke'; P.gadgetDur = 0.30; P.gadgetT = 0.30;
  const origin = P.pos.clone();
  const puffs=[];
  for(let i=0;i<14;i++){
    const sp=new T.Sprite(new T.SpriteMaterial({map:smokePuffTex,transparent:true,opacity:0.78,depthWrite:false}));
    const a=(i/14)*Math.PI*2 + Math.random()*0.4, rad=0.5+Math.random()*2.8;
    sp.position.set(origin.x + Math.cos(a)*rad*0.35, origin.y + 0.5 + Math.random()*0.8, origin.z + Math.sin(a)*rad*0.35);
    sp.scale.setScalar(1.6 + Math.random()*1.4);
    scene.add(sp);
    puffs.push({sp, tx:origin.x+Math.cos(a)*rad, ty:origin.y+1.0+Math.random()*2.2, tz:origin.z+Math.sin(a)*rad, sc:2.2+Math.random()*2.0});
  }
  smokeClouds.push({x:origin.x, y:origin.y, z:origin.z, r:mg?8.0:6.2, age:0, dur:mg?5.2:4.2, puffs});
  smokeRing.position.set(origin.x, origin.y+0.08, origin.z);
  smokeRing.scale.setScalar(0.5); P.smokeRingT = 0.45;
  P.camShake = Math.max(P.camShake, 0.14);
  SFX.smokeBomb();
  // Immediately blind & confuse any nearby guard!
  let blinded=0;
  for(const g of guards){
    if(g.dead) continue;
    if(Math.hypot(g.pos.x-origin.x, g.pos.z-origin.z) < (mg?8.6:6.8) && Math.abs(g.pos.y-origin.y) < 3.0){
      g.alertT = 0; g.radioT = 0; g.radioAlertT = 0; g.radioTarget = null; g.atkState='none'; if(g.teleRing) g.teleRing.visible=false;
      g.stunT = Math.max(g.stunT, 1.45);
      g.lureT = 2.6; g.lurePos = origin.clone();
      blinded++;
    }
  }
  showToast(blinded>0 ? ('SMOKE VANISH! ('+blinded+' BLINDED)') : 'SMOKE SCREEN!', 'cy', 1.5);
  // Smoke cloud & ring provide visual cue
}

// Sculpted Wind-Up Brass Alarm Clock Decoy (shared geometries, zero GPU leaks!)
const alarmClockGeos=(()=>{
  const body=new T.CylinderGeometry(0.20, 0.20, 0.14, 14); body.rotateX(Math.PI/2);
  const face=new T.CircleGeometry(0.16, 12); face.translate(0, 0, 0.075);
  const bell=new T.SphereGeometry(0.085, 8, 6);
  const key=new T.BoxGeometry(0.12, 0.04, 0.03);
  const faceM=new T.MeshBasicMaterial({color:0xfff6d8});
  return {body, face, bell, key, faceM};
})();
function makeAlarmClockMesh(){
  const g=new T.Group();
  const cb=new T.Mesh(alarmClockGeos.body, goldM); addInkOutline(cb,0.008); g.add(cb);
  g.add(new T.Mesh(alarmClockGeos.face, alarmClockGeos.faceM));
  const bL=new T.Mesh(alarmClockGeos.bell, goldEdgeM); bL.position.set(-0.15, 0.17, 0); addInkOutline(bL,0.006); g.add(bL);
  const bR=new T.Mesh(alarmClockGeos.bell, goldEdgeM); bR.position.set( 0.15, 0.17, 0); addInkOutline(bR,0.006); g.add(bR);
  const kM=new T.Mesh(alarmClockGeos.key, ironM); kM.position.set(0, 0, -0.09); g.add(kM);
  return g;
}

// Thief Gadget 2: Golden Coin Lure / Wind-Up Alarm-Clock Decoy (R / LURE)
function throwLureCoin(){
  if(P.bino || P.tnOpen || P.lureCd > 0) return;
  const isAlarm = !!P.upg.alarm;
  P.lureCd = P.upg.gadgets ? (isAlarm ? 3.2 : 2.0) : (isAlarm ? 4.8 : 3.5);
  P.gadgetAnim = 'lure'; P.gadgetDur = 0.26; P.gadgetT = 0.26;
  const fx_=Math.sin(P.face), fz_=Math.cos(P.face);
  const m = isAlarm ? makeAlarmClockMesh() : new T.Mesh(coinGeo, coinMat);
  if(!isAlarm) m.scale.setScalar(1.35);
  m.position.set(P.pos.x + fx_*0.45, P.pos.y + 1.35, P.pos.z + fz_*0.45);
  scene.add(m);
  lureCoins.push({
    m, isAlarm, vx:fx_*11.0 + P.vel.x*0.35, vy:5.0, vz:fz_*11.0 + P.vel.z*0.35,
    landed:false, age:0, dur:isAlarm ? 6.4 : 4.4, pulseT:0, tickT:0, pulses:0, groundY:P.pos.y
  });
  SFX.coinToss();
  // Lure toss feedback handled by SFX & animation
}


// Glider Cane Dive-Slam (Press SWING while Paragliding!)
function startDiveSlam(){
  if(P.gliding) G.setGlide(false);
  P.diving = true;
  P.atk = 0.55; P.atkDur = 0.55; P.atkAir = true; P.atkUp = false;
  P.airSlamPrimed = 0.85;
  P.hitSet.clear();
  P.vel.x *= 0.45; P.vel.z *= 0.45;
  P.vel.y = -21.5;
  clearTrail();
  SFX.diveStart();
  // Dive-slam feedback handled by SFX & smear
}


function findTakedownTarget(){
  if((P.nav.mode!=='spire' && P.nav.mode!=='rail') || P.nav.snapT>0 || P.bino) return null;
  let best=null, bestSc=1e9;
  for(const g of guards){
    if(g.dead || g.alertT>0 || g.airborne) continue;
    const dy = P.pos.y - g.pos.y;
    if(dy < 1.0 || dy > 10.5) continue;
    const hd = Math.hypot(g.pos.x - P.pos.x, g.pos.z - P.pos.z);
    if(hd < 7.2){
      const sc = hd + Math.abs(dy - 4.0)*0.3;
      if(sc < bestSc){bestSc=sc; best={kind:'guard', obj:g, pos:g.pos};}
    }
  }
  for(const sn of snipers){
    if(sn.dead || sn.state==='lock') continue;
    const dy = P.pos.y - sn.pos.y;
    if(dy < 0.8 || dy > 10.5) continue;
    const hd = Math.hypot(sn.pos.x - P.pos.x, sn.pos.z - P.pos.z);
    if(hd < 7.2){
      const sc = hd + Math.abs(dy - 3.5)*0.3;
      if(sc < bestSc){bestSc=sc; best={kind:'sniper', obj:sn, pos:sn.pos};}
    }
  }
  return best;
}

function startDiveTakedown(td){
  if(!td) return;
  P.diving = false; P.rollT = 0; P.atk = 0; P.atkAir = false; P.atkUp = false;
  P.nav.mode = 'takedown';
  P.nav.obj  = td;
  P.nav.from.copy(P.pos);
  P.nav.to.set(td.pos.x, td.pos.y + 0.04, td.pos.z);
  P.nav.snapDur = 0.28;
  P.nav.snapT   = 0.28;
  P.nav.grinding = false;
  P.vel.set(0,0,0);
  P.face = Math.atan2(td.pos.x - P.pos.x, td.pos.z - P.pos.z);
  setCaneBack(false);
  clearTrail();
  SFX.diveStart();
}


function softFaceCombatTarget(){
  if(P.nav.mode!=='none') return;
  const fx_=Math.sin(P.face), fz_=Math.cos(P.face);
  let bestAng=null, bestSc=1e9;
  // Priority Tier 1: Active enemies (Inspector Foxx, Guards, Crow Snipers — alerted/locking threats get a crisp priority edge!)
  if(!inspector.defeated && inspector.state!=='leap'){
    const dx=inspector.pos.x-P.pos.x, dz=inspector.pos.z-P.pos.z, d=Math.hypot(dx,dz);
    if(d>=0.2 && d<=4.2 && Math.abs(inspector.pos.y-P.pos.y)<=2.8){
      const dot=(dx*fx_+dz*fz_)/d;
      if(dot>0.50){const sc=d*(1.25-dot*0.35)-0.6; if(sc<bestSc){bestSc=sc; bestAng=Math.atan2(dx,dz);}}
    }
  }
  for(const g of guards){
    if(g.dead) continue;
    const dx=g.pos.x-P.pos.x, dz=g.pos.z-P.pos.z, d=Math.hypot(dx,dz);
    const maxDyG = (g.airborne && g.launchedT > 0) ? 5.2 : 2.6;
    if(d<0.2 || d>4.5 || Math.abs(g.pos.y-P.pos.y)>maxDyG) continue;
    const dot=(dx*fx_+dz*fz_)/d;
    const minDot = d < 2.6 ? 0.36 : 0.52;
    if(dot>minDot){
      const threatBonus = (g.airborne && g.launchedT>0) ? 1.15 : ((g.alertT>0 || g.radioT>0) ? 0.60 : 0);
      const sc = d*(1.25 - dot*0.35) - threatBonus;
      if(sc<bestSc){bestSc=sc; bestAng=Math.atan2(dx,dz);}
    }
  }
  for(const sn of snipers){
    if(sn.dead) continue;
    const dx=sn.pos.x-P.pos.x, dz=sn.pos.z-P.pos.z, d=Math.hypot(dx,dz);
    if(d<0.2 || d>4.2 || Math.abs(sn.pos.y-P.pos.y)>2.6) continue;
    const dot=(dx*fx_+dz*fz_)/d;
    if(dot>(d<2.4 ? 0.40 : 0.52)){
      const sc = d*(1.25 - dot*0.35) - (sn.state==='lock' ? 0.55 : 0);
      if(sc<bestSc){bestSc=sc; bestAng=Math.atan2(dx,dz);}
    }
  }
  // Priority Tier 2 (only if no enemy is in strike cone): Clue Bottles, Relays, Crates & Safes!
  if(bestAng===null){
    for(const bt of bottles){
      if(bt.got) continue;
      const dx=bt.g.position.x-P.pos.x, dz=bt.g.position.z-P.pos.z, d=Math.hypot(dx,dz);
      if(d<0.2 || d>3.3 || Math.abs(bt.g.position.y-P.pos.y)>2.4) continue;
      const dot=(dx*fx_+dz*fz_)/d;
      if(dot>0.65 && d<bestSc){bestSc=d; bestAng=Math.atan2(dx,dz);}
    }
    for(const cr of crates){
      if(cr.broken) continue;
      const dx=cr.x-P.pos.x, dz=cr.z-P.pos.z, d=Math.hypot(dx,dz);
      if(d<0.2 || d>3.2 || Math.abs(cr.y-P.pos.y)>2.2) continue;
      const dot=(dx*fx_+dz*fz_)/d;
      if(dot>0.68 && (d+0.35)<bestSc){bestSc=d+0.35; bestAng=Math.atan2(dx,dz);}
    }
    for(const sl of searchlights){
      if(!sl.active) continue;
      const dx=sl.rx-P.pos.x, dz=sl.rz-P.pos.z, d=Math.hypot(dx,dz);
      if(d<0.2 || d>3.4 || Math.abs((sl.ry+0.7)-P.pos.y)>2.4) continue;
      const dot=(dx*fx_+dz*fz_)/d;
      if(dot>0.62 && (d+0.25)<bestSc){bestSc=d+0.25; bestAng=Math.atan2(dx,dz);}
    }
    for(const fw of fireworkCrates){
      if(fw.cd>0) continue;
      const dx=fw.x-P.pos.x, dz=fw.z-P.pos.z, d=Math.hypot(dx,dz);
      if(d<0.2 || d>3.3 || Math.abs((fw.y+0.7)-P.pos.y)>2.4) continue;
      const dot=(dx*fx_+dz*fz_)/d;
      if(dot>0.64 && (d+0.3)<bestSc){bestSc=d+0.3; bestAng=Math.atan2(dx,dz);}
    }
    for(const v of vaults){
      if(!(v.broken || v.grandCooper) || v.safeBroken) continue;
      const sBaseY = (v.safeY !== undefined) ? v.safeY : v.floorY;
      const dx=v.safeX-P.pos.x, dz=v.safeZ-P.pos.z, d=Math.hypot(dx,dz);
      if(d<0.2 || d>3.5 || Math.abs((sBaseY+1.0)-(P.pos.y+0.8))>2.4) continue;
      const dot=(dx*fx_+dz*fz_)/d;
      if(dot>0.62 && (d+0.2)<bestSc){bestSc=d+0.2; bestAng=Math.atan2(dx,dz);}
    }
  }
  if(bestAng!==null) P.face += wrap(bestAng - P.face) * 0.76;
}

function hasLaunchedGuardInFront(){
  const fx_=Math.sin(P.face), fz_=Math.cos(P.face);
  for(const g of guards){
    if(g.dead || !g.airborne || g.launchedT <= 0) continue;
    const dx=g.pos.x - P.pos.x, dz=g.pos.z - P.pos.z, d=Math.hypot(dx,dz);
    const yDiff=(g.pos.y + 0.8) - (P.pos.y + 0.8);
    if(d < 4.5 && yDiff > -2.0 && yDiff < 5.0 && (d < 1.95 || (dx*fx_ + dz*fz_) > d*0.10)) return true;
  }
  return false;
}
function startGroundSwing(fromCancel=false){
  P.rollT=0;
  softFaceCombatTarget();
  const isSpike = hasLaunchedGuardInFront();
  // Seamless 3-Hit Sly Cooper Combo: 0 = Forehand Sweep -> 1 = Backhand Sweep -> 2 = Overhead Finisher (or Spike Slam on launched enemies!)
  P.combo = isSpike ? 2 : (P.comboWin > 0 ? ((P.combo + 1) % 3) : 0);
  P.atkDur = (P.combo===2 || isSpike) ? ATK_FIN_DUR : ATK_DUR;
  P.atk = P.atkDur;
  P.atkAir = false;
  P.atkUp = false;
  P.atkSpike = isSpike; P.atkSpin = false;
  P.hitDone = false;
  G.smearFired = false;
  P.hitSet.clear();
  P.comboWin = P.atkDur + 0.62;
  P.idleT = 0; P.idleAct = 0;
  if(P.grounded && P.nav.mode==='none' && !P.sneaking){
    const fxL=Math.sin(P.face), fzL=Math.cos(P.face);
    const aheadG = G.groundAt(P.pos.x + fxL*0.86, P.pos.z + fzL*0.86, P.pos.y + 0.65);
    if(aheadG && aheadG._hitY >= P.pos.y - 0.55){
      const lunge = (P.combo===2 || isSpike) ? 4.8 : (P.combo===1 ? 3.4 : 3.0);
      const curFwd = P.vel.x*fxL + P.vel.z*fzL;
      if(curFwd < lunge){
        P.vel.x += fxL*(lunge - curFwd)*0.78;
        P.vel.z += fzL*(lunge - curFwd)*0.78;
      }
    }
  }
  if(!fromCancel) clearTrail();
  SFX.swing(isSpike ? 2 : P.combo, false);
}
function startAirSwing(fromCancel=false){
  if(P.gliding) G.setGlide(false);
  softFaceCombatTarget();
  const isSpike = hasLaunchedGuardInFront();
  P.airCombo = (P.comboWin > 0 && P.atkAir) ? (P.airCombo ^ 1) : 0;
  P.atkDur = isSpike ? 0.35 : ATK_AIR_DUR;
  P.atk = P.atkDur;
  P.atkAir = true;
  P.atkUp = false;
  P.atkSpike = isSpike; P.atkSpin = false;
  P.hitDone = false;
  G.smearFired = false;
  P.hitSet.clear();
  // Preserve 100% of Sly's mid-air jump momentum & horizontal carry (NO forced drop or slowdown!)
  P.airSlamPrimed = 0.36;
  P.comboWin = P.atkDur + 0.48;
  P.idleT = 0; P.idleAct = 0;
  if(!fromCancel) clearTrail();
  SFX.swing(isSpike ? 2 : P.airCombo, !isSpike);
}
function startSpinAttack(){
  if(P.bino || P.tnOpen || P.jbOpen || P.spinCd > 0) return;
  if(P.ballRoll){P.ballRoll=false; gb.classList.remove('ball'); setCaneBack(false);}
  if(P.nav.mode==='barrel'||P.nav.mode==='wall'){G.detachNav(0.32); P.grounded=true;}
  if(P.nav.mode!=='none' && P.nav.mode!=='spire' && P.nav.mode!=='rail') return;
  if(P.gliding) G.setGlide(false);
  P.rollT = 0; P.diving = false;
  P.atkDur = 0.44; P.atk = 0.44; P.spinCd = 0.65;
  P.atkAir = (!P.grounded && P.nav.mode==='none');
  P.atkUp = false; P.atkSpike = false; P.atkSpin = true;
  P.hitDone = false; G.smearFired = false;
  P.hitSet.clear();
  P.combo = 2; P.comboWin = 0.60;
  P.idleT = 0; P.idleAct = 0;
  clearTrail();
  slamRing.position.set(P.pos.x, P.pos.y + 0.12, P.pos.z);
  slamRing.scale.setScalar(0.75);
  slamRing.material.color.setHex(P.upg.shock ? 0x54ecff : 0xffe058);
  P.slamFx = 0.30;
  triggerDust(P.pos.x, P.pos.y, P.pos.z, 1.45);
  triggerSmear('dive');
  SFX.spinAttack();
  if(P.upg.shock) SFX.shockWave();
  // Cyclone spin feedback handled by shockwave & SFX
  doHit(true);
}
function startUpHit(fromCancel=false){
  P.rollT=0;
  if(P.gliding) G.setGlide(false);
  softFaceCombatTarget();
  P.atkDur = ATK_UP_DUR;
  P.atk = P.atkDur;
  P.atkAir = (!P.grounded && P.nav.mode==='none');
  P.atkUp = true;
  P.atkSpike = false; P.atkSpin = false;
  P.hitDone = false;
  G.smearFired = false;
  P.hitSet.clear();
  P.airSlamPrimed = 0;
  P.combo = 0; P.comboWin = P.atkDur + 0.48;
  P.idleT = 0; P.idleAct = 0;
  if(!fromCancel) clearTrail();
  SFX.upHit();
}


function launchSwingNow(fromCancel=false){
  if(P.grounded || P.nav.mode==='spire' || P.nav.mode==='rail') startGroundSwing(fromCancel);
  else startAirSwing(fromCancel);
}
function pressSwing(){
  if(P.bino || P.tnOpen) return;
  // Pressing SWING while Paragliding unleashes a meteoric Cane Dive-Slam! (Regular mid-air SWING stays 100% zero-drag!)
  if(P.gliding && P.nav.mode==='none'){startDiveSlam(); return;}
  // Allow swinging seamlessly on ground, sprinting, spires, tightropes, boot-slides & mid-air!
  if(P.ballRoll){P.ballRoll=false; gb.classList.remove('ball'); setCaneBack(false);}
  if(P.nav.mode==='barrel'||P.nav.mode==='wall'){G.detachNav(0.32); P.grounded=true;}
  if(P.nav.mode==='pipe'||P.nav.mode==='ledge'||P.nav.mode==='mantle'||P.nav.mode==='hang'||P.nav.mode==='hook'||P.nav.mode==='bar'||P.nav.mode==='takedown') return;
  const prog = P.atk>0 ? (1 - P.atk/P.atkDur) : 1;
  const cancelGate = (P.combo===2 || P.atkSpike || P.atkSpin) ? 0.62 : 0.54;
  if(P.atk<=0){
    launchSwingNow(false);
  } else if(prog >= cancelGate && P.hitStop <= 0){
    // Instant recovery cancel! Switch straight from Up-Hit, Air Slash, or Combo Hit into next Swing!
    P.atkBuf = 0; P.atkBufType = '';
    launchSwingNow(true);
  } else {
    // Generous 240ms input buffer fires the exact frame the cancel window opens (even if tapped during hit-stop!)
    P.atkBuf = 0.24; P.atkBufType = 'swing';
  }
}
function tryFeralPounce(){
  if(!P.upg.pounce || P.grounded || P.nav.mode!=='none' || P.bino) return false;
  const fx_=Math.sin(P.face), fz_=Math.cos(P.face);
  let best=null, bestD=8.8;
  for(const g of guards){
    if(g.dead) continue;
    const dx=g.pos.x-P.pos.x, dz=g.pos.z-P.pos.z, d=Math.hypot(dx,dz);
    if(d<1.6 || d>bestD || Math.abs(g.pos.y - P.pos.y)>5.0) continue;
    if((dx*fx_ + dz*fz_)/d > 0.35){bestD=d; best={kind:'guard', obj:g, pos:g.pos};}
  }
  for(const sn of snipers){
    if(sn.dead) continue;
    const dx=sn.pos.x-P.pos.x, dz=sn.pos.z-P.pos.z, d=Math.hypot(dx,dz);
    if(d<1.6 || d>bestD || Math.abs(sn.pos.y - P.pos.y)>5.0) continue;
    if((dx*fx_ + dz*fz_)/d > 0.35){bestD=d; best={kind:'sniper', obj:sn, pos:sn.pos};}
  }
  if(!inspector.defeated && inspector.state!=='leap'){
    const dx=inspector.pos.x-P.pos.x, dz=inspector.pos.z-P.pos.z, d=Math.hypot(dx,dz);
    if(d>=1.6 && d<=bestD && Math.abs(inspector.pos.y - P.pos.y)<=5.0 && (dx*fx_ + dz*fz_)/d > 0.35){
      best={kind:'boss', obj:inspector, pos:inspector.pos};
    }
  }
  if(!best) return false;
  if(P.gliding) G.setGlide(false);
  P.ballRoll=false; P.diving=false;
  const dx=best.pos.x - P.pos.x, dz=best.pos.z - P.pos.z, d=Math.hypot(dx,dz)||1;
  P.face = Math.atan2(dx, dz);
  P.vel.set((dx/d)*Math.min(20, d*3.2), Math.max(2.5, (best.pos.y - P.pos.y)*1.8 + 4.0), (dz/d)*Math.min(20, d*3.2));
  P.atkDur = 0.36; P.atk = 0.36; P.atkAir = true; P.atkUp = false; P.atkSpike = true; P.atkSpin = false;
  P.airSlamPrimed = 0.55; P.hitDone = false; G.smearFired = false; P.hitSet.clear(); P.flip = 0.85;
  snapBurst.position.set(P.pos.x, P.pos.y+0.8, P.pos.z); snapBurst.material.color.setHex(0x66f0ff); P.nav.burstT = 0.24;
  SFX.pounce(); addStyle(2);
  showToast('FERAL POUNCE!', 'cy', 1.15);
  return true;
}
function pressUpHit(){
  if(P.bino || P.tnOpen) return;
  if(P.nav.mode==='barrel'||P.nav.mode==='wall'){G.detachNav(0.32); P.grounded=true;}
  if(P.ballRoll){P.ballRoll=false; gb.classList.remove('ball'); setCaneBack(false);}
  if(P.nav.mode==='pipe'||P.nav.mode==='ledge'||P.nav.mode==='mantle'||P.nav.mode==='hang'||P.nav.mode==='hook'||P.nav.mode==='bar'||P.nav.mode==='takedown') return;
  if(tryFeralPounce()) return;
  const prog = P.atk>0 ? (1 - P.atk/P.atkDur) : 1;
  if(P.atk<=0){
    startUpHit(false);
  } else if((!P.atkUp || prog >= 0.54) && P.hitStop <= 0){
    P.atkBuf = 0; P.atkBufType = '';
    startUpHit(true);
  } else {
    P.atkBuf = 0.24; P.atkBufType = 'up';
  }
}


function doHit(isShockwave=false){
  const fx_=Math.sin(P.face),fz_=Math.cos(P.face);
  const isSlam = isShockwave || (!P.atkAir && !P.atkUp && P.combo===2);
  const shockRad = isShockwave ? 4.35 : 0;
  let hitSound=0; // 0=none, 1=hit, 2=launch, 3=ko, 4=armorBreak, 5=sneak
  for(const g of guards){
    if(g.dead || P.hitSet.has(g)) continue;
    const dx=g.pos.x-P.pos.x, dz=g.pos.z-P.pos.z, d=Math.hypot(dx,dz);
    const yDiff=(g.pos.y+0.85)-(P.pos.y+0.85);
    const canSpike = (!P.atkUp && !isShockwave && g.airborne && g.launchedT > 0 && g.launchedFromStealth);
    const hitRange = Math.max(shockRad, (canSpike ? 4.35 : (P.atkUp ? 3.55 : (P.atkAir ? 3.65 : 3.45))) + (g.heavy ? 0.22 : 0));
    const rampPad = P.lastRamp ? 0.55 : 0;
    const yOk = canSpike ? (yDiff > -2.3 && yDiff < 5.0) : (P.atkUp ? (yDiff > -1.6 - rampPad && yDiff < 3.5 + rampPad) : (P.atkAir ? (yDiff > -2.9 && yDiff < 2.9) : (yDiff > -1.9 - rampPad && yDiff < 2.7 + rampPad)));
    if(d < hitRange && (isShockwave || d < 1.55 || (dx*fx_ + dz*fz_) > d * 0.14) && yOk){
      P.hitSet.add(g);
      if(g.radioT > 0){g.radioT = 0; showToast('RADIO CALL INTERRUPTED!', 'em', 1.3);}

      // SIGNATURE UP-HIT -> REGULAR SWING DOWNWARD SLAM SPIKE ONE-SHOT (Guards & Heavy Brutes, NOT Inspector Foxx!)
      if(canSpike){
        g.hp = 0; g.dead = true; g.spiked = true; g.spikeHitFloor = false;
        g.koT = 0.62; g.airborne = true; g.launchedT = 0; g.atkState = 'none';
        if(g.teleRing) g.teleRing.visible = false;
        g.vx = fx_ * 2.2; g.vz = fz_ * 2.2; g.vy = -24.5;
        g.coneMesh.visible = false; g.discMesh.visible = false;
        g.alertIcon.visible = false; g.confIcon.visible = false; g.hpGroup.visible = false;
        P.koCount++;
        if(g.hasLoot){g.hasLoot=false; if(g.pouch) g.pouch.visible=false; spawnLootCoins(g.pos.x, g.baseY+0.2, g.pos.z, g.heavy?7:4);}
        triggerCombatImpact(g.pos.x, g.pos.y + 1.0, g.pos.z, 0x62f0ff, 14, 8.8, 0.068, 0.30, 0.36, -3.4, 1.50);
        addStyle(3);
        SFX.diveImpact();
        showToast(g.heavy ? 'BRUTE SLAM K.O.!' : 'LAUNCH SLAM K.O.!', 'gd', 1.75);
        spawnPopup(_tmpV1.set(g.pos.x, g.pos.y + 1.8, g.pos.z), 'SLAM K.O.!', 'gd');
        continue;
      }

      // Stealth Back-Strike check (unalerted guard struck from behind -> 2x damage!)
      const gFwdX=Math.sin(g.face), gFwdZ=Math.cos(g.face);
      const behindDot = (P.pos.x - g.pos.x)*gFwdX + (P.pos.z - g.pos.z)*gFwdZ;
      const wasUnalerted = (g.alertT <= 0 || P.stealthed);
      const isStealth = (wasUnalerted && !g.airborne && (behindDot < 0.15 || P.stealthed));
      const interrupted = (g.heavy && g.atkState==='windup' && (P.atkUp || isSlam));

      let dmg = (g.heavy && (isSlam || interrupted)) ? 2 : 1;
      if(isShockwave && !g.heavy) dmg = 2;
      if(P.upg.shock && (isSlam || isShockwave)) dmg += 1;
      if(P.surgeT > 0) dmg += 1;
      if(isStealth){
        dmg = dmg * 2 + (P.upg.boots ? 1 : 0);
        dmg = Math.min(g.heavy ? 6 : 5, dmg);
      }
      P.comboHitStreak = P.comboHitT > 0 ? Math.min(6, P.comboHitStreak + 1) : 1;
      P.comboHitT = 1.45;
      addStyle(dmg >= 2 ? 2 : 1);
      if(isStealth || interrupted || dmg>=2) spawnPopup(_tmpV1.set(g.pos.x, g.pos.y+(g.heavy?2.1:1.8), g.pos.z), isStealth ? ('SNEAK -'+dmg) : (interrupted ? 'CRACK -'+dmg : '-'+dmg), isStealth ? 'em' : 'gd');

      g.hp -= dmg;
      g.hitRecoilT = 0.30;
      g.hitDir = ((!P.atkAir && P.combo===1) || (P.atkAir && P.airCombo===1)) ? -1 : 1;
      g.regenIdleT = 0;
      g.regenTickT = 0;
      const isKill = g.hp <= 0;
      const impCol = P.upg.shock && (isSlam || isShockwave) ? 0x62f0ff
        : (isStealth ? 0x5effa6
        : (interrupted || isKill ? 0xfff08a : 0xffd858));
      const impStop = isKill ? 0.062 : ((isSlam || interrupted || isStealth) ? 0.052 : 0.036);
      const impShake = isKill ? 0.26 : ((isSlam || interrupted || dmg>=2) ? 0.19 : 0.10);
      const impRecoil = isKill ? 0.32 : ((isSlam || interrupted) ? 0.26 : 0.15);
      const impFov = isKill ? -2.9 : ((isSlam || interrupted) ? -2.2 : -1.1);
      triggerCombatImpact(
        g.pos.x - fx_*0.25, g.pos.y + (g.heavy?1.25:1.05), g.pos.z - fz_*0.25,
        impCol, isKill ? 13 : (isSlam || interrupted ? 11 : 7),
        isKill ? 8.2 : 6.6, impStop, impShake, impRecoil, impFov,
        isKill ? 1.42 : (isSlam || interrupted ? 1.24 : 1.0)
      );

      if(g.hp <= 0){
        // Defeated! Guard spins out and stays knocked out until Reset!
        g.hp = 0;
        g.dead = true;
        g.koT = 0.48;
        g.airborne = true;
        g.atkState = 'none';
        if(g.teleRing) g.teleRing.visible = false;
        g.vx = fx_ * (P.atkUp ? 4.4 : 6.6);
        g.vz = fz_ * (P.atkUp ? 4.4 : 6.6);
        g.vy = P.atkUp ? 7.4 : 4.8;
        g.coneMesh.visible = false; g.discMesh.visible = false;
        g.alertIcon.visible = false; g.hpGroup.visible = false;
        P.koCount++;
        if(g.hasLoot){g.hasLoot=false; if(g.pouch) g.pouch.visible=false; spawnLootCoins(g.pos.x, g.pos.y, g.pos.z, g.heavy?6:3);}
        if(isStealth && P.upg.oblit){
          g.koT = 0.02; g.g.visible = false;
          P.gold += 10; saveProgress();
          snapBurst.position.set(g.pos.x, g.pos.y+1.0, g.pos.z); snapBurst.material.color.setHex(0x66e8ff); P.nav.burstT = 0.28;
          SFX.obliterate();
          showToast('SILENT OBLITERATION! +10G', 'cy', 1.6);
          spawnPopup(_tmpV1.set(g.pos.x, g.pos.y+2.0, g.pos.z), 'OBLITERATED +10G', 'cy');
        } else {
          triggerDust(g.pos.x, g.pos.y, g.pos.z, g.heavy ? 1.75 : 1.35);
          if(g.heavy) showToast('HEAVY BRUTE K.O.!', '', 1.6);
          else if(isStealth) showToast('SNEAK K.O.!', 'em', 1.4);
        }
        hitSound = Math.max(hitSound, 3);
      } else if(interrupted){
        // Interrupted Heavy Brute's telegraphed smash -> Armor Crack + Launch/Stagger (tight knockback!)
        g.atkState = 'none'; g.atkT = 0; g.atkCd = 2.0;
        if(g.teleRing) g.teleRing.visible = false;
        g.armorBrokenT = 4.2;
        g.alertT = 6.0;
        g.hpGroup.visible = true;
        if(P.atkUp){
          g.airborne = true; g.launchedT = 1.65; g.launchedFromStealth = wasUnalerted; g.vy = 5.4; g.vx = fx_*2.4; g.vz = fz_*2.4; g.stunT = 1.05;
        } else {
          g.vx = fx_*4.2; g.vz = fz_*4.2; g.stunT = 0.95;
        }
        triggerDust(g.pos.x, g.pos.y, g.pos.z, 1.45);
        showToast('INTERRUPT! ARMOR CRACK!', '', 1.5);
        hitSound = Math.max(hitSound, 4);
      } else if(P.atkUp){
        // UP-HIT -> Controlled hop + knockback (keeps enemy active/threatening rather than floating defenseless!)
        g.airborne = true;
        g.launchedT = 1.55;
        g.launchedFromStealth = wasUnalerted;
        g.atkState = 'none';
        if(g.teleRing) g.teleRing.visible = false;
        g.vy = g.heavy ? 4.4 : 5.6;
        g.vx = fx_ * (g.heavy ? 2.8 : 3.8);
        g.vz = fz_ * (g.heavy ? 2.8 : 3.8);
        g.stunT = 0.85;
        g.alertT = 5.5;
        g.hpGroup.visible = true;
        triggerDust(g.pos.x, g.pos.y, g.pos.z, 1.15);
        if(isStealth) showToast('SNEAK LAUNCH!', 'em', 1.3);
        hitSound = Math.max(hitSound, isStealth ? 5 : 2);
      } else if(g.heavy && isSlam){
        // 3rd-Hit Slam! cracks Heavy Brute's armor for 2 DMG + tight stagger (stays in combo range!)
        g.armorBrokenT = 4.0;
        g.atkState = 'none'; g.atkT = 0; g.atkCd = Math.max(g.atkCd, 1.4);
        if(g.teleRing) g.teleRing.visible = false;
        g.vx = fx_ * 4.4; g.vz = fz_ * 4.4;
        g.vy = 0;
        g.stunT = 0.95;
        g.alertT = 6.0;
        g.hpGroup.visible = true;
        triggerDust(g.pos.x, g.pos.y, g.pos.z, 1.4);
        showToast(isStealth ? 'SNEAK ARMOR CRACK!' : 'ARMOR CRACK!', '', 1.45);
        hitSound = Math.max(hitSound, 4);
      } else {
        // Regular swing: noticeable knockback pushback while staying grounded/active!
        const armored = g.heavy && g.armorBrokenT <= 0 && !g.airborne;
        const kb = armored ? 0.42 : 1.0;
        g.vx = fx_ * 4.2 * kb;
        g.vz = fz_ * 4.2 * kb;
        g.vy = g.airborne ? 2.2 : 0;
        g.stunT = Math.max(armored ? 0.24 : 0.52, (P.upg.shock && (isSlam || isShockwave)) ? 1.35 : 0);
        g.alertT = 5.5;
        g.hpGroup.visible = true;
        if(isStealth) showToast('SNEAK HIT! ×2', 'em', 1.3);
        hitSound = Math.max(hitSound, isStealth ? 5 : 1);
      }
    }
  }
  // Direct Cane Hits against 5 Rooftop Crow Snipers!
  for(const sn of snipers){
    if(sn.dead || P.hitSet.has(sn)) continue;
    const dx=sn.pos.x-P.pos.x, dz=sn.pos.z-P.pos.z, d=Math.hypot(dx,dz);
    const yDiff=(sn.pos.y+0.9)-(P.pos.y+0.9);
    const hitR = Math.max(shockRad, 3.45);
    if(d < hitR && (isShockwave || d < 1.35 || (dx*fx_ + dz*fz_) > d*0.14) && Math.abs(yDiff) < 2.6){
      P.hitSet.add(sn);
      const backDot = (P.pos.x - sn.pos.x)*Math.sin(sn.face) + (P.pos.z - sn.pos.z)*Math.cos(sn.face);
      const silentBack = (sn.state !== 'lock' && (backDot < 0.20 || P.stealthed));
      const sDmg = silentBack ? 3 : ((isSlam || isShockwave || P.surgeT>0) ? 2 : 1);
      sn.hp -= sDmg;
      sn.hitRecoilT = 0.28;
      triggerCombatImpact(sn.pos.x, sn.pos.y+1.0, sn.pos.z, silentBack ? 0x5effa6 : 0xffe478, sn.hp<=0 ? 12 : 8, 7.2, sn.hp<=0 ? 0.058 : 0.040, sn.hp<=0 ? 0.24 : 0.14, 0.22, -1.9, sn.hp<=0 ? 1.35 : 1.05);
      if(sn.hp <= 0){
        koCrowSniper(sn, fx_, fz_, false, silentBack);
      } else {
        sn.stunT = 0.65; sn.state = 'sweep'; sn.laserLine.visible = false;
        spawnPopup(_tmpV1.set(sn.pos.x, sn.pos.y + 1.9, sn.pos.z), 'SNIPER -'+sDmg, 'rd');
        hitSound = Math.max(hitSound, 1);
      }
    }
  }
  // Palais d'Art Priceless Artifacts (swipe with cane!) & Mezzanine Laser Override Console!
  for(const art of museumArtifacts){
    if(!art.stolen && Math.hypot(art.x - P.pos.x, art.z - P.pos.z) < Math.max(shockRad, 3.2) && Math.abs((art.y+1.2) - (P.pos.y+0.9)) < 2.4){
      stealMuseumArtifact(art);
    }
  }
  if(G.museumOverride && !G.museumOverride.disabled){
    if(Math.hypot(G.museumOverride.x - P.pos.x, G.museumOverride.z - P.pos.z) < Math.max(shockRad, 3.2) && Math.abs((G.museumOverride.y+0.8) - (P.pos.y+0.9)) < 2.4){
      G.museumOverride.disabled = true;
      G.museumOverride.ledM.color.setHex(0x42ff9a);
      if(G.museumVault) for(const ls of G.museumVault.lasers) if(ls.mesh) ls.mesh.visible = false;
      if(G.museumVault) G.museumVault.lasersOff = true;
      P.gold += 15; saveProgress();
      SFX.relayShort(); addStyle(2);
      showToast("PALAIS D'ART LASERS DISABLED! +15G", 'cy', 2.2);
      spawnPopup(_tmpV1.set(G.museumOverride.x, G.museumOverride.y+1.8, G.museumOverride.z), 'LASERS OFF! +15G', 'cy');
    }
  }
  // Interactive Parisian Fireworks Mortar Crates (whack to launch 3 sky-burst rockets & dazzle guards!)
  for(const fw of fireworkCrates){
    if(fw.cd <= 0 && !P.hitSet.has(fw) && Math.hypot(fw.x - P.pos.x, fw.z - P.pos.z) < Math.max(shockRad, 3.4) && Math.abs((fw.y+0.7) - (P.pos.y+0.9)) < 2.5){
      P.hitSet.add(fw);
      fw.cd = 10.0;
      const cols = [0xffdf58, 0x5ceeff, 0xff58c8, 0x58ff9a];
      for(let k=0;k<3;k++){
        const col = cols[(k + Math.floor(Math.random()*4))%4];
        const m = new T.Mesh(fwRocketGeo, new T.MeshBasicMaterial({color:col}));
        m.position.set(fw.x + (k-1)*0.28, fw.y + 1.2, fw.z);
        scene.add(m);
        fwRockets.push({m, col, vx:(Math.random()-.5)*4.5, vy:20 + Math.random()*5.5, vz:(Math.random()-.5)*4.5, fuse:0.65 + k*0.18});
      }
      P.gold += 10; saveProgress(); addStyle(2);
      SFX.fireworkLaunch();
      for(const g of guards){
        if(!g.dead && Math.hypot(g.pos.x - fw.x, g.pos.z - fw.z) < 30){
          g.alertT = 0; g.radioT = 0; g.stunT = Math.max(g.stunT, 3.5);
        }
      }
      showToast(fw.name.toUpperCase()+'! +10G', 'cy', 2.0);
      spawnPopup(_tmpV1.set(fw.x, fw.y+1.8, fw.z), 'FIREWORKS! +10G', 'cy');
    }
  }
  // Interactive Le Château DJ Turntable Console (Disco Strobe + Guard Groove Stun + 15G!)
  if(window._djToy && window._djToy.cd <= 0){
    const dj = window._djToy;
    if(Math.hypot(dj.pos.x - P.pos.x, dj.pos.z - P.pos.z) < Math.max(shockRad, 3.6) && Math.abs(dj.pos.y - (P.pos.y+1.0)) < 2.6){
      dj.t = 9.0; dj.cd = 12.0;
      SFX.discoDrop(); P.camShake = Math.max(P.camShake, 0.22);
      P.gold += 15; saveProgress(); spawnLootCoins(dj.pos.x, dj.pos.y+0.4, dj.pos.z, 6);
      addStyle(3);
      for(const g of guards){
        if(!g.dead && Math.hypot(g.pos.x - dj.pos.x, g.pos.z - dj.pos.z) < 38){
          g.alertT = 0; g.radioT = 0; g.stunT = Math.max(g.stunT, 3.2);
          g._lureV.copy(dj.pos); g.lurePos = g._lureV; g.lureT = 6.5;
        }
      }
      showToast('LE CHÂTEAU DISCO DROP! +15G', 'cy', 2.4);
      spawnPopup(_tmpV1.set(dj.pos.x, dj.pos.y + 1.2, dj.pos.z), 'DISCO DROP! +15G', 'cy');
    }
  }
  // Interactive Montmartre Windmill Overdrive Lever (4x Blades + Giant Gust Updraft!)
  if(window._windmillToy && window._windmillToy.cd <= 0){
    const wl = window._windmillToy;
    if(Math.hypot(wl.pos.x - P.pos.x, wl.pos.z - P.pos.z) < Math.max(shockRad, 3.6) && Math.abs(wl.pos.y - (P.pos.y+1.0)) < 2.6){
      wl.t = 12.0; wl.cd = 14.0;
      SFX.windmillBoost(); P.camShake = Math.max(P.camShake, 0.24); addStyle(2);
      showToast('WINDMILL OVERDRIVE! GIANT UPDRAFT ACTIVE!', 'em', 2.6);
      spawnPopup(_tmpV1.set(wl.pos.x, wl.pos.y + 1.3, wl.pos.z), 'GUST OVERDRIVE!', 'em');
    }
  }
  // Ringable East Belfry Cathedral Bell (draws district guards to investigate!)
  if(G.bellRingCd <= 0){
    const dBell = Math.hypot(bellPos.x - P.pos.x, bellPos.z - P.pos.z);
    if(dBell < Math.max(shockRad, 4.1) && Math.abs(bellPos.y - (P.pos.y+1.0)) < 3.4){
      G.bellRingCd = 3.0; G.bellSwingAmp = 1.05; G.bellWaveT = 1.05;
      SFX.belfryBell();
      P.camShake = Math.max(P.camShake, 0.22);
      addStyle(2);
      let drawn = 0;
      for(const g of guards){
        if(g.dead || g.airborne) continue;
        if(Math.hypot(g.pos.x - bellPos.x, g.pos.z - bellPos.z) < 42){
          g.alertT = 0; g.radioT = 0; g.radioAlertT = 0;
          g._lureV.copy(bellPos); g.lurePos = g._lureV; g.lureT = 8.5; g.waitT = 0; drawn++;
        }
      }
      showToast('BELFRY BELL TOLLED! ('+drawn+' GUARDS DRAWN)', 'em', 2.4);
      spawnPopup(_tmpV1.set(bellPos.x, bellPos.y + 1.2, bellPos.z), 'DONG! ×'+drawn, 'gd');
    }
  }
  // Direct Cane Hits against Rival Boss Inspector Foxx!
  if(!inspector.defeated && inspector.state!=='leap' && !P.hitSet.has(inspector)){
    const dx=inspector.pos.x-P.pos.x, dz=inspector.pos.z-P.pos.z, d=Math.hypot(dx,dz);
    const yDiff=(inspector.pos.y+0.9)-(P.pos.y+0.9);
    const hitR = Math.max(shockRad, 3.65);
    if(d < hitR && (isShockwave || d < 1.45 || (dx*fx_ + dz*fz_) > d*0.14) && Math.abs(yDiff) < 2.8){
      P.hitSet.add(inspector);
      let bDmg = (isSlam || isShockwave) ? 2 : 1;
      if(P.surgeT > 0) bDmg += 1;
      if(P.upg.shock && (isSlam || isShockwave)) bDmg += 1;
      damageInspector(bDmg, false);
      hitSound = Math.max(hitSound, bDmg>=2 ? 4 : 1);
    }
  }
  // Cane swings, up-hits, spin cyclones & shockwaves shatter any Green Clue Bottle in strike range!
  for(const bt of bottles){
    if(bt.got) continue;
    const dx=bt.g.position.x-P.pos.x, dz=bt.g.position.z-P.pos.z, d=Math.hypot(dx,dz);
    const yDiff=(bt.g.position.y+0.45)-P.pos.y;
    const hitRange = Math.max(shockRad, P.atkAir ? 3.65 : 3.50);
    const yOk = P.atkAir ? (yDiff > -3.5 && yDiff < 2.6) : (Math.abs(yDiff) < 2.8);
    if(d < hitRange && (isShockwave || d < 1.25 || (dx*fx_ + dz*fz_) > d * 0.12) && yOk){
      shatterBottle(bt);
      triggerCombatImpact(bt.g.position.x, bt.g.position.y + 0.50, bt.g.position.z, 0x62ff9e, 7, 5.8, 0.018, 0.06, 0.08, -0.6, 0.95);
    }
  }
  // Smash Breakable Rooftop Crates & Gold-Banded Treasure Chests!
  for(const cr of crates){
    if(cr.broken || P.hitSet.has(cr)) continue;
    const dx=cr.x-P.pos.x, dz=cr.z-P.pos.z, d=Math.hypot(dx,dz);
    const hitRange = Math.max(shockRad, 3.35);
    if(d < hitRange && (isShockwave || d < 1.35 || (dx*fx_ + dz*fz_) > d * 0.10) && Math.abs((cr.y+0.5) - P.pos.y) < 2.6){
      P.hitSet.add(cr);
      if(cr.isSafe){
        const sDmg = (isSlam || isShockwave) ? 2 : 1;
        cr.hp -= sDmg; cr.hitT = 0.16;
        triggerCombatImpact(cr.x, cr.y+0.55, cr.z, 0x66e8ff, 8, 6.4, 0.032, 0.12, 0.16, -1.2, 1.05);
        if(cr.hp > 0){
          SFX.safeHit(1 - cr.hp/cr.maxHp);
          spawnPopup(_tmpV1.set(cr.x, cr.y+1.35, cr.z), 'CLINK! ('+cr.hp+' LEFT)', 'cy');
          continue;
        }
        cr.broken = true;
        cr.g.visible = false;
        _tmpV2.set(cr.x, cr.y+0.55, cr.z);
        for(let si=0;si<11;si++){
          const sm=new T.Mesh(shardGeo, new T.MeshBasicMaterial({color:0x76e8ff,transparent:true,opacity:0.95}));
          sm.position.copy(_tmpV2);
          const a=Math.random()*Math.PI*2, spS=2.6+Math.random()*4.2;
          scene.add(sm);
          splinters.push({m:sm, vx:Math.cos(a)*spS, vy:3.2+Math.random()*4.4, vz:Math.sin(a)*spS, rx:12, ry:15, age:0, dur:0.75});
        }
        spawnLootCoins(cr.x, cr.y, cr.z, 10);
        P.gold += 15; saveProgress();
        slamRing.position.set(cr.x, cr.y+0.08, cr.z); slamRing.scale.setScalar(0.55); slamRing.material.color.setHex(0x66f0ff); P.slamFx = 0.26;
        P.camShake = Math.max(P.camShake, 0.22);
        SFX.safeBreak();
        addStyle(2);
        showToast('LOOT SAFE CRACKED! +15 GOLD', 'em', 1.9);
        spawnPopup(_tmpV1.set(cr.x, cr.y + 1.55, cr.z), 'SAFE +15G!', 'gd');
        continue;
      }
      cr.broken = true;
      cr.g.visible = false;
      _tmpV2.set(cr.x, cr.y+0.55, cr.z);
      for(let si=0;si<9;si++){
        const sm=new T.Mesh(splinterGeo, (cr.isChest ? splinterGoldM : splinterWoodM).clone());
        sm.position.copy(_tmpV2);
        const a=Math.random()*Math.PI*2, spS=2.4+Math.random()*4.0;
        scene.add(sm);
        splinters.push({m:sm, vx:Math.cos(a)*spS, vy:3.0+Math.random()*4.2, vz:Math.sin(a)*spS, rx:(Math.random()-.5)*14, ry:(Math.random()-.5)*14, age:0, dur:0.75});
      }
      spawnLootCoins(cr.x, cr.y, cr.z, cr.isChest ? 8 : 4);
      if(P.hp < P.maxHp && (cr.isChest || Math.random()<0.65)) spawnHealthCharm(cr.x, cr.y, cr.z);
      SFX.crateBreak(cr.isChest);
      triggerDust(cr.x, cr.y, cr.z, cr.isChest ? 1.4 : 0.95);
      addStyle(1);
      if(cr.isChest){
        P.surgeT = P.upg.magnet ? 10.0 : 6.5;
        P.camShake = Math.max(P.camShake, 0.20);
        showToast('GOLDEN CANE SURGE! (+SPEED & +DMG)', '', 2.2);
        spawnPopup(_tmpV1.set(cr.x, cr.y + 1.35, cr.z), 'GOLD SURGE!', 'gd');
      } else {
        spawnPopup(_tmpV1.set(cr.x, cr.y + 1.15, cr.z), '+4 GOLD', 'gd');
      }
    }
  }
  // Smash Rooftop Security Power Relays to short-circuit linked Searchlights!
  for(const sl of searchlights){
    if(!sl.active) continue;
    const dx=sl.rx-P.pos.x, dz=sl.rz-P.pos.z, d=Math.hypot(dx,dz);
    const hitRange = Math.max(shockRad, 3.45);
    if(d < hitRange && (isShockwave || d < 1.35 || (dx*fx_ + dz*fz_) > d * 0.10) && Math.abs((sl.ry+0.7) - P.pos.y) < 2.6){
      sl.active = false;
      sl.cone.visible = false; sl.pool.visible = false;
      sl.rLed.material.color.setHex(0x303a48); sl.rCoil.visible = false; sl.lensM.color.setHex(0x283044); if(sl.cableMat) sl.cableMat.color.setHex(0x1f2436);
      sl.objDia.visible = false;
      _tmpV2.set(sl.rx, sl.ry+0.9, sl.rz);
      for(let si=0;si<12;si++){
        const sm=new T.Mesh(shardGeo, new T.MeshBasicMaterial({color:0x66e6ff,transparent:true,opacity:0.95}));
        sm.position.copy(_tmpV2);
        const a=Math.random()*Math.PI*2, spS=3.0+Math.random()*4.8;
        scene.add(sm);
        splinters.push({m:sm, vx:Math.cos(a)*spS, vy:3.5+Math.random()*4.6, vz:Math.sin(a)*spS, rx:12, ry:15, age:0, dur:0.70});
      }
      spawnLootCoins(sl.rx, sl.ry, sl.rz, 6);
      P.gold += 10; saveProgress();
      P.camShake = Math.max(P.camShake, 0.22);
      SFX.relayShort();
      addStyle(2);
      showToast('SPOTLIGHT DISABLED! +10 GOLD', 'cy', 1.8);
      spawnPopup(_tmpV1.set(sl.rx, sl.ry + 1.8, sl.rz), 'RELAY DOWN! +10', 'cy');
      if(Math.hypot(sl.rx - 66.0, sl.rz - (-123.0)) < 2.0){for(const el of exteriorLasers) el.mesh.visible=false;}
      G.advanceHeistRelay();
    }
  }
  // Smash Breakable Skylights (Château Noir, Opera House, Tour d'Or) & Interior Vault Safes!
  for(const v of vaults){
    if(!v.broken){
      const dx=v.hx-P.pos.x, dz=v.hz-P.pos.z, d=Math.hypot(dx,dz);
      if(d < Math.max(shockRad, Math.max(v.hw,v.hd)*0.68 + 1.8) && Math.abs((v.roofTop+0.4) - P.pos.y) < 2.6){
        v.broken = true;
        v.glassMesh.visible = false;
        v.lidSolid.disabled = true;
        v.shaftBeam.material.opacity = 0.14;
        for(let si=0;si<14;si++){
          const sm=new T.Mesh(shardGeo, new T.MeshBasicMaterial({color:v.lightCol,transparent:true,opacity:0.92}));
          sm.position.set(v.hx+(Math.random()-.5)*v.hw*0.7, v.roofTop+0.5, v.hz+(Math.random()-.5)*v.hd*0.7);
          sm.scale.setScalar(1.2+Math.random()*0.9);
          scene.add(sm);
          shards.push({m:sm, vx:(Math.random()-.5)*6.5, vy:2.5+Math.random()*4.8, vz:(Math.random()-.5)*6.5, rx:11, ry:13, age:0, dur:0.85});
        }
        P.camShake = Math.max(P.camShake, 0.24);
        SFX.glassBreak();
        addStyle(1);
        showToast('SKYLIGHT SHATTERED! DROP INTO '+v.name.toUpperCase()+'!', 'cy', 2.4);
        spawnPopup(_tmpV1.set(v.hx, v.roofTop + 1.4, v.hz), 'VAULT OPEN!', 'cy');
      }
    }
    if((v.broken || v.grandCooper) && !v.safeBroken && !P.hitSet.has(v)){
      const sBaseY = (v.safeY !== undefined) ? v.safeY : v.floorY;
      const dx=v.safeX-P.pos.x, dz=v.safeZ-P.pos.z, d=Math.hypot(dx,dz);
      if(d < Math.max(shockRad, 3.55) && Math.abs((sBaseY+1.0) - (P.pos.y+0.8)) < 2.6){
        P.hitSet.add(v);
        v.safeHp -= (isSlam || isShockwave) ? 2 : 1; v.safeHitT = 0.16;
        hitSpark.position.set(v.safeX, sBaseY+1.1, v.safeZ);
        P.hitSparkT = 0.20; P.hitPunch = 0.14; P.hitStop = Math.max(P.hitStop, 0.028);
        if(v.safeHp <= 0){
          v.safeHp = 0;
          v.safeBroken = true;
          v.sDoor.rotation.y = -2.1;
          v.sLoot.visible = false;
          for(const ls of v.lasers){if(ls.hub) ls.hub.visible=false; if(ls.mesh) ls.mesh.visible=false;}
          if(v.grandCooper){
            for(const el of exteriorLasers) el.mesh.visible = false;
            if(!v.broken){v.broken=true; v.glassMesh.visible=false; v.lidSolid.disabled=true; v.shaftBeam.material.opacity=0.18;}
          }
          const rewardG = v.grandClockwork ? 55 : (v.grandCooper ? 50 : 35);
          spawnLootCoins(v.safeX, sBaseY+0.3, v.safeZ, v.grandCooper ? 18 : 14);
          P.gold += rewardG; saveProgress();
          P.surgeT = P.upg.magnet ? 10.0 : 6.5;
          slamRing.position.set(v.safeX, sBaseY+0.12, v.safeZ); slamRing.scale.setScalar(0.7); slamRing.material.color.setHex(0xffdf58); P.slamFx = 0.30;
          P.camShake = Math.max(P.camShake, 0.28);
          SFX.safeBreak();
          addStyle(3);
          showToast(v.name.toUpperCase()+' CRACKED! +'+rewardG+' GOLD', 'em', 2.5);
          spawnPopup(_tmpV1.set(v.safeX, sBaseY+2.2, v.safeZ), 'SAFE CRACKED! +'+rewardG+'G', 'gd');
        } else {
          SFX.safeHit(1 - v.safeHp/v.safeMaxHp);
          spawnPopup(_tmpV1.set(v.safeX, sBaseY+2.0, v.safeZ), 'CLINK! '+v.safeHp+' LEFT', 'cy');
        }
      }
    }
  }
  if(hitSound===3) SFX.guardKO();
  else if(hitSound===4) SFX.armorBreak();
  else if(hitSound===5) SFX.sneakHit();
  else if(hitSound===2) SFX.launch();
  else if(hitSound===1) SFX.hit(isSlam ? 2 : (P.atkAir ? P.airCombo : P.combo));
}
function triggerSlamShockwave(isDive=false){
  const fx_=Math.sin(P.face), fz_=Math.cos(P.face);
  const sx = P.pos.x + (isDive?0:fx_*0.95), sz = P.pos.z + (isDive?0:fz_*0.95);
  slamRing.position.set(sx, P.pos.y + 0.06, sz);
  slamRing.scale.setScalar(isDive ? 0.95 : 0.5);
  const ringCol = P.upg.shock ? 0x52e8ff : 0xffdc5c;
  slamRing.material.color.setHex(ringCol);
  P.slamFx = isDive ? 0.38 : 0.28;
  spawnImpactSparks(sx, P.pos.y + 0.25, sz, ringCol, isDive ? 14 : 9, isDive ? 8.6 : 6.4, isDive ? 1.35 : 1.05);
  if(P.upg.shock) SFX.shockWave();
  P.camShake = Math.max(P.camShake, isDive ? 0.32 : 0.16);
  P.camFovKick = Math.min(P.camFovKick, isDive ? -3.2 : -1.5);
  if(isDive){
    P.hitSet.clear();
    P.landW = 1.0; P.sq = 0.38;
    triggerDust(P.pos.x, P.pos.y, P.pos.z, 2.0);
    SFX.diveImpact();
    addStyle(2);
    spawnPopup(_tmpV1.set(P.pos.x, P.pos.y + 1.6, P.pos.z), 'DIVE SLAM!', 'gd');
    triggerSmear('dive');
  } else {
    if(P.atk <= 0) P.hitSet.clear();
    SFX.slam();
  }
  doHit(true);
}

  function updateCombatGadgets(dt, t) {
 // Update Smoke Bomb Clouds & Sly's Stealth Cloak State
 P.stealthed = false;
 for(let i=smokeClouds.length-1;i>=0;i--){
   const sc=smokeClouds[i]; sc.age += dt;
   if(sc.age >= sc.dur){for(const pf of sc.puffs){pf.sp.material.dispose(); scene.remove(pf.sp);} smokeClouds.splice(i,1); continue;}
   const fade = sc.age > sc.dur-1.1 ? (sc.dur - sc.age)/1.1 : Math.min(1, sc.age/0.25);
   const exp  = 1 - Math.exp(-5.5*sc.age);
   for(const pf of sc.puffs){
     pf.sp.position.set(
       sc.x + (pf.tx - sc.x)*exp + Math.sin(t*2.1 + pf.sc)*0.32,
       sc.y + (pf.ty - sc.y)*exp + sc.age*0.28,
       sc.z + (pf.tz - sc.z)*exp + Math.cos(t*1.9 + pf.sc)*0.32
     );
     pf.sp.scale.setScalar(pf.sc*(0.7 + 0.45*exp));
     pf.sp.material.opacity = fade * 0.62;
   }
   if(Math.hypot(P.pos.x - sc.x, P.pos.z - sc.z) < sc.r && Math.abs(P.pos.y - sc.y) < 3.4) P.stealthed = true;
 }
 if(P.nav.mode!=='barrel') P.barrelMoving = false;
 if(P.nav.mode==='barrel' && !P.barrelMoving) P.stealthed = true;
 if(P.nav.mode==='wall') P.stealthed = true;
 // Wall-Shadow Cover: crouching/creeping slowly right beside a wall, crate, chimney or skylight tightens guard detection!
 P.shadowCover = false;
 if(P.grounded && P.nav.mode==='none' && Math.hypot(P.vel.x, P.vel.z) < 4.8 && P.atk<=0){
   const nearby = G.querySolidsBox(P.pos.x-1.2, P.pos.x+1.2, P.pos.z-1.2, P.pos.z+1.2, G._qCombat || (G._qCombat=[]));
   for(const so of nearby){
     if(so.disabled || so.street || so.top <= P.pos.y + 0.55 || so.bottom >= P.pos.y + 1.55) continue;
     const cx=Math.max(so.x-so.hw, Math.min(so.x+so.hw, P.pos.x));
     const cz=Math.max(so.z-so.hd, Math.min(so.z+so.hd, P.pos.z));
     if(Math.hypot(P.pos.x-cx, P.pos.z-cz) < 0.85){P.shadowCover = true; break;}
   }
 }
 for(let i=healthCharms.length-1;i>=0;i--){
   const ch=healthCharms[i]; ch.age += dt;
   ch.m.rotation.y += dt*4.2;
   if(ch.m.position.y > ch.baseY || ch.vy > 0){
     ch.vy -= 18*dt; ch.m.position.y += ch.vy*dt;
     if(ch.m.position.y <= ch.baseY){ch.m.position.y = ch.baseY; ch.vy = 0;}
   } else ch.m.position.y = ch.baseY + Math.sin(t*4.5 + i)*0.12;
   const dh = Math.hypot(P.pos.x - ch.m.position.x, P.pos.z - ch.m.position.z);
   if(dh < 1.65 && Math.abs((P.pos.y+0.9) - ch.m.position.y) < 1.8 && P.hp < P.maxHp){
     scene.remove(ch.m); healthCharms.splice(i,1);
     P.hp = Math.min(P.maxHp, P.hp + 1);
     SFX.healCharm();
     showToast('LUCKY HORSESHOE! +1 HP', 'em', 1.3);
     spawnPopup(_tmpV1.set(P.pos.x, P.pos.y+1.9, P.pos.z), '+1 HP!', 'em');
     continue;
   }
   if(ch.age > 32){scene.remove(ch.m); healthCharms.splice(i,1);}
 }
 if(P.smokeRingT > 0){
   P.smokeRingT = Math.max(0, P.smokeRingT - dt);
   const u = 1 - P.smokeRingT/0.45;
   smokeRing.scale.setScalar(0.8 + u*7.6); smokeRing.material.opacity = (1-u)*0.75;
 } else smokeRing.material.opacity = 0;

 // Update Thrown Lure Coins & Pulsing Wind-Up Alarm-Clock Decoys!
 for(let i=lureCoins.length-1;i>=0;i--){
   const lc=lureCoins[i]; lc.age += dt;
   if(lc.age >= lc.dur){scene.remove(lc.m); lureCoins.splice(i,1); continue;}
   if(!lc.landed){
     lc.m.rotation.y += dt*12;
     lc.vy -= 26*dt;
     lc.m.position.x += lc.vx*dt; lc.m.position.y += lc.vy*dt; lc.m.position.z += lc.vz*dt;
     const gsL = G.groundAt(lc.m.position.x, lc.m.position.z, lc.m.position.y + 0.35);
     if(gsL && lc.vy <= 0 && lc.m.position.y <= gsL._hitY + 0.18){
       lc.m.position.y = gsL._hitY + (lc.isAlarm ? 0.20 : 0.14);
       lc.groundY = gsL._hitY; lc.landed = true; lc.m.rotation.set(0, lc.m.rotation.y, 0);
       lureRing.position.set(lc.m.position.x, gsL._hitY + 0.08, lc.m.position.z);
       lureRing.scale.setScalar(0.5); P.lureRingT = 0.68;
       lureRing.material.color.setHex(lc.isAlarm ? 0x62ecff : 0xffdc58);
       if(lc.isAlarm){SFX.alarmRing(); lc.pulseT = 1.45; lc.tickT = 0.35; lc.pulses = 1;}
       else SFX.coinClink();
       const pullR = lc.isAlarm ? (P.upg.gadgets ? 24.5 : 19.5) : (P.upg.gadgets ? 17.5 : 13.5);
       let lured=0;
       for(const g of guards){
         if(g.dead || g.alertT > 0 || g.airborne) continue;
         if(Math.hypot(g.pos.x - lc.m.position.x, g.pos.z - lc.m.position.z) < pullR && Math.abs(g.pos.y - gsL.top) < (lc.isAlarm ? 5.2 : 2.2)){
           g._lureV.copy(lc.m.position); g.lurePos = g._lureV; g.lureT = lc.isAlarm ? 6.8 : 4.5; g.waitT = 0; lured++;
         }
       }
       if(lured > 0) showToast(lc.isAlarm ? ('ALARM DECOY PULLED '+lured+' GUARDS!') : ('GUARD DISTRACTED! ('+lured+')'), lc.isAlarm?'cy':'', 1.5);
     }
   } else if(lc.isAlarm){
     // Wind-up vibration + rhythmic tick-tock + 3 acoustic lure pulses!
     lc.m.rotation.z = Math.sin(t*42)*0.16;
     lc.tickT -= dt;
     if(lc.tickT <= 0){lc.tickT = 0.42; SFX.alarmTick();}
     lc.pulseT -= dt;
     if(lc.pulseT <= 0 && lc.pulses < 3){
       lc.pulses++; lc.pulseT = 1.55;
       lureRing.position.set(lc.m.position.x, lc.groundY + 0.08, lc.m.position.z);
       lureRing.scale.setScalar(0.5); P.lureRingT = 0.72;
       lureRing.material.color.setHex(0x62ecff);
       SFX.alarmRing();
       const pullR = P.upg.gadgets ? 24.5 : 19.5;
       for(const g of guards){
         if(g.dead || g.alertT > 0 || g.airborne) continue;
         if(Math.hypot(g.pos.x - lc.m.position.x, g.pos.z - lc.m.position.z) < pullR && Math.abs(g.pos.y - lc.groundY) < 5.2){
           g._lureV.copy(lc.m.position); g.lurePos = g._lureV; g.lureT = Math.max(g.lureT, 5.2); g.waitT = 0;
         }
       }
     }
   } else {
     lc.m.rotation.y += dt*4.5;
   }
 }
 if(P.lureRingT > 0){
   P.lureRingT = Math.max(0, P.lureRingT - dt);
   const u = 1 - P.lureRingT/0.68;
   lureRing.scale.setScalar(0.6 + u*11.5); lureRing.material.opacity = (1-u)*0.72;
 } else lureRing.material.opacity = 0;

 // Update Loot Gold Coins (Bounce + Magnetic Collection!) & Wood/Electric Splinters
 for(let i=lootCoins.length-1;i>=0;i--){
   const cn=lootCoins[i]; cn.age += dt;
   cn.m.rotation.y += dt*6.5;
   if(cn.m.position.y > cn.baseY || cn.vy > 0){
     cn.vy -= 22*dt;
     cn.m.position.x += cn.vx*dt; cn.m.position.y += cn.vy*dt; cn.m.position.z += cn.vz*dt;
     if(cn.m.position.y <= cn.baseY){cn.m.position.y = cn.baseY; cn.vy = Math.abs(cn.vy)*0.32; cn.vx *= 0.55; cn.vz *= 0.55; if(cn.vy < 0.7) cn.vy = 0;}
   } else {
     cn.m.position.y = cn.baseY + Math.sin(t*5 + i)*0.08;
   }
   const dx=P.pos.x - cn.m.position.x, dy=(P.pos.y+0.9) - cn.m.position.y, dz=P.pos.z - cn.m.position.z;
   const dist = Math.hypot(dx, dy, dz);
   const magR = P.upg.magnet ? 6.8 : 3.4;
   if(cn.age > 0.18 && dist < magR){
     const pull = 1 - Math.exp(-(P.upg.magnet?19:15)*dt);
     cn.m.position.x += dx*pull; cn.m.position.y += dy*pull; cn.m.position.z += dz*pull;
     if(dist < 0.85){
       scene.remove(cn.m); lootCoins.splice(i,1);
       const val = cn.val || 1;
       P.gold += val; P.coinChain++; P.coinChainT = 0.9;
       if(lootCoins.length===0) saveProgress();
       if(cn.isTr){
         SFX.treasure();
         spawnPopup(_tmpV1.set(P.pos.x, P.pos.y+1.85, P.pos.z), val>=8 ? 'WATCH +8G!' : 'RUBY +5G!', 'gd');
       } else SFX.coinCollect(P.coinChain);
       continue;
     }
   }
   if(cn.age > 28){scene.remove(cn.m); lootCoins.splice(i,1);}
 }
 for(let i=splinters.length-1;i>=0;i--){
   const spP=splinters[i]; spP.age += dt;
   if(spP.age >= spP.dur){spP.m.material.dispose(); scene.remove(spP.m); splinters.splice(i,1); continue;}
   spP.vy -= 22*dt;
   spP.m.position.x += spP.vx*dt; spP.m.position.y += spP.vy*dt; spP.m.position.z += spP.vz*dt;
   spP.m.rotation.x += spP.rx*dt; spP.m.rotation.y += spP.ry*dt;
   spP.m.material.opacity = (1 - spP.age/spP.dur)*0.95;
 }

  }

  Object.assign(G, {
    triggerCombatImpact,
    startDodgeRoll, stealMuseumArtifact, doPickpocket,
    useSmokeBomb, makeAlarmClockMesh, throwLureCoin,
    startDiveSlam, findTakedownTarget, startDiveTakedown,
    softFaceCombatTarget, hasLaunchedGuardInFront,
    startGroundSwing, startAirSwing, startSpinAttack, startUpHit,
    launchSwingNow, pressSwing, tryFeralPounce, pressUpHit,
    doHit, triggerSlamShockwave,
    updateCombatGadgets,
  });
}
