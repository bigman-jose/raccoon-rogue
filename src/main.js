// Sloppy Sly — Entry Point, Three.js Loader, Module Wiring, Respawn & Main Frame Loop
import { $, say, SFX, BGM } from './audio.js';
import { initMaterials } from './materials.js';
import { buildCity } from './world/city.js';
import { buildInteriors } from './world/interiors.js';
import { buildProps } from './world/props.js';
import { initMovers, buildTraversal } from './world/traversal.js';
import { batchStaticWorld } from './world/batch.js';
import { buildSly } from './entities/sly.js';
import { buildEnemies } from './entities/enemies.js';
import { initState } from './core/state.js';
import { initInput } from './core/input.js';
import { initCombat } from './systems/combat.js';
import { initPhysics } from './systems/physics.js';
import { initMissions } from './systems/missions.js';

window.addEventListener('error', e => say('Error: ' + e.message));

// Load Three.js r128 cleanly (CDN first for zero 404 console noise online, local lib/ fallback for offline play)
const THREE_SRCS = [
  'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'https://unpkg.com/three@0.128.0/build/three.min.js',
  'lib/three.min.js',
];

function loadThree(i) {
  if (window.THREE) return boot();
  if (i >= THREE_SRCS.length) {
    return say('Could not load the 3D engine. Check your internet connection, then reload.');
  }
  const s = document.createElement('script');
  s.src = THREE_SRCS[i];
  s.onload = () => (window.THREE ? boot() : loadThree(i + 1));
  s.onerror = () => loadThree(i + 1);
  document.head.appendChild(s);
}

function boot() {
  try {
    main();
  } catch (e) {
    say('Error: ' + e.message);
    console.error(e);
  }
}

export function main() {
  const T = window.THREE;

  const G = {
    T,
    gfxLevel: 'high',
    citadelRoofSolid: null,
    cooperVault: null,
    vaultDoorL: null,
    vaultDoorR: null,
    vaultRelic: null,
    vaultOpen: 0,
    clockworkVault: null,
    museumVault: null,
    museumOverride: null,
    waterTex: null,
    belfryBell: null,
    bellSwingAmp: 0,
    bellRingCd: 0,
    bellWaveT: 0,
    neonSignMat: null,
    neonTrimMat: null,
    moulinBlades: null,
    caneOnBack: false,
    smearT: 0,
    smearDur: 0.075,
    smearFired: false,
    smearKind: 'fore',
    smearBaseY: 0,
    radioRingT: 0,
    jumpHeld: false,
    rollHeld: false,
    rollHoldT: 0,
    swingHeld: false,
    swingHoldT: 0,
    useHeld: false,
    rbHeld: false,
    camYaw: 0,
    camPitch: 0.36,
    camPid: null,
    camManual: 0,
    camFlowBoost: 0,
    toastT: 0,
    hintT: 9.5,
    camFx: 0,
    camFy: 1.35,
    camFz: 0,
    camLeadX: 0,
    camLeadZ: 0,
    camT: 1,
    camDistCur: 7.4,
    camPitchCap: 0.95,
    fov: 52,
    msgT: 0,
    capRef: null,
    caneHand: null,
    vPipeQueue: [],
    vSpringQueue: [],
    sparkleAnims: [],
    cannons: [],
    fireworkCrates: [],
    fwRockets: [],
    fwSparks: [],
    frameMeta: { sp: 0, onLedge: false, anyGuardAlert: false },
  };

// ---------- Renderer / Scene & Live Graphics Quality Engine (Low / High) ----------
const isLowGfx = () => G.gfxLevel === 'low';
let isSoftwareGl = false;
{
  const testCanvas = document.createElement('canvas');
  const testGl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
  if (testGl) {
    const dbg = testGl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const ren = String(testGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      isSoftwareGl = /SwiftShader|llvmpipe|Software Rasterizer|WARP/i.test(ren);
    }
  }
}
const renderer=new T.WebGLRenderer({antialias:!isSoftwareGl,powerPreference:'high-performance'});
const pxr=()=>isSoftwareGl
  ? Math.min(window.devicePixelRatio||1, 0.85)
  : (isLowGfx()
    ? Math.min(window.devicePixelRatio||1, 1.0)
    : Math.min(window.devicePixelRatio||1, 1.35, Math.sqrt(1.25e6/(innerWidth*innerHeight))));
renderer.setPixelRatio(pxr());renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=!isSoftwareGl;renderer.shadowMap.type=T.PCFShadowMap;renderer.outputEncoding=T.sRGBEncoding;
$('game').prepend(renderer.domElement);
const scene=new T.Scene();
// Authentic Sly 2 Midnight Paris Twilight Sky (deep nocturnal indigo -> muted plum -> soft dusk horizon!)
{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);
 g.addColorStop(0,'#0b0d26');g.addColorStop(.48,'#211b48');g.addColorStop(.82,'#4c2d5e');g.addColorStop(1,'#7d4862');x.fillStyle=g;x.fillRect(0,0,4,256);
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;scene.background=t;}
scene.fog=new T.Fog(0x211a40, 74, 275);
const camera=new T.PerspectiveCamera(52,innerWidth/innerHeight,.1,520);
// Balanced Nocturnal Lighting (zero white blowout on rooftops; Sly, gold & blue sparkles pop with razor contrast!)
scene.add(new T.HemisphereLight(0x8894d6, 0x201836, 0.54));
const sun=new T.DirectionalLight(0xffc292, 0.82);sun.castShadow=!isSoftwareGl;sun.shadow.mapSize.set(768,768);
Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:1,far:68});sun.shadow.bias=-.0007;scene.add(sun,sun.target);
const moonLight=new T.DirectionalLight(0x6ea6ff, 0.38);moonLight.position.set(18,26,-32);scene.add(moonLight);

  Object.assign(G, { isLowGfx, isSoftwareGl, renderer, pxr, scene, camera, sun, moonLight });

  // Deterministic DAG module initialization (zero circular dependencies)
  initMaterials(G);
  buildCity(G);
  initMovers(G);
  buildInteriors(G);
  buildProps(G);
  buildTraversal(G);
  buildSly(G);
  buildEnemies(G);
  batchStaticWorld(G);
  initState(G);
  initInput(G);
  initCombat(G);
  initPhysics(G);
  initMissions(G);
  if (!isSoftwareGl) renderer.compile(scene, camera);

  const {
    P, J, _hudC, solids, barrels, smokeClouds, lureCoins, tagMarkers, healthCharms, ballAura,
    guards, snipers, sniperBolts, inspector, resetInspector, blimp,
    crates, lootCoins, splinters, searchlights, vaults, vaultLight, vaultGlowMeshes, exteriorLasers, museumArtifacts, fireworkCrates, fwRockets, fwSparks,
    bottles, shards, tailNodes, restPitch, restYaw,
    clearTrail, setCaneBack, setGlide, detachNav,
    toggleBinocucom, toggleThiefNet, toggleJobBoard,
    showToast, triggerSnapBurst,
    hitSpark, slamRing, smearMesh, dustRing, sonarRing, sonarBeacon, smokeRing, lureRing, wingTrailL, wingTrailR,
    vanBeacon, dashRingMesh, gb, swBtn, rbBtn,
  } = G;

function respawn(full){
  if(P.gliding) setGlide(false);
  detachNav(0);
  clearTrail();
  const s=full?solids[0]:P.last;
  P.pos.set(s.x,s.top+.05,s.z);P.vel.set(0,0,0);
  P.jumps=0;P.buf=0;P.flip=0;P.atk=0;P.atkAir=false;P.combo=0;P.airCombo=0;P.comboWin=0;P.atkBuf=0;P.atkBufType='';P.landLag=0;
  if(P.bino) toggleBinocucom(false);
  if(P.tnOpen) toggleThiefNet(false);
  if(P.jbOpen) toggleJobBoard(false);
  P.hp=P.maxHp; P.chain=0; P.chainT=0; P.lastRamp=null; P.onMover=null; P.rampCd=0; P.stylePaidS=false; P.stylePaidM=false; _hudC.hp=''; _hudC.pips='';
  P.airSlamPrimed=0;P.slamFx=0;P.hitSparkT=0;P.hitSparkScale=1;P.hitPunch=0;P.hitStop=0;P.dustT=0;P.landW=0;P.brakeW=0;P.thermalCd=0;
  P.skidT=0;P.skidCd=0;P.skidDustT=0;P.pivotT=0;P.sneakToggle=false;J.ikDrop=0;J.ikOffL=0;J.ikOffR=0;J.ikBlend=0;
  P.diving=false; P.ballRoll=false; P.ballAng=0; ballAura.visible=false; gb.classList.remove('ball'); P.wallKickCd=0; P.wallKickAnim=0; P.camShake=0; P.camKickX=0; P.camKickZ=0; P.camFovKick=0; P.comboHitStreak=0; P.comboHitT=0; P.rollT=0; P.rollCd=0; P.invulnT=0; P.gadgetT=0; P.gadgetAnim='';
  G.clearImpactSparks();
  wingTrailL.pts.length=0; wingTrailR.pts.length=0; wingTrailL.geo.setDrawRange(0,0); wingTrailR.geo.setDrawRange(0,0);
  P.idleT=0;P.idleAct=0;P.nav.useBuf=0;P.nav.ledgeCd=0;P.last=s;
  G.useHeld=false; G.rbHeld=false; if(rbBtn) rbBtn.classList.remove('down','on'); G.rig.visible=!P.bino; G.camFlowBoost=0; G.camLeadX=0; G.camLeadZ=0;
  P.cPitch=-0.42;P.cYaw=0.96;P.cSpin=0.39;P.cSlide=0.16;
  P.atkUp=false; P.atkSpike=false; P.atkSpin=false; P.spinCd=0; P.hitSet.clear(); P.hurtCd=0; P.tripleSpin=0; P.tripleFx=0; $('hurtFlash').classList.remove('on');
  if(full){
    P.face=0;G.camYaw=0;P.t0=0;P.won=false;P.koCount=0;G.vaultOpen=P.tripleUnlocked?1:0;P.vaultGateWasOpen=false;P.relicFound=false;
    if(!P.tripleUnlocked){
      $('coins').classList.remove('done');
      for(const vm of vaultGlowMeshes){
        vm.color.setHex(0xffd870);
        if(vm.emissive){vm.emissive.setHex(0x604200); vm.emissiveIntensity=0.55;}
      }
    }
    for(let i=shards.length-1;i>=0;i--){shards[i].m.material.dispose();scene.remove(shards[i].m);shards.splice(i,1);}
    // Restore all 20 Patrolling Guards (14 Standard + 6 Heavy Brutes) cleanly on full Reset!
    P.sonarT=0; P.sonarRingT=0; sonarBeacon.visible=false;
    P.pickCount=0; P.surgeT=0; P.smokeCd=0; P.lureCd=0; P.styleCombo=0; P.styleT=0;
    P.heist.active=false; P.heist.stage=0; $('heistBtn').classList.remove('on'); $('heistBar').classList.remove('on','urgent');
    for(const cr of crates){cr.broken=false; cr.hp=cr.maxHp||1; cr.g.visible=true;}
    for(const br of barrels){br.x=br.origX; br.y=br.origY; br.z=br.origZ; br.g.position.set(br.x,br.y,br.z); br.g.visible=true;}
    for(let i=healthCharms.length-1;i>=0;i--){scene.remove(healthCharms[i].m); healthCharms.splice(i,1);}
    dashRingMesh.visible=false;
    for(const v of vaults){
      v.broken=false; v.lasersOff=false; v.glassMesh.visible=true; v.lidSolid.disabled=false; v.shaftBeam.material.opacity=v.grandCooper?0.10:0;
      v.safeHp=v.safeMaxHp||5; v.safeHitT=0; v.safeBroken=false; v.sDoor.rotation.y=0; v.sLoot.visible=true; v.laserHitCd=0;
      for(const ls of v.lasers){if(ls.hub) ls.hub.visible=true; if(ls.mesh) ls.mesh.visible=true;}
    }
    for(const el of exteriorLasers){el.mesh.visible=true; el.hitCd=0;}
    if(G.museumOverride){G.museumOverride.disabled=false; G.museumOverride.ledM.color.setHex(0xff3848);}
    for(const art of museumArtifacts){art.stolen=false; art.artG.visible=true; art.caseM.visible=true;}
    for(const fw of fireworkCrates) fw.cd=0;
    for(let i=fwRockets.length-1;i>=0;i--){fwRockets[i].m.material.dispose(); scene.remove(fwRockets[i].m); fwRockets.splice(i,1);}
    for(let i=fwSparks.length-1;i>=0;i--){fwSparks[i].m.material.dispose(); scene.remove(fwSparks[i].m); fwSparks.splice(i,1);}
    for(const sl of searchlights){sl.active=true; sl.cone.visible=true; sl.pool.visible=true; sl.rLed.material.color.setHex(0xff4438); sl.rCoil.visible=true; sl.lensM.color.setHex(0xfff0aa); if(sl.cableMat) sl.cableMat.color.setHex(0x4ce8ff); sl.objDia.visible=false;}
    for(let i=lootCoins.length-1;i>=0;i--){scene.remove(lootCoins[i].m); lootCoins.splice(i,1);}
    for(let i=splinters.length-1;i>=0;i--){splinters[i].m.material.dispose(); scene.remove(splinters[i].m); splinters.splice(i,1);}
    for(let i=smokeClouds.length-1;i>=0;i--){for(const pf of smokeClouds[i].puffs){pf.sp.material.dispose(); scene.remove(pf.sp);} smokeClouds.splice(i,1);}
    for(let i=lureCoins.length-1;i>=0;i--){scene.remove(lureCoins[i].m); lureCoins.splice(i,1);}
    for(let i=tagMarkers.length-1;i>=0;i--){tagMarkers[i].m.material.dispose(); scene.remove(tagMarkers[i].m); tagMarkers.splice(i,1);}
    for(const g of guards){
      g.hp=g.maxHp; g.regenIdleT=0; g.regenTickT=0; g.armorBrokenT=0; g.atkState='none'; g.atkT=0; g.atkCd=0; g.hitRecoilT=0; g.swungHit=false;
      g.dead=false; g.koT=0; g.airborne=false; g.launchedT=0; g.launchedFromStealth=false; g.spiked=false; g.spikeHitFloor=false; g.vx=g.vy=g.vz=0;
      g.stunT=0; g.alertT=0; g.waitT=0; g.spinA=0; g.wpIdx=1%g.wps.length;
      g.pos.copy(g.spawnPos); g.face=g.spawnFace;
      g.g.position.copy(g.pos); g.g.rotation.set(0,g.face,0); g.g.scale.set(g.sx, g.sy, g.sz); g.g.visible=true;
      g.body.rotation.set(0,0,0); g.body.position.y=g.heavy?0.88:0.94;
      g.coneMesh.visible=true; g.discMesh.visible=true;
      g.coneMat.color.setHex(g.baseConeCol); g.discMat.color.setHex(g.baseConeCol);
      g.alertIcon.visible=false; g.confIcon.visible=false; g.hpGroup.visible=false;
      g.hasLoot=true; if(g.pouch) g.pouch.visible=true;
      g.lurePos=null; g.lureT=0; g.radioT=0; g.radioCd=0; g.radioAlertT=0; g.radioTarget=null; if(g.radioProp) g.radioProp.visible=false;
      if(g.teleRing) g.teleRing.visible=false;
    }
    resetInspector(false); blimp.pool.material.opacity=0; blimp.mineCd=3.5;
    G.bellSwingAmp=0; G.bellRingCd=0; G.bellWaveT=0; G.radioRingT=0; G.smearT=0; smearMesh.visible=false; vaultLight.intensity=0; lureRing.material.color.setHex(0xffdc58);
    for(let i=sniperBolts.length-1;i>=0;i--){sniperBolts[i].m.material.dispose(); scene.remove(sniperBolts[i].m); sniperBolts.splice(i,1);}
    for(const sn of snipers){
      sn.hp=sn.maxHp; sn.dead=false; sn.koT=0; sn.stunT=0; sn.state='sweep'; sn.lockT=0; sn.shotCd=1.2; sn.spinA=0; sn.flashT=0; if(sn.flashSp) sn.flashSp.material.opacity=0;
      sn.face=sn.baseYaw; sn.g.position.copy(sn.pos); sn.g.rotation.set(0, sn.face, 0); sn.g.scale.set(1,1,1); sn.g.visible=true;
      sn.body.rotation.set(0,0,0); sn.hpGroup.visible=false; sn.laserLine.visible=true;
    }
  }
  G.camFx=P.pos.x;G.camFy=P.pos.y+1.35;G.camFz=P.pos.z;G.camT=1;G.camDistCur=7.4;G.camPitchCap=0.95;
}
function teleportTop(){
  if(P.gliding) setGlide(false);
  detachNav(0);
  clearTrail();
  // Teleport squarely onto the crowning Tour d'Or Summit Deck (y=39.2), overlooking ALL of Paris & 3 Mega Ziplines!
  P.pos.set(-1.9, 39.26, -187.2);
  P.vel.set(0,0,0);
  P.grounded=true; P.jumps=0; P.buf=0; P.flip=0; P.tripleSpin=0; P.atk=0; P.atkAir=false; P.atkUp=false; P.airSlamPrimed=0;
  P.face = 0.0; // faces straight south over Goal Roof, Cooper Vault & the entire Parisian skyline!
  G.camYaw = Math.PI;
  G.camPitch = 0.32;
  G.camFx=P.pos.x; G.camFy=P.pos.y+1.35; G.camFz=P.pos.z; G.camT=1; G.camDistCur=7.4; G.camPitchCap=0.95;
  P.last = G.citadelRoofSolid || solids[0]; // CitadelRoof checkpoint
  triggerSnapBurst(P.pos);
  SFX.snap();

}

  G.respawn = respawn;
  G.teleportTop = teleportTop;

  function update(dt, t) {
 if(P.tnOpen || P.jbOpen) return;
 // Tactile 3–4 frame combat hit-stop (freezes physics/anim at impact peak while pulsing starburst, sparks & subtle micro-shake!)
 if(P.hitStop > 0){
   P.hitStop = Math.max(0, P.hitStop - dt);
   if(P.hitSparkT > 0){
     const u=1-Math.max(0,P.hitSparkT)/0.21;
     hitSpark.scale.setScalar((0.72 + u*1.45) * (P.hitSparkScale || 1));
     hitSpark.material.opacity=0.98;
     hitSpark.material.rotation+=dt*14;
   }
   G.updateImpactSparks(dt * 0.45);
   if(P.camShake > 0 && !P.bino){
     camera.position.x += (Math.random() - 0.5) * P.camShake * 0.14;
     camera.position.y += (Math.random() - 0.5) * P.camShake * 0.14;
   }
   return;
 }

    G.updateMovers(dt, t);
    G.updateWorldAndMissions(dt, t);
    G.updateBlimp(dt, t);
    G.updateSprings(dt, t);
    const activeVault = G.updateDistrictAndWorld(dt, t);
    const anyGuardAlert = G.updatePlayerPhysicsAndAnim(dt, t, activeVault);
    G.updateBossAndSnipers(dt, t, activeVault);
    G.updateCompassAndHUD(dt, t, anyGuardAlert);
  }

  G.loadProgress();
  respawn(true);

  // ---------- Main loop ----------
  let last = null, first = true, failed = false, fpsAcc = 0, fpsCnt = 0;
  const _elFps = $('fpsHud');
  function frame(now) {
    requestAnimationFrame(frame);
    if (failed) return;
    try {
      const rawDt = last === null ? 0.016 : Math.max(0.001, (now - last) / 1000);
      const dt = Math.min(rawDt, 0.033);
      last = now;
      fpsAcc += rawDt;
      fpsCnt++;
      if (fpsAcc >= 0.45) {
        _elFps.textContent = Math.round(fpsCnt / fpsAcc) + ' fps';
        fpsAcc = 0;
        fpsCnt = 0;
      }
      update(dt, now / 1000);
      renderer.render(scene, camera);
      if (first) { first = false; say(''); }
    } catch (e) {
      failed = true;
      say('Error: ' + e.message);
      console.error(e);
    }
  }
  requestAnimationFrame(frame);
}

loadThree(0);
