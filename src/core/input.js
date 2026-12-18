// Sloppy Sly — iPad Simultaneous Multi-Touch Controls, Joystick, Camera Drag & Keyboard/Mouse Input
import { $, SFX } from '../audio.js';

export function initInput(G) {
  const { P, camera, renderer, pxr } = G;

// ---------- Input ----------
const K={},joy={x:0,y:0};
const jEl=$('joy'),stick=$('stick');let JR=64,jPid=null;
function jMove(e){const q=jEl.getBoundingClientRect();JR=q.width*.35;let dx=e.clientX-(q.left+q.width/2),dy=e.clientY-(q.top+q.height/2);const d=Math.hypot(dx,dy),k=Math.min(1,JR/(d||1));dx*=k;dy*=k;
 stick.style.transform='translate('+dx+'px,'+dy+'px)';joy.x=dx/JR;joy.y=-dy/JR}
function jEnd(e){if(e.pointerId!==jPid)return;jPid=null;joy.x=joy.y=0;stick.style.transform='translate(0,0)';jEl.classList.remove('on')}
jEl.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(jPid!==null)return;jPid=e.pointerId;jEl.classList.add('on');jMove(e)});

const padEl=$('pad'), gb=$('glide'), swBtn=$('swing'), upBtn=$('upHit'), rbBtn=$('rbBtn'), actBtnEl=$('act'), jb=$('jump');
function startRollHold(){G.rollHeld=true; G.rollHoldT=0; G.pressGlide();}
function endRollHold(){
  G.rollHeld=false; G.rollHoldT=0;
  if(P.ballRoll){
    P.ballRoll=false;
    if(P.nav.mode==='none' && !P.gliding) G.setCaneBack(false);
    gb.classList.remove('ball');
  }
}
function startSwingHold(){G.swingHeld=true; G.swingHoldT=0; G.pressSwing();}
function endSwingHold(){G.swingHeld=false; G.swingHoldT=0; swBtn.classList.remove('charging');}
function startUseHold(){G.useHeld=true; G.interact();}
function endUseHold(){G.useHeld=false;}
function startRbHold(){G.rbHeld=true;}
function endRbHold(){G.rbHeld=false; rbBtn.classList.remove('down','on');}

// Bulletproof Simultaneous Multi-Touch `#pad` + Window-Tracked Releases (zero iPadOS capture conflicts, instant response, passes outer touches to camera!)
const padBtns=[
  {el:jb,       down:()=>G.pressJump(),     up:()=>G.releaseJump()},
  {el:swBtn,    down:startSwingHold,up:endSwingHold},
  {el:actBtnEl, down:startUseHold,  up:endUseHold},
  {el:gb,       down:startRollHold, up:endRollHold},
  {el:upBtn,    down:()=>G.pressUpHit(),    up:null},
  {el:rbBtn,    down:startRbHold,   up:endRbHold}
];
const padPtrs=new Map();
function resolvePadButton(e){
  for(const b of padBtns) if(e.target===b.el || b.el.contains(e.target)) return b;
  let best=null, bestOver=1e9;
  for(const b of padBtns){
    const r=b.el.getBoundingClientRect();
    const rad=r.width*0.5;
    const d=Math.hypot(e.clientX-(r.left+rad), e.clientY-(r.top+rad));
    // Magnetic rim + center-pocket catch (`rad + 22px`): catches center taps without stealing outer camera drags!
    if(d <= rad + 22 && (d - rad) < bestOver){bestOver = d - rad; best = b;}
  }
  return best;
}
function padDown(e){
  const b=resolvePadButton(e);
  if(!b){
    // Touch missed all buttons (e.g. outer corner of #pad) -> seamlessly start camera look-around!
    e.preventDefault(); e.stopPropagation();
    startCamDrag(e);
    return;
  }
  e.preventDefault(); e.stopPropagation();
  padPtrs.set(e.pointerId, b);
  b.el.classList.add('down');
  b.down();
}
function padMove(e){
  const cur=padPtrs.get(e.pointerId);
  if(!cur) return;
  let hit=null, bestD=1e9;
  for(const b of padBtns){
    const r=b.el.getBoundingClientRect();
    const rad=r.width*0.5;
    const d=Math.hypot(e.clientX-(r.left+rad), e.clientY-(r.top+rad));
    if(d <= rad*0.92 && d < bestD){bestD=d; hit=b;}
  }
  if(hit && hit!==cur){
    padPtrs.set(e.pointerId, hit);
    let oldHeld=false;
    for(const ob of padPtrs.values()) if(ob===cur){oldHeld=true; break;}
    if(!oldHeld){cur.el.classList.remove('down'); if(cur.up) cur.up();}
    hit.el.classList.add('down');
    hit.down();
  }
}
function padUp(e){
  const b=padPtrs.get(e.pointerId);
  if(!b) return;
  padPtrs.delete(e.pointerId);
  // Only remove `.down` & trigger release if no other finger is holding the same button!
  let stillHeld=false;
  for(const ob of padPtrs.values()) if(ob===b){stillHeld=true; break;}
  if(!stillHeld){b.el.classList.remove('down'); if(b.up) b.up();}
}
padEl.addEventListener('pointerdown', padDown);
const menuBtn=$('menuBtn'), menuPop=$('menuPop');
let menuOpen=false;
function toggleMenu(force){
  menuOpen=(typeof force==='boolean')?force:!menuOpen;
  if(menuOpen){endUseHold(); endRbHold();}
  if(menuPop) menuPop.classList.toggle('open', menuOpen);
  if(menuBtn){
    menuBtn.classList.toggle('on', menuOpen);
    menuBtn.setAttribute('aria-expanded', menuOpen?'true':'false');
  }
}
if(menuBtn){
  menuBtn.addEventListener('pointerdown',e=>{e.stopPropagation();});
  menuBtn.addEventListener('click',()=>toggleMenu());
}
if(menuPop){
  menuPop.addEventListener('pointerdown',e=>{e.stopPropagation();});
  menuPop.addEventListener('touchstart',e=>{e.stopPropagation();},{passive:true});
  menuPop.addEventListener('touchmove',e=>{e.stopPropagation();},{passive:true});
}
addEventListener('pointerdown',e=>{
  if(!menuOpen)return;
  if(menuPop&&menuPop.contains(e.target))return;
  if(menuBtn&&menuBtn.contains(e.target))return;
  toggleMenu(false);
});
$('gfxBtn').addEventListener('pointerdown',e=>{e.stopPropagation()});$('gfxBtn').addEventListener('click',()=>G.toggleGraphics());
$('reset').addEventListener('pointerdown',e=>{e.stopPropagation()});$('reset').addEventListener('click',()=>{toggleMenu(false);G.respawn(true);});
$('topBtn').addEventListener('pointerdown',e=>{e.stopPropagation()});$('topBtn').addEventListener('click',()=>{toggleMenu(false);G.teleportTop();});
$('coins').addEventListener('pointerdown',e=>{e.stopPropagation();});$('coins').addEventListener('click',()=>G.triggerClueSonar());
$('goldHud').addEventListener('pointerdown',e=>{e.stopPropagation();});$('goldHud').addEventListener('click',()=>G.toggleThiefNet());
$('tnClose').addEventListener('click',()=>G.toggleThiefNet(false));
$('thiefNet').addEventListener('click',e=>{if(e.target===$('thiefNet'))G.toggleThiefNet(false);});
$('tnRain').addEventListener('click',()=>G.toggleRain());
for(const [gid, gfn] of [['smokeBtn', ()=>G.useSmokeBomb()], ['lureBtn', ()=>G.throwLureCoin()]]){
  const gel=$(gid);
  gel.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();gel.classList.add('down');gfn();});
  const gEnd=()=>gel.classList.remove('down');
  gel.addEventListener('pointerup',gEnd); gel.addEventListener('pointercancel',gEnd);
}
{
  const snEl=$('sneakBtn');
  snEl.addEventListener('pointerdown',e=>{
    e.preventDefault(); e.stopPropagation();
    snEl.classList.add('down');
    if(!P.bino && !P.tnOpen && !P.jbOpen){P.sneakToggle=!P.sneakToggle; SFX.step('roof', true);}
  });
  const snEnd=()=>snEl.classList.remove('down');
  snEl.addEventListener('pointerup',snEnd); snEl.addEventListener('pointercancel',snEnd);
}
$('scopeBtn').addEventListener('pointerdown',e=>{e.stopPropagation();});$('scopeBtn').addEventListener('click',()=>G.toggleBinocucom());
$('heistBtn').addEventListener('pointerdown',e=>{e.stopPropagation();});$('heistBtn').addEventListener('click',()=>G.toggleHeistJob());
$('jbClose').addEventListener('click',()=>G.toggleJobBoard(false));
$('jobBoard').addEventListener('click',e=>{if(e.target===$('jobBoard'))G.toggleJobBoard(false);});
document.querySelectorAll('.jbGo').forEach(b=>b.addEventListener('click',()=>G.startJob(b.dataset.job)));
$('binoZoomIn').addEventListener('click',()=>{P.binoFov=Math.max(12,P.binoFov-6);SFX.scopeToggle(true);});
$('binoZoomOut').addEventListener('click',()=>{P.binoFov=Math.min(44,P.binoFov+6);SFX.scopeToggle(false);});
$('binoTag').addEventListener('click',()=>G.tagBinocucomTarget());
$('binoExit').addEventListener('click',()=>G.toggleBinocucom(false));
addEventListener('wheel',e=>{if(P.bino){P.binoFov=Math.max(12,Math.min(44,P.binoFov + Math.sign(e.deltaY)*3));}},{passive:true});
// Simultaneous Multi-Finger Camera Look-Around + Crisp Desktop Left-Click Cane Swing (Zero Drag Conflict!)
let camX=0,camY=0,camLastMove=0;
let camStartX=0,camStartY=0,camDownT=0,camDragged=false,camDownBtn=-1;
function startCamDrag(e){
  if(P.tnOpen || P.jbOpen) return;
  if(e.pointerId===jPid || padPtrs.has(e.pointerId)) return;
  const now=performance.now();
  if(G.camPid!==null && (now - camLastMove) < 1200) return;
  G.camPid=e.pointerId; camX=e.clientX; camY=e.clientY; camLastMove=now;
  camStartX=e.clientX; camStartY=e.clientY; camDownT=now; camDragged=false;
  camDownBtn=(e.pointerType==='mouse') ? e.button : -1;
}
function moveCamDrag(e){
  if(e.pointerId!==G.camPid) return;
  if(!camDragged && Math.hypot(e.clientX - camStartX, e.clientY - camStartY) > 6) camDragged=true;
  const dx=Math.max(-96, Math.min(96, e.clientX - camX));
  const dy=Math.max(-96, Math.min(96, e.clientY - camY));
  const sens=P.bino?(0.0046*(P.binoFov/26)):0.0068;
  G.camYaw -= dx*sens;
  const minP=P.bino?-0.52:0.08, maxP=P.bino?0.72:0.95;
  G.camPitch = Math.max(minP, Math.min(maxP, G.camPitch + dy*(P.bino?sens*0.85:0.0048)));
  camX=e.clientX; camY=e.clientY; G.camManual=1.8; G.camFlowBoost=0; camLastMove=performance.now();
}
function endCamDrag(e){
  if(e.pointerId!==G.camPid) return;
  const wasLeftClick = (camDownBtn===0 && !camDragged && (performance.now() - camDownT) < 280);
  G.camPid=null; camDownBtn=-1;
  if(wasLeftClick && !P.bino && !P.tnOpen && !P.jbOpen) G.pressSwing();
}
renderer.domElement.addEventListener('pointerdown',e=>{e.preventDefault(); startCamDrag(e);});
// Single window-level pointermove/up/cancel router: zero stuck buttons, zero dropped holds, zero Safari setPointerCapture fights!
addEventListener('pointermove',e=>{
  if(e.pointerId===jPid){e.preventDefault(); jMove(e); return;}
  if(padPtrs.has(e.pointerId)){e.preventDefault(); padMove(e); return;}
  if(e.pointerId===G.camPid){e.preventDefault(); moveCamDrag(e); return;}
},{passive:false});
const onAnyPtrEnd=e=>{jEnd(e); padUp(e); endCamDrag(e);};
addEventListener('pointerup', onAnyPtrEnd);
addEventListener('pointercancel', onAnyPtrEnd);
// Prevent iPadOS Safari 2-finger/3-finger scroll, bounce or pinch-zoom from interrupting multi-touch gameplay!
$('game').addEventListener('touchmove',e=>{
  if(!P.tnOpen && !P.jbOpen) e.preventDefault();
},{passive:false});
const KM={KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s',KeyA:'a',ArrowLeft:'a',KeyD:'d',ArrowRight:'d',KeyQ:'q',KeyE:'e'};
addEventListener('keydown',e=>{
  if(e.code==='Escape'&&menuOpen){toggleMenu(false);return}
  if(e.code==='Escape'&&P.jbOpen){G.toggleJobBoard(false);return}
  if(P.jbOpen){if(e.code==='KeyH')G.toggleJobBoard(false);return}
  if(e.code==='KeyN'||(e.code==='Escape'&&P.tnOpen)){G.toggleThiefNet();return}
  if(P.tnOpen){if(e.code==='KeyP')G.toggleRain();return}
  if(e.code==='KeyJ'){if(!e.repeat)startSwingHold();return}
  if(e.code==='KeyK'||e.code==='KeyU'){G.pressUpHit();return}
  if(e.code==='KeyI'){if(!e.repeat){rbBtn.classList.add('down'); startRbHold();}return}
  if(e.code==='KeyF'){if(!e.repeat)startUseHold();return}
  if(e.code==='KeyT'){G.teleportTop();return}
  if(e.code==='KeyV'){G.triggerClueSonar();return}
  if(e.code==='KeyG'){G.useSmokeBomb();return}
  if(e.code==='KeyR'){G.throwLureCoin();return}
  if(e.code==='KeyB'||(e.code==='Escape'&&P.bino)){G.toggleBinocucom();return}
  if(e.code==='KeyH'){G.toggleHeistJob();return}
  if(e.code==='KeyP'){G.toggleRain();return}
  if(e.code==='ShiftLeft'||e.code==='ShiftRight'){e.preventDefault();if(!e.repeat){P.sneakHeld=true; P.sneakDownT=performance.now();}return}
  if(e.code==='KeyC'||e.code==='ControlLeft'){e.preventDefault();if(!e.repeat)startRollHold();return}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)G.pressJump();return}
  const k=KM[e.code];if(k){K[k]=true;e.preventDefault()}
});
addEventListener('keyup',e=>{
  if(e.code==='ShiftLeft'||e.code==='ShiftRight'){
    P.sneakHeld=false;
    if((performance.now() - P.sneakDownT) < 240){
      P.sneakToggle=!P.sneakToggle;
      // HUD sneak state reflected on button & badge
    }
    return;
  }
  if(e.code==='Space'){G.releaseJump();return}
  if(e.code==='KeyF'){endUseHold();return}
  if(e.code==='KeyJ'){endSwingHold();return}
  if(e.code==='KeyI'){endRbHold();return}
  if(e.code==='KeyC'||e.code==='ControlLeft'){endRollHold();return}
  const k=KM[e.code];if(k)K[k]=false;
});
addEventListener('blur',()=>{for(const k in K)K[k]=false;P.sneakHeld=false;jPid=null;joy.x=joy.y=0;stick.style.transform='translate(0,0)';jEl.classList.remove('on');G.camPid=null;for(const b of padPtrs.values())b.el.classList.remove('down');padPtrs.clear();G.releaseJump();endSwingHold();endRollHold();endUseHold();endRbHold()});
document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(pxr());renderer.setSize(innerWidth,innerHeight)});

  Object.assign(G, {
    K, joy, jEl, stick, padEl, gb, swBtn, upBtn, rbBtn, actBtnEl, jb,
    startRollHold, endRollHold, startSwingHold, endSwingHold, startUseHold, endUseHold, startRbHold, endRbHold,
    startCamDrag, moveCamDrag, endCamDrag,
  });
}
