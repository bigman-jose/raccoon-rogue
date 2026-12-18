// Sloppy Sly — Central Player State, Physics Constants, Save/Load, Graphics & Feedback Helpers
import { $, SFX } from '../audio.js';

export function initState(G) {
  const _elSlyM = $('slyMeter');
  const {
    T, renderer, pxr, scene, camera, sun, solids, isLowGfx,
    embers, smokePuffs, rainLines,
    cane, caneInner, caneBackSlot, dustRing,
  } = G;

// ---------- Player Physics & Studio-Grade Damped Sly 2/3 Animation Engine ----------
const R=.32,HGT=1.7,STEP=.32,GRAV=36,JV=13.5,JV2=12.5,JV3=14.4,MAXRUN=13.4;
const ATK_DUR=0.31, ATK_FIN_DUR=0.39, ATK_AIR_DUR=0.32, ATK_UP_DUR=0.33;
const actBtn=$('act');

// Full joint-level exponential damper + 3-axis spine (`uPitch`, `uYaw`, `uRoll`) for overlapping follow-through!
const P={
  pos:new T.Vector3(0,0,0),vel:new T.Vector3(),face:0,prevFace:0,
  grounded:false,wasG:false,coyote:0,buf:0,jumps:0,flip:0,tripleSpin:0,tripleFx:0,tripleUnlocked:false,sq:0,landW:0,landLag:0,
  phase:0,prevSinPh:0,airW:0,brakeW:0,skidT:0,skidCd:0,skidDustT:0,pivotT:0,pivotDir:1,sneakHeld:false,sneakToggle:false,sneakDownT:0,sneakW:0,sneaking:false,
  // Paraglider state (faster horizontal soaring + punchier Sly 2/3 sink rate!)
  gliding:false,glideVis:0,glidePitch:0,
  hp:5,maxHp:5,jbOpen:false,chain:0,chainT:0,atk:0,atkDur:ATK_DUR,atkAir:false,atkUp:false,atkSpike:false,atkSpin:false,spinCd:0,combo:0,airCombo:0,comboWin:0,atkBuf:0,atkBufType:'',hitDone:false,hitSet:new Set(),hurtCd:0,koCount:0,
  airSlamPrimed:0,slamFx:0,hitSparkT:0,hitSparkScale:1,hitPunch:0,hitStop:0,hitStopMax:0.05,dustT:0,thermalCd:0,
  gold:0,coinChain:0,coinChainT:0,surgeT:0,pickCount:0,
  smokeCd:0,smokeRingT:0,lureCd:0,lureRingT:0,stealthed:false,barrelMoving:false,barrelStepPh:0,shadowCover:false,
  rollT:0,rollDur:0.36,rollCd:0,rollDirX:0,rollDirZ:1,invulnT:0,ballRoll:false,ballAng:0,ballDustT:0,ballBounceCd:0,lastRamp:null,rampCd:0,
  gadgetAnim:'',gadgetT:0,gadgetDur:0.28,
  diving:false,wallKickCd:0,wallKickAnim:0,
  styleCombo:0,styleT:0,camShake:0,camKickX:0,camKickZ:0,camFovKick:0,comboHitStreak:0,comboHitT:0,
  bino:false,binoFov:26,binoTarget:null,
  tnOpen:false,rain:false,bestGoal:0,bestHeistRank:'',bossKOs:0,
  thunderT:14,lightFlashT:0,district:'',distBannerT:0,
  upg:{roll:false,boots:false,gadgets:false,magnet:false,shock:false,glider:false,alarm:false,pounce:false,oblit:false},
  heist:{active:false,type:'vault',stage:0,relaysHit:0,ringIdx:0,escT:0,startT:0},
  sonarT:0,sonarRingT:0,sonarTarget:null,vaultGateWasOpen:false,relicFound:false,
  idleT:0,idleAct:0,idleActT:0,idleNext:0,blinkT:3.2,
  cPitch:-0.42,cYaw:0.96,cSpin:0.39,cSlide:0.16,
  // Traversal modes: 'none' | 'spire' | 'rail' | 'hang' | 'pipe' | 'ledge' | 'mantle'
  nav:{
    mode:'none',obj:null,t:0,y:0,snapT:0,snapDur:0.11,
    from:new T.Vector3(),to:new T.Vector3(),pullPt:new T.Vector3(),
    cd:0,lastId:'',climbPh:0,climbVel:0,railSpd:0,grinding:false,pendAng:0,pendVel:0,hookX:0,hookZ:0,hookVx:0,hookVz:0,hookYaw:0,hangSwing:0,wirePt:new T.Vector3(),hookAxis:new T.Vector3(1,0,0),burstT:0,useBuf:0,
    latchSpin:0,snapArc:0.28,canePull:0,
    ledgePushT:0,ledgeNx:0,ledgeNz:0,ledgeTop:0,ledgeCd:0,
    shimmyPh:0,shimmyDir:0,prevShimSin:0,cornerT:0,cornerDur:0.22,cornerFaceFrom:0,cornerFaceTo:0,cornerArcX:0,cornerArcZ:0,wallNx:0,wallNz:0,wallSo:null,wallPeek:0,wallSlideDir:0
  },
  near:null,
  last:solids[0],onMover:null,stylePaidS:false,stylePaidM:false,t0:0,won:false,coins:0,clinkT:0
};
const J={
  bY:0.655, bX:0.42, bYRot:0, bZ:0, uPitch:0.18, uYaw:0, uRoll:0, cPitch:0.14, cYaw:0, cRoll:0,
  hX:-0.62, hY:0, hZ:0,
  lHX:-1.55, lHZ:0.30, lKX:1.58, lFX:-0.45, lFY:0.26,
  rHX:-0.88, rHZ:-0.30, rKX:1.68, rFX:-1.22, rFY:-0.26,
  lSX:-0.72, lSY:0, lSZ:0.46, lEX:-0.88,
  rSX:-0.62, rSY:0, rSZ:-0.52, rEX:-1.08,
  earP:0, capX:-0.05, capZ:-0.02,
  ikDrop:0, ikOffL:0, ikOffR:0, ikBlend:0
};


const smoothstep=(e0,e1,x)=>{const t=Math.max(0,Math.min(1,(x-e0)/(e1-e0)));return t*t*(3-2*t)};
function evalCurve(u, keys){
  if(u<=keys[0][0]) return keys[0][1];
  for(let i=0;i<keys.length-1;i++){
    const a=keys[i], b=keys[i+1];
    if(u<=b[0]){
      const t=(u-a[0])/Math.max(1e-5, b[0]-a[0]);
      const e=t*t*(3-2*t);
      return a[1] + (b[1]-a[1])*e;
    }
  }
  return keys[keys.length-1][1];
}

function setCaneBack(onBack){
  if(G.caneOnBack===onBack)return;
  G.caneOnBack=onBack;
  if(onBack){
    caneBackSlot.add(cane);
    cane.position.set(0,0,0);
    cane.quaternion.identity();
    caneInner.position.set(0,0.02,0);
  } else {
    G.caneHand.add(cane);
    cane.position.set(0,-0.066,-0.044);
  }
}

function triggerDust(x,y,z,scale=1){
  dustRing.position.set(x, y+0.04, z);
  dustRing.scale.setScalar(0.45*scale);
  P.dustT = 0.24;
}

const isTouch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
const toastEl=$('toast'), hintEl=$('hint');
hintEl.textContent = isTouch
  ? 'Stick Move · JUMP/Wall-Kick · SWING · ▲ UP · USE Hook/Loot · ROLL/GLIDE (+SWING Dive-Slam) · Tap Clues Sonar · Tap Gold Shop'
  : 'WASD Move · Shift Sneak · Left-Click/J Swing · Space Jump · K Up-Hit · F Hook/Loot · C Roll/Glide · G Smoke · R Lure · B Scope · N ThiefNet · H Heist';
if(isTouch) $('binoScan').innerHTML='SCANNING SKYLINE…<small>Drag to pan · +/− Zoom · Tap TAG</small>';

// Persistent Master Thief Save (localStorage) + ThiefNet Terminal Upgrades!
const SAVE_KEY='rr_save_v4';
const UPGRADES=[
  {id:'roll',    name:'Shadow Roll',       cost:30,  desc:'Upgrades grounded ROLL with 0.44s invulnerability, faster burst & violet shadow trail to slip through Brute smashes.'},
  {id:'boots',   name:'Silent Boots',      cost:45,  desc:'Reduces guard vision cone & proximity detection by 28%, softens footsteps & adds +1 damage on SNEAK strikes.'},
  {id:'gadgets', name:'Master Gadgets',    cost:60,  desc:'Cuts Smoke Bomb (4.5s) & Coin Lure (2.0s) cooldowns and expands both stealth radii by +30%.'},
  {id:'magnet',  name:'Cooper Magnet',     cost:80,  desc:'Doubles gold coin magnet pull (6.8m), extends Chest Golden Surge to 10s & empowers cane slash shimmer.'},
  {id:'shock',   name:'Shock Cane',        cost:100, desc:'Electrifies your 3rd-Hit Slam, Dive-Slam & Cane Parries with sapphire lightning (+1 AoE DMG + 1.3s stun).'},
  {id:'glider',  name:'Turbo Glider',      cost:120, desc:'Boosts Paraglider speed +24%, slows descent 28%, adds an updraft pop on deploy & gold-cyan wingtip trails.'},
  {id:'alarm',   name:'Alarm-Clock Decoy', cost:50,  desc:'Upgrades LURE [R] into a wind-up brass alarm clock that ticks & pulses 3 acoustic rings, pulling whole squads together!'},
  {id:'pounce',  name:'Feral Pounce',      cost:70,  desc:'Press ▲ UP [K] while airborne to lock onto a nearby guard or Carmelita and rocket forward in a 3-DMG feline cane-pounce!'},
  {id:'oblit',   name:'Silent Obliteration',cost:90, desc:'Silent back-strike K.O.s and Dive Takedowns completely vanish guards in blue-gold smoke (+10G bonus, zero squad alert).'}
];
function applyGraphics(lvl, silent=false){
  G.gfxLevel = (lvl === 'low') ? 'low' : 'high';
  const low = isLowGfx();
  renderer.setPixelRatio(pxr());
  renderer.setSize(innerWidth, innerHeight);
  const useShadows = !low && !G.isSoftwareGl;
  renderer.shadowMap.enabled = useShadows;
  sun.castShadow = useShadows;
  renderer.shadowMap.needsUpdate = useShadows;
  scene.fog.near = low ? 56 : 74;
  scene.fog.far  = low ? 195 : 275;
  camera.far     = low ? 340 : 520;
  camera.updateProjectionMatrix();
  embers.visible = !low;
  for(const sm of smokePuffs) sm.sp.visible = !low;
  $('game').classList.toggle('lowGfx', low);
  const gbBtn = $('gfxBtn');
  gbBtn.classList.toggle('low', low);
  gbBtn.textContent = low ? 'GFX: Low' : 'GFX: High';
  if(!silent){
    saveProgress();
    showToast(low ? 'LOW GRAPHICS · MAX FPS MODE' : 'HIGH GRAPHICS · SHADOWS & FX ON', 'cy', 1.45);
  }
}
function toggleGraphics(){ applyGraphics(isLowGfx() ? 'high' : 'low', false); }
function saveProgress(){
  try{
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      gold:P.gold, upg:P.upg, bestGoal:P.bestGoal, bestHeistRank:P.bestHeistRank, bossKOs:P.bossKOs, rain:P.rain, gfx:G.gfxLevel
    }));
  }catch(_){}
}
function loadProgress(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);
    if(!raw){
      if(isTouch) applyGraphics('low', true);
      return;
    }
    const d=JSON.parse(raw);
    if(!d || typeof d!=='object') return;
    if(typeof d.gold==='number' && Number.isFinite(d.gold) && d.gold>=0) P.gold=Math.floor(d.gold);
    if(d.upg && typeof d.upg==='object'){
      for(const u of UPGRADES){
        if(Object.prototype.hasOwnProperty.call(d.upg, u.id)) P.upg[u.id]=!!d.upg[u.id];
      }
    }
    if(typeof d.bestGoal==='number' && Number.isFinite(d.bestGoal) && d.bestGoal>0) P.bestGoal=d.bestGoal;
    if(typeof d.bestHeistRank==='string' && /^[SABCD]$/.test(d.bestHeistRank)) P.bestHeistRank=d.bestHeistRank;
    if(typeof d.bossKOs==='number' && Number.isFinite(d.bossKOs)) P.bossKOs=Math.max(0, Math.floor(d.bossKOs));
    if(d.rain) toggleRain(true, true);
    if(d.gfx === 'low' || d.gfx === 'high') applyGraphics(d.gfx, true);
    else if(isTouch) applyGraphics('low', true);
  }catch(_){}
}
function toggleRain(force, silent=false){
  P.rain = (force===undefined) ? !P.rain : !!force;
  rainLines.visible = P.rain;
  SFX.setRain(P.rain);
  const rb=$('tnRain');
  rb.classList.toggle('on', P.rain);
  rb.textContent = P.rain ? '☔ Midnight Rain: On' : '☔ Midnight Rain: Off';
  if(!silent){saveProgress(); showToast(P.rain ? 'PARISIAN MIDNIGHT RAIN' : 'CLEAR TWILIGHT SKY', 'cy', 1.3);}
}

function showToast(txt, cls='', dur=1.35){
  toastEl.textContent=txt;
  toastEl.className='on'+(cls ? ' '+cls : '');
  G.toastT=dur;
}

// 3D-Projected Floating Action/Loot Popups
const popLayer=$('popLayer'), popups=[];
const _popV=new T.Vector3();
function spawnPopup(worldPos, text, cls=''){
  const el=document.createElement('div');
  el.className='pop'+(cls?' '+cls:'');
  el.textContent=text;
  popLayer.appendChild(el);
  popups.push({el, pos:worldPos.clone(), age:0, dur:0.95});
}
function addStyle(pts=1){
  P.styleCombo += pts;
  P.styleT = 4.6;
  if(P.styleCombo >= 16 && !P.stylePaidS){
    P.stylePaidS = true; P.gold += 10; saveProgress();
    SFX.coinCollect(6);
    showToast('STYLE RANK S! +10 GOLD BONUS', 'cy', 1.6);
    spawnPopup(_tmpV1.set(P.pos.x, P.pos.y+2.2, P.pos.z), 'RANK S +10G!', 'cy');
  } else if(P.styleCombo >= 22 && !P.stylePaidM){
    P.stylePaidM = true; P.gold += 20; saveProgress();
    SFX.treasure();
    showToast('★ MASTER THIEF STYLE! +20 GOLD', 'em', 1.9);
    spawnPopup(_tmpV1.set(P.pos.x, P.pos.y+2.3, P.pos.z), '★ MASTER +20G!', 'gd');
  }
}


// Centralized Sly Health & Damage Handler (5-Pip Sly Health Bar + Checkpoint Respawn!)
function hurtPlayer(dmg, kbX, kbY, kbZ, toastTxt=''){
  if(P.invulnT > 0 || P.hurtCd > 0 || P.bino || P.tnOpen || P.jbOpen) return false;
  if(P.nav.mode!=='none') G.detachNav(0.28);
  if(P.gliding) G.setGlide(false);
  P.hp = Math.max(0, P.hp - dmg);
  P.hurtCd = 1.18;
  P.vel.set(kbX, kbY, kbZ);
  P.grounded = false; P.jumps = 1; P.sq = 0.28;
  $('hurtFlash').classList.add('on'); _elSlyM.classList.remove('hit'); void _elSlyM.offsetWidth; _elSlyM.classList.add('hit');
  P.camShake = Math.max(P.camShake, 0.24);
  SFX.hurt();
  if(P.hp <= 0){
    P.hp = P.maxHp;
    P.invulnT = 2.0;
    showToast('KNOCKED OUT — RESPAWNED AT LAST ROOF!', 'rd', 2.2);
    G.respawn(false);
    return true;
  }
  if(toastTxt) showToast(toastTxt, 'rd', 1.45);
  spawnPopup(_tmpV1.set(P.pos.x, P.pos.y+1.9, P.pos.z), '-'+dmg+' HP', 'rd');
  return true;
}


const _tmpV1=new T.Vector3(), _tmpV2=new T.Vector3();
const wrap=a=>{a=(a+Math.PI)%(Math.PI*2);if(a<0)a+=Math.PI*2;return a-Math.PI};

  Object.assign(G, {
    R, HGT, STEP, GRAV, JV, JV2, JV3, MAXRUN,
    ATK_DUR, ATK_FIN_DUR, ATK_AIR_DUR, ATK_UP_DUR,
    actBtn, P, J,
    smoothstep, evalCurve, setCaneBack, triggerDust,
    isTouch, toastEl, hintEl,
    SAVE_KEY, UPGRADES,
    applyGraphics, toggleGraphics, saveProgress, loadProgress, toggleRain,
    showToast, popLayer, popups, _popV, spawnPopup, addStyle,
    hurtPlayer, _tmpV1, _tmpV2, wrap, _elSlyM,
  });
}
