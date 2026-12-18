// Sloppy Sly — Collision, Sloped Ramps, Traversal State Machine, Camera & Sly Animation/IK/Cane/Tail Solver
import { $, SFX } from '../audio.js';

export function initPhysics(G) {
  const {
    T, scene, camera, sun, isLowGfx,
    solids, movers, springs, thermals,
    spires, rails, pipes, hooks, flagpoles, barrels, cannons,
    vaults, museumArtifacts, searchlights, crates, bottles, shards, shardGeo, spawnLootCoins, fireworkCrates,
    vanPos, vanBeacon, bellPos, COOPER_VAULT_POS, goalPos, stars, moonGroup, RAIN_N, rainDrops, rainGeo, rainSplashes,
    guards, snipers, koCrowSniper, inspector, startUpHit,
    P, J, K, joy,
    R, HGT, STEP, GRAV, JV, JV2, JV3, MAXRUN,
    ATK_DUR, ATK_FIN_DUR, ATK_AIR_DUR, ATK_UP_DUR,
    actBtn, gb, swBtn, rbBtn,
    smoothstep, evalCurve, setCaneBack, triggerDust,
    isTouch, saveProgress, showToast, spawnPopup, addStyle, hurtPlayer,
    _tmpV1, _tmpV2, wrap,
    player, rig, body, slyBarrel, ballAura,
    upperTorso, chest, chestVisuals,
    head, eyeMeshes, brows, ears, maskTies,
    legs, legL, legR, arms, armL, armR,
    cane, caneInner, trailInnerPt, trailOuterPt, hookSaddlePt,
    gliderGroup, gliderCanopyMesh, wingTipL, wingTipR,
    NT, restPitch, restYaw, tailNodes, updateTailMesh,
    trailMesh, clearTrail, updateTrail,
    slamRing, smearMesh, triggerSmear,
    hitSpark, dropShadow, dropRing, wingTrailL, wingTrailR, updateWingTrail,
    _vDir, _vR, _vU, _vP, _qRig, _qHandW, _qElW, _qCaneWant, _qBladeSpin, _qPend, _qFace, _eulCane, _yAxis, _vDownY, _mGrip, _vGx, _vGy, _vGz, _vFaUp, _vWirePt, _vSaddle, _vWireAxis,
    lockHalo, snapBurst, zipSpark, bootSpark, tripleRing,
  } = G;

// 16m Spatial Hash Grid for O(1) zero-GC solid collision, ledge, ray & camera lookups
const GRID_CELL = 16;
const solidGrid = new Map();
const dynamicSolids = [];
let _qStamp = 1;
for(let i=0;i<solids.length;i++){
  const s = solids[i];
  s._qStamp = 0;
  if(s.mover){ dynamicSolids.push(s); continue; }
  const rx = (s.isCircle ? (s.rad||s.hw) : (s.hw||0)) + 0.5;
  const rz = (s.isCircle ? (s.rad||s.hd) : (s.hd||0)) + 0.5;
  const x0 = Math.floor((s.x - rx) / GRID_CELL), x1 = Math.floor((s.x + rx) / GRID_CELL);
  const z0 = Math.floor((s.z - rz) / GRID_CELL), z1 = Math.floor((s.z + rz) / GRID_CELL);
  for(let cx=x0; cx<=x1; cx++){
    for(let cz=z0; cz<=z1; cz++){
      const k = ((cx + 512) << 12) | (cz + 512);
      let cell = solidGrid.get(k);
      if(!cell){ cell = []; solidGrid.set(k, cell); }
      cell.push(s);
    }
  }
}
function querySolidsBox(minX, maxX, minZ, maxZ, out){
  out.length = 0;
  const st = ++_qStamp;
  const x0 = Math.floor(minX / GRID_CELL), x1 = Math.floor(maxX / GRID_CELL);
  const z0 = Math.floor(minZ / GRID_CELL), z1 = Math.floor(maxZ / GRID_CELL);
  for(let cx=x0; cx<=x1; cx++){
    for(let cz=z0; cz<=z1; cz++){
      const cell = solidGrid.get(((cx + 512) << 12) | (cz + 512));
      if(!cell) continue;
      for(let i=0; i<cell.length; i++){
        const s = cell[i];
        if(s._qStamp !== st){ s._qStamp = st; out.push(s); }
      }
    }
  }
  for(let i=0; i<dynamicSolids.length; i++) out.push(dynamicSolids[i]);
  return out;
}
G.querySolidsBox = querySolidsBox;
const _qGround = [], _qWall = [], _qRay = [], _qLedge = [], _qLedgeBlk = [], _qCam = [];

// Airborne Wall-Kick Detection off Tall Facades & Towers
function findWallKick(){
  if(P.grounded || P.gliding || P.nav.mode!=='none' || P.wallKickCd>0) return null;
  const p=P.pos;
  const nearW = querySolidsBox(p.x-1.2, p.x+1.2, p.z-1.2, p.z+1.2, _qWall);
  for(const so of nearW){
    if(so.disabled || so.interior || so.top <= p.y + 0.95 || so.bottom >= p.y + 0.50) continue;
    const dx=p.x - so.x, dz=p.z - so.z;
    const faces=[
      [ 1, 0,  dx - so.hw, dz, so.hd],
      [-1, 0, -dx - so.hw, dz, so.hd],
      [ 0, 1,  dz - so.hd, dx, so.hw],
      [ 0,-1, -dz - so.hd, dx, so.hw]
    ];
    for(const f of faces){
      if(f[2] > 0.02 && f[2] < 0.72 && Math.abs(f[3]) < f[4] - 0.12){
        return {nx:f[0], nz:f[1]};
      }
    }
  }
  return null;
}


function setGlide(on){
  if(P.gliding===on)return;
  P.gliding=on;
  if(on){
    P.flip=0;P.atk=0;P.atkAir=false;P.airSlamPrimed=0;clearTrail();
    // Crisp Sly 2/3 deploy catch (+ Turbo Glider updraft pop!)
    if(P.upg.glider){
      P.vel.y = Math.max(P.vel.y, 3.2);
    } else if(P.vel.y < -4.2){
      P.vel.y = -3.6;
    }
    // Slight forward boost on canopy snap-open so gliding immediately feels fast & soaring!
    const hsp=Math.hypot(P.vel.x,P.vel.z);
    const minDeploy = P.upg.glider ? 10.6 : 7.8;
    if(hsp < minDeploy){
      const boost = P.upg.glider ? 11.4 : 8.4;
      P.vel.x = Math.sin(P.face)*boost;
      P.vel.z = Math.cos(P.face)*boost;
    }
    setCaneBack(true);
    SFX.glideOpen();
  } else {
    if(P.nav.mode!=='pipe' && P.nav.mode!=='ledge' && P.nav.mode!=='mantle') setCaneBack(false);
    SFX.glideClose();
    SFX.setWind(0);
  }
}

function pressGlide(){
  if(P.bino || P.tnOpen) return;
  // While hanging or sliding underneath a wire, △ lifts Sly smoothly onto walking ON TOP of that wire!
  if(P.nav.mode==='hang' && P.nav.obj){
    const rl=P.nav.obj;
    const isSloped=Math.abs(rl.dir.y) > 0.04;
    const curT=Math.max(0.03, Math.min(0.97, P.nav.t || 0.5));
    const wx_=rl.a.x + rl.dir.x*curT*rl.len, wy_=rl.a.y + rl.dir.y*curT*rl.len, wz_=rl.a.z + rl.dir.z*curT*rl.len;
    P.nav.mode='rail';
    P.nav.t=curT;
    P.nav.grinding=false;
    P.nav.from.copy(P.pos);
    P.nav.to.set(wx_, wy_, wz_);
    P.nav.snapDur=0.16;
    P.nav.snapT=0.16;
    P.nav.snapArc=0.22;
    P.nav.canePull=0;
    P.nav.latchSpin=0;
    P.nav.pendAng=0;
    P.nav.pendVel=0;
    P.nav.hangSwing=0;
    if(isSloped){
      const downSgn = rl.dir.y < 0 ? 1 : -1;
      P.face = Math.atan2(rl.dir.x*downSgn, rl.dir.z*downSgn);
      P.nav.railSpd = 0;
    } else {
      const fx_=Math.sin(P.face), fz_=Math.cos(P.face);
      const sgn = (fx_*rl.dir.x + fz_*rl.dir.z) >= 0 ? 1 : -1;
      P.face = Math.atan2(rl.dir.x*sgn, rl.dir.z*sgn);
      P.nav.railSpd *= 0.6;
    }
    zipSpark.material.opacity=0;
    bootSpark.material.opacity=0;
    SFX.setZip(0);
    setCaneBack(false);
    triggerSnapBurst(P.nav.to);
    SFX.mantle();
    return;
  }
  // While on an inclined wire, GLIDE button toggles Boot-Slide (rail-grind) downhill!
  if(P.nav.mode==='rail' && P.nav.obj && Math.abs(P.nav.obj.dir.y) > 0.04){
    P.nav.grinding = !P.nav.grinding;
    if(P.nav.grinding){
      const rl=P.nav.obj, downSgn=rl.dir.y < 0 ? 1 : -1;
      const curDown = P.nav.railSpd * downSgn;
      P.nav.railSpd = downSgn * Math.max(10.8, curDown);
      P.face = Math.atan2(rl.dir.x*downSgn, rl.dir.z*downSgn);
      SFX.grindStart();
    } else {
      SFX.setZip(0);
    }
    return;
  }
  // While on a vertical pipe, holding the top GLIDE/ROLL button rockets Sly rapidly up or down!
  if(P.nav.mode==='pipe'){
    SFX.grindStart();
    return;
  }
  if(P.nav.mode!=='none') return;
  if(P.grounded){G.startDodgeRoll(); return;}
  setGlide(!P.gliding);
}

// Strict Sly 2/3 Blue-Sparkle Detection (Button-Only! Inverted Overhead Cone above Wires & Spires, No Side Drift!)
function solidBlocksBetween(ax, ay, az, bx, by, bz){
  const nearR = querySolidsBox(Math.min(ax,bx)-0.2, Math.max(ax,bx)+0.2, Math.min(az,bz)-0.2, Math.max(az,bz)+0.2, _qRay);
  for(const so of nearR){
    if(so.disabled) continue;
    const minY = Math.min(ay, by) + 0.15, maxY = Math.max(ay, by) - 0.15;
    if(so.top <= minY || so.bottom >= maxY) continue;
    for(let k=1;k<=3;k++){
      const u = k*0.25;
      const qx = ax + (bx-ax)*u, qy = ay + (by-ay)*u, qz = az + (bz-az)*u;
      if(qy < so.top - 0.05 && qy > so.bottom + 0.05 && Math.abs(qx - so.x) < so.hw - 0.05 && Math.abs(qz - so.z) < so.hd - 0.05){
        return true;
      }
    }
  }
  return false;
}


// Pre-allocated zero-GC scratch pools for 60 FPS iPad touch fluidity!
const _nSnap=new T.Vector3(), _nPull=new T.Vector3(), _nWire=new T.Vector3(), _nLgHang=new T.Vector3(), _nLgLand=new T.Vector3();
const _nCand={type:'',obj:null,t:0,y:0,relY:0,snapPos:_nSnap,pullPos:null,wirePos:null};
const _nLgObj={id:'',so:null,nx:0,nz:0,top:0,hangPos:_nLgHang,landPos:_nLgLand};
const _autoLgHang=new T.Vector3(), _autoLgLand=new T.Vector3();
const _autoLgObj={so:null,nx:0,nz:0,top:0,hangPos:_autoLgHang,landPos:_autoLgLand};

function findNearestBlueSparkle(){
  if(P.nav.mode!=='none') return null;
  const p=P.pos, fx_=Math.sin(P.face), fz_=Math.cos(P.face);
  const hVel = Math.hypot(P.vel.x, P.vel.z);
  const mvx = hVel > 1.2 ? P.vel.x/hVel : fx_;
  const mvz = hVel > 1.2 ? P.vel.z/hVel : fz_;
  let found=false, bestScore=1e9;
  const airborne=!P.grounded;
  const chainBonus = P.chain > 0 ? 0.35 : 0;

  if(!airborne && P.atk<=0 && P.rollT<=0){
    for(const g of guards){
      if(g.dead || !g.hasLoot || g.alertT>0 || g.airborne) continue;
      if(Math.abs(g.pos.y - p.y) > 1.5) continue;
      const dx=g.pos.x - p.x, dz=g.pos.z - p.z, d=Math.hypot(dx,dz);
      if(d < 2.75 && d > 0.35){
        const gFx=Math.sin(g.face), gFz=Math.cos(g.face);
        const behind = (p.x - g.pos.x)*gFx + (p.z - g.pos.z)*gFz;
        if(behind < 0.25){
          _nSnap.set(g.pos.x - gFx*0.25, g.pos.y + 0.92, g.pos.z - gFz*0.25);
          _nCand.type='loot'; _nCand.obj=g; _nCand.pullPos=null; _nCand.wirePos=null;
          return _nCand;
        }
      }
    }
    for(const br of barrels){
      if(P.nav.cd>0 && P.nav.lastId===br.id) continue;
      if(Math.abs(br.y - p.y) > 1.35) continue;
      if(Math.hypot(br.x - p.x, br.z - p.z) < 2.35){
        _nSnap.set(br.x, br.y, br.z);
        _nCand.type='barrel'; _nCand.obj=br; _nCand.pullPos=null; _nCand.wirePos=null;
        return _nCand;
      }
    }
    for(const cn of cannons){
      if(cn.cd > 0) continue;
      if(Math.abs(cn.y - p.y) < 1.8 && Math.hypot(cn.x - p.x, cn.z - p.z) < 2.65){
        _nSnap.set(cn.x, cn.y + 1.35, cn.z);
        _nCand.type='cannon'; _nCand.obj=cn; _nCand.pullPos=null; _nCand.wirePos=null;
        return _nCand;
      }
    }
    for(const art of museumArtifacts){
      if(art.stolen) continue;
      if(Math.abs(art.y - p.y) < 1.8 && Math.hypot(art.x - p.x, art.z - p.z) < 2.55){
        _nSnap.set(art.x, art.y + 1.65, art.z);
        _nCand.type='artifact'; _nCand.obj=art; _nCand.pullPos=null; _nCand.wirePos=null;
        return _nCand;
      }
    }
    if(Math.hypot(p.x - vanPos.x, p.z - vanPos.z) < 4.2 && Math.abs(p.y - vanPos.y) < 2.2){
      _nSnap.set(vanPos.x, vanPos.y + 2.45, vanPos.z);
      _nCand.type='shop'; _nCand.obj=vanPos; _nCand.pullPos=null; _nCand.wirePos=null;
      return _nCand;
    }
  }

  if(airborne){
    const hkMaxR = 4.35 + chainBonus;
    for(const hk of hooks){
      if(P.nav.cd>0 && P.nav.lastId===hk.id) continue;
      const dx=hk.pos.x - p.x, dz=hk.pos.z - p.z;
      const hd=Math.hypot(dx, dz);
      const relY=p.y - hk.pos.y;
      if(hd < hkMaxR && relY < 1.15 && relY > -5.20){
        const fwd = hd>0.05 ? (dx*fx_ + dz*fz_)/hd : 1;
        const mov = hd>0.05 ? (dx*mvx + dz*mvz)/hd : 1;
        if(hd > 2.4 && Math.max(fwd, mov) < -0.25) continue;
        const sc = hd*0.92 + Math.abs(relY + 2.2)*0.34 - 0.18;
        if(sc < bestScore){
          bestScore = sc; found = true;
          _nWire.copy(hk.pos); _nPull.copy(hk.pos);
          _nSnap.set(hk.pos.x, hk.pos.y - 2.95, hk.pos.z);
          _nCand.type='hook'; _nCand.obj=hk; _nCand.wirePos=_nWire; _nCand.pullPos=_nPull;
        }
      }
    }

    for(const fp of flagpoles){
      if(P.nav.cd>0 && P.nav.lastId===fp.id) continue;
      const dx=fp.pos.x - p.x, dz=fp.pos.z - p.z;
      const hd=Math.hypot(dx, dz);
      const relY=p.y - fp.pos.y;
      if(hd < (3.45 + chainBonus) && relY < 1.35 && relY > -4.25){
        const fwd = hd>0.05 ? (dx*fx_ + dz*fz_)/hd : 1;
        const mov = hd>0.05 ? (dx*mvx + dz*mvz)/hd : 1;
        if(hd > 2.2 && Math.max(fwd, mov) < -0.25) continue;
        const sc = hd*0.95 + Math.abs(relY + 1.4)*0.36 - 0.16;
        if(sc < bestScore){
          bestScore = sc; found = true;
          _nWire.copy(fp.pos); _nPull.copy(fp.pos);
          _nSnap.set(fp.pos.x, fp.pos.y - 2.35, fp.pos.z);
          _nCand.type='bar'; _nCand.obj=fp; _nCand.wirePos=_nWire; _nCand.pullPos=_nPull;
        }
      }
    }
    for(const sp of spires){
      if(P.nav.cd>0 && P.nav.lastId===sp.id) continue;
      const dx=sp.tip.x-p.x, dz=sp.tip.z-p.z;
      const hd=Math.hypot(dx,dz);
      const relY=p.y - sp.tip.y;
      const maxR = (relY > 0 ? (1.72 + Math.min(2.15, relY * 0.35)) : 1.88) + chainBonus*0.6;
      if(hd < maxR && relY >= -0.90 && relY <= 6.40){
        const fwd = hd>0.05 ? (dx*fx_+dz*fz_)/hd : 1;
        const mov = hd>0.05 ? (dx*mvx+dz*mvz)/hd : 1;
        if(hd > 2.05 && Math.max(fwd, mov) < -0.18) continue;
        if(relY > 0.6 && solidBlocksBetween(p.x, p.y, p.z, sp.tip.x, sp.tip.y+0.2, sp.tip.z)) continue;
        const sc = hd*1.10 + Math.abs(relY)*0.24 - Math.max(0, fwd)*0.22;
        if(sc<bestScore){
          bestScore=sc; found=true;
          _nSnap.copy(sp.tip);
          _nCand.type='spire'; _nCand.obj=sp; _nCand.relY=relY; _nCand.wirePos=null; _nCand.pullPos=null;
        }
      }
    }

    for(const rl of rails){
      if(P.nav.cd>0 && P.nav.lastId===rl.id) continue;
      const vx=p.x-rl.a.x, vy=p.y-rl.a.y, vz=p.z-rl.a.z;
      const proj=vx*rl.dir.x + vy*rl.dir.y + vz*rl.dir.z;
      const t=Math.max(0.03, Math.min(0.97, proj/rl.len));
      const cx=rl.a.x+rl.dir.x*t*rl.len, cy=rl.a.y+rl.dir.y*t*rl.len, cz=rl.a.z+rl.dir.z*t*rl.len;
      const dx=cx-p.x, dz=cz-p.z;
      const hd=Math.hypot(dx, dz);
      const relY=p.y - cy;
      const maxR = (relY > 0 ? (1.62 + Math.min(2.10, relY * 0.34)) : 1.78) + chainBonus*0.6;
      if(hd < maxR && relY >= -0.58 && relY <= 6.40){
        const fwd = hd>0.05 ? (dx*fx_+dz*fz_)/hd : 1;
        const mov = hd>0.05 ? (dx*mvx+dz*mvz)/hd : 1;
        if(hd > 2.05 && Math.max(fwd, mov) < -0.22) continue;
        if(relY > 0.6 && solidBlocksBetween(p.x, p.y, p.z, cx, cy+0.2, cz)) continue;
        const sc = hd*1.10 + Math.abs(relY)*0.25 + 0.06;
        if(sc<bestScore){
          bestScore=sc; found=true;
          _nSnap.set(cx,cy,cz);
          _nCand.type='rail'; _nCand.obj=rl; _nCand.t=t; _nCand.relY=relY; _nCand.wirePos=null; _nCand.pullPos=null;
        }
      } else if(hd < (2.95 + chainBonus) && relY < -0.58 && relY >= -4.65){
        if(!solidBlocksBetween(p.x, p.y+0.6, p.z, cx, cy, cz)){
          const sc = hd + Math.abs(relY + 2.3)*0.38 + 0.12;
          if(sc<bestScore){
            bestScore=sc; found=true;
            _nWire.set(cx,cy,cz); _nPull.set(cx,cy,cz); _nSnap.set(cx,cy-2.86,cz);
            _nCand.type='hang'; _nCand.obj=rl; _nCand.t=t; _nCand.relY=relY; _nCand.wirePos=_nWire; _nCand.pullPos=_nPull;
          }
        }
      }
    }
  }
  if(!airborne){
    for(const rl of rails){
      if(P.nav.cd>0 && P.nav.lastId===rl.id) continue;
      const vx=p.x-rl.a.x, vy=p.y-rl.a.y, vz=p.z-rl.a.z;
      const proj=vx*rl.dir.x + vy*rl.dir.y + vz*rl.dir.z;
      const t=Math.max(0.04, Math.min(0.96, proj/rl.len));
      const cx=rl.a.x+rl.dir.x*t*rl.len, cy=rl.a.y+rl.dir.y*t*rl.len, cz=rl.a.z+rl.dir.z*t*rl.len;
      const hd=Math.hypot(cx-p.x, cz-p.z);
      const relY=p.y - cy;
      if(hd < 2.15 && relY < -2.05 && relY >= -4.35){
        const sc = hd + 0.25;
        if(sc<bestScore){
          bestScore=sc; found=true;
          _nWire.set(cx,cy,cz); _nPull.set(cx,cy,cz); _nSnap.set(cx,cy-2.86,cz);
          _nCand.type='hang'; _nCand.obj=rl; _nCand.t=t; _nCand.relY=relY; _nCand.wirePos=_nWire; _nCand.pullPos=_nPull;
        }
      }
    }
  }

  for(const pp of pipes){
    if(P.nav.cd>0 && P.nav.lastId===pp.id) continue;
    const dx=p.x-pp.x, dz=p.z-pp.z;
    const hd=Math.hypot(dx, dz);
    const frontDot = dx*pp.nx + dz*pp.nz;
    const relTop = p.y - pp.topY;
    const py=Math.max(pp.botY+0.18, Math.min(pp.topY-0.55, p.y+0.32));
    const maxPipeR = (airborne && relTop > 0) ? (2.65 + Math.min(0.95, relTop * 0.30)) : 2.75;
    const minFront = (!airborne && hd < 1.35) ? -0.38 : -0.22;
    if(hd < maxPipeR && frontDot > minFront && p.y >= pp.botY-0.75 && p.y <= (airborne ? pp.topY+2.30 : pp.topY-0.20)){
      const sxP = pp.x + pp.nx*0.36, szP = pp.z + pp.nz*0.36;
      if(hd > 1.35 && solidBlocksBetween(p.x, p.y+0.65, p.z, sxP, py, szP)) continue;
      const sc = hd + (relTop>0 ? relTop*0.30 : 0) + 0.06;
      if(sc<bestScore){
        bestScore=sc; found=true;
        _nPull.set(pp.x, py+0.58, pp.z); _nSnap.set(sxP, py, szP);
        _nCand.type='pipe'; _nCand.obj=pp; _nCand.y=py; _nCand.relY=Math.max(0, relTop); _nCand.wirePos=null; _nCand.pullPos=_nPull;
      }
    }
  }

  if(airborne && P.nav.ledgeCd<=0 && !P.gliding){
    const nearL = querySolidsBox(p.x-3.0, p.x+3.0, p.z-3.0, p.z+3.0, _qLedge);
    for(const so of nearL){
      if(so.disabled || (so.interior && !so.vaultLedge) || so.street) continue;
      if(!so.roof && !so.vaultLedge && (so.top - so.bottom < 3.6)) continue;
      const dy = so.top - p.y;
      if(dy < 0.85 || dy > 2.75) continue;
      const dx = p.x - so.x, dz = p.z - so.z;
      const faces=[
        [ 1, 0,  dx - so.hw, dz, so.hd, so.x + so.hw, p.z],
        [-1, 0, -dx - so.hw, dz, so.hd, so.x - so.hw, p.z],
        [ 0, 1,  dz - so.hd, dx, so.hw, p.x, so.z + so.hd],
        [ 0,-1, -dz - so.hd, dx, so.hw, p.x, so.z - so.hd]
      ];
      for(const f of faces){
        const nx=f[0], nz=f[1], outD=f[2], perp=f[3], span=f[4];
        if(outD >= 0.55 && outD <= 2.55 && Math.abs(perp) < span - 0.36){
          const faceDot = fx_*(-nx) + fz_*(-nz);
          if(faceDot > 0.30){
            const landX = f[5] - nx*0.58, landZ = f[6] - nz*0.58;
            let blocked=false;
            const blkNear = querySolidsBox(landX-0.4, landX+0.4, landZ-0.4, landZ+0.4, _qLedgeBlk);
            for(const o of blkNear){
              if(o===so)continue;
              if(o.bottom < so.top+1.6 && o.top > so.top+0.25 && Math.abs(landX-o.x)<o.hw+0.25 && Math.abs(landZ-o.z)<o.hd+0.25){blocked=true;break;}
            }
            if(!blocked){
              const lipH = so.roof ? 0.22 : 0.0;
              const lipX = f[5], lipY = so.top + lipH, lipZ = f[6];
              if(solidBlocksBetween(p.x, p.y+0.7, p.z, lipX + nx*0.12, lipY + 0.08, lipZ + nz*0.12)) continue;
              const sc = outD*1.08 + Math.abs(dy - 1.75)*0.45 + 0.34;
              if(sc < bestScore){
                bestScore = sc; found = true;
                _nLgObj.id='ledge_'+so.x+'_'+so.z+'_'+nx+'_'+nz;
                _nLgObj.so=so; _nLgObj.nx=nx; _nLgObj.nz=nz; _nLgObj.top=so.top;
                _nLgHang.set(f[5] + nx*0.260, so.top + lipH - 1.947, f[6] + nz*0.260);
                _nLgLand.set(landX, so.top + 0.03, landZ);
                _nPull.set(lipX, lipY, lipZ); _nSnap.copy(_nLgHang);
                _nCand.type='ledge'; _nCand.obj=_nLgObj; _nCand.wirePos=null; _nCand.pullPos=_nPull;
              }
            }
          }
        }
      }
    }
  }
  // Wall-Sneak & Corner-Peek (only offered on ground when no Loot/Barrel/Shop/Pipe/Hang matched!)
  if(!found && !airborne && !P.ballRoll && P.atk<=0 && P.rollT<=0){
    const nearW = querySolidsBox(p.x-1.5, p.x+1.5, p.z-1.5, p.z+1.5, _qWall);
    for(const so of nearW){
      if(so.disabled || so.street || so.top <= p.y + 1.25 || so.bottom >= p.y + 0.50) continue;
      const dx = p.x - so.x, dz = p.z - so.z;
      const wFaces = [
        [ 1, 0,  dx - so.hw, dz, so.hd, so.x + so.hw + 0.34, p.z],
        [-1, 0, -dx - so.hw, dz, so.hd, so.x - so.hw - 0.34, p.z],
        [ 0, 1,  dz - so.hd, dx, so.hw, p.x, so.z + so.hd + 0.34],
        [ 0,-1, -dz - so.hd, dx, so.hw, p.x, so.z - so.hd - 0.34]
      ];
      for(const wf of wFaces){
        if(wf[2] > 0.08 && wf[2] < 1.15 && Math.abs(wf[3]) < wf[4] - 0.22 && wf[4] >= 0.75){
          _nLgObj.id = 'wall_'+so.x+'_'+so.z+'_'+wf[0]+'_'+wf[1];
          _nLgObj.so = so; _nLgObj.nx = wf[0]; _nLgObj.nz = wf[1];
          _nSnap.set(wf[5], p.y, wf[6]);
          _nCand.type = 'wall'; _nCand.obj = _nLgObj; _nCand.wirePos = null; _nCand.pullPos = null;
          return _nCand;
        }
      }
    }
  }
  return found ? _nCand : null;
}

// Automatic Rooftop & Tall-Tower Ledge Grab Detection (works seamlessly while falling OR Paragliding into a roof edge!)
function findLedgeGrab(){
  const maxVy = P.gliding ? 3.5 : 1.2;
  if(P.grounded || P.nav.mode!=='none' || P.nav.ledgeCd>0 || P.atk>0 || P.vel.y > maxVy) return null;
  const p=P.pos, fx_=Math.sin(P.face), fz_=Math.cos(P.face);
  const chPad = P.chain > 0 ? 0.20 : 0;
  const dyMin = P.gliding ? 0.42 : (1.35 - chPad*0.5), dyMax = P.gliding ? 2.42 : (2.12 + chPad);
  const outMin = P.gliding ? 0.02 : 0.05, outMax = P.gliding ? 0.92 : (0.68 + chPad*0.7);
  const minDot = P.gliding ? 0.22 : 0.45;
  const nearL = querySolidsBox(p.x-1.2, p.x+1.2, p.z-1.2, p.z+1.2, _qLedge);
  for(const so of nearL){
    if(so.disabled || (so.interior && !so.vaultLedge) || so.street) continue;
    if(!so.roof && !so.vaultLedge && (so.top - so.bottom < 3.6)) continue;
    const dy = so.top - p.y;
    if(dy < dyMin || dy > dyMax) continue;
    const dx = p.x - so.x, dz = p.z - so.z;
    const faces=[
      [ 1, 0,  dx - so.hw, dz, so.hd, so.x + so.hw, p.z],
      [-1, 0, -dx - so.hw, dz, so.hd, so.x - so.hw, p.z],
      [ 0, 1,  dz - so.hd, dx, so.hw, p.x, so.z + so.hd],
      [ 0,-1, -dz - so.hd, dx, so.hw, p.x, so.z - so.hd]
    ];
    for(const f of faces){
      const nx=f[0], nz=f[1], outD=f[2], perp=f[3], span=f[4];
      if(outD > outMin && outD < outMax && Math.abs(perp) < span - 0.36){
        let inVaultHole=false;
        for(const v of vaults){
          if(Math.abs(so.top - v.roofTop)<0.1 && Math.abs(f[5]-v.hx)<=v.hw*0.5+0.3 && Math.abs(f[6]-v.hz)<=v.hd*0.5+0.3){inVaultHole=true;break;}
        }
        if(inVaultHole) continue;
        const faceDot = fx_*(-nx) + fz_*(-nz);
        if(faceDot > minDot){
          const landX = f[5] - nx*0.58, landZ = f[6] - nz*0.58;
          let blocked=false;
          const blkNear = querySolidsBox(landX-0.4, landX+0.4, landZ-0.4, landZ+0.4, _qLedgeBlk);
          for(const o of blkNear){
            if(o===so)continue;
            if(o.bottom < so.top+1.6 && o.top > so.top+0.25 && Math.abs(landX-o.x)<o.hw+0.25 && Math.abs(landZ-o.z)<o.hd+0.25){blocked=true;break;}
          }
          if(!blocked){
            const lipH = so.roof ? 0.22 : 0.0;
            _autoLgObj.so=so; _autoLgObj.nx=nx; _autoLgObj.nz=nz; _autoLgObj.top=so.top;
            _autoLgHang.set(f[5] + nx*0.260, so.top + lipH - 1.947, f[6] + nz*0.260);
            _autoLgLand.set(landX, so.top + 0.03, landZ);
            return _autoLgObj;
          }
        }
      }
    }
  }
  return null;
}

function startLedgeGrab(lg){
  P.diving = false; P.rollT = 0;
  if(P.gliding) setGlide(false);
  P.nav.mode = 'ledge';
  P.nav.obj  = lg;
  P.nav.from.copy(P.pos);
  P.nav.to.copy(lg.hangPos);
  P.nav.snapDur = 0.09;
  P.nav.snapT   = 0.09;
  P.nav.ledgeNx = lg.nx;
  P.nav.ledgeNz = lg.nz;
  P.nav.ledgeTop = lg.top;
  P.nav.ledgePushT = 0;
  P.vel.set(0,0,0);
  P.grounded=false; P.jumps=0; P.flip=0; P.atk=0; P.atkAir=false; P.airSlamPrimed=0;
  P.face = Math.atan2(-lg.nx, -lg.nz);
  setCaneBack(true);
  SFX.ledge();
}

function ledgeLandBlocked(so, lx, lz){
  const blkNear = querySolidsBox(lx-0.4, lx+0.4, lz-0.4, lz+0.4, _qLedgeBlk);
  for(const o of blkNear){
    if(o===so || o.disabled || o.interior) continue;
    if(o.bottom < so.top+1.6 && o.top > so.top+0.25 && Math.abs(lx-o.x)<o.hw+0.28 && Math.abs(lz-o.z)<o.hd+0.28) return true;
  }
  return false;
}
function startMantle(){
  if(P.nav.mode!=='ledge' || !P.nav.obj || P.nav.cornerT>0) return;
  const lg=P.nav.obj;
  if(ledgeLandBlocked(lg.so, lg.landPos.x, lg.landPos.z)) return;
  P.nav.mode = 'mantle';
  P.nav.from.copy(P.pos);
  P.nav.to.copy(lg.landPos);
  P.nav.snapDur = 0.26;
  P.nav.snapT   = 0.26;
  P.vel.set(0,0,0);
  SFX.mantle();
}

function attachToNav(cand){
  if(cand.type==='loot'){G.doPickpocket(cand.obj); return;}
  if(cand.type==='shop'){G.toggleThiefNet(true); return;}
  if(cand.type==='cannon'){
    const cn = cand.obj;
    if(P.gliding) setGlide(false);
    P.diving=false; P.rollT=0; if(P.ballRoll){P.ballRoll=false; gb.classList.remove('ball');}
    P.atk=0; clearTrail();
    P.nav.mode='cannon';
    P.nav.obj=cn;
    P.nav.snapDur=0.50;
    P.nav.snapT=0.50;
    P.nav.from.copy(P.pos);
    P.nav.to.set(cn.x, cn.y + 0.92, cn.z);
    P.pos.set(cn.x, cn.y + 0.92, cn.z);
    P.vel.set(0,0,0);
    P.grounded=false; P.jumps=0; P.flip=0;
    P.face=cn.yaw;
    rig.visible=false;
    slyBarrel.visible=false;
    triggerSnapBurst(_tmpV1.set(cn.x, cn.y+1.25, cn.z));
    SFX.spinCharge();
    return;
  }
  if(cand.type==='artifact'){
    G.stealMuseumArtifact(cand.obj);
    return;
  }
  if(cand.type==='wall'){
    const wl=cand.obj;
    if(P.gliding) setGlide(false);
    P.diving=false; P.rollT=0; P.ballRoll=false; P.atk=0; clearTrail();
    P.nav.mode='wall'; P.nav.obj=wl; P.nav.wallSo=wl.so; P.nav.wallNx=wl.nx; P.nav.wallNz=wl.nz;
    P.nav.wallPeek=0; P.nav.wallSlideDir=0; P.nav.snapT=0; P.nav.useBuf=0;
    P.pos.set(cand.snapPos.x, P.pos.y, cand.snapPos.z);
    P.vel.set(0,0,0); P.grounded=true; P.jumps=0;
    P.face = Math.atan2(wl.nx, wl.nz);
    setCaneBack(true);
    SFX.wallAttach();
    // Wall sneak state shown in HUD
    return;
  }
  if(cand.type==='barrel'){
    const br=cand.obj;
    if(P.gliding) setGlide(false);
    P.diving=false; P.rollT=0; P.atk=0; P.atkAir=false; P.atkUp=false; clearTrail();
    P.nav.mode='barrel'; P.nav.obj=br; P.nav.snapT=0; P.nav.useBuf=0;
    P.pos.set(br.x, br.y, br.z); P.vel.set(0,0,0); P.grounded=true; P.jumps=0;
    br.g.visible=false;
    rig.visible=false; slyBarrel.visible=true;
    for(const g of guards){
      if(!g.dead && g.alertT>0 && Math.hypot(g.pos.x-br.x, g.pos.z-br.z)>3.2){
        g.alertT=0; g.radioT=0; g.radioAlertT=0; g.lureT=2.2; g.lurePos=P.pos.clone();
      }
    }
    SFX.barrelIn();
    // Barrel stealth shown in HUD
    return;
  }
  const wasAirborne = !P.grounded;
  if(cand.type==='spire'||cand.type==='rail'||cand.type==='hang'||cand.type==='hook'||cand.type==='bar'||cand.type==='pipe'||cand.type==='ledge'){
    if(P.chainT > 0 || wasAirborne){
      P.chain++;
      P.chainT = 3.2;
      if(P.chain >= 2){
        SFX.chainChime(P.chain);
        addStyle(1);
        if(P.chain >= 4 && P.chain % 2 === 0) showToast((P.chain>=6 ? 'SKY MASTER ×' : 'SKY FLOW ×')+P.chain+'!', 'cy', 1.0);
        if(P.chain % 4 === 0){P.gold += 3; spawnPopup(_tmpV1.set(P.pos.x, P.pos.y+1.8, P.pos.z), 'FLOW +3G!', 'cy');}
      }
    } else {
      P.chain = 1; P.chainT = 3.2;
    }
  }
  P.diving = false; P.rollT = 0; if(P.ballRoll){P.ballRoll=false; gb.classList.remove('ball');}
  if(P.gliding) setGlide(false);
  const prevVx=P.vel.x, prevVz=P.vel.z;
  P.nav.mode = cand.type;
  P.nav.obj  = cand.obj;
  P.nav.from.copy(P.pos);
  P.nav.to.copy(cand.snapPos);
  const rawDist = P.pos.distanceTo(cand.snapPos);
  const aboveTarget = wasAirborne && cand.type!=='hang' && cand.type!=='hook' && cand.type!=='ledge' && (P.pos.y - cand.snapPos.y) > 0.30;
  // Cane-length hook-and-pull for distant pipes, overhead hang-wires & rooftop ledges (~1.0-2.6m)!
  const useCanePull = cand.type==='ledge' || (!aboveTarget && (cand.type==='pipe' || cand.type==='hang') && rawDist > 1.05);
  P.nav.canePull  = useCanePull ? 1 : 0;
  P.nav.pullPt.copy(cand.pullPos || cand.wirePos || cand.snapPos);
  P.nav.latchSpin = aboveTarget ? 1 : 0;
  P.nav.snapDur   = aboveTarget
    ? Math.max(0.24, Math.min(0.44, 0.18 + rawDist * 0.048))
    : (useCanePull ? Math.max(0.18, Math.min(0.30, 0.13 + rawDist * 0.058)) : Math.max(0.11, Math.min(0.20, 0.10 + rawDist * 0.03)));
  P.nav.snapT     = P.nav.snapDur;
  P.nav.snapArc   = aboveTarget ? Math.max(0.16, 0.38 - Math.max(0, P.pos.y - cand.snapPos.y)*0.05) : (useCanePull ? (cand.type==='ledge' ? 0.16 : 0.10) : 0.24);
  P.nav.t = cand.t || 0;
  P.nav.y = cand.y || cand.snapPos.y;
  P.nav.railSpd = 0;
  P.nav.grinding = false;
  P.nav.climbVel = 0;
  P.nav.pendAng = 0;
  P.nav.pendVel = 0;
  P.nav.hookX = 0; P.nav.hookZ = 0; P.nav.hookVx = 0; P.nav.hookVz = 0;
  P.nav.hangSwing = 0;
  P.nav.useBuf = 0;
  P.vel.set(0,0,0);
  P.grounded=false; P.jumps=0; P.flip=0; P.atk=0; P.atkAir=false; P.airSlamPrimed=0;
  P.idleT=0; P.idleAct=0;
  if(cand.type==='ledge'){
    P.nav.ledgeNx = cand.obj.nx;
    P.nav.ledgeNz = cand.obj.nz;
    P.nav.ledgeTop = cand.obj.top;
    P.nav.ledgePushT = 0;
    P.face = Math.atan2(-cand.obj.nx, -cand.obj.nz);
    setCaneBack(false); // Keep golden cane out during hook-and-reel to ledge!
    triggerSnapBurst(P.nav.pullPt);
    SFX.caneHook();
    // Cane hook feedback handled by chime & sparkle burst
    return;
  } else if(cand.type==='pipe'){
    P.face = Math.atan2(-cand.obj.nx, -cand.obj.nz);
    // Keep cane in right hand during the cane-pull so you visibly see the golden hook reel Sly onto the pipe!
    setCaneBack(!useCanePull);
  } else if(cand.type==='rail'){
    const rl = cand.obj;
    const fx_=Math.sin(P.face), fz_=Math.cos(P.face);
    const alongVel = prevVx*rl.dir.x + prevVz*rl.dir.z;
    const sgn = Math.abs(alongVel) > 0.6 ? (alongVel >= 0 ? 1 : -1) : ((fx_*rl.dir.x + fz_*rl.dir.z) >= 0 ? 1 : -1);
    P.face = Math.atan2(rl.dir.x*sgn, rl.dir.z*sgn);
    // Preserve forward entry momentum into the wire run (never brake Sly to a halt mid-air!)
    const entrySpd = Math.abs(alongVel) > 0.5 ? alongVel : sgn * Math.hypot(prevVx, prevVz) * 0.85;
    P.nav.railSpd = entrySpd * (P.chain >= 2 ? 1.22 : 1.0);
    if(aboveTarget && Math.abs(entrySpd) > 0.4){
      // Project wire touch-down point forward along Sly's momentum arc so he lands in stride!
      const leadT = Math.max(0.03, Math.min(0.97, P.nav.t + (entrySpd * P.nav.snapDur * 0.82) / rl.len));
      P.nav.t = leadT;
      P.nav.to.set(rl.a.x + rl.dir.x*leadT*rl.len, rl.a.y + rl.dir.y*leadT*rl.len, rl.a.z + rl.dir.z*leadT*rl.len);
    }
  } else if(cand.type==='hang'){
    const rl=cand.obj;
    const isSloped = Math.abs(rl.dir.y) > 0.04;
    const wdLen = Math.hypot(rl.dir.x, rl.dir.z) || 1;
    const wdx = rl.dir.x/wdLen, wdz = rl.dir.z/wdLen;
    // Coordinate-free perpendicular vector: perp = cross(wd_h, [0,-1,0]) = (wdz, 0, -wdx)
    const ppx = wdz, ppz = -wdx;
    if(isSloped){
      // Always face downhill along angled zipline wires & carry entry momentum!
      const downSgn = rl.dir.y < 0 ? 1 : -1;
      const entryAlong = Math.max(0, (prevVx*rl.dir.x + prevVz*rl.dir.z)*downSgn);
      P.nav.railSpd = downSgn * Math.max(9.6, entryAlong);
      P.face = Math.atan2(rl.dir.x*downSgn, rl.dir.z*downSgn);
      // Carry subtle lateral entry swing into the zipline sway!
      const entryLat = (prevVx*ppx + prevVz*ppz) * (downSgn);
      P.nav.pendVel = Math.max(-1.6, Math.min(1.6, entryLat * 0.22));
    } else {
      // Flat overhead wire: convert perpendicular entry speed directly into live pendulum momentum!
      const perpSpd = prevVx*ppx + prevVz*ppz;
      const alongSpd = prevVx*wdx + prevVz*wdz;
      P.nav.pendVel = Math.max(-2.6, Math.min(2.6, perpSpd / 2.35));
      P.nav.railSpd = alongSpd * 0.45;
      // Face cleanly across the wire if swinging perpendicular, or along it if approaching along the cable!
      if(Math.abs(perpSpd) > Math.abs(alongSpd) * 0.65 && Math.abs(perpSpd) > 0.5){
        const pSgn = perpSpd >= 0 ? 1 : -1;
        P.face = Math.atan2(ppx*pSgn, ppz*pSgn);
      } else {
        const fx_=Math.sin(P.face), fz_=Math.cos(P.face);
        const sgn = (fx_*wdx + fz_*wdz) >= 0 ? 1 : -1;
        P.face = Math.atan2(wdx*sgn, wdz*sgn);
      }
    }
    const wp=cand.wirePos || cand.snapPos;
    P.nav.wirePt.copy(wp);
    P.nav.to.set(wp.x, wp.y - 3.12, wp.z);
    setCaneBack(false);
    triggerSnapBurst(wp);
    if(useCanePull) SFX.caneHook(); else SFX.snap();
    return;
  } else if(cand.type==='bar'){
    const fp=cand.obj;
    const pxB = -fp.nz, pzB = fp.nx;
    const vPerp = prevVx*pxB + prevVz*pzB;
    const facePerp = Math.sin(P.face)*pxB + Math.cos(P.face)*pzB;
    const sgn = Math.abs(vPerp) > 0.6 ? Math.sign(vPerp) : (facePerp >= 0 ? 1 : -1);
    P.face = Math.atan2(pxB*sgn, pzB*sgn);
    P.nav.pendAng = -sgn * 0.55;
    P.nav.pendVel = sgn * Math.max(7.8, Math.min(11.5, Math.abs(vPerp)*0.95 + 5.6));
    P.nav.wirePt.copy(fp.pos);
    P.nav.snapT = 0; P.nav.canePull = 0;
    setCaneBack(false);
    triggerSnapBurst(fp.pos);
    SFX.barSpin();
    return;
  } else if(cand.type==='hook'){
    const hk=cand.obj;
    const L_h = 2.65;
    const hSpd = Math.hypot(prevVx, prevVz);
    const yaw0 = hSpd > 1.2 ? Math.atan2(prevVx, prevVz) : P.face;
    P.nav.hookYaw = yaw0;
    P.face = yaw0;
    const fxh = Math.sin(yaw0), fzh = Math.cos(yaw0);
    // Project initial position & velocity onto the vertical swing plane (0 = 6:00 straight down, +/-90° = 3:00/9:00, +/-135° = 1:30/10:30!)
    const dx0 = P.pos.x - hk.pos.x, dz0 = P.pos.z - hk.pos.z;
    const dy0 = (P.pos.y + 1.35) - hk.pos.y;
    const s0 = dx0 * fxh + dz0 * fzh;
    const ang0 = Math.max(-1.25, Math.min(1.25, Math.atan2(s0, Math.max(0.85, -dy0))));
    P.nav.pendAng = ang0;
    const vFwd0 = prevVx * fxh + prevVz * fzh;
    const tangV0 = vFwd0 * Math.cos(ang0) + P.vel.y * Math.sin(ang0);
    P.nav.pendVel = Math.max(-5.8, Math.min(5.8, (tangV0 / L_h) * 1.15));
    // Give a small natural forward kick if latching near standstill while holding stick
    if(Math.abs(P.nav.pendVel) < 1.4 && hSpd > 0.5) P.nav.pendVel = Math.sign(vFwd0 || 1) * 2.2;
    P.nav.wirePt.copy(hk.pos);
    P.nav.snapT = 0;
    P.nav.canePull = 0;
    setCaneBack(false);
    triggerSnapBurst(hk.pos);
    SFX.caneHook();
    return;
  }
  triggerSnapBurst(useCanePull ? P.nav.pullPt : cand.snapPos);
  if(useCanePull) SFX.caneHook(); else SFX.snap();
}

function detachNav(cdTime=0.24){
  if(P.nav.mode==='none')return;
  if(P.nav.mode==='ledge'||P.nav.mode==='mantle') P.nav.ledgeCd = Math.max(P.nav.ledgeCd, 0.36);
  if(P.nav.mode==='cannon'){
    if(!P.bino) rig.visible=true;
  }
  if(P.nav.mode==='barrel'){
    const br=P.nav.obj;
    if(br){br.x=P.pos.x; br.y=P.pos.y; br.z=P.pos.z; br.g.position.set(br.x, br.y, br.z); br.g.visible=true;}
    slyBarrel.visible=false; if(!P.bino) rig.visible=true;
    SFX.barrelOut();
  }
  P.nav.lastId = P.nav.obj && P.nav.obj.id ? P.nav.obj.id : '';
  P.nav.cd = cdTime;
  P.nav.mode = 'none';
  P.nav.obj = null;
  P.nav.snapT = 0;
  P.nav.latchSpin = 0;
  P.nav.canePull = 0;
  P.nav.railSpd = 0;
  P.nav.grinding = false;
  P.nav.pendAng = 0;
  P.nav.pendVel = 0;
  P.nav.hookX = 0; P.nav.hookZ = 0; P.nav.hookVx = 0; P.nav.hookVz = 0;
  P.nav.climbVel = 0;
  P.nav.shimmyDir = 0; P.nav.cornerT = 0;
  bootSpark.material.opacity = 0;
  zipSpark.material.opacity = 0;
  SFX.setZip(0);
  if(!P.gliding) setCaneBack(false);
}

function triggerSnapBurst(pos){
  snapBurst.position.set(pos.x, pos.y + 0.35, pos.z);
  snapBurst.material.color.setHex(0x7ce6ff);
  P.nav.burstT = 0.22;
}


function getCurrentMoveInput(){
  let ix=joy.x, iy=joy.y;
  const kx=(K.d?1:0)-(K.a?1:0), ky=(K.w?1:0)-(K.s?1:0);
  if(kx||ky){ix=kx; iy=ky;}
  let mag=Math.min(1, Math.hypot(ix,iy));
  if(mag<0.12) return {wx:0, wz:0, mag:0};
  mag=Math.min(1, (mag-0.12)/0.8);
  const fxd=-Math.sin(G.camYaw), fzd=-Math.cos(G.camYaw), rxd=Math.cos(G.camYaw), rzd=-Math.sin(G.camYaw);
  let wx=fxd*iy+rxd*ix, wz=fzd*iy+rzd*ix;
  const wl=Math.hypot(wx,wz)||1;
  return {wx:wx/wl, wz:wz/wl, mag};
}
function boostParkourCamera(dur=0.95){
  if(G.camPid===null){
    G.camManual = Math.min(G.camManual, 0.22);
    G.camFlowBoost = Math.max(G.camFlowBoost || 0, dur);
  }
}
function refreshChain(sec=3.2){
  if(P.chain > 0) P.chainT = Math.max(P.chainT, sec);
}
function pressJump(){
  if(P.bino || P.tnOpen) return;
  G.jumpHeld=true;
  P.idleT=0; P.idleAct=0;

  if(P.nav.mode==='ledge'){P.nav.useBuf=0; startMantle();return;}
  if(P.nav.mode==='mantle' || P.nav.mode==='takedown' || P.nav.mode==='cannon')return;

  if(P.nav.mode!=='none'){
    P.nav.useBuf=0;
    const mode=P.nav.mode, obj=P.nav.obj, rSpd=P.nav.railSpd, pAng0=P.nav.pendAng, pVel0=P.nav.pendVel;
    const hYaw0=P.nav.hookYaw;
    // Shorter cooldown when vaulting up from under a wire so you can smoothly re-catch ON TOP of the wire!
    detachNav(mode==='hang' ? 0.16 : (mode==='hook' || mode==='bar' ? 0.30 : (mode==='pipe' ? 0.32 : 0.24)));
    P.grounded=false; P.coyote=0; P.jumps=1; P.sq=-.20;
    refreshChain(3.2);
    if(mode==='pipe' && obj){
      const mi=getCurrentMoveInput();
      const vxP = obj.nx*5.8 + (mi.mag>0.2 ? mi.wx*2.8*mi.mag : 0);
      const vzP = obj.nz*5.8 + (mi.mag>0.2 ? mi.wz*2.8*mi.mag : 0);
      P.vel.set(vxP, JV*0.96, vzP);
      P.face=Math.atan2(vxP, vzP);
      boostParkourCamera(0.65);
    } else if(mode==='rail' && obj){
      const mi=getCurrentMoveInput();
      let vxR = obj.dir.x*rSpd*1.04, vzR = obj.dir.z*rSpd*1.04;
      if(mi.mag > 0.22){
        const steerGain = Math.abs(rSpd) < 3.5 ? 6.2 : 3.2;
        vxR += mi.wx * steerGain * mi.mag;
        vzR += mi.wz * steerGain * mi.mag;
      }
      P.vel.set(vxR, JV*1.02, vzR);
      if(Math.hypot(vxR, vzR) > 1.2) P.face = Math.atan2(vxR, vzR);
      boostParkourCamera(0.95);
    } else if(mode==='hang' && obj){
      const isSloped = Math.abs(obj.dir.y) > 0.04;
      const pAng = pAng0, pVel = pVel0;
      const wdL = Math.hypot(obj.dir.x, obj.dir.z) || 1;
      const ppx = obj.dir.z/wdL, ppz = -obj.dir.x/wdL;
      boostParkourCamera(1.0);
      if(!isSloped && (Math.abs(pAng) > 0.14 || Math.abs(pVel) > 0.45)){
        // Hook-Style Wide-Arc Pendulum Launch at any angle along the wire swing!
        const L_p = 2.55;
        const mi = getCurrentMoveInput();
        const sgn = Math.abs(pVel) > 0.45 ? Math.sign(pVel) : Math.sign(pAng || 1);
        const swFx = ppx * sgn, swFz = ppz * sgn;
        let aimX = swFx, aimZ = swFz;
        if(mi.mag > 0.22){
          aimX = swFx*0.45 + mi.wx*0.55;
          aimZ = swFz*0.45 + mi.wz*0.55;
          const al = Math.hypot(aimX, aimZ) || 1; aimX /= al; aimZ /= al;
        }
        const arcFrac = Math.min(1, Math.abs(pAng) / (Math.PI * 0.78));
        const tangSpd = Math.abs(pVel) * L_p;
        const highSweet = arcFrac >= 0.45 && (pAng * pVel >= -0.35);
        const launchH = Math.min(19.0, Math.max(9.2, tangSpd * 0.96 + (highSweet ? 6.0 : 4.8) + arcFrac * 4.0));
        const lvY = (highSweet ? 13.4 : 12.2) + arcFrac * 3.4 + Math.min(2.0, tangSpd * 0.12);
        P.vel.set(obj.dir.x*rSpd*0.65 + aimX*launchH, lvY, obj.dir.z*rSpd*0.65 + aimZ*launchH);
        if(Math.hypot(P.vel.x, P.vel.z) > 1.2) P.face = Math.atan2(P.vel.x, P.vel.z);
        if(arcFrac > 0.50) addStyle(1);
      } else {
        // Athletic upward vault UP & OVER the wire (preserves full zipline momentum + directional carry!)
        const mi=getCurrentMoveInput();
        let vxH = obj.dir.x*rSpd*1.02, vzH = obj.dir.z*rSpd*1.02;
        if(mi.mag > 0.22 && Math.abs(rSpd) < 3.5){
          vxH += mi.wx * 5.2 * mi.mag;
          vzH += mi.wz * 5.2 * mi.mag;
        }
        P.vel.set(vxH, JV*1.09, vzH);
        if(Math.hypot(vxH, vzH) > 1.2) P.face = Math.atan2(vxH, vzH);
      }
      P.flip = 0.88;
      SFX.flip();
      return;
    } else if(mode==='bar' && obj){
      const pxB = -obj.nz, pzB = obj.nx;
      const sgn = pVel0 >= 0 ? 1 : -1;
      const mi = getCurrentMoveInput();
      let aimX = pxB*sgn, aimZ = pzB*sgn;
      if(mi.mag > 0.25){
        aimX = aimX*0.50 + mi.wx*0.50; aimZ = aimZ*0.50 + mi.wz*0.50;
        const al = Math.hypot(aimX, aimZ) || 1; aimX /= al; aimZ /= al;
      }
      const sweetSpot = (Math.sin(pAng0)*sgn > 0.42 && Math.cos(pAng0) < 0.40);
      const launchH = Math.min(19.6, (sweetSpot ? 13.8 : 11.6) + Math.abs(pVel0)*0.50);
      P.vel.set(aimX*launchH, sweetSpot ? 16.8 : 15.0, aimZ*launchH);
      P.face = Math.atan2(aimX, aimZ);
      P.flip = sweetSpot ? 1.40 : 1.22; P.sq = -0.28;
      refreshChain(3.5);
      boostParkourCamera(1.1);
      triggerSnapBurst(P.pos);
      SFX.flip();
      addStyle(sweetSpot ? 3 : 2);
      if(sweetSpot) showToast('APEX BAR FLING!', 'cy', 1.0);
      return;
    } else if(mode==='hook' && obj){
      // Manual Pendulum Release at ANY angle along the 10:30..6:00..1:30 arc!
      const L_h = 2.65;
      const mi = getCurrentMoveInput();
      const sgn = Math.abs(pVel0) > 0.45 ? Math.sign(pVel0) : (Math.abs(pAng0) > 0.2 ? Math.sign(pAng0) : 1);
      const swFx = Math.sin(hYaw0) * sgn, swFz = Math.cos(hYaw0) * sgn;
      let aimX = swFx, aimZ = swFz;
      if(mi.mag > 0.22){
        aimX = swFx*0.42 + mi.wx*0.58;
        aimZ = swFz*0.42 + mi.wz*0.58;
        const al = Math.hypot(aimX, aimZ) || 1; aimX /= al; aimZ /= al;
      }
      const arcFrac = Math.min(1, Math.abs(pAng0) / (Math.PI * 0.75));
      const tangSpd = Math.abs(pVel0) * L_h;
      const highSweet = arcFrac >= 0.48 && (pAng0 * pVel0 >= -0.35);
      const launchH = Math.min(19.2, Math.max(9.6, tangSpd * 0.98 + (highSweet ? 6.4 : 5.2) + arcFrac * 4.0));
      const lvY = (highSweet ? 13.6 : 12.4) + arcFrac * 3.6 + Math.min(2.0, tangSpd * 0.12);
      P.vel.set(aimX * launchH, lvY, aimZ * launchH);
      P.face = Math.atan2(aimX, aimZ);
      P.flip = (arcFrac > 0.40 || launchH > 10.5) ? 1.10 : 0.78;
      P.sq = -0.24;
      refreshChain(3.5);
      boostParkourCamera(1.1);
      triggerSnapBurst(P.pos);
      SFX.flip();
      if(arcFrac > 0.50) addStyle(1);
      return;
    } else if(mode==='spire'){
      const mi=getCurrentMoveInput();
      if(mi.mag > 0.18){
        const spLaunch = 8.4 * Math.max(0.65, mi.mag);
        P.vel.set(mi.wx * spLaunch, JV * 1.04, mi.wz * spLaunch);
        P.face = Math.atan2(mi.wx, mi.wz);
        P.flip = 0.76;
        boostParkourCamera(0.85);
      } else {
        P.vel.y = JV * 1.02;
      }
    } else {
      P.vel.y=JV;
    }
    SFX.jump();
    return;
  }

  function tryAirJump(){
    if(P.jumps<2){
      P.vel.y=JV2; P.jumps=2; P.flip=1; P.tripleSpin=0; P.sq=-.22;
      SFX.flip();
      return true;
    }
    if(P.tripleUnlocked && P.jumps<3){
      P.vel.y=JV3; P.jumps=3; P.flip=1.25; P.tripleSpin=1.0; P.sq=-.28;
      // Extra forward surge so Triple Jump clears epic Parisian rooftop avenues!
      const hsp=Math.hypot(P.vel.x,P.vel.z);
      if(hsp>1.0){P.vel.x+=Math.sin(P.face)*1.9; P.vel.z+=Math.cos(P.face)*1.9;}
      tripleRing.position.set(P.pos.x, P.pos.y+0.14, P.pos.z);
      tripleRing.scale.setScalar(0.5);
      P.tripleFx = 0.36;
      snapBurst.position.set(P.pos.x, P.pos.y+0.35, P.pos.z);
      snapBurst.material.color.setHex(0x66ff9e);
      P.nav.burstT = 0.24;
      SFX.tripleJump();
      return true;
    }
    return false;
  }

  if(P.gliding){
    setGlide(false);
    tryAirJump();
    return;
  }

  if(P.grounded||P.coyote>0){
    const wasBall = P.ballRoll;
    if(P.onMover && P.onMover.type==='tram'){
      P.vel.x += P.onMover.vx * 0.65;
      P.vel.z += P.onMover.vz * 0.65;
    }
    P.onMover = null;
    P.rollT=0;
    P.vel.y = wasBall ? (JV * 1.08) : JV;
    P.grounded=false;P.coyote=0;P.jumps=1;P.tripleSpin=0;P.sq=-.18;
    if(wasBall){P.flip = 1.15; addStyle(1);}
    triggerDust(P.pos.x, P.pos.y, P.pos.z, 0.85);
    SFX.jump();
  } else {
    const wk = findWallKick();
    if(wk){
      P.vel.set(wk.nx*8.2, 13.2, wk.nz*8.2);
      P.face = Math.atan2(wk.nx, wk.nz);
      P.jumps = 1; P.flip = 0.92; P.sq = -0.24; P.wallKickCd = 0.22; P.wallKickAnim = 0.22; P.diving = false;
      boostParkourCamera(0.75);
      triggerDust(P.pos.x - wk.nx*0.28, P.pos.y + 0.65, P.pos.z - wk.nz*0.28, 1.0);
      SFX.wallKick();
      addStyle(1);
      P.chain++; P.chainT=3.2;
    }
    else if(tryAirJump()){}
    else P.buf=.19;
  }
}
function releaseJump(){if(!G.jumpHeld)return;G.jumpHeld=false;if(P.jumps===1&&P.vel.y>4)P.vel.y*=.5}


function interact(){
  if(P.bino){G.tagBinocucomTarget(); return;}
  if(P.nav.mode==='mantle' || P.nav.mode==='takedown' || P.nav.mode==='cannon') return;
  if((P.nav.mode==='spire' || P.nav.mode==='rail') && P.nav.snapT<=0){
    const td = G.findTakedownTarget();
    if(td){G.startDiveTakedown(td); return;}
  }
  if(P.nav.mode!=='none'){
    G.useHeld = false;
    detachNav(0.28);
    P.vel.y = 1.4;
    P.jumps = 1;
    return;
  }
  const cand = P.near || findNearestBlueSparkle();
  if(cand) attachToNav(cand);
  else P.nav.useBuf = 0.28;
}


function solidTopAt(s, x, z){
  if(!s.ramp) return s.top;
  let u=0;
  if(s.rampDir==='N') u = ((s.z + s.hd) - z) / (s.hd*2);
  else if(s.rampDir==='S') u = (z - (s.z - s.hd)) / (s.hd*2);
  else if(s.rampDir==='E') u = (x - (s.x - s.hw)) / (s.hw*2);
  else u = ((s.x + s.hw) - x) / (s.hw*2);
  u = Math.max(0, Math.min(1, u));
  return s.lowY + (s.highY - s.lowY) * u;
}
function groundAt(x,z,maxY){
  let b=null, bestY=-1e9;
  const rr=R*.6;
  const nearG = querySolidsBox(x-rr-0.2, x+rr+0.2, z-rr-0.2, z+rr+0.2, _qGround);
  for(const s of nearG){
    if(s.disabled) continue;
    if(s.isCircle){
      const dx=x-s.x, dz=z-s.z, mr=s.rad+rr;
      if(dx*dx+dz*dz >= mr*mr) continue;
    } else {
      if(Math.abs(x-s.x)>=s.hw+rr || Math.abs(z-s.z)>=s.hd+rr) continue;
    }
    const sy = solidTopAt(s, x, z);
    if(sy <= maxY && sy > bestY){bestY = sy; b = s; b._hitY = sy;}
  }
  return b;
}
// True Circle-vs-AABB Minimum-Translation-Vector (MTV) wall resolver:
// Eliminates the IEEE-754 1-ULP axis-split wall teleport bug permanently & slides smoothly around all corners!
function resolveWalls(){
  const p=P.pos, EPS=1e-4;
  const nearW = querySolidsBox(p.x-R-0.6, p.x+R+0.6, p.z-R-0.6, p.z+R+0.6, _qWall);
  for(let iter=0;iter<2;iter++){
    for(const s of nearW){
      if(s.disabled || s.bottom >= p.y + HGT) continue;
      if(Math.abs(p.x - s.x) >= s.hw + R || Math.abs(p.z - s.z) >= s.hd + R) continue;
      const sTopAt = s.ramp ? solidTopAt(s, p.x, p.z) : s.top;
      if(sTopAt <= p.y + STEP + (s.ramp ? 0.42 : 0)) continue;
      if(s.isCircle){
        const vx = p.x - s.x, vz = p.z - s.z, d2 = vx*vx + vz*vz, minR = s.rad + R;
        if(d2 < minR*minR && d2 > 1e-8){
          const d = Math.sqrt(d2), nx = vx/d, nz = vz/d, push = (minR - d) + EPS;
          p.x += nx*push; p.z += nz*push;
          const vn = P.vel.x*nx + P.vel.z*nz;
          if(vn < 0){P.vel.x -= vn*nx; P.vel.z -= vn*nz;}
        }
        continue;
      }
      const cx = Math.max(s.x - s.hw, Math.min(s.x + s.hw, p.x));
      const cz = Math.max(s.z - s.hd, Math.min(s.z + s.hd, p.z));
      const vx = p.x - cx, vz = p.z - cz;
      const d2 = vx*vx + vz*vz;
      if(d2 >= R*R) continue;
      if(d2 > 1e-10){
        const d = Math.sqrt(d2);
        const nx = vx/d, nz = vz/d;
        const push = (R - d) + EPS;
        p.x += nx * push;
        p.z += nz * push;
        const vn = P.vel.x*nx + P.vel.z*nz;
        if(vn < 0){
          if(P.ballRoll && vn < -3.5){
            const bounce = 1.56;
            P.vel.x -= vn*nx*bounce; P.vel.z -= vn*nz*bounce;
            if(P.ballBounceCd <= 0){
              P.ballBounceCd = 0.16;
              SFX.ballBounce();
              triggerDust(p.x - nx*0.25, p.y+0.45, p.z - nz*0.25, 0.9);
              P.camShake = Math.max(P.camShake, Math.min(0.18, -vn*0.01));
            }
          } else {
            P.vel.x -= vn*nx; P.vel.z -= vn*nz;
          }
        }
      } else {
        // Center penetrated inside AABB: resolve strictly along the shallowest axis ONLY!
        const dx = p.x - s.x, dz = p.z - s.z;
        const ox = s.hw + R - Math.abs(dx), oz = s.hd + R - Math.abs(dz);
        if(ox < oz){
          const sg = dx < 0 ? -1 : 1;
          p.x += sg*(ox + EPS);
          if(P.vel.x*sg < 0) P.vel.x = 0;
        } else {
          const sg = dz < 0 ? -1 : 1;
          p.z += sg*(oz + EPS);
          if(P.vel.z*sg < 0) P.vel.z = 0;
        }
      }
    }
  }
}

  function updateMovers(dt, t) {
    const p = P.pos;
    const nav = P.nav;
 // Update Dynamic Moving Platforms (Spinning Clockwork Gears & Ridable Parisian Sky-Gondolas!)
 for(const mv of movers){
   if(mv.type === 'gear'){
     const dAng = mv.angVel * dt;
     mv.ang += dAng;
     mv.g.rotation.y = mv.ang;
     if(P.grounded && P.onMover === mv && nav.mode === 'none'){
       const rx = p.x - mv.cx, rz = p.z - mv.cz;
       const ca = Math.cos(dAng), sa = Math.sin(dAng);
       p.x = mv.cx + rx*ca + rz*sa;
       p.z = mv.cz - rx*sa + rz*ca;
       P.face += dAng;
     }
   } else if(mv.type === 'tram'){
     const u = 0.5 - 0.5*Math.cos(t*mv.spd + mv.ph);
     const nx = mv.ax + (mv.bx - mv.ax)*u;
     const nz = mv.az + (mv.bz - mv.az)*u;
     mv.dx = nx - mv.solid.x; mv.dz = nz - mv.solid.z;
     mv.vx = dt > 1e-4 ? mv.dx/dt : 0; mv.vz = dt > 1e-4 ? mv.dz/dt : 0;
     mv.solid.x = nx; mv.solid.z = nz;
     mv.g.position.set(nx, mv.y, nz);
     if(P.grounded && P.onMover === mv && nav.mode === 'none'){
       p.x += mv.dx; p.z += mv.dz;
     }
   }
 }

  }

  function updateSprings(dt, t) {
 // Animate 6 Bouncy Striped Bistro Spring Canopies & Launch Detection!
 for(const spC of springs){
   if(spC.cd > 0) spC.cd -= dt;
   if(spC.bounceT > 0){
     spC.bounceT = Math.max(0, spC.bounceT - dt);
     const w = Math.sin((1 - spC.bounceT/0.42)*Math.PI*3) * (spC.bounceT/0.42);
     spC.pad.position.y = 0.72 + w*0.18;
     spC.pad.scale.set(1 - w*0.14, 1 + w*0.26, 1 - w*0.14);
   } else {
     spC.pad.position.y = 0.72; spC.pad.scale.set(1,1,1);
   }
   const inSpringY = (P.pos.y >= spC.baseY - 0.35 && P.pos.y <= spC.y + 0.85);
   const springVelOk = (P.grounded || P.vel.y <= 2.4) && (!spC.vaultExit || P.grounded || P.vel.y > -7.5);
   if(spC.cd <= 0 && P.nav.mode==='none' && springVelOk && inSpringY && Math.hypot(P.pos.x - spC.x, P.pos.z - spC.z) < spC.r){
     if(P.gliding) setGlide(false);
     P.diving = false; P.rollT = 0;
     P.pos.y = Math.max(P.pos.y, spC.y + 0.08);
     P.vel.y = spC.power;
     // Carry crisp horizontal speed smoothly if sprinting/walking into the bouncy canopy!
     const miS = getCurrentMoveInput();
     if(miS.mag > 0.25 && Math.hypot(P.vel.x, P.vel.z) < 7.6){P.vel.x = miS.wx*7.6*miS.mag; P.vel.z = miS.wz*7.6*miS.mag;}
     P.grounded = false; P.coyote = 0; P.jumps = 1; P.flip = 1.08; P.sq = -0.32;
     spC.bounceT = 0.42; spC.cd = 0.45;
     triggerSnapBurst(P.pos);
     SFX.spring();
     addStyle(1);
     P.chain++; P.chainT=3.2; if(P.chain>=2) SFX.chainChime(P.chain);
   }
 }
  }

  function updatePlayerPhysicsAndAnim(dt, t, activeVault) {
    const p = P.pos;
    const nav = P.nav;
    const activeTunnel = G.frameMeta.activeTunnel;
    const _elSpdFx = G._elSpdFx;
    const _hudC = G._hudC;
    const _scanV = G._scanV;

 // --- Input to camera-relative world vector ---
 let ix=joy.x,iy=joy.y;const kx=(K.d?1:0)-(K.a?1:0),ky=(K.w?1:0)-(K.s?1:0);if(kx||ky){ix=kx;iy=ky}
 if(P.bino){
   G.camYaw -= ix*1.55*dt;
   G.camPitch = Math.max(-0.52, Math.min(0.72, G.camPitch - iy*1.15*dt));
   ix = 0; iy = 0;
 }
 if(K.q)G.camYaw-=2*dt;if(K.e)G.camYaw+=2*dt;
 let mag=Math.min(1,Math.hypot(ix,iy));if(mag<.12)mag=0;else mag=Math.min(1,(mag-.12)/.8);
 const fxd=-Math.sin(G.camYaw),fzd=-Math.cos(G.camYaw),rxd=Math.cos(G.camYaw),rzd=-Math.sin(G.camYaw);
 let wx=fxd*iy+rxd*ix,wz=fzd*iy+rzd*ix;const wl=Math.hypot(wx,wz)||1;wx/=wl;wz/=wl;
 if(mag&&!P.t0)P.t0=t;

 let sp=0, turn=0, braking=false;

 // ==================== MODE A: SPECIAL TRAVERSAL (SPIRE / WIRE / PIPE / LEDGE / MANTLE) ====================
 if(nav.mode!=='none'){
   P.prevFace=P.face;

   if(nav.mode==='takedown'){
     nav.snapT = Math.max(0, nav.snapT - dt);
     const u = 1 - nav.snapT / Math.max(1e-4, nav.snapDur);
     const eXZ = u*u*(3 - 2*u), eY = Math.pow(u, 1.35);
     const tgt = nav.obj;
     if(tgt && tgt.pos) nav.to.set(tgt.pos.x, tgt.pos.y + 0.04, tgt.pos.z);
     p.x = nav.from.x + (nav.to.x - nav.from.x)*eXZ;
     p.z = nav.from.z + (nav.to.z - nav.from.z)*eXZ;
     p.y = nav.from.y + (nav.to.y - nav.from.y)*eY + Math.sin(u*Math.PI)*0.45;
     if(nav.snapT <= 0){
       p.copy(nav.to);
       const fxT=Math.sin(P.face), fzT=Math.cos(P.face);
       if(tgt && tgt.kind==='guard' && !tgt.obj.dead){
         const g=tgt.obj;
         g.hp=0; g.dead=true; g.koT=0.48; g.airborne=true; g.atkState='none';
         if(g.teleRing) g.teleRing.visible=false;
         g.vx=fxT*6.2; g.vy=7.4; g.vz=fzT*6.2;
         g.coneMesh.visible=false; g.discMesh.visible=false; g.alertIcon.visible=false; g.confIcon.visible=false; g.hpGroup.visible=false;
         P.koCount++;
         const bonus = (g.heavy ? 25 : 15) + (P.upg.oblit ? 10 : 0);
         P.gold += bonus; saveProgress();
         if(P.upg.oblit){g.koT = 0.02; g.g.visible = false; SFX.obliterate();}
         if(g.hasLoot){g.hasLoot=false; if(g.pouch) g.pouch.visible=false;}
         spawnLootCoins(g.pos.x, g.pos.y+0.2, g.pos.z, g.heavy ? 8 : 5);
         showToast((P.upg.oblit ? 'SILENT OBLITERATION! +' : 'SILENT DIVE TAKEDOWN! +')+bonus+'G', P.upg.oblit?'cy':'em', 1.85);
         spawnPopup(_tmpV1.set(g.pos.x, g.pos.y+2.1, g.pos.z), (P.upg.oblit?'OBLITERATED +':'TAKEDOWN! +')+bonus+'G', P.upg.oblit?'cy':'em');
         addStyle(3);
       } else if(tgt && tgt.kind==='sniper' && !tgt.obj.dead){
         koCrowSniper(tgt.obj, fxT, fzT, false, true);
       }
       slamRing.position.set(p.x, p.y+0.06, p.z); slamRing.scale.setScalar(0.75);
       slamRing.material.color.setHex(0x66ff9e); P.slamFx = 0.28;
       triggerDust(p.x, p.y, p.z, 1.55);
       triggerSmear('dive');
       P.hitStop = 0.048; P.camShake = Math.max(P.camShake, 0.22);
       SFX.takedown();
       detachNav(0.24);
       P.grounded=true; P.jumps=0; P.vel.set(mag>0.25?wx*4.8:0, 0, mag>0.25?wz*4.8:0); P.landW=0.40; P.sq=0.22;
     }
   } else    if(nav.mode==='mantle'){
     nav.snapT=Math.max(0, nav.snapT-dt);
     const u=1 - nav.snapT/nav.snapDur;
     const e=u*u*(3-2*u);
     p.lerpVectors(nav.from, nav.to, e);
     p.y += Math.sin(u*Math.PI)*0.36;
     if(nav.snapT<=0){
       p.copy(nav.to);
       detachNav(0.2);
       P.grounded=true; P.jumps=0;
       refreshChain(3.2);
       // Carry forward stick momentum smoothly straight out of a rooftop mantle into a sprint!
       if(mag > 0.25) P.vel.set(wx * 7.8 * mag, 0, wz * 7.8 * mag);
       else P.vel.set(0,0,0);
       P.landW=0.45;
     }
   } else if(nav.mode==='cannon'){
     const cn = nav.obj;
     nav.snapT = Math.max(0, nav.snapT - dt);
     p.set(cn.x, cn.y + 0.92, cn.z);
     P.vel.set(0,0,0);
     P.face = cn.yaw;
     rig.visible = false;
     if(nav.snapT <= 0){
       detachNav(0.25);
       P.pos.set(cn.x, cn.y + 1.32, cn.z);
       P.vel.set(cn.vx, cn.vy, cn.vz);
       P.face = cn.yaw;
       P.grounded = false; P.coyote = 0; P.jumps = 1; P.flip = 1.75; P.sq = -0.36;
       cn.recoilT = 0.42; cn.cd = 0.90;
       P.chain++; P.chainT = 4.2; addStyle(2);
       boostParkourCamera(1.25);
       triggerSnapBurst(_tmpV1.set(cn.x, cn.y+1.35, cn.z));
       triggerDust(cn.x, cn.y, cn.z, 2.3);
       P.camShake = Math.max(P.camShake, 0.32);
       SFX.cannonBoom();
       showToast(cn.label.toUpperCase()+' · BLAST OFF!', 'cy', 1.6);
       spawnPopup(_tmpV1.set(cn.x, cn.y+2.2, cn.z), 'BOOM!', 'gd');
     }
   } else if(nav.snapT>0){
     nav.snapT=Math.max(0, nav.snapT-dt);
     const u=1 - nav.snapT/nav.snapDur;
     if(nav.latchSpin){
       // Smooth acrobatic 360° latch drop: centers quickly horizontally, pops gently then drops smoothly onto target!
       const eXZ = 1 - Math.pow(1 - u, 2.6);
       const eY  = u*u*(3 - 2*u);
       p.x = nav.from.x + (nav.to.x - nav.from.x)*eXZ;
       p.z = nav.from.z + (nav.to.z - nav.from.z)*eXZ;
       p.y = nav.from.y + (nav.to.y - nav.from.y)*eY + Math.sin(u*Math.PI)*nav.snapArc;
     } else {
       const e=u*u*(3-2*u);
       p.lerpVectors(nav.from, nav.to, e);
       if(nav.mode!=='ledge' || nav.canePull) p.y += Math.sin(u*Math.PI)*nav.snapArc;
     }
     if(nav.snapT<=0){
       p.copy(nav.to);
       if(nav.mode==='ledge'){
         if(nav.canePull){
           nav.canePull = 0;
           setCaneBack(true);
           SFX.ledge();
         }
       } else {
         if(nav.latchSpin){
           P.landW = 0.34; P.sq = 0.16;
           nav.latchSpin = 0;
           SFX.step(true);
         }
         if(nav.canePull){
           nav.canePull = 0;
           if(nav.mode==='pipe') setCaneBack(true);
         }
       }
     }
   } else if(nav.mode==='ledge'){
     const lg = nav.obj, so = lg.so;
     P.vel.set(0,0,0);
     if(nav.cornerT > 0){
       nav.cornerT = Math.max(0, nav.cornerT - dt);
       const u = 1 - nav.cornerT / Math.max(1e-4, nav.cornerDur);
       const e = u*u*(3 - 2*u);
       p.lerpVectors(nav.from, nav.to, e);
       p.x += nav.cornerArcX * Math.sin(u*Math.PI) * 0.24;
       p.z += nav.cornerArcZ * Math.sin(u*Math.PI) * 0.24;
       P.face = nav.cornerFaceFrom + wrap(nav.cornerFaceTo - nav.cornerFaceFrom)*e;
       nav.shimmyDir = 0;
       if(nav.cornerT <= 0){p.copy(nav.to); lg.hangPos.copy(nav.to); P.face = nav.cornerFaceTo;}
     } else {
       p.copy(lg.hangPos);
       const nx = nav.ledgeNx, nz = nav.ledgeNz;
       const tx = -nz, tz = nx;
       const towardWall = mag>0.25 ? (wx*(-nx) + wz*(-nz))*mag : 0;
       const shimmyIn   = mag>0.22 ? (wx*tx + wz*tz)*mag : 0;
       if(towardWall > 0.52 && Math.abs(towardWall) > Math.abs(shimmyIn)*1.1){
         nav.shimmyDir = 0;
         nav.ledgePushT += dt;
         if(nav.ledgePushT > 0.09) startMantle();
       } else if(towardWall < -0.60 && Math.abs(towardWall) > Math.abs(shimmyIn)*1.1){
         detachNav(0.26);
         P.vel.set(nx*2.2, 0.5, nz*2.2);
         P.jumps=1;
       } else {
         nav.ledgePushT = 0;
         if(Math.abs(shimmyIn) > 0.20){
           const step = shimmyIn * 2.95 * dt;
           nav.shimmyDir = Math.sign(shimmyIn);
           nav.shimmyPh += Math.abs(shimmyIn) * dt * 10.2;
           const curSin = Math.sin(nav.shimmyPh);
           if((nav.prevShimSin<=0 && curSin>0) || (nav.prevShimSin>=0 && curSin<0)) SFX.shimmy();
           nav.prevShimSin = curSin;
           const isXWall = Math.abs(nx) > 0.5;
           const span = isXWall ? so.hd : so.hw;
           const nextX = lg.hangPos.x + tx*step, nextZ = lg.hangPos.z + tz*step;
           const perp = isXWall ? (nextZ - so.z) : (nextX - so.x);
           const wallCoord = isXWall ? (so.x + nx*so.hw) : (so.z + nz*so.hd);
           if(Math.abs(perp) <= span - 0.28){
             if(!solidBlocksBetween(lg.hangPos.x, lg.hangPos.y+1.0, lg.hangPos.z, nextX, lg.hangPos.y+1.0, nextZ)){
               lg.hangPos.set(nextX, lg.hangPos.y, nextZ);
               lg.landPos.set(isXWall ? (wallCoord - nx*0.58) : nextX, so.top + 0.03, isXWall ? nextZ : (wallCoord - nz*0.58));
               p.copy(lg.hangPos);
             }
           } else {
             const endSgn = Math.sign(perp);
             const newNx = isXWall ? 0 : endSgn, newNz = isXWall ? endSgn : 0;
             const lipH = so.roof ? 0.22 : 0.0;
             let continuedSlab = null;
             const nearSlab = querySolidsBox(nextX-0.5, nextX+0.5, nextZ-0.5, nextZ+0.5, _qLedge);
             for(const o of nearSlab){
               if(o===so || o.disabled || o.interior || !o.roof || Math.abs(o.top - so.top) > 0.08) continue;
               const edgeMatch = isXWall ? Math.abs((o.x + nx*o.hw) - (so.x + nx*so.hw)) < 0.15 : Math.abs((o.z + nz*o.hd) - (so.z + nz*so.hd)) < 0.15;
               const insideSpan = isXWall ? (Math.abs(nextZ - o.z) < o.hd - 0.12) : (Math.abs(nextX - o.x) < o.hw - 0.12);
               if(edgeMatch && insideSpan){continuedSlab = o; break;}
             }
             if(continuedSlab){
               lg.so = continuedSlab;
               lg.hangPos.set(nextX, lg.hangPos.y, nextZ);
               lg.landPos.set(isXWall ? (continuedSlab.x + nx*(continuedSlab.hw - 0.58)) : nextX, continuedSlab.top + 0.03, isXWall ? nextZ : (continuedSlab.z + nz*(continuedSlab.hd - 0.58)));
               p.copy(lg.hangPos);
             } else {
               const adjSpan = isXWall ? so.hw : so.hd;
               if(adjSpan >= 0.9){
                 const cX = isXWall ? (so.x + nx*(so.hw - 0.44)) : (so.x + endSgn*(so.hw + 0.260));
                 const cZ = isXWall ? (so.z + endSgn*(so.hd + 0.260)) : (so.z + nz*(so.hd - 0.44));
                 const lX = isXWall ? cX : (so.x + endSgn*(so.hw - 0.58));
                 const lZ = isXWall ? (so.z + endSgn*(so.hd - 0.58)) : cZ;
                 const cPos = _tmpV2.set(cX, so.top + lipH - 1.947, cZ);
                 if(!solidBlocksBetween(cPos.x, cPos.y+1.0, cPos.z, cPos.x + newNx*0.2, cPos.y+1.0, cPos.z + newNz*0.2) && !ledgeLandBlocked(so, lX, lZ)){
                   nav.from.copy(lg.hangPos);
                   nav.to.copy(cPos);
                   nav.cornerArcX = nx + newNx; nav.cornerArcZ = nz + newNz;
                   nav.cornerFaceFrom = P.face;
                   nav.cornerFaceTo = Math.atan2(-newNx, -newNz);
                   nav.cornerDur = 0.22; nav.cornerT = 0.22;
                   lg.nx = newNx; lg.nz = newNz;
                   nav.ledgeNx = newNx; nav.ledgeNz = newNz;
                   lg.hangPos.copy(cPos);
                   lg.landPos.set(lX, so.top + 0.03, lZ);
                   SFX.shimmy();
                 }
               }
             }
           }
         } else {
           nav.shimmyDir = 0;
         }
       }
     }
   } else if(nav.mode==='wall'){
     const so=nav.wallSo, nx=nav.wallNx, nz=nav.wallNz;
     const tx=-nz, tz=nx;
     const awayIn  = mag>0.25 ? (wx*nx + wz*nz)*mag : 0;
     const slideIn = mag>0.18 ? (wx*tx + wz*tz)*mag : 0;
     if(awayIn > 0.65 && Math.abs(awayIn) > Math.abs(slideIn)*1.25){
       detachNav(0.28); P.grounded=true;
       P.vel.set(nx*3.2, 0, nz*3.2);
     } else {
       const isXWall = Math.abs(nx) > 0.5;
       const span = isXWall ? so.hd : so.hw;
       let curPerp = isXWall ? (p.z - so.z) : (p.x - so.x);
       nav.wallSlideDir = Math.abs(slideIn) > 0.16 ? Math.sign(slideIn) : 0;
       if(nav.wallSlideDir !== 0){
         const stepW = slideIn * 2.55 * dt;
         const nextP = Math.max(-(span - 0.30), Math.min(span - 0.30, curPerp + stepW));
         const nX = isXWall ? (so.x + nx*(so.hw + 0.34)) : (so.x + nextP);
         const nZ = isXWall ? (so.z + nextP) : (so.z + nz*(so.hd + 0.34));
         const gsW = groundAt(nX, nZ, p.y + STEP);
         if(gsW && Math.abs(gsW._hitY - p.y) < 0.40){
           p.set(nX, gsW._hitY, nZ); curPerp = nextP;
         }
       }
       nav.wallPeek = (Math.abs(curPerp) >= span - 0.62) ? Math.sign(curPerp) : 0;
       P.face = Math.atan2(nx, nz);
       sp = Math.abs(slideIn) * 2.55;
     }
   } else if(nav.mode==='barrel'){
     const bSpd = mag > 0.12 ? 3.5*mag : 0;
     if(bSpd > 0.05){
       p.x += wx*bSpd*dt; p.z += wz*bSpd*dt;
       resolveWalls();
       const gsB = groundAt(p.x, p.z, p.y + STEP);
       if(gsB && Math.abs(gsB._hitY - p.y) < 0.45) p.y = gsB._hitY;
       else {p.x -= wx*bSpd*dt; p.z -= wz*bSpd*dt;}
       P.face += wrap(Math.atan2(wx, wz) - P.face)*(1 - Math.exp(-12*dt));
     }
     sp = bSpd;
     P.barrelMoving = bSpd > 0.25;
     if(P.barrelMoving){
       const prevB = Math.sin(P.barrelStepPh);
       P.barrelStepPh += dt * 14.0;
       const curB = Math.sin(P.barrelStepPh);
       if((prevB<=0 && curB>0) || (prevB>=0 && curB<0)) SFX.barrelStep();
     }
     slyBarrel.rotation.set(Math.sin(P.barrelStepPh)*0.07*(P.barrelMoving?1:0), P.face, Math.cos(P.barrelStepPh)*0.08*(P.barrelMoving?1:0));
     slyBarrel.position.y = Math.abs(Math.sin(P.barrelStepPh))*0.06*(P.barrelMoving?1:0);
   } else if(nav.mode==='spire'){
     p.copy(nav.obj.tip);
     P.vel.set(0,0,0);
     if(mag>0.15) P.face+=wrap(Math.atan2(wx,wz)-P.face)*(1-Math.exp(-12*dt));
   } else if(nav.mode==='rail'){
     const rl=nav.obj;
     const isSloped = Math.abs(rl.dir.y) > 0.04;
     const proj = mag>0 ? (wx*rl.dir.x + wz*rl.dir.z)*mag : 0;
     if(nav.grinding && isSloped){
       // BOOT-SLIDE (Rail Grind) on inclined wire: boosted gravity acceleration & top speed!
       const downSgn = rl.dir.y < 0 ? 1 : -1;
       const slopeSin = Math.abs(rl.dir.y);
       const modIn = proj * downSgn; // lean forward to tuck & go faster, pull back to gently edge-brake
       let curSpd = Math.max(7.2, nav.railSpd * downSgn);
       const acc = 24.5 * slopeSin + 6.5 + modIn * 7.8 - 0.0085 * curSpd * curSpd;
       curSpd = Math.max(7.2, Math.min(31.0, curSpd + acc * dt));
       nav.railSpd = downSgn * curSpd;
       P.face += wrap(Math.atan2(rl.dir.x*downSgn, rl.dir.z*downSgn)-P.face)*(1-Math.exp(-18*dt));
     } else {
       nav.grinding = false;
       const tgtSpd = proj * (G.rbHeld ? 16.5 : 10.4);
       nav.railSpd += (tgtSpd - nav.railSpd)*(1-Math.exp(-14*dt));
       if(Math.abs(nav.railSpd)>0.25){
         const sgn = nav.railSpd>=0 ? 1 : -1;
         P.face += wrap(Math.atan2(rl.dir.x*sgn, rl.dir.z*sgn)-P.face)*(1-Math.exp(-16*dt));
       }
     }
     nav.t += (nav.railSpd * dt) / rl.len;
     sp = Math.abs(nav.railSpd);
     if(nav.t<=0.010 || nav.t>=0.990){
       const endSgn = nav.t>=0.990 ? 1 : -1;
       const wasGrind = nav.grinding;
       p.copy(nav.t>=0.990 ? rl.b : rl.a);
       detachNav(0.28);
       refreshChain(3.4);
       boostParkourCamera(0.95);
       if(wasGrind){
         // AUTO-JUMP off the end of a boot-slide with thrilling carried momentum!
         const launchSpd = Math.min(25.0, Math.max(10.5, sp * 0.98));
         P.vel.set(rl.dir.x*endSgn*launchSpd, JV * 0.98, rl.dir.z*endSgn*launchSpd);
         P.jumps = 1; P.flip = 0.88; P.sq = -0.20;
         triggerSnapBurst(p);
         SFX.flip();
       } else {
         P.vel.set(rl.dir.x*endSgn*Math.max(6.2, sp*0.92), 6.2, rl.dir.z*endSgn*Math.max(6.2, sp*0.92));
         P.jumps = 1;
         SFX.jump();
       }
     } else {
       p.set(rl.a.x + rl.dir.x*nav.t*rl.len, rl.a.y + rl.dir.y*nav.t*rl.len, rl.a.z + rl.dir.z*nav.t*rl.len);
       if(nav.grinding){
         bootSpark.position.set(p.x - Math.sin(P.face)*0.12, p.y + 0.04, p.z - Math.cos(P.face)*0.12);
         bootSpark.scale.setScalar(0.38 + Math.random()*0.36);
         bootSpark.material.opacity = 0.62 + Math.random()*0.35;
         SFX.setZip(Math.min(1, sp/14));
       } else {
         bootSpark.material.opacity = 0;
         SFX.setZip(0);
       }
     }
   } else if(nav.mode==='hang'){
     const rl=nav.obj;
     const isSloped = Math.abs(rl.dir.y) > 0.04;
     const wdL = Math.hypot(rl.dir.x, rl.dir.z) || 1;
     const wdx = rl.dir.x/wdL, wdz = rl.dir.z/wdL;
     // Coordinate-free perpendicular axis: rot(wd_h, +theta) swings Sly in +perp direction!
     const ppx = wdz, ppz = -wdx;
     const alongIn = mag>0 ? (wx*wdx + wz*wdz)*mag : 0;
     const perpIn  = mag>0 ? (wx*ppx + wz*ppz)*mag : 0;

     if(isSloped){
       // CANE-SLIDE (Zipline) on angled wire: faster gravity acceleration + responsive lateral sway!
       const downSgn = rl.dir.y < 0 ? 1 : -1;
       const slopeSin = Math.abs(rl.dir.y);
       const modIn = alongIn * downSgn; // +1 leaning downhill, -1 slight air brake
       let curSpd = Math.max(8.0, nav.railSpd * downSgn);
       const acc = 26.5 * slopeSin + 6.8 + modIn * 8.0 - 0.0080 * curSpd * curSpd;
       curSpd = Math.max(8.0, Math.min(32.5, curSpd + acc * dt));
       nav.railSpd = downSgn * curSpd;
       P.face += wrap(Math.atan2(rl.dir.x*downSgn, rl.dir.z*downSgn) - P.face)*(1 - Math.exp(-16*dt));

       // Lateral sway spring-pendulum around the wire axis (clamped smoothly to ±25 deg!)
       const swayTarget = perpIn * 0.44;
       const swayAcc = (swayTarget - nav.pendAng) * 18.0 - nav.pendVel * 4.8;
       nav.pendVel += swayAcc * dt;
       nav.pendAng = Math.max(-0.46, Math.min(0.46, nav.pendAng + nav.pendVel * dt));
     } else {
       // FLAT OVERHEAD WIRE: Hook-Style Wide-Arc Pendulum (swings freely past 90° and past +45° above horizontal!)
       const L_p = 2.55, g_p = 16.4;
       const RELEASE_ANG_H = Math.PI * 0.78;
       const pumpGainH = (perpIn * nav.pendVel >= -0.25) ? 12.0 : 9.4;
       const pendAcc = -(g_p / L_p) * Math.sin(nav.pendAng) - 0.30 * nav.pendVel + perpIn * pumpGainH;
       const prevFlatAng = nav.pendAng;
       nav.pendVel = Math.max(-6.8, Math.min(6.8, nav.pendVel + pendAcc * dt));
       nav.pendAng += nav.pendVel * dt;
       if((prevFlatAng <= 0 && nav.pendAng > 0) || (prevFlatAng >= 0 && nav.pendAng < 0)){
         if(Math.abs(nav.pendVel) > 1.8) SFX.hookWhoosh(Math.abs(nav.pendVel)/6.0);
       }

       // Smooth shimmy along flat wire when pushing parallel to cable
       const tgtSpd = alongIn * 5.2;
       nav.railSpd += (tgtSpd - nav.railSpd)*(1 - Math.exp(-10*dt));
       if(Math.abs(nav.railSpd) > 0.65 && Math.abs(nav.pendAng) < 0.32){
         const sgn = nav.railSpd >= 0 ? 1 : -1;
         P.face += wrap(Math.atan2(wdx*sgn, wdz*sgn) - P.face)*(1 - Math.exp(-10*dt));
       } else if(Math.abs(perpIn) > 0.25 && Math.abs(nav.railSpd) < 0.9){
         const pSgn = (Math.sin(P.face)*ppx + Math.cos(P.face)*ppz) >= 0 ? 1 : -1;
         P.face += wrap(Math.atan2(ppx*pSgn, ppz*pSgn) - P.face)*(1 - Math.exp(-8*dt));
       }

       // Auto-launch cleanly once flat-wire swing climbs past +45° above horizontal!
       if(Math.abs(nav.pendAng) >= RELEASE_ANG_H && nav.pendAng * nav.pendVel > 0){
         const sgn = Math.sign(nav.pendAng);
         const swFx = ppx * sgn, swFz = ppz * sgn;
         let dirX = swFx, dirZ = swFz;
         if(mag > 0.22){
           dirX = swFx*0.55 + wx*0.45; dirZ = swFz*0.55 + wz*0.45;
           const dlH = Math.hypot(dirX, dirZ) || 1; dirX /= dlH; dirZ /= dlH;
         }
         const swingSpd = Math.abs(nav.pendVel) * L_p;
         const launchH = Math.min(19.0, Math.max(12.2, swingSpd * 1.05 + 4.5));
         const rHor = Math.sin(nav.pendAng) * L_p, rY = -Math.cos(nav.pendAng) * L_p;
         p.set(nav.wirePt.x + ppx * rHor, nav.wirePt.y + rY - 0.35, nav.wirePt.z + ppz * rHor);
         detachNav(0.30);
         refreshChain(3.5);
         boostParkourCamera(1.1);
         P.grounded = false; P.coyote = 0; P.jumps = 1; P.flip = 1.15; P.sq = -0.26;
         P.vel.set(dirX * launchH, 14.8, dirZ * launchH);
         P.face = Math.atan2(dirX, dirZ);
         triggerSnapBurst(p);
         SFX.flip();
         addStyle(1);
         nav.railSpd = 0;
       }
     }
     if(nav.mode==='hang'){
       nav.t += (nav.railSpd * dt) / rl.len;
       sp = Math.abs(nav.railSpd);
       nav.hangSwing += ((isSloped ? -Math.min(0.42, sp*0.024) : Math.max(-0.45, Math.min(0.45, -nav.pendVel*0.085))) - nav.hangSwing)*(1 - Math.exp(-9*dt));

       const wxp = rl.a.x + rl.dir.x*nav.t*rl.len;
       const wyp = rl.a.y + rl.dir.y*nav.t*rl.len;
       const wzp = rl.a.z + rl.dir.z*nav.t*rl.len;
       nav.wirePt.set(wxp, wyp, wzp);

       // Rough foot check for roof clearance near bottom of sloped ziplines (exact rig position is welded by hookSaddlePt below!)
       const approxFootY = wyp - 2.95;
       const belowG = groundAt(wxp, wzp, approxFootY + 0.30);
       if(nav.t <= 0.015 || nav.t >= 0.985){
         const endSgn = nav.t >= 0.985 ? 1 : -1;
         const launchSpd = isSloped ? Math.min(25.0, Math.max(10.5, sp * 0.98)) : Math.max(5.8, sp * 0.96);
         detachNav(0.28);
         refreshChain(3.4);
         boostParkourCamera(0.95);
         // AUTO-JUMP at the end of every cane-slide!
         P.vel.set(rl.dir.x*endSgn*launchSpd, isSloped ? JV * 0.98 : JV * 0.85, rl.dir.z*endSgn*launchSpd);
         P.jumps = 1; P.flip = isSloped ? 0.90 : 0.65; P.sq = -0.22;
         triggerSnapBurst(nav.wirePt);
         SFX.flip();
       } else if(belowG && approxFootY <= belowG.top + 0.04 && isSloped && (nav.t < 0.14 || nav.t > 0.86)){
         // Approaching lower roof deck at end of zipline -> crisp auto-vault jump onto the roof with momentum!
         const endSgn = rl.dir.y < 0 ? 1 : -1;
         const launchSpd = Math.min(23.0, Math.max(9.8, sp * 0.95));
         p.set(wxp, Math.max(belowG.top + 0.05, approxFootY), wzp);
         detachNav(0.30);
         refreshChain(3.4);
         boostParkourCamera(0.95);
         P.vel.set(rl.dir.x*endSgn*launchSpd, JV * 0.88, rl.dir.z*endSgn*launchSpd);
         P.jumps = 1; P.flip = 0.80; P.sq = -0.18;
         triggerDust(p.x, belowG.top, p.z, 0.95);
         SFX.flip();
       } else {
         if(isSloped && sp > 2.2){
           zipSpark.position.set(wxp, wyp - 0.02, wzp);
           zipSpark.scale.setScalar(0.40 + Math.random()*0.40);
           zipSpark.material.opacity = 0.58 + Math.random()*0.40;
           SFX.setZip(Math.min(1, sp/14));
         } else {
           zipSpark.material.opacity = 0;
           SFX.setZip(0);
         }
       }
     }
   } else if(nav.mode==='bar'){
     const fp=nav.obj;
     const sgn = nav.pendVel >= 0 ? 1 : -1;
     const targetSpin = sgn * (9.2 + mag*2.8);
     nav.pendVel += (targetSpin - nav.pendVel)*(1 - Math.exp(-6.5*dt));
     const prevRot = Math.floor(Math.abs(nav.pendAng)/(Math.PI*2));
     nav.pendAng += nav.pendVel * dt;
     if(Math.floor(Math.abs(nav.pendAng)/(Math.PI*2)) > prevRot) SFX.barSpin();
     sp = Math.abs(nav.pendVel) * 2.1;
     const pxB = -fp.nz, pzB = fp.nx;
     const rH = Math.sin(nav.pendAng)*1.85, rY = -Math.cos(nav.pendAng)*1.85;
     p.set(nav.wirePt.x + pxB*rH, nav.wirePt.y + rY - 0.35, nav.wirePt.z + pzB*rH);
     nav.hangSwing = -sgn * 0.25;
   } else if(nav.mode==='hook'){
     // True Wide-Arc Clock-Face Pendulum: 6:00 (0°) -> 3:00/9:00 (90° horizontal) -> 1:30/10:30 (135° = +45° ABOVE horizontal auto-vault!)
     const L_h = 2.65, g_h = 16.2;
     const RELEASE_ANG = Math.PI * 0.75; // 135° from straight down = 45° UPWARD above horizontal (1:30 / 10:30 on a clock!)
     // Smoothly steer the vertical swing plane toward the stick when pushing sideways
     if(mag > 0.22){
       const inYaw = Math.atan2(wx, wz);
       const dYaw = wrap(inYaw - nav.hookYaw);
       // If player pushes roughly sideways/forward, rotate swing plane smoothly; if pushing straight back, pump the backswing!
       if(Math.abs(dYaw) < 2.15){
         nav.hookYaw += dYaw * (1 - Math.exp(-3.8 * dt));
       }
     }
     const fxh = Math.sin(nav.hookYaw), fzh = Math.cos(nav.hookYaw);
     const inFwd = mag > 0.12 ? (wx * fxh + wz * fzh) * mag : 0;
     // Harmonic gravity + responsive pump torque (stays positive past 90° so holding forward drives cleanly through 3:00 up to 1:30!)
     const pumpGain = (inFwd * nav.pendVel >= -0.25) ? 11.8 : 9.4;
     const angAcc = -(g_h / L_h) * Math.sin(nav.pendAng) - 0.32 * nav.pendVel + inFwd * pumpGain;
     const prevHookAng = nav.pendAng;
     nav.pendVel = Math.max(-6.8, Math.min(6.8, nav.pendVel + angAcc * dt));
     nav.pendAng += nav.pendVel * dt;
     if((prevHookAng <= 0 && nav.pendAng > 0) || (prevHookAng >= 0 && nav.pendAng < 0)){
       if(Math.abs(nav.pendVel) > 1.8) SFX.hookWhoosh(Math.abs(nav.pendVel)/6.0);
     }
     sp = Math.abs(nav.pendVel) * L_h;
     P.face += wrap(nav.hookYaw - P.face) * (1 - Math.exp(-14 * dt));

     // Auto-unlatch & launch cleanly at 1:30 (+135°) or 10:30 (-135°) with Sly's feet arc'd 45° skyward!
     if(Math.abs(nav.pendAng) >= RELEASE_ANG && nav.pendAng * nav.pendVel > 0){
       const sgn = Math.sign(nav.pendAng);
       const swFx = fxh * sgn, swFz = fzh * sgn;
       let dirX = swFx, dirZ = swFz;
       if(mag > 0.22){
         dirX = swFx*0.55 + wx*0.45; dirZ = swFz*0.55 + wz*0.45;
         const dlH = Math.hypot(dirX, dirZ) || 1; dirX /= dlH; dirZ /= dlH;
       }
       const launchH = Math.min(19.0, Math.max(12.2, sp * 1.05 + 4.5));
       const rHor = Math.sin(nav.pendAng) * L_h, rY = -Math.cos(nav.pendAng) * L_h;
       p.set(nav.wirePt.x + fxh * rHor, nav.wirePt.y + rY - 0.35, nav.wirePt.z + fzh * rHor);
       detachNav(0.30);
       refreshChain(3.5);
       boostParkourCamera(1.1);
       P.grounded = false; P.coyote = 0; P.jumps = 1; P.flip = 1.15; P.sq = -0.26;
       P.vel.set(dirX * launchH, 14.8, dirZ * launchH);
       P.face = Math.atan2(dirX, dirZ);
       triggerSnapBurst(p);
       SFX.flip();
       addStyle(1);
       // Apex vault feedback handled by sparkle burst & SFX
     } else {
       nav.hangSwing += (Math.max(-0.45, Math.min(0.45, -nav.pendVel * 0.085)) - nav.hangSwing) * (1 - Math.exp(-10 * dt));
       const rHor = Math.sin(nav.pendAng) * L_h, rY = -Math.cos(nav.pendAng) * L_h;
       p.set(nav.wirePt.x + fxh * rHor, nav.wirePt.y + rY - 0.35, nav.wirePt.z + fzh * rHor);
     }
   } else if(nav.mode==='pipe'){
     const pp=nav.obj;
     const climbIn = Math.abs(iy)>0.12 ? iy : 0;
     const pipeBoost = !!(G.rollHeld || P.sneakHeld);
     const tgtCV = climbIn > 0
       ? climbIn * (pipeBoost ? 16.5 : 5.8)
       : climbIn * (pipeBoost ? 22.0 : 8.2);
     nav.climbVel += (tgtCV - nav.climbVel)*(1-Math.exp(-(pipeBoost ? 20 : 16)*dt));
     nav.y += nav.climbVel * dt;
     if(nav.climbVel > 0.2){
       const prevCl = Math.sin(nav.climbPh);
       nav.climbPh += Math.min(nav.climbVel, 12.0) * dt * (pipeBoost ? 2.75 : 2.6);
       const curCl = Math.sin(nav.climbPh);
       if((prevCl<=0 && curCl>0) || (prevCl>=0 && curCl<0)) SFX.pipeGrab(true);
       if(nav.climbVel > 9.5) SFX.setZip(Math.min(0.45, (nav.climbVel - 8.5) / 14));
       else SFX.setZip(0);
     } else if(nav.climbVel < -1.2){
       SFX.setZip(Math.min(0.85, Math.abs(nav.climbVel)/14));
     } else {
       SFX.setZip(0);
     }
     p.set(pp.x + pp.nx*0.32, nav.y, pp.z + pp.nz*0.32);
     P.face += wrap(Math.atan2(-pp.nx, -pp.nz)-P.face)*(1-Math.exp(-18*dt));
     if(G.cooperVault && !G.cooperVault.broken && Math.hypot(pp.x - 72.7, pp.z - (-179.0)) < 1.2 && nav.y > G.cooperVault.roofTop - 2.2){
       G.cooperVault.broken = true; G.cooperVault.glassMesh.visible = false; G.cooperVault.lidSolid.disabled = true; G.cooperVault.shaftBeam.material.opacity = 0.18;
       SFX.glassBreak(); P.camShake = Math.max(P.camShake, 0.20);
     }
     if(nav.y >= pp.topY - 0.35){
       const exX=pp.exitPos.x, exY=pp.exitPos.y, exZ=pp.exitPos.z;
       detachNav(0.32);
       p.set(exX, exY+0.15, exZ);
       const boostOut = mag > 0.25 ? (pipeBoost ? 6.4 : 5.6) : (pipeBoost ? 3.4 : 2.8);
       P.vel.set(-pp.nx*boostOut + (mag>0.25?wx*2.2:0), pipeBoost ? 5.6 : 4.6, -pp.nz*boostOut + (mag>0.25?wz*2.2:0));
       P.jumps=0; P.landW=0.22;
       if(pipeBoost) triggerSnapBurst(p);
       SFX.mantle();
     } else if(nav.y <= pp.botY + 0.05 && climbIn < -0.15){
       detachNav(0.28);
       P.vel.set(pp.nx*2.0, 0, pp.nz*2.0);
     }
   }
   turn = dt>1e-4 ? wrap(P.face - P.prevFace)/dt : 0;

 // ==================== MODE B: STANDARD ROOFTOP MOVEMENT + FAST SLY 2/3 PARAGLIDER ====================
 } else {
   const g=P.grounded;
   if(P.gliding){
     // Authentic Sly 2/3 Paraglider (+ Turbo Glider + Hold RB for Turbo Dash!)
     const fwdAlign = mag>0.1 ? (wx*Math.sin(P.face) + wz*Math.cos(P.face)) : 0;
     const rbBoost = G.rbHeld ? 1.48 : 1.0;
     const glideSpd = ((P.upg.glider ? 12.0 : 9.6) + mag*(P.upg.glider ? 3.4 : 2.8)) * rbBoost;
     const fxG = mag>0.1 ? wx : Math.sin(P.face);
     const fzG = mag>0.1 ? wz : Math.cos(P.face);
     const tx = fxG * glideSpd, tz = fzG * glideSpd;
     const rG = 1 - Math.exp(-5.4*dt);
     P.vel.x += (tx - P.vel.x)*rG;
     P.vel.z += (tz - P.vel.z)*rG;
     // Check Parisian Courtyard Thermal Updraft Columns for soaring vertical lift!
     let inThermal = false;
     for(const th of thermals){
       if(p.y >= th.y - 1.2 && p.y <= th.y + th.h && Math.hypot(p.x - th.x, p.z - th.z) < th.r){
         inThermal = true; break;
       }
     }
     if(!inThermal && window._windmillToy && window._windmillToy.t > 0 && p.y >= 13.5 && p.y <= 78.0 && Math.hypot(p.x - (-66.5), p.z - (-46.0)) < 5.5){
       inThermal = true;
     }
     if(P.thermalCd > 0) P.thermalCd -= dt;
     if(inThermal){
       P.vel.y += (17.5 - P.vel.y)*(1 - Math.exp(-7.5*dt));
       P.glidePitch += ((0.10 + mag*0.12) - P.glidePitch)*(1 - Math.exp(-8*dt));
       SFX.setWind(1.0);
       if(P.thermalCd <= 0){P.thermalCd = 1.8; SFX.thermal();}
     } else {
       // Faster, crisper Sly 2/3 sink slope (28% gentler glide ratio with Turbo Glider!)
       const baseSink = P.upg.glider ? -2.25 : -3.15;
       const tgtSink = baseSink - Math.max(0, fwdAlign)*mag*0.45 + Math.max(0, -fwdAlign)*mag*0.25;
       P.vel.y += (tgtSink - P.vel.y)*(1 - Math.exp(-8.5*dt));
       P.glidePitch += ((0.30 + mag*0.18 + (G.rbHeld ? 0.10 : 0)) - P.glidePitch)*(1 - Math.exp(-8*dt));
       SFX.setWind(G.rbHeld ? 1.0 : 0.68 + mag*0.32);
     }
   } else if(P.ballRoll){
     // TRUE BALL-ROLL PHYSICS (Base Movement): continuously builds rolling momentum up to 28 m/s, carves smoothly, slope-ready!
     if(P.ballBounceCd > 0) P.ballBounceCd = Math.max(0, P.ballBounceCd - dt);
     const curHSp = Math.hypot(P.vel.x, P.vel.z);
     const MAX_BALL = P.surgeT > 0 ? 31.0 : 28.0;
     if(mag > 0.10){
       if(g){
         const accel = (16.5 + 8.5*(1 - Math.min(1, curHSp/MAX_BALL))) * mag;
         const steerBlend = 1 - Math.exp(-(6.8 / (1 + curHSp*0.055))*dt);
         if(curHSp > 1.5){
           const curDirX = P.vel.x/curHSp, curDirZ = P.vel.z/curHSp;
           let nxB = curDirX + (wx - curDirX)*steerBlend;
           let nzB = curDirZ + (wz - curDirZ)*steerBlend;
           const nlB = Math.hypot(nxB, nzB) || 1; nxB /= nlB; nzB /= nlB;
           const nextSp = Math.min(MAX_BALL, curHSp + accel*dt);
           P.vel.x = nxB * nextSp; P.vel.z = nzB * nextSp;
         } else {
           P.vel.x += wx * accel * dt; P.vel.z += wz * accel * dt;
         }
       } else {
         P.vel.x += wx * 12.0 * mag * dt; P.vel.z += wz * 12.0 * mag * dt;
         const airH = Math.hypot(P.vel.x, P.vel.z);
         if(airH > MAX_BALL){P.vel.x = (P.vel.x/airH)*MAX_BALL; P.vel.z = (P.vel.z/airH)*MAX_BALL;}
       }
     } else if(g){
       const coastDrag = Math.exp(-1.25 * dt);
       P.vel.x *= coastDrag; P.vel.z *= coastDrag;
     }
     const curGsB = g ? groundAt(p.x, p.z, p.y + STEP + 0.45) : null;
     if(curGsB && (curGsB.slopeNx || curGsB.slopeNz)){
       P.vel.x += curGsB.slopeNx * GRAV * 1.15 * dt;
       P.vel.z += curGsB.slopeNz * GRAV * 1.15 * dt;
       const sSp = Math.hypot(P.vel.x, P.vel.z);
       if(sSp > 34.0){P.vel.x = (P.vel.x/sSp)*34.0; P.vel.z = (P.vel.z/sSp)*34.0;}
     }
     P.vel.y -= (P.vel.y<0?GRAV*1.25:GRAV)*dt; if(P.vel.y<-30)P.vel.y=-30;
     const rollSpNow = Math.hypot(P.vel.x, P.vel.z);
     P.ballAng += (rollSpNow * dt) / 0.42;
     if(g && rollSpNow > 6.0){
       P.ballDustT -= dt;
       if(P.ballDustT <= 0){P.ballDustT = Math.max(0.055, 0.14 - rollSpNow*0.003); triggerDust(p.x, p.y, p.z, 0.65 + Math.min(0.75, rollSpNow/26));}
     }
     SFX.setWind(Math.min(1, Math.max(0, (rollSpNow - 9.0)/16.0)));
     if(rollSpNow >= 13.5){
       for(const cr of crates){
         if(cr.broken || cr.isSafe) continue;
         if(Math.hypot(cr.x - p.x, cr.z - p.z) < 1.35 && Math.abs(cr.y - p.y) < 1.5){
           cr.broken = true; cr.g.visible = false;
           spawnLootCoins(cr.x, cr.y, cr.z, cr.isChest ? 8 : 4);
           SFX.crateBreak(cr.isChest); triggerDust(cr.x, cr.y, cr.z, 1.2); addStyle(1);
           if(cr.isChest){P.surgeT = P.upg.magnet ? 10.0 : 6.5; showToast('BALL SURGE!', 'gd', 1.5);}
         }
       }
       for(const gB of guards){
         if(gB.dead || gB.stunT > 0.35) continue;
         if(Math.hypot(gB.pos.x - p.x, gB.pos.z - p.z) < 1.38 && Math.abs(gB.pos.y - p.y) < 1.6){
           const bDirX = P.vel.x/rollSpNow, bDirZ = P.vel.z/rollSpNow;
           const highBall = rollSpNow >= 19.5;
           const bDmg = highBall ? (gB.heavy ? Math.ceil(gB.maxHp * 0.5) : gB.maxHp) : (gB.heavy ? 1 : 2);
           gB.hp -= bDmg; gB.regenIdleT = 0; gB.hitRecoilT = 0.30; gB.alertT = 5.5;
           gB.vx = bDirX * Math.min(14, rollSpNow*0.58); gB.vz = bDirZ * Math.min(14, rollSpNow*0.58);
           gB.airborne = true; gB.vy = gB.heavy ? 3.8 : 6.8; gB.stunT = 0.95; gB.atkState = 'none';
           if(gB.teleRing) gB.teleRing.visible = false;
           P.camShake = Math.max(P.camShake, highBall ? 0.30 : 0.22);
           hitSpark.position.set(gB.pos.x, gB.pos.y+1.0, gB.pos.z); P.hitSparkT = 0.22;
           SFX.ballBowl(); addStyle(highBall ? 3 : 2);
           if(gB.hp <= 0){
             gB.hp=0; gB.dead=true; gB.koT=0.48; gB.coneMesh.visible=false; gB.discMesh.visible=false; gB.alertIcon.visible=false; gB.hpGroup.visible=false;
             P.koCount++;
             if(gB.hasLoot){gB.hasLoot=false; if(gB.pouch) gB.pouch.visible=false; spawnLootCoins(gB.pos.x, gB.pos.y, gB.pos.z, gB.heavy?6:3);}
             showToast(highBall ? 'SONIC BALL K.O.!' : 'STRIKE! BALL BOWL K.O.!', 'cy', 1.4);
             spawnPopup(_tmpV1.set(gB.pos.x, gB.pos.y+2.0, gB.pos.z), highBall ? 'SONIC K.O.!' : 'BOWL K.O.!', 'cy');
           } else {
             gB.hpGroup.visible = true;
             spawnPopup(_tmpV1.set(gB.pos.x, gB.pos.y+2.0, gB.pos.z), (highBall && gB.heavy ? 'BRUTE HALVED -' : 'BOWLED -')+bDmg, 'cy');
           }
         }
       }
       if(rollSpNow >= 19.5){
         for(const sn of snipers){
           if(sn.dead) continue;
           if(Math.hypot(sn.pos.x - p.x, sn.pos.z - p.z) < 1.38 && Math.abs(sn.pos.y - p.y) < 1.6){
             koCrowSniper(sn, P.vel.x/rollSpNow, P.vel.z/rollSpNow, false, false);
           }
         }
       }
     }
   } else if(P.rollT > 0){
     P.rollT = Math.max(0, P.rollT - dt);
     const uR = 1 - P.rollT/P.rollDur;
     const baseSp = P.upg.roll ? 17.5 : 14.8;
     const rSp = baseSp * (1 - 0.35*uR);
     P.vel.x = P.rollDirX * rSp; P.vel.z = P.rollDirZ * rSp;
     P.vel.y -= (P.vel.y<0?GRAV*1.25:GRAV)*dt; if(P.vel.y<-30)P.vel.y=-30;
     SFX.setWind(0);
   } else {
     const curSpAir = Math.hypot(P.vel.x, P.vel.z);
     const explicitSneak = !!(P.sneakHeld || P.sneakToggle);
     const wantSneak = g && (explicitSneak || (mag > 0.08 && mag < 0.40 && isTouch));
     P.sneaking = wantSneak;
     const baseCap = wantSneak ? 4.65 : (P.surgeT > 0 ? MAXRUN*1.22 : MAXRUN);
     const runCap = (!g && curSpAir > MAXRUN + 0.5) ? Math.min(34.0, curSpAir) : baseCap;
     const effMag = wantSneak ? (explicitSneak ? mag : (mag > 0.08 ? Math.max(0.55, mag) : 0)) : mag;
     const tx=effMag?wx*effMag*runCap:0, tz=effMag?wz*effMag*runCap:0;
     const dx=tx-P.vel.x, dz=tz-P.vel.z, dl=Math.hypot(dx,dz);
     const prevSp=Math.hypot(P.vel.x,P.vel.z);
     const tLen = Math.hypot(tx, tz);
     const dirDot = (prevSp>0.2 && tLen>0.2) ? (P.vel.x*tx + P.vel.z*tz)/(prevSp*tLen) : 0;
     const reversing = !wantSneak && mag>0.35 && g && prevSp>4.8 && dirDot < -0.52;
     const stopping  = !wantSneak && mag<0.12 && g && prevSp>5.2;
     if(P.skidCd > 0) P.skidCd = Math.max(0, P.skidCd - dt);
     if(P.skidT > 0){
       P.skidT = Math.max(0, P.skidT - dt);
       P.skidDustT -= dt;
       if(P.skidDustT <= 0 && prevSp > 2.2){P.skidDustT = 0.11; triggerDust(p.x, p.y, p.z, 0.72);}
     }
     if(P.pivotT > 0){
       P.pivotT = Math.max(0, P.pivotT - dt);
       // Zero dead-frame lag: release pivot cleanly the instant velocity flips to the new stick direction!
       if(dirDot > 0.48 && prevSp > 3.2) P.pivotT = 0;
     }
     if(reversing && P.pivotT <= 0){
       P.pivotT = 0.22; P.skidT = 0.18; P.skidCd = 0.30; P.skidDustT = 0.09;
       P.pivotDir = Math.sign(P.vel.x*tz - P.vel.z*tx) || 1;
       triggerDust(p.x, p.y, p.z, 1.08);
       SFX.skid();
     } else if(stopping && P.skidCd <= 0){
       P.skidT = 0.26; P.skidCd = 0.46; P.skidDustT = 0.10;
       triggerDust(p.x, p.y, p.z, 0.94);
       SFX.skid();
     }
     braking = reversing || stopping || P.skidT > 0.04;
     let a=mag?(g?62:30):(g?54:3.5);
     if(reversing || P.pivotT > 0) a=102;
     else if(P.skidT > 0 && mag < 0.12) a=48;
     const m=Math.min(1,a*dt/(dl||1)); P.vel.x+=dx*m; P.vel.z+=dz*m;
     P.vel.y-=(P.vel.y<0?GRAV*1.25:GRAV)*dt; if(P.vel.y<-30)P.vel.y=-30;
     SFX.setWind(0);
   }
   P.brakeW += ((braking?1:0) - P.brakeW)*(1 - Math.exp(-16*dt));

   const prevVy=P.vel.y;
   P.coyote=g?.12:P.coyote-dt; P.buf-=dt;
   // Zero-allocation airborne magnetic aim-assist across hooks, bars, spires & wires/ziplines!
   if(!P.grounded && P.vel.y > -12 && mag > 0.22){
     const curHSpA = Math.hypot(P.vel.x, P.vel.z);
     if(curHSpA > 3.2){
       let aimX=0, aimZ=0, bestA=8.0;
       for(const hk of hooks){
         if(nav.cd>0 && nav.lastId===hk.id) continue;
         const dxA=hk.pos.x-p.x, dzA=hk.pos.z-p.z, dA=Math.hypot(dxA,dzA);
         if(dA>1.6 && dA<bestA && Math.abs(hk.pos.y-(p.y+1.8))<4.0 && (dxA*wx+dzA*wz)/dA>0.72){bestA=dA; aimX=dxA/dA; aimZ=dzA/dA;}
       }
       for(const fp of flagpoles){
         if(nav.cd>0 && nav.lastId===fp.id) continue;
         const dxA=fp.pos.x-p.x, dzA=fp.pos.z-p.z, dA=Math.hypot(dxA,dzA);
         if(dA>1.6 && dA<bestA && Math.abs(fp.pos.y-(p.y+1.4))<3.8 && (dxA*wx+dzA*wz)/dA>0.72){bestA=dA; aimX=dxA/dA; aimZ=dzA/dA;}
       }
       for(const spA of spires){
         if(nav.cd>0 && nav.lastId===spA.id) continue;
         const dxA=spA.tip.x-p.x, dzA=spA.tip.z-p.z, dA=Math.hypot(dxA,dzA);
         if(dA>1.4 && dA<bestA && (p.y-spA.tip.y)>-1.2 && (p.y-spA.tip.y)<6.0 && (dxA*wx+dzA*wz)/dA>0.72){bestA=dA; aimX=dxA/dA; aimZ=dzA/dA;}
       }
       for(const rl of rails){
         if(nav.cd>0 && nav.lastId===rl.id) continue;
         const vxA=p.x-rl.a.x, vyA=p.y-rl.a.y, vzA=p.z-rl.a.z;
         const tA=Math.max(0.04, Math.min(0.96, (vxA*rl.dir.x + vyA*rl.dir.y + vzA*rl.dir.z)/rl.len));
         const cxA=rl.a.x+rl.dir.x*tA*rl.len, cyA=rl.a.y+rl.dir.y*tA*rl.len, czA=rl.a.z+rl.dir.z*tA*rl.len;
         const dxA=cxA-p.x, dzA=czA-p.z, dA=Math.hypot(dxA,dzA), relYA=p.y-cyA;
         if(dA>1.5 && dA<bestA && relYA>-4.2 && relYA<6.0 && (dxA*wx+dzA*wz)/dA>0.72){bestA=dA; aimX=dxA/dA; aimZ=dzA/dA;}
       }
       if(bestA < 8.0){
         const steerGain = P.gliding ? 2.8 : (P.chain >= 1 ? 3.8 : 2.6);
         P.vel.x += (aimX*curHSpA - P.vel.x)*(1 - Math.exp(-steerGain*dt));
         P.vel.z += (aimZ*curHSpA - P.vel.z)*(1 - Math.exp(-steerGain*dt));
       }
     }
   }
   p.x+=P.vel.x*dt; p.z+=P.vel.z*dt; resolveWalls();
   if(P.rampCd > 0) P.rampCd = Math.max(0, P.rampCd - dt);
   const ny=p.y+P.vel.y*dt, gs=groundAt(p.x,p.z,p.y+STEP+(P.grounded?0.48:0.12));
   const gsTop = gs ? solidTopAt(gs, p.x, p.z) : -1e9;
   P.wasG=P.grounded;
   const stickTol = (P.wasG && gs && gs.ramp && P.vel.y <= 0.5) ? 0.52 : 0.0;
   if(P.vel.y<=0.5 && gs && ny<=gsTop+stickTol){
     p.y=gsTop; P.vel.y=0; P.grounded=true; P.onMover = gs.mover || null;
     if(gs.roof || gs.checkpoint) P.last=gs;
     if(gs.ramp) P.lastRamp=gs; else P.lastRamp=null;
     if(P.gliding) setGlide(false);
     // Trigger crisp ballistic ramp launch when rolling/sprinting fast off the high lip of a Launch Ramp!
     if(gs.ramp && gs.isLaunch && P.rampCd<=0){
       const upSpd = P.vel.x*gs.upX + P.vel.z*gs.upZ;
       const alongU = gs.rampDir==='N' ? ((gs.z+gs.hd)-p.z)/(gs.hd*2)
                    : (gs.rampDir==='S' ? (p.z-(gs.z-gs.hd))/(gs.hd*2)
                    : (gs.rampDir==='E' ? (p.x-(gs.x-gs.hw))/(gs.hw*2) : ((gs.x+gs.hw)-p.x)/(gs.hw*2)));
       if(upSpd > 8.2 && alongU >= 0.86){
         const boostY = Math.min(23.5, upSpd * gs.slopeTan * 1.32 + (P.ballRoll ? 6.4 : 4.2));
         P.vel.y = boostY;
         P.vel.x += gs.upX * (P.ballRoll ? 3.5 : 2.2);
         P.vel.z += gs.upZ * (P.ballRoll ? 3.5 : 2.2);
         P.grounded = false; P.jumps = 1; P.flip = 1.25; P.sq = -0.30; P.rampCd = 0.42;
         triggerSnapBurst(p); triggerDust(p.x, p.y, p.z, 1.45);
         SFX.spring(); addStyle(2); P.chain++; P.chainT=3.4;
         // Ramp launch feedback handled by SFX & dust burst
         // Ramp launch burst provides visual cue
       }
     }
   } else {
     // Also catch ramp-off edge launch if fast ball/runner stepped straight past the lip between frames!
     if(P.wasG && P.lastRamp && P.lastRamp.isLaunch && P.rampCd<=0){
       const lr = P.lastRamp;
       const upSpd = P.vel.x*lr.upX + P.vel.z*lr.upZ;
       if(upSpd > 7.5){
         P.vel.y = Math.max(P.vel.y, Math.min(23.5, upSpd * lr.slopeTan * 1.32 + (P.ballRoll ? 6.4 : 4.2)));
         P.jumps = 1; P.flip = 1.20; P.rampCd = 0.42;
         triggerSnapBurst(p); SFX.spring(); addStyle(2);
         // Ramp launch feedback handled by SFX & dust burst
       }
     }
     P.lastRamp = null; P.onMover = null;
     p.y=ny; P.grounded=false;
   }
   if(activeVault && P.vel.y > 0){
     const inHole = (Math.abs(p.x - activeVault.hx) < activeVault.hw*0.5 - 0.15 && Math.abs(p.z - activeVault.hz) < activeVault.hd*0.5 - 0.15);
     if(inHole && !activeVault.broken && p.y > activeVault.roofTop - 2.35){
       // Burst dramatically upward right through the skylight glass from inside the vault!
       activeVault.broken = true;
       activeVault.glassMesh.visible = false;
       activeVault.lidSolid.disabled = true;
       activeVault.shaftBeam.material.opacity = 0.18;
       for(let si=0;si<14;si++){
         const sm=new T.Mesh(shardGeo, new T.MeshBasicMaterial({color:activeVault.lightCol,transparent:true,opacity:0.92}));
         sm.position.set(activeVault.hx+(Math.random()-.5)*activeVault.hw*0.65, activeVault.roofTop+0.4, activeVault.hz+(Math.random()-.5)*activeVault.hd*0.65);
         sm.scale.setScalar(1.2+Math.random()*0.9);
         scene.add(sm);
         shards.push({m:sm, vx:(Math.random()-.5)*6.5, vy:4.5+Math.random()*5.5, vz:(Math.random()-.5)*6.5, rx:11, ry:13, age:0, dur:0.85});
       }
       P.camShake = Math.max(P.camShake, 0.24);
       SFX.glassBreak();
       showToast('SKYLIGHT SHATTERED! ESCAPE TO THE ROOF!', 'cy', 2.0);
     } else if(!inHole && p.y > activeVault.roofTop - 2.15){
       p.y = activeVault.roofTop - 2.15;
       P.vel.y = 0;
     }
   }
   if(activeTunnel && P.vel.y > 0 && p.y > activeTunnel.ceilY - 1.95){
     p.y = activeTunnel.ceilY - 1.95;
     P.vel.y = 0;
   }
   if(P.grounded&&!P.wasG){
     const impact=Math.min(1,-prevVy/20);
     P.sq=Math.min(.42,-prevVy/40);
     P.landW=Math.max(P.landW, impact);
     P.jumps=0;P.flip=0;P.tripleSpin=0;
     if(P.diving){P.diving=false; P.airSlamPrimed=0; G.triggerSlamShockwave(true);}
     else if(P.airSlamPrimed>0){P.airSlamPrimed=0;G.triggerSlamShockwave(false);}
     else if(-prevVy>5){const lSurf = activeVault ? 'vault' : (p.y < -5.8 ? 'street' : 'roof'); SFX.land(impact, lSurf, P.rain && !activeTunnel); triggerDust(p.x,p.y,p.z,0.7+impact*0.7);}
     if(P.buf>0){P.buf=0;pressJump();G.jumpHeld=false}
   }
   if(P.airSlamPrimed>0) P.airSlamPrimed-=dt;
   P.landW = Math.max(0, P.landW - dt*5.2);
   if(!P.grounded&&P.coyote<=0&&P.jumps===0)P.jumps=1;
   if(p.y<-14.2)G.respawn(false);
   if(!P.won&&Math.abs(p.x-goalPos.x)<1.9&&Math.abs(p.z-goalPos.z)<1.9&&Math.abs(p.y+1-goalPos.y)<2.4){
     P.won=true;SFX.win();
     const clrT = Math.max(0.1, t - P.t0);
     if(!P.bestGoal || clrT < P.bestGoal){P.bestGoal = clrT; saveProgress();}
     showToast('SUMMIT GOAL CLEARED IN '+clrT.toFixed(1)+'s!', 'em', 3.2);
   }

   sp=Math.hypot(P.vel.x,P.vel.z); P.prevFace=P.face;
   const camLockSneak = !!(P.sneakToggle || P.sneakHeld) && !P.ballRoll && P.rollT <= 0 && !P.gliding;
   if(camLockSneak){
     // Lock-on camera facing: Sly keeps his back toward the camera while strafing left/right or creeping backward!
     P.face += wrap(Math.atan2(fxd, fzd) - P.face)*(1 - Math.exp(-16*dt));
   } else if(P.ballRoll && sp > 0.6){
     P.face += wrap(Math.atan2(P.vel.x, P.vel.z) - P.face)*(1 - Math.exp(-16*dt));
   } else if(mag&&(sp>.3||P.pivotT>0)){
     P.face+=wrap(Math.atan2(wx,wz)-P.face)*(1-Math.exp(-(P.pivotT>0?28:(P.grounded?18:(P.gliding?7.8:10)))*dt));
   }
   turn = dt>1e-4 ? wrap(P.face-P.prevFace)/dt : 0;

   const lg = findLedgeGrab();
   if(lg) startLedgeGrab(lg);
 }

 // --- Strict Blue-Sparkle Lock-On Detection + 0.28s USE Buffer + Hold-to-Latch + GLIDE UI ---
 P.near = findNearestBlueSparkle();
 const canHoldLatch = G.useHeld && !P.bino && !P.tnOpen && !P.jbOpen && P.near && (
   P.near.type==='hook' || P.near.type==='bar' || P.near.type==='spire' ||
   P.near.type==='rail' || P.near.type==='hang' || P.near.type==='pipe' || P.near.type==='ledge'
 );
 if(nav.useBuf > 0 || canHoldLatch){
   if(nav.useBuf > 0) nav.useBuf -= dt;
   if(P.near) attachToNav(P.near);
 }
 const tdCand = (nav.mode==='spire' || nav.mode==='rail') ? G.findTakedownTarget() : null;
 if(tdCand){
   lockHalo.visible=true;
   lockHalo.children[0].material.color.setHex(0xff5248);
   lockHalo.children[1].material.color.setHex(0xffd858);
   lockHalo.position.set(tdCand.pos.x, tdCand.pos.y + 1.95, tdCand.pos.z);
   lockHalo.rotation.y=t*5.4;
   lockHalo.scale.setScalar(1.18 + Math.sin(t*12)*0.14);
   actBtn.classList.add('ready'); actBtn.classList.remove('stealth');
   if(_hudC.act!=='TAKEDOWN'){_hudC.act='TAKEDOWN'; actBtn.setAttribute('aria-label', 'TAKEDOWN');}
 } else if(P.near && nav.mode==='none'){
   const isStealthAct = (P.near.type==='barrel' || P.near.type==='loot' || P.near.type==='shop' || P.near.type==='wall' || P.near.type==='artifact');
   lockHalo.visible=true;
   lockHalo.children[0].material.color.setHex(isStealthAct ? 0xffd24a : 0x4cc8ff);
   lockHalo.children[1].material.color.setHex(isStealthAct ? 0xfff2a8 : 0x8ce6ff);
   lockHalo.position.copy(P.near.pullPos || P.near.wirePos || P.near.snapPos);
   if(P.near.type==='barrel') lockHalo.position.y += 1.25;
   lockHalo.rotation.y=t*3.8;
   lockHalo.scale.setScalar(0.95 + Math.sin(t*8)*0.13);
   actBtn.classList.toggle('ready', !isStealthAct);
   actBtn.classList.toggle('stealth', isStealthAct);
   const isZip = P.near.type==='hang' && Math.abs(P.near.obj.dir.y) > 0.04;
   const aLbl = P.near.type==='cannon'?'BLAST':(P.near.type==='artifact'?'STEAL':(P.near.type==='wall'?'PEEK':(P.near.type==='barrel'?'HIDE':(P.near.type==='loot'?'LOOT':(P.near.type==='shop'?'SHOP':(P.near.type==='bar'?'BAR':(P.near.type==='hook'?'SWING':(P.near.type==='spire'?'SPIRE':(P.near.type==='rail'?'WIRE':(P.near.type==='hang'?(isZip?'ZIP':'HANG'):(P.near.type==='ledge'?'HOOK':'PIPE'))))))))))); 
   if(_hudC.act!==aLbl){_hudC.act=aLbl; actBtn.setAttribute('aria-label', aLbl);}
 } else {
   lockHalo.visible=false;
   actBtn.classList.remove('ready','stealth');
   const aLbl = nav.mode!=='none' ? 'DROP' : 'USE';
   if(_hudC.act!==aLbl){_hudC.act=aLbl; actBtn.setAttribute('aria-label', aLbl);}
 }
 const canBootSlide = (nav.mode==='rail' && nav.obj && Math.abs(nav.obj.dir.y) > 0.04);
 const canLiftHang = (nav.mode==='hang');
 const onPipeMode = (nav.mode==='pipe');
 const pipeBoosting = onPipeMode && !!(G.rollHeld || P.sneakHeld);
 gb.classList.toggle('on', P.gliding || P.rollT>0 || P.ballRoll || (canBootSlide && nav.grinding) || pipeBoosting);
 gb.classList.toggle('ball', P.ballRoll);
 gb.classList.toggle('ready', (!P.grounded && nav.mode==='none' && !P.gliding) || (canBootSlide && !nav.grinding) || canLiftHang || (onPipeMode && !pipeBoosting) || (P.grounded && nav.mode==='none' && P.rollCd<=0));
 if(rbBtn) rbBtn.classList.toggle('on', G.rbHeld && ((nav.mode==='rail' && !nav.grinding) || P.gliding));
 const gLbl = canLiftHang ? 'CLIMB' : (onPipeMode ? 'BOOST' : (canBootSlide ? (nav.grinding ? 'GRIND' : 'SLIDE') : (P.ballRoll ? 'BALL' : (P.grounded && nav.mode==='none' ? 'ROLL' : 'GLIDE'))));
 if(_hudC.gb!==gLbl){_hudC.gb=gLbl; gb.setAttribute('aria-label', gLbl);}

 // --- Camera (velocity look-ahead, post-launch alignment, smooth anti-clip & swing framing) ---
 const isSlidingNow = (nav.mode==='rail' && nav.grinding) || (nav.mode==='hang' && nav.obj && Math.abs(nav.obj.dir.y) > 0.04);
 const isFlatSwing  = (nav.mode==='hang' && nav.obj && Math.abs(nav.obj.dir.y) <= 0.04);
 G.camManual = Math.max(0, G.camManual - dt);
 if(G.camFlowBoost > 0) G.camFlowBoost = Math.max(0, G.camFlowBoost - dt);
 const flowActive = G.camFlowBoost > 0 && G.camPid === null;
 const camSneakLock = !!(P.sneakToggle || P.sneakHeld) && nav.mode==='none' && !P.ballRoll && !P.gliding;
 if((nav.mode==='none' || isSlidingNow) && !camSneakLock && (G.camManual<=0 || flowActive) && sp>2.5 && (mag>.2||P.gliding||P.ballRoll||isSlidingNow||flowActive)){
   const cvx=isSlidingNow?nav.obj.dir.x*nav.railSpd:P.vel.x, cvz=isSlidingNow?nav.obj.dir.z*nav.railSpd:P.vel.z;
   const d=wrap(Math.atan2(-cvx,-cvz)-G.camYaw);
   const baseFollow = P.ballRoll ? 2.45 : (isSlidingNow ? 2.05 : (sp > 8.5 ? 1.80 : 1.15));
   const followSpd = flowActive ? Math.max(baseFollow, 2.75) : baseFollow;
   if(Math.abs(d)<2.6) G.camYaw += d * Math.min(1, followSpd * dt);
 } else if((nav.mode==='hook' || nav.mode==='bar') && (G.camManual<=0 || flowActive) && (mag>0.25 || sp>3.0)){
   const d=wrap(Math.atan2(-Math.sin(P.face), -Math.cos(P.face)) - G.camYaw);
   if(Math.abs(d)<2.4) G.camYaw += d * 1.45 * dt;
 }
 const allowLead = !activeVault && !activeTunnel && (nav.mode==='none' || isSlidingNow) && sp > 3.2;
 const leadDist = allowLead ? Math.min(1.45, (sp - 3.2) * 0.11) : 0;
 const invSp = (allowLead && sp > 0.1) ? 1/sp : 0;
 const lvx = isSlidingNow ? nav.obj.dir.x * nav.railSpd : P.vel.x;
 const lvz = isSlidingNow ? nav.obj.dir.z * nav.railSpd : P.vel.z;
 const tgtLeadX = allowLead ? lvx * invSp * leadDist : 0;
 const tgtLeadZ = allowLead ? lvz * invSp * leadDist : 0;
 G.camLeadX += (tgtLeadX - G.camLeadX) * (1 - Math.exp(-5.5 * dt));
 G.camLeadZ += (tgtLeadZ - G.camLeadZ) * (1 - Math.exp(-5.5 * dt));
 const camPend = (nav.mode==='hang' || nav.mode==='hook' || nav.mode==='bar') && nav.snapT<=0;
 const isHookCam = (nav.mode==='hook' || nav.mode==='bar');
 const peekOffX = (nav.mode==='wall' && nav.wallPeek) ? (-nav.wallNz * nav.wallPeek * 1.15) : 0;
 const peekOffZ = (nav.mode==='wall' && nav.wallPeek) ? ( nav.wallNx * nav.wallPeek * 1.15) : 0;
 const camTargetX = isHookCam ? (p.x*0.40 + nav.wirePt.x*0.60) : (camPend ? (p.x*0.65 + nav.wirePt.x*0.35 + G.camLeadX*0.5) : (p.x + peekOffX + G.camLeadX));
 const camTargetZ = isHookCam ? (p.z*0.40 + nav.wirePt.z*0.60) : (camPend ? (p.z*0.65 + nav.wirePt.z*0.35 + G.camLeadZ*0.5) : (p.z + peekOffZ + G.camLeadZ));
 const camTargetY = isHookCam ? (nav.wirePt.y - 0.65 + Math.max(0, -Math.cos(nav.pendAng))*1.15) : (camPend ? (nav.wirePt.y - 1.35) : (p.y + (camSneakLock ? 1.12 : 1.26)));
 const camFollowXZ = isHookCam ? 9.5 : 14;
 G.camFx+=(camTargetX-G.camFx)*(1-Math.exp(-camFollowXZ*dt));
 G.camFz+=(camTargetZ-G.camFz)*(1-Math.exp(-camFollowXZ*dt));
 const camFollowY = (onPipeMode && Math.abs(nav.climbVel) > 9.5) ? 15.5 : (isHookCam ? 7.2 : (P.grounded||nav.mode!=='none' ? 9.2 : (P.gliding ? 6.8 : (P.chain>0 ? 5.6 : 4.0))));
 G.camFy+=(camTargetY-G.camFy)*(1-Math.exp(-camFollowY*dt));
 const tgtDist = activeVault ? (activeVault.grandCooper ? 7.2 : 4.9) : (activeTunnel ? 4.6 : (isHookCam ? 8.6 : (P.gliding ? 8.3 : (isFlatSwing ? 8.3 : (isSlidingNow ? 8.0 : (camSneakLock ? 6.35 : 7.4))))));
 G.camDistCur += (tgtDist - G.camDistCur)*(1 - Math.exp(-6.2*dt));
 const tgtPitchCap = activeVault ? (activeVault.grandCooper ? 0.62 : 0.42) : (activeTunnel ? 0.28 : 0.95);
 G.camPitchCap += (tgtPitchCap - G.camPitchCap)*(1 - Math.exp(-7.5*dt));
 const dist = G.camDistCur;
 const effPitch = Math.min(G.camPitch, G.camPitchCap);
 const cp=Math.cos(effPitch),ox=Math.sin(G.camYaw)*cp*dist,oy=Math.sin(effPitch)*dist,oz=Math.cos(G.camYaw)*cp*dist;
 const minCamHit = activeTunnel ? 0.34 : 0.25;
 const nearCam = querySolidsBox(Math.min(G.camFx, G.camFx+ox)-0.5, Math.max(G.camFx, G.camFx+ox)+0.5, Math.min(G.camFz, G.camFz+oz)-0.5, Math.max(G.camFz, G.camFz+oz)+0.5, _qCam);
 let hit=1;for(let k=1;k<=18&&hit===1;k++){const s=k/18,qx=G.camFx+ox*s,qy=G.camFy+oy*s,qz=G.camFz+oz*s;
  for(const so of nearCam)if(!so.disabled&&Math.abs(qx-so.x)<so.hw+.38&&Math.abs(qz-so.z)<so.hd+.38&&qy<so.top+.38&&qy>so.bottom){hit=Math.max((k-1)/18,minCamHit);break}}
 G.camT+=(hit-G.camT)*(1-Math.exp(-(hit<G.camT?18:4.6)*dt));
 if(P.bino){
   const bx=p.x, by=p.y + 1.66, bz=p.z;
   const lx = -Math.sin(G.camYaw)*Math.cos(G.camPitch), ly = -Math.sin(G.camPitch), lz = -Math.cos(G.camYaw)*Math.cos(G.camPitch);
   camera.position.set(bx, by, bz);
   camera.lookAt(bx + lx*25, by + ly*25, bz + lz*25);
   G.fov += (P.binoFov - G.fov)*(1 - Math.exp(-12*dt));
   if(Math.abs(camera.fov-G.fov)>.05){camera.fov=G.fov;camera.updateProjectionMatrix()}
   // Zero-Allocation Binocucom Reticle Scanner (identifies guards, clue bottles, relays, chests, vault, van & thermals!)
   let scanBest=null, scanDot=0.982;
   const checkScan=(ref, tx, ty, tz, getPos, alive, label, sub, col)=>{
     if(!alive()) return;
     const vx=tx-bx, vy=ty-by, vz=tz-bz, distS=Math.hypot(vx,vy,vz);
     if(distS<1.5 || distS>220) return;
     const dp=(vx*lx+vy*ly+vz*lz)/distS;
     if(dp > scanDot){scanDot=dp; scanBest={ref,getPos,alive,label,sub,col,dist:Math.round(distS)};}
   };
   for(const g of guards) checkScan(g, g.pos.x, g.pos.y+2.5, g.pos.z, ()=>_scanV.set(g.pos.x,g.pos.y+2.5,g.pos.z), ()=>!g.dead, g.heavy?'BULLDOG RIOT BRUTE':'WEASEL GENDARME', g.hp+'/'+g.maxHp+' HP · '+(g.hasLoot?'Pickpocket behind (+'+(g.heavy?25:15)+'G)':'Sneak back-strike ×2'), g.heavy?0xff9a38:0xff5858);
   for(const bt of bottles) checkScan(bt, bt.g.position.x, bt.g.position.y+1.2, bt.g.position.z, ()=>_scanV.set(bt.g.position.x,bt.g.position.y+1.2,bt.g.position.z), ()=>!bt.got, 'GREEN CLUE BOTTLE', 'Break to unlock the Cooper Vault', 0x58ff9c);
   for(const sl of searchlights) checkScan(sl, sl.rx, sl.ry+2.1, sl.rz, ()=>_scanV.set(sl.rx,sl.ry+2.1,sl.rz), ()=>sl.active, 'SECURITY POWER RELAY', 'Smash with cane to kill spotlight (+10G)', 0x62e6ff);
   for(const cr of crates) if(cr.isChest) checkScan(cr, cr.x, cr.y+1.4, cr.z, ()=>_scanV.set(cr.x,cr.y+1.4,cr.z), ()=>!cr.broken, 'TREASURE CHEST', '8 Gold + Golden Cane Surge!', 0xffd848);
   checkScan(G.vaultRelic, 76.0, 31.0, -179.5, ()=>_scanV.set(76.0,31.0,-179.5), ()=>true, 'GRAND COOPER VAULT', 'Walk-In Laser Parkour Sanctum · Crack Master Safe (+50G) or Claim Relic!', 0xffe066);
   checkScan(vanBeacon, vanPos.x, vanPos.y+2.8, vanPos.z, ()=>_scanV.set(vanPos.x,vanPos.y+2.8,vanPos.z), ()=>true, 'COOPER GETAWAY VAN', 'ThiefNet Terminal & Heist Extraction', 0x62e8ff);
   for(const th of thermals) checkScan(th, th.x, th.y+th.h*0.5, th.z, ()=>_scanV.set(th.x,th.y+th.h*0.5,th.z), ()=>true, 'THERMAL UPDRAFT', 'Paraglide inside to soar skyward!', 0x76e8ff);
   checkScan(inspector, inspector.pos.x, inspector.pos.y+2.5, inspector.pos.z, ()=>_scanV.set(inspector.pos.x,inspector.pos.y+2.5,inspector.pos.z), ()=>!inspector.defeated, 'INSPECTOR FOXX (RIVAL)', inspector.hp+'/'+inspector.maxHp+' HP · Parry Shock Bolts with Cane! (+75G)', 0xff4288);
   for(const sn of snipers) checkScan(sn, sn.pos.x, sn.pos.y+1.8, sn.pos.z, ()=>_scanV.set(sn.pos.x,sn.pos.y+1.8,sn.pos.z), ()=>!sn.dead, sn.name.toUpperCase()+' (SNIPER)', sn.hp+'/3 HP · Flank via pipe, Takedown or Parry bolt (+20G)', 0xff4868);
   checkScan(bellPos, bellPos.x, bellPos.y+0.4, bellPos.z, ()=>_scanV.set(bellPos.x,bellPos.y+0.4,bellPos.z), ()=>true, 'EAST BELFRY CATHEDRAL BELL', 'Strike with Cane to draw district guards away!', 0xffdf66);
   for(const fp of flagpoles) checkScan(fp, fp.pos.x, fp.pos.y, fp.pos.z, ()=>_scanV.set(fp.pos.x,fp.pos.y,fp.pos.z), ()=>true, 'PARISIAN SPIN-BAR', 'Grab with USE/F for a 360° gymnastic bar fling!', 0x54d8ff);
   for(const hk of hooks) checkScan(hk, hk.pos.x, hk.pos.y, hk.pos.z, ()=>_scanV.set(hk.pos.x,hk.pos.y,hk.pos.z), ()=>true, 'LAMP GRAPPLE HOOK', 'Latch with USE/F, pump swing freely & Jump to launch!', 0x54d8ff);
   for(const spC of springs) checkScan(spC, spC.x, spC.y+0.4, spC.z, ()=>_scanV.set(spC.x,spC.y+0.4,spC.z), ()=>true, 'BISTRO SPRING CANOPY', 'Walk or jump into canopy to rocket onto high towers!', 0xff8c66);
   for(const cn of cannons) checkScan(cn, cn.x, cn.y+1.2, cn.z, ()=>_scanV.set(cn.x,cn.y+1.2,cn.z), ()=>true, cn.label.toUpperCase(), 'Press USE/F to blast across the Parisian skyline!', 0x62f2ff);
   for(const fw of fireworkCrates) checkScan(fw, fw.x, fw.y+1.1, fw.z, ()=>_scanV.set(fw.x,fw.y+1.1,fw.z), ()=>true, fw.name.toUpperCase(), 'Strike with Cane to launch dazzling sky-fireworks (+10G)!', 0xffdf58);
   for(const v of vaults) checkScan(v, v.hx, v.roofTop+0.8, v.hz, ()=>_scanV.set(v.hx,v.roofTop+0.8,v.hz), ()=>!v.safeBroken, v.broken?(v.name.toUpperCase()+' (OPEN)'):'SMASHABLE SKYLIGHT', v.broken?'Drop inside & crack the laser vault safe (+35G)':'Smash glass with Cane or Dive-Slam to raid vault!', v.lightCol);
   P.binoTarget = scanBest;
   $('binoRing').classList.toggle('locked', !!scanBest);
   $('binoCross').classList.toggle('locked', !!scanBest);
   const deg=(Math.round(((Math.atan2(lx,-lz)*180/Math.PI)+360)%360));
   const dirs=['N','NE','E','SE','S','SW','W','NW'];
   const zoomX=(52/Math.max(10,G.fov)).toFixed(1);
   const bH='BINOCUCOM · '+String(deg).padStart(3,'0')+'° '+dirs[Math.round(deg/45)%8]+' · '+zoomX+'×';
   const bS=scanBest ? (scanBest.label+' · '+scanBest.dist+'m<small>'+scanBest.sub+'</small>') : (isTouch ? 'SCANNING PARISIAN SKYLINE…<small>Drag to pan · +/− Zoom · Tap TAG</small>' : 'SCANNING PARISIAN SKYLINE…<small>Drag or WASD to pan · Scroll to zoom · F to Tag</small>');
   if(_hudC.binoH!==bH){_hudC.binoH=bH; $('binoHead').textContent=bH;}
   if(_hudC.binoS!==bS){_hudC.binoS=bS; $('binoScan').innerHTML=bS;}
 } else {
   const kickDecay = Math.exp(-15 * dt);
   if(P.camKickX !== 0){P.camKickX *= kickDecay; if(Math.abs(P.camKickX) < 0.002) P.camKickX = 0;}
   if(P.camKickZ !== 0){P.camKickZ *= kickDecay; if(Math.abs(P.camKickZ) < 0.002) P.camKickZ = 0;}
   if(P.camFovKick !== 0){P.camFovKick *= Math.exp(-14 * dt); if(Math.abs(P.camFovKick) < 0.02) P.camFovKick = 0;}
   const shX = P.camShake>0 ? (Math.random()-.5)*P.camShake*0.65 : 0;
   const shY = P.camShake>0 ? (Math.random()-.5)*P.camShake*0.65 : 0;
   camera.position.set(G.camFx+ox*G.camT+shX+P.camKickX, G.camFy+oy*G.camT+shY, G.camFz+oz*G.camT+P.camKickZ);
   camera.lookAt(G.camFx+shX*0.4+P.camKickX*0.25, G.camFy+.15+shY*0.4, G.camFz+P.camKickZ*0.25);
   const slideFov = (isSlidingNow || P.ballRoll) ? Math.min(17, Math.max(0, (sp-7)*0.86)) : 0;
   const pipeBoostFov = (nav.mode==='pipe' && Math.abs(nav.climbVel) > 9.5) ? Math.min(9.5, (Math.abs(nav.climbVel) - 9.0) * 0.9) : 0;
   const surgeFov = P.surgeT>0 ? 4.5 : 0;
   const fovRate = Math.abs(P.camFovKick) > 0.15 ? 18.0 : 4.5;
   G.fov+=(52+Math.min(sp/MAXRUN,1.3)*8+(P.gliding?5:0)+slideFov+pipeBoostFov+surgeFov+P.camFovKick-G.fov)*(1-Math.exp(-fovRate*dt));
   if(Math.abs(camera.fov-G.fov)>.05){camera.fov=G.fov;camera.updateProjectionMatrix()}
 }
 stars.position.copy(camera.position);
 moonGroup.position.set(camera.position.x - 52, camera.position.y + 84, camera.position.z - 220);
 if(P.rain){
   const rp=rainGeo.attributes.position.array, cxR=camera.position.x, cyR=camera.position.y, czR=camera.position.z;
   for(let i=0;i<RAIN_N;i++){
     const d=rainDrops[i];
     d.y -= d.sp*dt; d.x -= 2.4*dt;
     if(d.y < -10){d.y = 18 + Math.random()*8; d.x = (Math.random()-.5)*44; d.z = (Math.random()-.5)*44;}
     const idx=i*6, wxR=cxR+d.x, wyR=cyR+d.y, wzR=czR+d.z;
     rp[idx]=wxR; rp[idx+1]=wyR; rp[idx+2]=wzR;
     rp[idx+3]=wxR+0.11; rp[idx+4]=wyR+0.92; rp[idx+5]=wzR;
   }
   rainGeo.attributes.position.needsUpdate=true;
   // Update 12 pooled rooftop raindrop splash rings around Sly!
   for(const rs of rainSplashes){
     rs.age += dt;
     if(rs.age >= rs.dur){
       rs.age = 0; rs.dur = 0.34 + Math.random()*0.22;
       const rx = p.x + (Math.random()-.5)*14, rz = p.z + (Math.random()-.5)*14;
       const gsR = groundAt(rx, rz, p.y + 4.0);
       if(gsR){rs.m.position.set(rx, gsR._hitY + 0.04, rz); rs.m.visible = true;}
       else rs.m.visible = false;
     }
     if(rs.m.visible){
       const u = rs.age / rs.dur;
       rs.m.scale.setScalar(0.5 + u*2.2);
       rs.m.material.opacity = (1 - u)*0.36;
     }
   }
   // Rare gentle twilight lightning flash & distant rolling thunder!
   P.thunderT -= dt;
   if(P.thunderT <= 0){
     P.thunderT = 16 + Math.random()*18;
     P.lightFlashT = 0.24;
     SFX.thunder();
   }
 } else {
   for(const rs of rainSplashes) rs.m.visible = false;
 }
 if(P.lightFlashT > 0){
   P.lightFlashT = Math.max(0, P.lightFlashT - dt);
   const a = Math.sin((P.lightFlashT/0.24)*Math.PI)*0.16;
   $('lightFlash').style.background = 'rgba(190,220,255,'+a.toFixed(3)+')';
 } else if($('lightFlash').style.background !== ''){
   $('lightFlash').style.background = '';
 }
 // Texel-grid shadow snapping (skipped on Low Graphics when shadowMap is off!)
 if(!isLowGfx()){
   const shStep = 36 / 768;
   const sxSnap = Math.round(p.x / shStep) * shStep, sySnap = Math.round(p.y / shStep) * shStep, szSnap = Math.round(p.z / shStep) * shStep;
   sun.position.set(sxSnap-14, sySnap+22, szSnap+10); sun.target.position.set(sxSnap, sySnap, szSnap);
 }
 if(G.waterTex){G.waterTex.offset.x = (t*0.018)%1; G.waterTex.offset.y = (t*0.012)%1;}
 if(window._djToy){
   if(window._djToy.cd > 0) window._djToy.cd = Math.max(0, window._djToy.cd - dt);
   if(window._djToy.t > 0) window._djToy.t = Math.max(0, window._djToy.t - dt);
   window._djToy.orb.rotation.y = t*(window._djToy.t>0 ? 9.0 : 2.2);
 }
 if(G.neonTrimMat){
   if(window._djToy && window._djToy.t > 0){
     G.neonTrimMat.color.setHSL((t*1.8)%1, 0.95, 0.62);
   } else {
     const np=0.86+0.14*Math.sin(t*5.4); G.neonTrimMat.color.setRGB(0.94*np, 0.32*np, 1.0*np);
   }
 }

 // ==================== STUDIO-GRADE SLY 2 / SLY 3 ANIMATION SOLVER ====================
 player.position.copy(p); rig.rotation.y=P.face;
 const onNav = nav.mode!=='none';
 const onSpire = nav.mode==='spire';
 const onRail  = nav.mode==='rail';
 const onHang  = nav.mode==='hang';
 const onHook  = nav.mode==='hook';
 const onBar   = nav.mode==='bar';
 const onPipe  = nav.mode==='pipe';
 const onLedge = nav.mode==='ledge';
 const onMantle= nav.mode==='mantle';
 const onWall  = nav.mode==='wall';
 const canePulling = onNav && nav.snapT>0 && nav.canePull>0;
 const onTakedown = nav.mode==='takedown';
 const snapping = (onNav && nav.snapT>0 && !onMantle && !onLedge && !onHang && !onHook && !onBar && !onWall && !onTakedown) || canePulling;
 const k=Math.min(sp/MAXRUN,1);

 // True Velocity-Locked Stride Phase (distance-proportional: 2π per 2-step stride -> ZERO ice-skating at any speed!)
 const isSnkActive = P.grounded && !onNav && !P.ballRoll && P.rollT<=0 && (P.sneakHeld || P.sneakToggle || (sp > 0.14 && sp < 4.95 && mag < 0.42));
 P.sneaking = isSnkActive;
 P.sneakW += ((isSnkActive ? 1 : 0) - P.sneakW) * (1 - Math.exp(-15.5 * dt)); // crisp ~0.14s smooth crossfade!
 if(sp > 0.10){
   let strideLen;
   if(onRail){
     strideLen = 2.15 + Math.min(1, sp / 11.0) * 1.15; // longer tightrope stride length!
   } else {
     const runStride = 2.02 + Math.min(1, sp / MAXRUN) * 1.54; // ~2.02m walk -> ~3.56m crisp sprint stride
     const snkStride = 2.15; // brisk Sly 2 tiptoe stealth cadence matched to +75% sneak speed
     strideLen = runStride * (1 - P.sneakW) + snkStride * P.sneakW;
   }
   P.phase += dt * (sp / strideLen) * Math.PI * 2;
 }
 const ph=P.phase;

 // Footstep SFX synced strictly to actual foot-plant contact crossings (quietened during tip-toe sneak!)
 const sinPh=Math.sin(ph);
 if((P.grounded||(onRail && !nav.grinding)) && sp>0.35 && ((P.prevSinPh<=0 && sinPh>0) || (P.prevSinPh>=0 && sinPh<0))){
   const surf = onRail ? 'rail' : (activeVault ? 'vault' : (p.y < -5.8 ? 'street' : 'roof'));
   SFX.step(surf, !!P.upg.boots || P.shadowCover || P.sneakW > 0.45, P.rain && !activeTunnel);
 }
 P.prevSinPh=sinPh;

 // Paraglider canopy spring-unfurl + lively airflow flutter!
 P.glideVis += ((P.gliding?1:0) - P.glideVis)*(1 - Math.exp(-18*dt));
 if(P.glideVis > 0.02){
   gliderGroup.visible=true;
   const gs=0.05 + P.glideVis*0.95;
   gliderGroup.scale.set(gs, gs, gs);
   gliderCanopyMesh.rotation.x = Math.sin(t*14)*0.032*P.glideVis;
   gliderCanopyMesh.rotation.z = Math.sin(t*9.5)*0.018*P.glideVis;
 } else gliderGroup.visible=false;

 // Dynamic squash & stretch (launch stretch, fall stretch, landing squish, target-hit impact punch!)
 P.airW+=(((P.grounded||onNav)?0:1)-P.airW)*(1-Math.exp(-15*dt));
 const aw=P.airW;
 const tgtSq=(P.grounded||onNav||P.gliding)?0:(P.vel.y>0?-.13*P.vel.y/JV:-.04);
 P.sq+=(tgtSq-P.sq)*(1-Math.exp(-((P.grounded||onNav)?12:16)*dt));
 const punchSq = P.hitPunch>0 ? Math.sin((P.hitPunch/0.14)*Math.PI)*0.09 : 0;
 rig.scale.set(1+(P.sq+punchSq)*.40, 1-(P.sq+punchSq)*.56, 1+(P.sq+punchSq)*.40);

 // Combat timing, instant recovery-cancel execution & punchy multi-keyframe swing curves!
 if(P.comboWin>0) P.comboWin-=dt;
 if(P.comboHitT>0){P.comboHitT-=dt; if(P.comboHitT<=0) P.comboHitStreak=0;}
 if(P.atkBuf>0){P.atkBuf-=dt; if(P.atkBuf<=0) P.atkBufType='';}
 const at=P.atk>0?1-P.atk/P.atkDur:0;
 const env=P.atk>0 ? evalCurve(at, [[0.0,0.0],[0.13,1.0],[0.70,1.0],[1.0,0.0]]) : 0;
 if(P.atk>0){
   P.atk-=dt;
   if(P.atkSpin){
     if(at>=0.10 && at<=0.74){P.hitDone=true; G.doHit(true);}
   } else if(at>=0.14 && at<=0.64){P.hitDone=true; G.doHit();}
   if(!G.smearFired && at>=0.24 && !G.caneOnBack && !P.atkSpin){
     G.smearFired = true;
     triggerSmear(P.atkUp ? 'up' : ((P.atkSpike || (P.combo===2 && !P.atkAir)) ? 'fin' : (((!P.atkAir && P.combo===1)||(P.atkAir && P.airCombo===1)) ? 'back' : 'fore')));
   }
   // Trigger golden ground spark ring & radial sparks at the impact peak of the 3rd-hit Overhead Finisher!
   if(!P.atkAir && !P.atkUp && !P.atkSpin && P.combo===2 && at>=0.38 && at<=0.46 && P.slamFx<=0 && P.grounded){
     const fx_=Math.sin(P.face), fz_=Math.cos(P.face);
     const sxF = P.pos.x + fx_*1.05, szF = P.pos.z + fz_*1.05;
     slamRing.position.set(sxF, P.pos.y + 0.06, szF);
     slamRing.material.color.setHex(P.upg.shock ? 0x52e8ff : 0xffdc5c);
     slamRing.scale.setScalar(0.55); P.slamFx = 0.26;
     P.camShake = Math.max(P.camShake, 0.10);
     G.spawnImpactSparks(sxF, P.pos.y + 0.16, szF, P.upg.shock ? 0x62f0ff : 0xffe066, 7, 5.4, 0.92);
   }
   // Seamless auto-fire of buffered SWING (54% gate on hits 1-2, 62% on heavy finisher) or ▲ UP (instant cancel from swings!)
   const bufGate = (P.combo===2 || P.atkSpike || P.atkSpin) ? 0.62 : 0.54;
   if((at>=bufGate || (P.atkBufType==='up' && !P.atkUp)) && P.atkBuf>0 && P.atkBufType){
     const nextType = P.atkBufType;
     P.atkBuf = 0; P.atkBufType = '';
     if(nextType==='up') startUpHit(true);
     else G.launchSwingNow(true);
   } else if(P.atk<=0){
     P.atk=0; P.atkUp=false; P.atkSpike=false; P.atkSpin=false;
     if(P.atkBuf>0 && P.atkBufType){
       const nextType = P.atkBufType;
       P.atkBuf = 0; P.atkBufType = '';
       if(nextType==='up') startUpHit(true);
       else G.launchSwingNow(true);
     }
   }
 }
 const upAtk    = P.atk>0 && P.atkUp;
 const airAtk   = P.atk>0 && P.atkAir && !P.atkUp;
 const gndAtk   = P.atk>0 && !P.atkAir && !P.atkUp;
 const isSpin     = P.atk>0 && P.atkSpin;
 const isBackhand = !P.atkSpike && !isSpin && ((gndAtk && P.combo===1) || (airAtk && P.airCombo===1));
 const isFinisher = !isSpin && ((gndAtk && P.combo===2) || (P.atk>0 && P.atkSpike));

 // Video-matched Sly 2 combat timing: crisp wind-up coil -> explosive whip -> weighty follow-through!
 const swingNorm = P.atk>0 ? evalCurve(at, [[0.0,0.0],[0.14,-0.24],[0.48,1.15],[0.76,1.03],[1.0,0.96]]) : 0;
 const whipEnv   = P.atk>0 ? evalCurve(at, [[0.0,0.0],[0.14,0.18],[0.32,1.0],[0.58,0.88],[0.82,0.0],[1.0,0.0]]) : 0;

 // Smooth locomotion blend weights (Idle -> Agile Walk -> Bounding Sprint, plus dedicated Sneak state!)
 const gait   = smoothstep(0.10, 1.45, sp);
 const n      = smoothstep(2.20, 7.40, sp);
 const sneakW = (!onNav && P.rollT<=0 && !P.ballRoll && P.atk<=0) ? (P.sneakW * (1 - aw)) : 0;
 const idleW  = (!onNav) ? (1-gait)*(1-aw) : 0;

 // Subtle alive idle breathing, skyline glance & relaxed ear twitch (never breaks ready stance!)
 let capAdjustW=0, alertShift=0;
 if(idleW>0.85 && P.atk<=0){
   P.idleT+=dt;
   if(P.idleAct===0 && P.idleT>5.2){P.idleAct=2; P.idleActT=0;}
   if(P.idleAct===2){
     P.idleActT+=dt; const dur=2.50;
     if(P.idleActT>=dur){P.idleAct=0;P.idleT=0;}
     else alertShift=Math.sin((P.idleActT/dur)*Math.PI);
   }
 } else {P.idleT=0; P.idleAct=0; P.idleActT=0;}
 const breath = Math.sin(t*2.5)*0.014*idleW;

 // Jump ascent / apex / descent / somersault weights + delayed landing follow-through (`P.landLag`)
 const ascentW  = smoothstep(-3.4, 9.0, P.vel.y);
 const apexW    = Math.exp(-Math.pow(P.vel.y/3.8, 2));
 const flipNorm = Math.min(1, P.flip);
 const flipProg = P.flip>0?1-flipNorm:0;
 const flipEnv  = P.flip>0?Math.sin(Math.PI*flipProg):0;
 const flipA    = P.flip>0?(1-Math.pow(flipNorm,1.82))*Math.PI*2:0;
 const tripleSpinA = P.tripleSpin>0?(1-Math.pow(P.tripleSpin,1.6))*Math.PI*2:0;
 if(P.flip>0){P.flip-=dt*2.90;if(P.flip<=0)P.flip=0}
 if(P.tripleSpin>0){P.tripleSpin-=dt*2.35;if(P.tripleSpin<=0)P.tripleSpin=0}

 P.landLag += (P.landW - P.landLag)*(1 - Math.exp(-11*dt)); // 60ms delayed chest follow-through on landing!
 const landDip = P.landW*0.18*(1-aw);
 const brakeLean = -0.22 * P.brakeW * (1-aw);
 const stillSwingTorque = (onHook || onBar || onHang) ? Math.max(-1.2, Math.min(1.2, nav.pendVel * 0.22)) : 0;

 // --- COMPUTE TARGET POSE ANGLES (Overlapping Pelvis + 3-Axis Spine + Limbs!) ---
 let tbY, tbX, tbYRot=0, tbZ=0;
 let tuPitch=0, tuYaw=0, tuRoll=0;
 let tcPitch=0, tcYaw=0, tcRoll=0;
 let thX, thY, thZ=0;
 let tLHX, tLHZ, tLKX, tLFX, tLFY;
 let tRHX, tRHZ, tRKX, tRFX, tRFY;
 let tLSX, tLSY=0, tLSZ, tLEX;
 let tRSX, tRSY=0, tRSZ, tREX;
 let tEarP=0;
 let poseRate = 20;

 // Smooth 360° airborne latch spin angle while settling onto a spire, wire, or pipe!
 const latchSpinA = (snapping && nav.latchSpin) ? (smoothstep(0.0, 0.92, 1 - nav.snapT/Math.max(1e-4, nav.snapDur)) * Math.PI * 2) : 0;

 if(snapping && nav.canePull){
   // Signature Sly Cooper Cane-Hook & Reel-In: reaches golden cane up-forward to snag pipe/wire, then pulls chest in!
   poseRate = 30;
   const su = 1 - nav.snapT/Math.max(1e-4, nav.snapDur);
   const pull = smoothstep(0.15, 0.95, su);
   tbY = 0.88 + 0.04*pull;
   tbX = 0.26 - 0.12*pull;
   tuPitch = -0.14*(1-pull) + 0.06*pull;
   tuYaw   = -0.28*(1-pull);
   // Right cane arm reaches straight up-forward to hook target, then reels into chest
   tRSX = (-2.68 + 1.05*pull) - tbX; tRSZ = -0.16; tREX = -0.18 - 0.72*pull;
   // Free left arm trails back for athletic counterbalance, then reaches forward to grip pipe
   tLSX = (0.35 - 1.95*pull) - tbX; tLSZ = 0.42 - 0.62*pull; tLEX = -0.45 - 0.42*pull;
   tLHX = (-0.65 - 0.30*pull) - tbX; tLHZ = 0.16; tLKX = 1.15 + 0.30*pull; tLFX = 0.25; tLFY = 0;
   tRHX = (-0.35 - 0.55*pull) - tbX; tRHZ =-0.16; tRKX = 0.85 + 0.58*pull; tRFX = 0.25; tRFY = 0;
   thX = -0.32*(1-pull) - 0.16*pull; thY = 0.18*(1-pull); tEarP = -0.22;

 } else if(snapping){
   poseRate = 28;
   const su = 1 - nav.snapT/Math.max(1e-4, nav.snapDur);
   const openOut = smoothstep(0.55, 1.0, su); // tucked during the 360°, then opens smoothly to catch the wire/spire!
   tbY = 0.86 - 0.10*openOut;
   tbX = 0.36 + 0.10*openOut;
   tuPitch = 0.10;
   tLHX = (-1.38 + 0.30*openOut) - tbX; tLHZ = 0.14*(1-openOut); tLKX = 2.04 - 0.50*openOut; tLFX = 0.25 - 0.20*openOut; tLFY = 0;
   tRHX = (-1.22 + 0.34*openOut) - tbX; tRHZ =-0.14*(1-openOut); tRKX = 1.96 - 0.50*openOut; tRFX = 0.25 - 0.20*openOut; tRFY = 0;
   tLSX = -0.82 - tbX*0.5; tLSZ = 0.52 + 0.26*openOut; tLEX = -0.92 + 0.22*openOut;
   tRSX = -0.58 - tbX*0.5; tRSZ =-0.54 - 0.22*openOut; tREX = -0.86 + 0.20*openOut;
   thX = -tbX*0.72; thY = 0; tEarP = -0.24;

 } else if(onWall){
   poseRate = 22;
   const pk = nav.wallPeek;
   const wSw = Math.sin(t*7.5)*0.22*(nav.wallSlideDir ? 1 : 0);
   tbY = 0.88; tbX = -0.05; tbZ = pk * 0.24;
   tuPitch = 0.04; tuYaw = pk * 0.28; tuRoll = pk * 0.16;
   tLHX = -0.22 + wSw; tLHZ = 0.16; tLKX = 0.44; tLFX = -0.20; tLFY = 0.25;
   tRHX = -0.22 - wSw; tRHZ = -0.16; tRKX = 0.44; tRFX = -0.20; tRFY = -0.25;
   tLSX = 0.15; tLSZ = 0.72; tLEX = -0.42;
   tRSX = 0.15; tRSZ = -0.72; tREX = -0.42;
   thX = -0.04; thY = pk ? (pk * 0.72) : Math.sin(t*1.2)*0.18; thZ = -pk * 0.15; tEarP = 0.12;
 } else if(onLedge){
   // Verified Ledge-Hang + Corner-Wrapping Hand-Over-Hand Shimmy Pose!
   poseRate = 24;
   const shimA = nav.shimmyDir !== 0 ? 1 : 0;
   const cornA = nav.cornerT > 0 ? Math.sin((1 - nav.cornerT/Math.max(1e-4,nav.cornerDur))*Math.PI) : 0;
   const sw=Math.sin(t*2.3)*0.05*(1-shimA) + Math.sin(nav.shimmyPh)*0.18*shimA;
   tbY=0.96 + Math.abs(Math.sin(nav.shimmyPh))*0.055*shimA;
   tbX=-0.12 - cornA*0.12;
   tbZ=nav.shimmyDir*0.09*shimA + sw*0.35;
   tuRoll=-tbZ*0.5;
   tLHX=-0.10+sw-tbX; tLHZ=0.08+cornA*0.20; tLKX=0.46+Math.max(0,sw)*0.85; tLFX=0.28; tLFY=0;
   tRHX=-0.10-sw-tbX; tRHZ=-0.08-cornA*0.20; tRKX=0.42+Math.max(0,-sw)*0.85; tRFX=0.28; tRFY=0;
   tLSX=-2.42 + Math.max(0, Math.sin(nav.shimmyPh))*0.32*shimA; tLSZ=0.04 + (0.28*shimA + 0.34*cornA); tLEX=-0.14 - Math.max(0, Math.sin(nav.shimmyPh))*0.42*shimA;
   tRSX=-2.42 + Math.max(0,-Math.sin(nav.shimmyPh))*0.32*shimA; tRSZ=-0.04 - (0.28*shimA + 0.34*cornA); tREX=-0.14 - Math.max(0,-Math.sin(nav.shimmyPh))*0.42*shimA;
   thX=-0.82 + Math.sin(t*1.6)*0.03; thY=shimA ? (-nav.shimmyDir*0.52) : Math.sin(t*0.85)*0.16; tEarP=0.16;

 } else if(onTakedown){
   poseRate = 34;
   const u = 1 - nav.snapT/Math.max(1e-4, nav.snapDur);
   tbY = 0.88 - 0.10*u; tbX = 0.72 + 0.30*u; tuPitch = 0.22;
   tLHX = -1.15 - tbX; tLHZ = 0.18; tLKX = 1.95; tLFX = 0.35; tLFY = 0;
   tRHX = -0.75 - tbX; tRHZ = -0.18; tRKX = 1.65; tRFX = 0.35; tRFY = 0;
   tLSX = 0.45 - tbX; tLSZ = 0.72; tLEX = -0.65;
   tRSX = -2.85 + u*2.65 - tbX; tRSZ = -0.18; tREX = -0.20;
   thX = -0.65; thY = 0; tEarP = -0.32;
 } else if(onMantle){
   poseRate = 28;
   const u=1 - nav.snapT/nav.snapDur;
   tbY=0.92 + Math.sin(u*Math.PI)*0.08; tbX=0.58*(1-u)+0.24*u; tuPitch=0.14*(1-u);
   tLHX=(-1.35*(1-u)-0.72*u)-tbX; tLHZ=0.14; tLKX=1.95*(1-u)+1.15*u; tLFX=0.15; tLFY=0.15;
   tRHX=(-1.15*(1-u)-0.68*u)-tbX; tRHZ=-0.14; tRKX=1.75*(1-u)+1.15*u; tRFX=0.15; tRFY=-0.15;
   tLSX=-2.65 + u*2.85; tLSZ=0.22; tLEX=-0.75 + u*0.25;
   tRSX=-2.65 + u*2.85; tRSZ=-0.22; tREX=-0.75 + u*0.25;
   thX=-tbX*0.8; thY=0; tEarP=-0.18;

 } else if(P.gliding){
   poseRate = 16;
   const w=Math.sin(t*4.6)*0.09;
   const safeT = Number.isFinite(turn) ? turn : 0;
   tbY=0.96 + Math.sin(t*3.2)*0.025;
   tbX=P.glidePitch;
   tbZ=-Math.max(-0.46, Math.min(0.46, safeT*0.16));
   tuRoll = tbZ*0.18;
   tLHX=0.38+w-tbX*0.45; tLHZ=0.07; tLKX=0.56+w*0.5; tLFX=0.40; tLFY=0;
   tRHX=0.28-w-tbX*0.45; tRHZ=-0.07; tRKX=0.42-w*0.5; tRFX=0.38; tRFY=0;
   // Exact verified handlebar grip angles (±0.398, 0.995, 0.196 in body space!)
   tLSX=-2.65; tLSZ=0.28; tLEX=-0.25;
   tRSX=-2.65; tRSZ=-0.28; tREX=-0.25;
   thX=-tbX*0.75 - 0.06; thY=Math.max(-0.35,Math.min(0.35,safeT*0.12)); thZ=-tbZ*0.45;
   tEarP=-0.26;

 } else if(onSpire){
   // Verified Zero-Float Gargoyle Spire Perch (exact 0.000m boot-sole contact + alive micro-balance breathing!)
   poseRate = 20;
   const bal=Math.sin(t*2.1)*0.026;
   const spBreath=Math.sin(t*2.7)*0.011;
   tbY = 0.504 + spBreath;
   tbX = 0.34 + bal*0.45;
   tbZ = bal*0.65;
   tuPitch = 0.05 + spBreath*2.2;
   tuRoll  = -bal*0.85;
   tuYaw   = Math.sin(t*0.75)*0.12;
   tLHX = -1.74; tLHZ =  0.46; tLKX = 2.34; tLFX = -(tbX + tLHX + tLKX)*0.85 + 0.15; tLFY =  0.18;
   tRHX = -1.74; tRHZ = -0.46; tRKX = 2.34; tRFX = -(tbX + tRHX + tRKX)*0.85 + 0.15; tRFY = -0.18;
   tLSX = -0.32 + spBreath*2.0; tLSZ =  0.22 + bal*0.7; tLEX = -1.08;
   tRSX = -0.46 + spBreath*1.5; tRSZ = -0.46 - bal*0.7; tREX = -0.74;
   thX = -tbX*0.78 - tuPitch*0.6 + 0.02; thY = Math.sin(t*0.75)*0.34; tEarP = 0.12 + spBreath*2.5;

 } else if(onPipe){
   poseRate = 22;
   const sliding = nav.climbVel < -0.8;
   const climbing = nav.climbVel > 0.3;
   if(sliding){
     tbY = 0.88; tbX = 0.04; tuPitch = -0.15;
     tLHX = -0.54 - tbX; tLHZ = 0.12; tLKX = 0.96; tLFX = 0.36; tLFY = -0.22;
     tRHX = -0.54 - tbX; tRHZ = -0.12; tRKX = 0.96; tRFX = 0.36; tRFY = 0.22;
     tLSX = -1.28 - tbX; tLSZ = -0.34; tLEX = -1.06;
     tRSX = -1.28 - tbX; tRSZ = 0.34;  tREX = -1.06;
     thX = 0.12; thY = 0; tEarP = -0.28;
   } else {
     const cpL = nav.climbPh, cpR = nav.climbPh + Math.PI;
     const amp = climbing ? 1 : 0;
     // Smooth hand-over-hand climb phase (0..1 reach height per arm; contralateral knee drives up to brace!)
     const sWave = climbing ? Math.sin(cpL) : 0.78;
     const reachL = 0.5 + 0.5 * sWave;
     const reachR = 0.5 - 0.5 * sWave;
     const liftL  = climbing ? (0.5 - 0.5 * Math.sin(cpL - 0.35)) : 0.18;
     const liftR  = climbing ? (0.5 + 0.5 * Math.sin(cpL - 0.35)) : 0.84;

     tbY = 0.88 + Math.sin(cpL*2)*0.022*amp;
     tbX = 0.04;
     tbZ = sWave * 0.045 * amp;
     tuPitch = -0.17;
     tuYaw   = -sWave * 0.14 * amp;
     tuRoll  = -tbZ * 0.45;

     // Alternating knee drive: raised leg hugs beside pole with flexed knee, trailing leg extends straight down along shaft!
     tLHX = (-0.14 - 1.04*liftL) - tbX; tLHZ = 0.10 + 0.06*liftL;
     tLKX = 0.24 + 1.62*liftL;
     tLFX = 0.58 - 0.24*liftL; tLFY = -0.18 - 0.10*liftL;

     tRHX = (-0.14 - 1.04*liftR) - tbX; tRHZ = -(0.10 + 0.06*liftR);
     tRKX = 0.24 + 1.62*liftR;
     tRFX = 0.58 - 0.24*liftR; tRFY = 0.18 + 0.10*liftR;

     // Hand-over-hand centerline pole grip: hands travel vertically up & down along the pole (z ≈ 0.32m)
     tLSX = (-0.84 - 1.14*reachL) - tbX; tLSZ = -0.34; tLEX = -1.28 + 0.50*reachL;
     tRSX = (-0.84 - 1.14*reachR) - tbX; tRSZ =  0.34; tREX = -1.28 + 0.50*reachR;

     thX = climbing ? -0.34 : -0.14;
     thY = climbing ? (-sWave * 0.06) : Math.sin(t*0.8)*0.20;
     tEarP = climbing ? -0.06 : 0.06;
   }

 } else if(onHang || onHook || onBar){
   // Verified 45-Degree Outward Cane-Hang, Zipline & Lamp Grapple-Swing Pose (ZERO chest/head/cap clipping!)
   poseRate = 24;
   const isZip = onHang && nav.obj && Math.abs(nav.obj.dir.y) > 0.04;
   const sway = Math.sin(t*(isZip ? 5.2 : 2.5))*(isZip ? 0.035 : 0.055);
   const pendKick = !isZip ? Math.max(-0.55, Math.min(0.55, nav.pendVel * 0.24)) : 0;
   tbY = 0.96;
   tbX = 0.06 + nav.hangSwing*0.40;
   tbZ = sway;
   tbYRot = 0.78;
   tRSX = -2.92; tRSZ = -0.40; tREX = -0.14;
   tLSX = -0.28 - nav.hangSwing*0.35; tLSZ = 0.88 + sway*1.2; tLEX = -0.48;
   const zipTuck = isZip ? Math.min(1, sp/11) : 0;
   tLHX = (-0.24 - 0.50*zipTuck + pendKick + sway*0.6) - tbX; tLHZ = 0.09; tLKX = 0.58 + 0.85*zipTuck + Math.max(0,-pendKick)*0.6; tLFX = 0.35; tLFY = 0;
   tRHX = ( 0.08 + 0.16*zipTuck - pendKick*0.5 - sway*0.6) - tbX; tRHZ = -0.07; tRKX = 0.42 + 0.72*zipTuck + Math.max(0,pendKick)*0.5; tRFX = 0.42; tRFY = 0;
   thX = -0.10 - tbX*0.45; thY = -0.58; tEarP = isZip ? -0.26 : 0.04;

 } else if(onRail){
   poseRate = 22;
   if(nav.grinding){
     // Iconic Sly 2/3 Boot-Slide (Rail Grind) Surfboard Crouch Pose with speed tuck & dynamic edge-balance!
     const gsW = Math.min(1, sp / 22.0);
     const rock = Math.sin(t*7.8)*(0.055 + 0.03*gsW);
     tbY = 0.728 - gsW*0.055 + Math.sin(t*15)*0.008;
     tbX = 0.34 + gsW*0.16;
     tbYRot = -0.58 - gsW*0.08;
     tbZ = rock + Math.min(0.20, sp*0.011);
     tuPitch = 0.07 + gsW*0.12; tuRoll = -rock*0.78;
     tLHX = (-1.14 - gsW*0.16) - tbX; tLHZ = 0.16; tLKX = 1.60 + gsW*0.24; tLFX = -(tbX + tLHX + tLKX); tLFY = 0.48;
     tRHX = (-0.76 - gsW*0.14) - tbX; tRHZ = -0.18; tRKX = 1.54 + gsW*0.24; tRFX = -(tbX + tRHX + tRKX); tRFY = 0.62;
     tLSX = -0.34 - gsW*0.18 - tbX; tLSZ = 1.24 - rock*1.6; tLEX = -0.32 - gsW*0.18;
     tRSX = -0.24 - gsW*0.18 - tbX; tRSZ = -1.08 + rock*1.6; tREX = -0.44 - gsW*0.14;
     thX = -tbX*0.82 + 0.04; thY = 0.54; tEarP = -0.22 - gsW*0.10;
   } else {
     // Video-Matched Sly 2 Tightrope Walking (00:08.5-00:10.0): narrow inline feet, lowered COG, wide dynamic seesaw arms!
     poseRate = 17;
     const wIdle = 1 - gait;
     const wPulse = Math.sin(t*2.8)*0.022*wIdle;
     const balSlow = Math.sin(t*2.35 + ph*0.35)*(0.24 + 0.14*wIdle);
     const balQuick = Math.sin(t*5.4 + 0.9)*(0.06 + 0.05*wIdle);
     const bal = balSlow + balQuick;
     const ampW = (0.62 + 0.88*k)*gait;
     tbX = (0.44 + wPulse*0.9)*wIdle + (0.42 + 0.16*k)*gait;
     tbY = (0.785 + wPulse)*wIdle + (0.885 + Math.abs(Math.sin(ph))*0.055*k)*gait;
     tbZ = (bal*0.26)*wIdle + (Math.sin(ph)*0.085*gait + bal*0.20);
     tbYRot = Math.sin(t*1.6)*0.09*wIdle + Math.sin(ph)*0.24*gait;
     tuPitch = (0.10 + Math.sin(t*2.8 - 0.4)*0.03)*wIdle + (0.12 + 0.06*k)*gait;
     tcPitch = (0.08 + Math.sin(t*2.8 - 0.8)*0.025)*wIdle + (0.08 + 0.04*k)*gait;
     tuYaw   = -tbYRot*0.42;
     tcYaw   = -tbYRot*0.34;
     tuRoll  = -bal*0.58 + Math.sin(ph)*0.07*gait;
     tcRoll  = -bal*0.46 - Math.sin(ph)*0.04*gait;
     const qL = ph, qR = ph + Math.PI;
     const backL = Math.max(0, -Math.sin(qL))*gait, backR = Math.max(0, -Math.sin(qR))*gait;
     const liftL = Math.max(0, Math.sin(qL))*gait, liftR = Math.max(0, Math.sin(qR))*gait;
     const rLH = -Math.sin(qL)*ampW - 0.40*k - 0.24*(1-k) - tbX + 0.34*backL - 0.28*liftL;
     const rLK = Math.max(0, Math.cos(qL-0.25))*(0.52 + 1.05*k)*gait + (0.78 - 0.18*k) - 0.56*backL;
     const rRH = -Math.sin(qR)*ampW - 0.40*k - 0.24*(1-k) - tbX + 0.34*backR - 0.28*liftR;
     const rRK = Math.max(0, Math.cos(qR-0.25))*(0.52 + 1.05*k)*gait + (0.78 - 0.18*k) - 0.56*backR;
     // Narrow inline foot placement: hips adduct inward so boots step directly along the thin cable!
     const wLH = (-0.86 + wPulse*2.0) - tbX, wLK = 1.42 - wPulse*4.0;
     const wRH = (-0.54 + wPulse*2.0) - tbX, wRK = 1.40 - wPulse*4.0;
     tLHX = wLH*wIdle + rLH*gait; tLHZ = -0.15*wIdle - 0.13*gait;
     tLKX = wLK*wIdle + rLK*gait;
     tLFX = -(tbX + tLHX + tLKX)*(wIdle + 0.80*gait) + 0.34*backL + 0.20*liftL; tLFY = 0;
     tRHX = wRH*wIdle + rRH*gait; tRHZ =  0.15*wIdle + 0.13*gait;
     tRKX = wRK*wIdle + rRK*gait;
     tRFX = -(tbX + tRHX + tRKX)*(wIdle + 0.80*gait) + 0.34*backR + 0.20*liftR; tRFY = 0;
     // Wide outward-extended arms dynamically tilting side-to-side (seesaw balance matched to video 00:09.0-00:10.0!)
     const wSwL = Math.sin(qL)*(0.28 + 0.32*k)*gait;
     const wSwR = Math.sin(qR)*(0.24 + 0.28*k)*gait;
     tLSX = (-0.24 - (tbX+tuPitch)*0.55)*wIdle + (-0.12 + wSwL - tbX*0.45)*gait;
     tLSZ = Math.max(0.55, Math.min(1.52, (1.16 + bal*1.25)*wIdle + (1.08 - 0.14*k + bal*1.10)*gait));
     tLEX = (-0.42 + Math.sin(t*2.8 - 0.7)*0.08)*wIdle + (-0.38 - Math.max(0,-wSwL)*0.28)*gait;
     tRSX = (-0.16 - (tbX+tuPitch)*0.50)*wIdle + (-0.06 + wSwR - tbX*0.42)*gait;
     tRSZ = Math.min(-0.55, Math.max(-1.52, (-1.16 + bal*1.25)*wIdle + (-1.08 + 0.12*k + bal*1.10)*gait));
     tREX = (-0.38 + Math.sin(t*2.8 - 1.0)*0.08)*wIdle + (-0.36 - Math.max(0,-wSwR)*0.24)*gait;
     thX = -(tbX + tuPitch + tcPitch)*0.88 + 0.08; thY = -tbYRot*0.45 + bal*0.25; thZ = -(tuRoll + tcRoll)*0.45; tEarP = -0.12*k + Math.sin(t*2.8)*0.05;
   }

 } else {
   // ==================== CORE LOCOMOTION (Exact Sly Cooper 2 Video-Matched Grounded Crouch, Scissor Walk/Run & Tip-Toe Sneak!) ====================
   const safeT = Number.isFinite(turn) ? turn : 0;
   poseRate = 17.5;

   // --- 1. Pelvis, Waist Spine & Upper Chest ---
   const crouchPulse = Math.sin(t*2.5)*0.013*idleW;
   const weightShift = Math.sin(t*1.28)*0.042*idleW;
   const idleLean = 0.42 + 0.04*alertShift - crouchPulse*0.9;
   const moveLean = 0.44*(1-n) + (0.65 - Math.pow(Math.cos(ph), 2)*0.04)*n;
   const gndLean  = idleLean*idleW + moveLean*(1-idleW) + landDip*0.95 + brakeLean*0.42;
   const airLean  = (0.26*ascentW + 0.16*apexW - 0.10*(1-ascentW))*(1-flipEnv) + 0.44*flipEnv;
   tbX = gndLean*(1-aw) + airLean*aw;

   const splitBounce = Math.pow(Math.cos(ph), 2);
   const walkRunY    = (0.650*(1-n) + 0.520*n) + splitBounce*(0.045*(1-n) + 0.135*n)*gait;
   const idleY       = 0.652 - 0.018*alertShift + crouchPulse;
   const gndY        = idleY*idleW + walkRunY*(1-idleW) - landDip*0.46 - (P.grounded?P.sq*.16:0);
   tbY = gndY*(1-aw) + (0.95 + 0.04*apexW)*aw;

   const runTwist = Math.cos(ph)*(0.18*(1-n) + 0.11*n)*gait*(1-aw);
   tbYRot = runTwist + weightShift*1.15;
   const bankTurn = -Math.max(-0.34, Math.min(0.34, safeT*0.020))*k*(1-aw*0.35);
   tbZ = bankTurn + weightShift*0.65 + Math.sin(ph)*(0.022*(1-n) + 0.012*n)*gait*(1-aw);

   // Articulated 2-Stage Spine (`upperTorso` waist + `chest` upper ribcage): rock-steady pelvis/tail with crisp shoulder counter-twist!
   tuPitch = ((0.18 + 0.035*Math.sin(t*2.5 - 0.55))*idleW + (0.17*(1-n) + 0.18*n)*(1-idleW) + P.landLag*0.20)*(1-aw) + (-0.08*ascentW + 0.14*apexW + 0.10*(1-ascentW))*(1-flipEnv)*aw + 0.24*flipEnv*aw;
   tcPitch = ((0.14 + 0.028*Math.sin(t*2.5 - 0.95))*idleW + (0.13*(1-n) + 0.14*n)*(1-idleW) + P.landLag*0.14)*(1-aw) + (-0.06*ascentW + 0.12*apexW + 0.06*(1-ascentW))*(1-flipEnv)*aw + 0.20*flipEnv*aw;
   tuYaw   = -runTwist*0.44*(1-n) - Math.cos(ph)*0.14*n*k*gait*(1-aw) + Math.sin(t*0.78)*0.07*idleW - weightShift*0.40;
   tcYaw   = -runTwist*0.38*(1-n) - Math.cos(ph)*0.22*n*k*gait*(1-aw) + Math.sin(t*0.78 - 0.4)*0.05*idleW - weightShift*0.30;
   tuRoll  = bankTurn*0.35 - weightShift*0.58 - Math.sin(ph)*(0.026*(1-n) + 0.012*n)*k*gait*(1-aw);
   tcRoll  = bankTurn*0.28 - weightShift*0.40 + Math.sin(ph)*(0.018*(1-n) + 0.008*n)*k*gait*(1-aw);

   // --- 2. Ground-Exact 2-Bone Analytical Leg Gait Solver (Zero Sink, Real Front-to-Back Stride!) ---
   let _gH = 0, _gK = 0, _gF = 0;
   function solveGaitLeg(pelvisY, pelvisX, splayZ, footZ, ankY, footPitchTgt){
     const L1 = 0.44, L2 = 0.45;
     const cS = Math.max(0.5, Math.cos(splayZ));
     const tdy = (ankY - (pelvisY - 0.035)) / cS;
     let d = Math.hypot(footZ, tdy);
     const maxR = L1 + L2 - 0.010;
     if(d > maxR) d = maxR;
     if(d < 0.16) d = 0.16;
     const cosInt = Math.max(-1, Math.min(1, (L1*L1 + L2*L2 - d*d) / (2*L1*L2)));
     const kneeX = Math.PI - Math.acos(cosInt);
     const thTot = Math.atan2(-footZ, -tdy);
     const cosA = Math.max(-1, Math.min(1, (L1*L1 + d*d - L2*L2) / (2*L1*d)));
     const a = thTot - Math.acos(cosA);
     _gH = a - pelvisX;
     _gK = kneeX;
     _gF = footPitchTgt - (a + kneeX);
   }

   const SOLE_H = 0.076;
   const standLunge = (gndAtk && idleW>0.55) ? Math.sin(Math.min(1,at/0.75)*Math.PI)*0.22 : 0;
   const snMove = sneakW > 0.01 ? smoothstep(0.08, 0.55, sp) : 0;
   // Project velocity into Sly's camera-locked body frame so Sneak strafe left/right & backpedal animate cleanly!
   let snDirFwd = 1, snDirLeft = 0;
   if(sneakW > 0.01 && sp > 0.18){
     const fSin = Math.sin(P.face), fCos = Math.cos(P.face);
     snDirFwd  = (P.vel.x*fSin + P.vel.z*fCos) / sp;
     snDirLeft = (P.vel.x*fCos - P.vel.z*fSin) / sp;
   }
   if(sneakW > 0.01){
     const snPelvisX = 0.45 - Math.max(0, -snDirFwd)*0.05*snMove;
     const snSpineX  = 0.24;
     const snChestX  = 0.20;
     const snYawC    = Math.cos(ph) * snMove * snDirFwd;
     const snSwayL   = Math.sin(ph) * snMove;
     const snSplit   = splitBounce * snMove;
     const snLiftAvg = (Math.max(0, Math.sin(ph)) + Math.max(0, -Math.sin(ph))) * 0.5 * snMove;
     const snY = (0.648 + Math.sin(t*2.4)*0.010)*(1-snMove) + (0.668 - snSplit*0.022 + snLiftAvg*0.012)*snMove;
     tbY     = tbY*(1-sneakW)     + snY*sneakW;
     tbX     = tbX*(1-sneakW)     + snPelvisX*sneakW;
     tbZ     = tbZ*(1-sneakW)     + (snSwayL*0.064 - snDirLeft*0.08*snMove)*sneakW;
     tbYRot  = tbYRot*(1-sneakW)  + (snYawC*0.24 + snDirLeft*0.18*snMove)*sneakW;
     tuPitch = tuPitch*(1-sneakW) + snSpineX*sneakW;
     tcPitch = tcPitch*(1-sneakW) + snChestX*sneakW;
     tuYaw   = tuYaw*(1-sneakW)   + (-snYawC*0.16 - snDirLeft*0.10*snMove)*sneakW;
     tcYaw   = tcYaw*(1-sneakW)   + (-snYawC*0.14 - snDirLeft*0.08*snMove)*sneakW;
     tuRoll  = tuRoll*(1-sneakW)  + (-snSwayL*0.07)*sneakW;
     tcRoll  = tcRoll*(1-sneakW)  + (-snSwayL*0.05)*sneakW;
   }

   for(let li=0; li<2; li++){
     const s = li===0 ? 1 : -1;
     const q = ph + (s>0 ? 0 : Math.PI);
     const swing = Math.max(0, Math.sin(q)) * gait;
     const cosQ = Math.cos(q);
     const back = Math.max(0, cosQ) * (1 - swing) * gait;
     const front = Math.max(0, -cosQ) * (1 - swing) * gait;

     // Stance occurs strictly under/behind hip; front reach past snout & back transition stay cleanly off the ground!
     const idleZ = (s>0 ? (0.23 + standLunge) : (-0.18 - standLunge*0.65));
     const fzF   = 0.44*(1-n) + 0.82*n;
     const fzB   = 0.38*(1-n) + 0.88*n;
     const strideWave = cosQ*(1-n) + (Math.sign(cosQ)*Math.pow(Math.abs(cosQ), 0.74))*n;
     const wrZ   = 0.5*(fzF - fzB) - strideWave*0.5*(fzF + fzB);
     const wrTilt = (0.36*(1-n) + 1.15*n)*back + (0.60*(1-n) + 0.66*n)*swing - (0.14*(1-n) + 0.20*n)*front;
     const wrToeOff  = Math.max(0, SOLE_H*(Math.cos(wrTilt)-1) + 0.255*Math.sin(Math.max(0, wrTilt)));
     const wrHeelOff = Math.max(0, -0.070*Math.sin(Math.min(0, wrTilt)));
     const stanceW   = Math.max(0, Math.min(1, (-Math.sin(q) - 0.35)/0.55));
     const frontAir  = Math.max(0, Math.sin(q - 0.78)) * gait;
     const sprintLift = n * ((1 - stanceW)*0.105 + 0.085*Math.pow(frontAir, 0.90) + 0.210*Math.pow(back, 1.0));
     const wrAnkY = SOLE_H + (wrToeOff + wrHeelOff)*(1 - swing) + swing*(0.17*(1-n) + 0.085*n) + sprintLift;

     const tgtZ    = wrZ*(1-idleW) + idleZ*idleW;
     const tgtAnkY = wrAnkY*(1-idleW) + SOLE_H*idleW;
     const tgtTilt = wrTilt*(1-idleW);
     const splayZ  = s*(0.30*idleW + (0.21*(1-n) + 0.12*n)*(1-idleW));

     solveGaitLeg(gndY, gndLean, splayZ, tgtZ, tgtAnkY, tgtTilt);
     let gH = _gH, gK = _gK, gF = _gF, gHZ = splayZ, gFY = s*(0.24*idleW + (0.14*(1-n) + 0.08*n)*(1-idleW));

     if(sneakW > 0.01){
       const snRaw = Math.max(0, Math.sin(q));
       const snLift = snRaw > 0 ? Math.min(1, Math.pow(snRaw, 0.55)*1.04)*snMove : 0;
       const snBack = Math.max(0, cosQ * snDirFwd) * (1 - snLift) * snMove;
       const snZ = (0.04 - cosQ*0.34*snDirFwd)*snMove + (s>0 ? 0.22 : -0.17)*(1-snMove);
       const snTilt = (0.22*(1 - snLift) + 0.62*snLift + 0.14*snBack)*snMove;
       const snToeOff = Math.max(0, SOLE_H*(Math.cos(snTilt)-1) + 0.250*Math.sin(snTilt));
       const snAnkY = SOLE_H + snToeOff*(1 - snLift*0.3) + snLift*0.175;
       const snSideStep = (-cosQ * 0.22 * snDirLeft) * snMove;
       const snSplay = Math.max(-0.56, Math.min(0.56, s*(0.29*(1-snMove) + 0.26*snMove) + snSideStep));
       solveGaitLeg(tbY, tbX, snSplay, snZ, snAnkY, snTilt);
       gH  = gH*(1-sneakW)  + _gH*sneakW;
       gHZ = gHZ*(1-sneakW) + snSplay*sneakW;
       gK  = gK*(1-sneakW)  + _gK*sneakW;
       gF  = gF*(1-sneakW)  + _gF*sneakW;
       gFY = gFY*(1-sneakW) + (s*(0.22*(1-snMove) + 0.18*snMove) - snDirLeft*0.16*snMove)*sneakW;
     }

     // Airborne Jump & Double Jump ("Arms-Up Y" takeoff -> somersault -> open landing prep)
     const leapH = s>0 ? (-1.52*ascentW - 1.10*apexW - 0.52*(1-ascentW)) : (0.58*ascentW - 0.92*apexW - 0.24*(1-ascentW));
     const leapK = s>0 ? ( 1.98*ascentW + 1.65*apexW + 0.86*(1-ascentW)) : (0.42*ascentW + 1.48*apexW + 0.62*(1-ascentW));
     const leapF = (s>0 ? 0.36 : 0.54)*ascentW + 0.24*apexW - 0.12*(1-ascentW);
     const aH = leapH*(1-flipEnv) + (-1.78)*flipEnv;
     const aK = leapK*(1-flipEnv) + ( 2.52)*flipEnv;
     const aF = leapF*(1-flipEnv) + ( 0.52)*flipEnv;

     const fH  = gH*(1-aw)  + aH*aw;
     const fHZ = gHZ*(1-aw) + s*0.07*aw*(1-flipEnv);
     const fK  = gK*(1-aw)  + aK*aw;
     const fF  = gF*(1-aw)  + aF*aw;
     const fFY = gFY*(1-aw);
     if(s>0){ tLHX=fH; tLHZ=fHZ; tLKX=fK; tLFX=fF; tLFY=fFY; }
     else   { tRHX=fH; tRHZ=fHZ; tRKX=fK; tRFX=fF; tRFY=fFY; }
   }

   // --- 3. Arms (~90 deg bent athletic elbows; forward fist reaches collar/snout, back arm drives well behind hip/waistband!) ---
   const swL = -Math.cos(ph)*(0.58 + 1.00*k)*gait;
   const swR =  Math.cos(ph)*(0.48 + 1.04*k)*gait;
   const uL  = -Math.cos(ph)*gait*(0.35 + 0.65*k);
   const uR  =  Math.cos(ph)*gait*(0.35 + 0.65*k);
   const landFlare = P.landLag*0.38*(1-aw);

   const lIdleSX = (-0.28 - 0.08*alertShift + Math.sin(t*2.5 - 0.65)*0.065) - (tbX + tuPitch*0.5);
   const lIdleSZ =  0.46 + 0.05*alertShift - weightShift*0.70 + landFlare;
   const lIdleEX = -0.88 + Math.sin(t*2.5 - 1.0)*0.05;
   const lRunSX  = (-0.22 + swL - (tbX + tuPitch*0.4)*0.35)*(1-n) + (-0.84 + uL*1.54 + uL*uL*0.58)*n;
   const lGndSX  = lRunSX*(1-idleW) + lIdleSX*idleW;
   const lGndSZ  = lIdleSZ*idleW + (0.56*(1-n) + (0.16 + (1 - Math.abs(uL))*0.14)*n + landFlare)*(1-idleW);
   const lGndEX  = lIdleEX*idleW + ((-0.84 - Math.max(0,-swL)*0.42)*(1-n) + (-1.52 + (uL > 0 ? uL*0.18 : -uL*0.04))*n)*(1-idleW);
   const lAirSX  = (-2.24*ascentW - 1.42*(1-ascentW))*(1-flipEnv) + (-1.30)*flipEnv;
   const lAirSZ  = ( 0.68*ascentW + 0.84*(1-ascentW))*(1-flipEnv) + 0.16*flipEnv;
   const lAirEX  = (-0.34*ascentW - 0.48*(1-ascentW))*(1-flipEnv) + (-1.60)*flipEnv;
   tLSX = lGndSX*(1-aw) + lAirSX*aw;
   tLSZ = lGndSZ*(1-aw) + lAirSZ*aw;
   tLEX = lGndEX*(1-aw) + lAirEX*aw;
   tLSY = (0.05*uL*n)*(1-aw)*(1-idleW);

   const rIdleSX = (-0.18 - 0.06*alertShift + Math.sin(t*2.5 - 0.90)*0.055) - (tbX + tuPitch*0.5);
   const rIdleSZ = -0.52 - 0.05*alertShift - weightShift*0.60 - landFlare;
   const rIdleEX = -1.08 + Math.sin(t*2.5 - 1.2)*0.05;
   const rRunSX  = (-0.08 + swR*0.68 - (tbX + tuPitch*0.4)*0.42)*(1-n) + (-0.84 + uR*1.50 + uR*uR*0.58)*n;
   const rGndSX  = rRunSX*(1-idleW) + rIdleSX*idleW;
   const rGndSZ  = rIdleSZ*idleW + (-0.64*(1-n) + (-0.24 - (1 - Math.abs(uR))*0.12)*n - landFlare)*(1-idleW);
   const rGndEX  = rIdleEX*idleW + ((-0.76 - Math.max(0,-swR)*0.26)*(1-n) + (-1.52 + (uR > 0 ? uR*0.16 : -uR*0.04))*n)*(1-idleW);
   const rAirSX  = (-1.92*ascentW - 1.22*(1-ascentW))*(1-flipEnv) + (-1.18)*flipEnv;
   const rAirSZ  = (-0.70*ascentW - 0.80*(1-ascentW))*(1-flipEnv) + (-0.16)*flipEnv;
   const rAirEX  = (-0.42*ascentW - 0.56*(1-ascentW))*(1-flipEnv) + (-1.50)*flipEnv;
   tRSX = rGndSX*(1-aw) + rAirSX*aw;
   tRSZ = rGndSZ*(1-aw) + rAirSZ*aw;
   tREX = rGndEX*(1-aw) + rAirEX*aw;
   tRSY = (-0.05*uR*n)*(1-aw)*(1-idleW);

   // --- 4. Head & Secondary Ear Bounce ---
   const alertScan = alertShift > 0 ? Math.sin(P.idleActT*3.6)*0.40*alertShift : 0;
   const idleLookY = Math.sin(t*0.62)*0.16*idleW + alertScan;
   thX = -(tbX + tuPitch + tcPitch)*(0.90*(1-n) + 0.94*n) + 0.06*(1-n) + 0.08*n + (idleW ? Math.sin(t*1.25)*0.020 : 0);
   thY = idleLookY - runTwist*0.18;
   thZ = -bankTurn*0.35;
   tEarP = (-P.vel.y*0.024)*aw + (Math.sin(ph*2)*0.12*n)*(1-aw) + 0.14*alertShift - 0.18*P.landLag;

   // --- 5. Stealth Sneak Arms & Peering Head Overlay ---
   if(sneakW > 0.01){
     const snArmBob = Math.cos(ph)*0.26*snMove*snDirFwd;
     const snL_alt  = Math.max(0, Math.sin(ph + Math.PI))*snMove;
     const snR_alt  = Math.max(0, Math.sin(ph))*snMove;
     tLSX = tLSX*(1-sneakW) + (-0.42 - (tbX+tuPitch)*0.55 - snArmBob)*sneakW;
     tLSZ = tLSZ*(1-sneakW) + (0.48 + 0.08*snL_alt)*sneakW;
     tLEX = tLEX*(1-sneakW) + (-1.38 - 0.16*snL_alt)*sneakW;

     tRSX = tRSX*(1-sneakW) + (-0.22 - (tbX+tuPitch)*0.50 + snArmBob*0.75)*sneakW;
     tRSZ = tRSZ*(1-sneakW) + (-0.54 - 0.06*snR_alt)*sneakW;
     tREX = tREX*(1-sneakW) + (-1.18 - 0.12*snR_alt)*sneakW;

     thX  = thX*(1-sneakW)  + (-(tbX + tuPitch + tcPitch)*0.94 + 0.08)*sneakW;
     thY  = thY*(1-sneakW)  + (Math.sin(t*1.35)*0.12 - Math.cos(ph)*0.14*snMove*snDirFwd - snDirLeft*0.16*snMove)*sneakW;
     thZ  = thZ*(1-sneakW)  + (-Math.sin(ph)*0.08*snMove)*sneakW;
     tEarP = tEarP*(1-sneakW) + (0.16 + Math.sin(ph*2)*0.05*snMove)*sneakW;
   }
 }

 // --- SPRINT-TO-STOP SKID & 180° PIVOT TURN OVERLAY ---
 if(P.grounded && nav.mode==='none' && P.rollT<=0 && (P.skidT>0 || P.pivotT>0)){
   const skW = Math.min(1, Math.max(P.skidT/0.24, P.pivotT/0.22));
   const isPiv = P.pivotT > 0;
   tbY = tbY*(1-skW) + 0.60*skW;
   tbX = tbX*(1-skW) + (isPiv ? 0.30 : 0.22)*skW;
   tuPitch -= (isPiv ? 0.10 : 0.20)*skW;
   tuYaw += (isPiv ? P.pivotDir*0.55 : -0.34)*skW;
   tbZ += (isPiv ? -P.pivotDir*0.24 : 0.07)*skW;
   tLHX = tLHX*(1-skW) + (-1.693)*skW; tLKX = tLKX*(1-skW) + 1.603*skW; tLFX = tLFX*(1-skW) + (-0.309)*skW;
   tRHX = tRHX*(1-skW) + (-0.736)*skW; tRKX = tRKX*(1-skW) + 1.849*skW; tRFX = tRFX*(1-skW) + (-1.332)*skW;
   tLSX = tLSX*(1-skW) + (-0.42 - tbX)*skW; tLSZ = tLSZ*(1-skW) + 0.96*skW; tLEX = tLEX*(1-skW) - 0.52*skW;
   tRSX = tRSX*(1-skW) + ( 0.18 - tbX)*skW; tRSZ = tRSZ*(1-skW) - 0.88*skW;
 }
 // --- DEDICATED BALL-ROLL, DODGE-ROLL, WALL-KICK & GADGET TOSS / PICKPOCKET OVERLAYS ---
 if(P.ballRoll){
   poseRate = 36;
   tbY = 0.50;
   tbX = 0.55;
   tuPitch = 0.42;
   tLHX = -1.78; tLHZ = 0.16; tLKX = 2.48; tLFX = 0.52; tLFY = 0;
   tRHX = -1.72; tRHZ = -0.16; tRKX = 2.44; tRFX = 0.52; tRFY = 0;
   tLSX = -1.25; tLSZ = 0.18; tLEX = -1.55;
   tRSX = -1.25; tRSZ = -0.18; tREX = -1.55;
   thX = 0.34; thY = 0; tEarP = -0.35;
 } else if(P.rollT > 0){
   poseRate = 34;
   const uR = 1 - P.rollT/P.rollDur;
   const tuck = Math.sin(uR * Math.PI);
   tbY = 0.56 - 0.08*tuck;
   tbX = 0.65;
   tuPitch = 0.35*tuck;
   tLHX = -1.65; tLKX = 2.38; tLFX = 0.45;
   tRHX = -1.55; tRKX = 2.32; tRFX = 0.45;
   tLSX = -1.15; tLSZ = 0.25; tLEX = -1.45;
   tRSX = -1.05; tRSZ = -0.25; tREX = -1.35;
   thX = 0.25*tuck;
 } else if(P.wallKickAnim > 0){
   const wW = Math.sin((P.wallKickAnim/0.22)*Math.PI);
   tuPitch -= 0.24*wW;
   tLSX -= 0.45*wW; tLSZ += 0.35*wW;
   tRSX -= 0.35*wW; tRSZ -= 0.35*wW;
 }
 if(P.gadgetT > 0 && env <= 0){
   poseRate = 34;
   const gu = 1 - P.gadgetT/Math.max(1e-4, P.gadgetDur);
   const gW = Math.sin(gu * Math.PI);
   if(P.gadgetAnim === 'smoke'){
     // Quick crouched ground-slam smoke toss with left hand!
     tbY -= 0.14*gW; tuPitch += 0.32*gW; tuYaw += 0.38*gW;
     tLSX = tLSX*(1-gW) + (0.28 - tbX)*gW; tLSZ = tLSZ*(1-gW) + 0.35*gW; tLEX = tLEX*(1-gW) - 0.35*gW;
   } else if(P.gadgetAnim === 'lure'){
     // Snappy forward wrist-flick coin toss with left hand!
     tuYaw += (0.42 - 0.84*gu)*gW;
     tLSX = tLSX*(1-gW) + (-1.65 + 0.75*gu - tbX*0.5)*gW; tLSZ = tLSZ*(1-gW) + 0.28*gW; tLEX = tLEX*(1-gW) - 0.28*gW;
   } else if(P.gadgetAnim === 'pick'){
     // Signature Sly Cooper golden cane forward snag & quick yank!
     const yank = smoothstep(0.45, 0.92, gu);
     tuPitch += (0.26 - 0.32*yank)*gW; tuYaw += (-0.42 + 0.68*yank)*gW;
     tRSX = tRSX*(1-gW) + (-1.92 + 0.95*yank - tbX)*gW; tRSZ = tRSZ*(1-gW) - 0.18*gW; tREX = tREX*(1-gW) + (-0.22 - 0.65*yank)*gW;
   }
 }

 // --- EXPRESSIVE SLY 3 COMBAT OVERLAY (3-Hit Ground Combo, Rising Up-Hit & Sweeping Air Slash!) ---
 if(env>0){
   poseRate = 38;
   if(isSpin){
     // Iconic Sly 360° Cane Cyclone: crouched dynamic spin, cane arm outstretched horizontally!
     tbY     -= 0.08*env;
     tuPitch += 0.22*env;
     tuRoll  += 0.14*env;
     tRSX = tRSX*(1-env) + (-1.56 - tbX)*env;
     tRSZ = tRSZ*(1-env) - 0.36*env;
     tREX = tREX*(1-env) - 0.08*env;
     tLSX = tLSX*(1-env) + (-0.28 - tbX*0.4)*env;
     tLSZ = tLSZ*(1-env) + 1.05*env;
     tLEX = tLEX*(1-env) - 0.35*env;
   } else if(upAtk){
     const upArch = (0.18 - 0.42*swingNorm)*env;
     tuPitch += upArch;
     tuYaw   += (-0.34 + 0.82*swingNorm)*env;
     tuRoll  += ( 0.14 - 0.24*swingNorm)*env;
     thX     -= upArch*0.50;
     const upSh = 0.52 - 3.18*swingNorm;
     const upEl = -0.92 + 0.78*swingNorm;
     const upZ  = -0.38 + 0.32*swingNorm;
     tRSX = tRSX*(1-env) + (upSh - tbX)*env;
     tRSZ = tRSZ*(1-env) + upZ*env;
     tREX = tREX*(1-env) + upEl*env;
     tLSX = tLSX*(1-env) + (-0.12 + 0.74*swingNorm - tbX*0.4)*env;
     tLSZ = tLSZ*(1-env) + 0.54*env;
     tLEX = tLEX*(1-env) - 0.60*env;
   } else if(airAtk && !isFinisher){
     const airYaw = (isBackhand ? (1.05 - 2.25*swingNorm) : (-1.05 + 2.25*swingNorm))*env;
     const airDip = (-0.22 + 0.62*swingNorm)*env;
     tuYaw   += airYaw;
     tuPitch += airDip;
     tuRoll  += (isBackhand ? -0.18 : 0.18)*whipEnv;
     thX     -= airDip*0.45;
     const aSh = -2.25 + 2.35*swingNorm;
     const aZ  = isBackhand ? (0.42 - 0.86*swingNorm) : (-0.46 + 0.82*swingNorm);
     tRSX = tRSX*(1-env) + (aSh - tbX)*env;
     tRSZ = tRSZ*(1-env) + aZ*env;
     tREX = tREX*(1-env) - (0.18 + 0.14*(1-whipEnv))*env;
     tLSX = tLSX*(1-env) + (0.24 - 0.42*swingNorm)*env;
     tLSZ = tLSZ*(1-env) + 0.62*env;
   } else if(isFinisher){
     // Weighty Sly 2 Overhead Slam (00:31.8-00:32.2): deep arched anticipation -> explosive chest crunch downward!
     const finArch = (-0.34 + 0.82*swingNorm)*env;
     tuPitch += finArch*0.56;
     tcPitch += finArch*0.54;
     tuYaw   += (-0.30 + 0.62*swingNorm)*env;
     tcYaw   += (-0.28 + 0.58*swingNorm)*env;
     tuRoll  += (-0.10 + 0.20*swingNorm)*env;
     tcRoll  += (-0.08 + 0.16*swingNorm)*env;
     thX     -= finArch*0.52;
     const finSh = -3.12 + 3.74*swingNorm;
     const finEl = -0.36 + 0.28*swingNorm;
     tRSX = tRSX*(1-env) + (finSh - tbX)*env;
     tRSZ = tRSZ*(1-env) + (-0.14 + 0.22*swingNorm)*env;
     tREX = tREX*(1-env) + finEl*env;
     tLSX = tLSX*(1-env) + (0.34 - 0.58*swingNorm - tbX*0.3)*env;
     tLSZ = tLSZ*(1-env) + 0.64*env;
     tLEX = tLEX*(1-env) - 0.72*env;
   } else {
     // Snappy Sly 2 Forehand / Backhand Horizontal Whip (00:30.8-00:31.8): full 2-stage spine+chest coil & whip!
     const atkYaw = (isBackhand ? (1.36 - 2.74*swingNorm) : (-1.36 + 2.74*swingNorm))*env;
     tuYaw   = tuYaw*(1-env) + atkYaw*0.52;
     tcYaw   = tcYaw*(1-env) + atkYaw*0.54;
     tuPitch += (0.08*whipEnv)*env;
     tcPitch += (0.10*whipEnv)*env;
     const aRoll = (isBackhand ? (-0.18 + 0.34*swingNorm) : (0.18 - 0.34*swingNorm))*env;
     tuRoll  += aRoll*0.55;
     tcRoll  += aRoll*0.55;
     const sweepArmZ = isBackhand ? (0.46 - 0.88*swingNorm) : (-0.50 + 0.84*swingNorm);
     const extSh = -1.46 + 0.06*idleW;
     tRSX = tRSX*(1-env) + (extSh - tbX)*env;
     tRSZ = tRSZ*(1-env) + sweepArmZ*env;
     tREX = tREX*(1-env) - (0.12 + 0.16*(1-whipEnv))*env;
     const cX = isBackhand ? (-0.32 + 0.72*swingNorm) : (0.46 - 0.28*swingNorm);
     tLSX = tLSX*(1-env) + (cX - tbX*0.45)*env;
     tLSZ = tLSZ*(1-env) + 0.58*env;
     tLEX = tLEX*(1-env) - 0.72*env;
   }
 }

 // --- APPLY EXPONENTIALLY DAMPED JOINT SOLVER (Pelvis leads, Upper Spine & Head follow organically!) ---
 const jr   = 1 - Math.exp(-poseRate*dt);
 const spR  = 1 - Math.exp(-(env>0 ? 36 : 15.5)*dt);
 const chR  = 1 - Math.exp(-(env>0 ? 38 : 14.5)*dt);
 J.bY   += (tbY   - J.bY)*jr;    J.bX   += (tbX   - J.bX)*jr;
 J.bYRot+= (tbYRot- J.bYRot)*jr; J.bZ   += (tbZ   - J.bZ)*jr;
 J.uPitch+=(tuPitch-J.uPitch)*spR; J.uYaw+=(tuYaw-J.uYaw)*spR; J.uRoll+=(tuRoll-J.uRoll)*spR;
 J.cPitch+=(tcPitch-J.cPitch)*chR; J.cYaw+=(tcYaw-J.cYaw)*chR; J.cRoll+=(tcRoll-J.cRoll)*chR;
 J.hX   += (thX   - J.hX)*jr;    J.hY   += (thY   - J.hY)*jr;    J.hZ   += (thZ   - J.hZ)*jr;
 J.lHX  += (tLHX  - J.lHX)*jr;   J.lHZ  += (tLHZ  - J.lHZ)*jr;   J.lKX  += (tLKX  - J.lKX)*jr;   J.lFX += (tLFX - J.lFX)*jr; J.lFY += (tLFY - J.lFY)*jr;
 J.rHX  += (tRHX  - J.rHX)*jr;   J.rHZ  += (tRHZ  - J.rHZ)*jr;   J.rKX  += (tRKX  - J.rKX)*jr;   J.rFX += (tRFX - J.rFX)*jr; J.rFY += (tRFY - J.rFY)*jr;
 J.lSX  += (tLSX  - J.lSX)*jr;   J.lSY  += (tLSY  - J.lSY)*jr;   J.lSZ  += (tLSZ  - J.lSZ)*jr;   J.lEX += (tLEX - J.lEX)*jr;
 J.rSX  += (tRSX  - J.rSX)*jr;   J.rSY  += (tRSY  - J.rSY)*jr;   J.rSZ  += (tRSZ  - J.rSZ)*jr;   J.rEX += (tREX - J.rEX)*jr;
 J.earP += (tEarP - J.earP)*(1 - Math.exp(-13*dt));
 J.capX += ((-0.03 + 0.14*capAdjustW - Math.min(0.08, sp*0.006)) - J.capX)*(1 - Math.exp(-14*dt));
 J.capZ += ((-0.02 - 0.04*capAdjustW) - J.capZ)*(1 - Math.exp(-14*dt));

 // Write solved transforms to 3D rig (`body` = pelvis/legs/tail, `upperTorso` = waist spine, `chest` = upper ribcage!)
 upperTorso.rotation.set(J.uPitch, J.uYaw, J.uRoll);
 chest.rotation.set(J.cPitch, J.cYaw, J.cRoll);
 body.position.y = J.bY;
 const diveSpinA = P.diving ? (t * 16.0) : ((P.atk>0 && P.atkSpin) ? ((1 - P.atk/P.atkDur) * Math.PI * 4.0) : 0);
 const rollPitchA = P.ballRoll ? P.ballAng : (P.rollT > 0 ? ((1 - P.rollT/P.rollDur) * Math.PI * 2) : 0);
 {
   const showBA = P.ballRoll && sp > 11.5;
   ballAura.visible = showBA;
   if(showBA){
     const bInt = Math.min(1, (sp - 11.5)/12.0);
     ballAura.rotation.x = P.ballAng * 1.25;
     ballAura.rotation.y = t * 5.2;
     ballAura.scale.setScalar(0.86 + bInt*0.24);
     ballAura.children[0].material.opacity = 0.10 + bInt*0.24;
     ballAura.children[1].material.opacity = 0.25 + bInt*0.55;
     ballAura.children[2].material.opacity = 0.25 + bInt*0.55;
   }
 }
 body.rotation.set(J.bX + flipA + rollPitchA + (P.diving ? 0.65 : 0), J.bYRot + tripleSpinA + latchSpinA + diveSpinA, J.bZ);
 head.rotation.set(J.hX, J.hY - (J.uYaw + J.cYaw)*0.30, J.hZ - (J.uRoll + J.cRoll)*0.32);

 if((onHang || onHook || onBar) && nav.obj){
   if(onHook){
     // Singularity-free axis-angle pendulum rotation: works cleanly past 90° horizontal all the way to 1:30 (+135°) & 10:30 (-135°)!
     _vWireAxis.set(Math.cos(nav.hookYaw), 0, -Math.sin(nav.hookYaw));
     _qPend.setFromAxisAngle(_vWireAxis, -nav.pendAng);
   } else if(onBar){
     _vWireAxis.copy(nav.obj.axis);
     _qPend.setFromAxisAngle(_vWireAxis, -nav.pendAng);
   } else {
     const wdL = Math.hypot(nav.obj.dir.x, nav.obj.dir.z) || 1;
     _vWireAxis.set(nav.obj.dir.x/wdL, 0, nav.obj.dir.z/wdL);
     _qPend.setFromAxisAngle(_vWireAxis, nav.pendAng);
   }
   _qFace.setFromAxisAngle(_yAxis, P.face);
   rig.quaternion.copy(_qPend).multiply(_qFace);
 } else {
   rig.rotation.set(0, P.face, 0);
 }

 legL.hip.rotation.set(J.lHX, 0, J.lHZ); legL.knee.rotation.x=J.lKX; legL.foot.rotation.set(J.lFX, J.lFY, 0);
 legR.hip.rotation.set(J.rHX, 0, J.rHZ); legR.knee.rotation.x=J.rKX; legR.foot.rotation.set(J.rFX, J.rFY, 0);
 // --- LIGHTWEIGHT 2-BONE ANALYTICAL LEG IK SOLVER (Ground Edges, Steps, Skylights, Vents & Chimneys!) ---
 const wantIK = (P.grounded && nav.mode==='none' && P.rollT<=0 && !P.ballRoll && P.flip<=0 && !P.diving && P.landW < 0.38 && P.skidT <= 0.02 && P.pivotT <= 0.02 && !(P.sneakW > 0.35 && sp > 0.25)) ? 1 : 0;
 J.ikBlend += (wantIK - J.ikBlend)*(1 - Math.exp(-(wantIK ? 12 : 20)*dt));
 if(J.ikBlend > 0.03){
   player.updateMatrixWorld(true);
   const L1=0.44, L2=0.45, SOLE=0.076;
   const fxIK=Math.sin(P.face), fzIK=Math.cos(P.face);
   const _hL=_vR, _fL=_vU, _hR=_vDir, _fR=_vP;
   legL.hip.getWorldPosition(_hL); legL.foot.getWorldPosition(_fL);
   legR.hip.getWorldPosition(_hR); legR.foot.getWorldPosition(_fR);
   const gL = groundAt(_fL.x, _fL.z, p.y + 0.56);
   const gR = groundAt(_fR.x, _fR.z, p.y + 0.56);
   const rawOffL = gL ? Math.max(-0.34, Math.min(0.40, gL._hitY - p.y)) : 0;
   const rawOffR = gR ? Math.max(-0.34, Math.min(0.40, gR._hitY - p.y)) : 0;
   const ikR = 1 - Math.exp(-18*dt);
   J.ikOffL += (rawOffL - J.ikOffL)*ikR;
   J.ikOffR += (rawOffR - J.ikOffR)*ikR;
   const wantDrop = Math.min(0, Math.min(J.ikOffL, J.ikOffR))*0.68;
   J.ikDrop += (wantDrop - J.ikDrop)*ikR;
   if(Math.abs(J.ikDrop) > 0.004){
     body.position.y = J.bY + J.ikDrop;
     player.updateMatrixWorld(true);
     legL.hip.getWorldPosition(_hL); legL.foot.getWorldPosition(_fL);
     legR.hip.getWorldPosition(_hR); legR.foot.getWorldPosition(_fR);
   }
   const solveLegIK=(leg, hipW, footW, offY, stanceW)=>{
     const tgtAnkleY = p.y + offY + SOLE;
     const errY = Math.abs(tgtAnkleY - footW.y);
     const activeW = ((Math.abs(offY) > 0.020) ? stanceW : (idleW * (errY > 0.015 ? 0.85 : 0))) * J.ikBlend;
     if(activeW <= 0.02) return;
     const tdy = tgtAnkleY - hipW.y;
     const tdz = (footW.x - hipW.x)*fxIK + (footW.z - hipW.z)*fzIK;
     let d = Math.hypot(tdy, tdz);
     if(d < 0.16) d = 0.16;
     const maxReach = L1 + L2 - 0.008;
     if(d > maxReach) d = maxReach;
     const cosInt = Math.max(-1, Math.min(1, (L1*L1 + L2*L2 - d*d)/(2*L1*L2)));
     const ikK = Math.PI - Math.acos(cosInt);
     const thTot = Math.atan2(-tdz, -tdy);
     const cosA = Math.max(-1, Math.min(1, (L1*L1 + d*d - L2*L2)/(2*L1*d)));
     const ikH = (thTot - Math.acos(cosA)) - J.bX;
     const ikF = -(J.bX + ikH + ikK);
     leg.hip.rotation.x  = leg.hip.rotation.x*(1-activeW)  + ikH*activeW;
     leg.knee.rotation.x = leg.knee.rotation.x*(1-activeW) + ikK*activeW;
     leg.foot.rotation.x = leg.foot.rotation.x*(1-activeW) + ikF*activeW;
   };
   const stL = idleW + (1-idleW)*smoothstep(-0.15, 0.45, -Math.sin(ph))*0.75;
   const stR = idleW + (1-idleW)*smoothstep(-0.15, 0.45, -Math.sin(ph + Math.PI))*0.75;
   solveLegIK(legL, _hL, _fL, J.ikOffL, stL);
   solveLegIK(legR, _hR, _fR, J.ikOffR, stR);
 } else {
   const ikR = 1 - Math.exp(-14*dt);
   J.ikDrop *= (1-ikR); J.ikOffL *= (1-ikR); J.ikOffR *= (1-ikR);
 }

 armL.sh.rotation.set(J.lSX, J.lSY, J.lSZ); armL.el.rotation.x=J.lEX;
 armR.sh.rotation.set(J.rSX, J.rSY, J.rSZ); armR.el.rotation.x=J.rEX;
 // Anatomically Correct 5-Finger Articulation (Palm = -Z, Rx(+curl) curls fingers naturally into the palm!)
 const holdingCane = !G.caneOnBack;
 const gripR = (G.caneOnBack && !P.gliding && !onPipe && !onLedge) ? 0.24 : (holdingCane ? (env>0 ? 1.32 : 1.24) : 1.08);
 armR.thumb.j1.rotation.x =  gripR * 0.76;
 armR.thumb.j1.rotation.y =  holdingCane ? 0.56 : 0.35;
 armR.thumb.j1.rotation.z =  holdingCane ? -0.34 : armR.thumb.baseSplay * 0.45; // locks thumb cleanly across wooden shaft!
 armR.thumb.j2.rotation.x =  gripR * 0.78;
 for(let fi=0;fi<armR.fingers.length;fi++){
   armR.fingers[fi].j1.rotation.x =  (gripR + fi*0.03);
   armR.fingers[fi].j2.rotation.x =  (gripR*1.12 + fi*0.04);
 }
 const leftGrab = (P.gliding || onPipe || onLedge);
 // Rotate empty left wrist naturally inward (palm facing hip/body, thumb up-forward) instead of flat pancake-down!
 const tgtLeftHandY = (leftGrab || onSpire) ? 0 : (onRail ? 0.28 : 0.92);
 armL.hand.rotation.y += (tgtLeftHandY - armL.hand.rotation.y)*(1 - Math.exp(-16*dt));
 const leftCurl = leftGrab ? 1.04 : (env>0 ? 0.34 : (0.22 + 0.08*Math.sin(t*2.6 + ph)));
 armL.thumb.j1.rotation.x =  leftCurl * 0.56;
 armL.thumb.j1.rotation.z =  armL.thumb.baseSplay * (leftGrab ? 0.38 : 1.0);
 armL.thumb.j2.rotation.x =  leftCurl * 0.66;
 for(let fi=0;fi<armL.fingers.length;fi++){
   const wave = leftGrab ? 0 : Math.sin(t*3.2 - fi*0.45)*0.05;
   armL.fingers[fi].j1.rotation.x =  (leftCurl + fi*0.04 + wave);
   armL.fingers[fi].j2.rotation.x =  (leftCurl*1.08 + fi*0.05 + wave);
 }

 // Secondary Motion: Ears bounce/lag, Cap tips on brim-tug, Mask Ties flutter in wind, Eyes blink!
 for(const e of ears){
   e.m.rotation.x = -0.04 + J.earP*0.45;
   e.m.rotation.z = -e.s*(0.26 - J.earP*0.12);
 }
 if(G.capRef){G.capRef.rotation.x=J.capX; G.capRef.rotation.z=J.capZ;}
 const windSp = Math.min(1.4, (sp/MAXRUN) + (P.gliding?0.55:0) + (aw?Math.abs(P.vel.y)*0.04:0));
 for(let i=0;i<maskTies.length;i++){
   const flutter = Math.sin(t*(10 + windSp*14) + i*2.1)*(0.05 + windSp*0.18);
   maskTies[i].rotation.x = (i===0?1.18:1.25) + windSp*0.26 + flutter;
   maskTies[i].rotation.z = (i===0?0.16:-0.14) + flutter*0.5;
 }
 P.blinkT -= dt;
 if(P.blinkT < -0.12) P.blinkT = 3.2 + Math.random()*2.2;
 const blinkScale = P.blinkT < 0 ? Math.max(0.08, 1 - Math.sin((-P.blinkT/0.12)*Math.PI)*0.92) : 1;
 const eyeFocus = (P.atk>0 || isSlidingNow || P.diving) ? 0.80 : ((P.sneaking || onWall) ? 0.84 : 1.0);
 for(const em of eyeMeshes) em.scale.y = blinkScale * eyeFocus;
 if(brows.length){
   const intense = (P.atk>0 || P.diving || P.rollT>0 || sp>7.2 || P.sneaking || onWall) ? 1 : 0;
   const thrill  = (onHook || P.jumps>=3 || P.tripleFx>0) ? 1 : 0;
   for(const br of brows){
     const cock = (!intense && !thrill && br.s>0) ? 0.011 : 0;
     const lift = thrill ? 0.012 : (intense ? -0.008 : cock);
     const tilt = intense ? (br.s * 0.24) : (thrill ? (-br.s * 0.14) : (br.s>0 ? -0.10 : 0.08));
     br.m.position.y = br.baseY + lift;
     br.m.rotation.z = br.baseZ + tilt;
   }
 }

 if(G.smearT>0){
   G.smearT = Math.max(0, G.smearT - dt);
   const su = G.smearT / Math.max(1e-4, G.smearDur), prog = 1 - su;
   if(G.smearKind==='fore') smearMesh.rotation.y = G.smearBaseY + prog*1.15;
   else if(G.smearKind==='back') smearMesh.rotation.y = G.smearBaseY - prog*1.15;
   else if(G.smearKind==='fin') smearMesh.rotation.x = 0.18 + prog*0.95;
   else if(G.smearKind==='up') smearMesh.rotation.x = -0.22 - prog*0.85;
   else if(G.smearKind==='dive'){const sc=1.22+prog*0.65; smearMesh.scale.set(sc,sc,sc);}
   smearMesh.material.opacity = Math.pow(su, 0.65) * 0.94;
   smearMesh.visible = G.smearT > 0;
 } else if(smearMesh.visible){smearMesh.visible = false; smearMesh.material.opacity = 0;}
  if(P.slamFx>0){
   P.slamFx-=dt;
   const u=1-Math.max(0,P.slamFx)/0.28;
   slamRing.scale.setScalar(0.6 + u*2.8);
   slamRing.material.opacity=(1-u)*0.72;
 } else slamRing.material.opacity=0;


    G.updateLandmarksAndVaultDoors(dt, t, activeVault);

 // Ground Contact Shadow (always shown on Low Graphics since real-time shadowMap is off!) & Airborne Drop Reticle
 if(!P.grounded && nav.mode==='none'){
   const gsBelow = groundAt(p.x, p.z, p.y + 0.15);
   if(gsBelow && (p.y - gsBelow._hitY) > 0.08){
     const alt = p.y - gsBelow._hitY;
     dropShadow.visible = true;
     dropShadow.position.set(p.x, gsBelow._hitY + 0.035, p.z);
     dropShadow.scale.setScalar(Math.max(0.42, 1.02 - alt*0.042));
     dropShadow.material.opacity = Math.max(0.14, 0.62 - alt*0.028);
   } else dropShadow.visible = false;
   if(P.near && (P.near.type==='spire' || P.near.type==='rail' || P.near.type==='hook' || P.near.type==='bar')){
     const rpN = P.near.wirePos || P.near.snapPos;
     dropRing.visible = true;
     dropRing.position.set(rpN.x, rpN.y + 0.05, rpN.z);
     dropRing.scale.setScalar(0.95 + Math.sin(t*9)*0.12);
     dropRing.material.opacity = 0.72;
   } else dropRing.visible = false;
 } else if(isLowGfx() && P.grounded && !P.bino){
   dropShadow.visible = true;
   dropShadow.position.set(p.x, p.y + 0.032, p.z);
   dropShadow.scale.setScalar(1.05);
   dropShadow.material.opacity = 0.56;
   dropRing.visible = false;
 } else {
   dropShadow.visible = false; dropRing.visible = false;
 }
 // Wingtip needle trails disabled for crisp paraglider silhouette

 // Player hurt-flash cooldown decay
 if(P.hurtCd > 0){
   P.hurtCd = Math.max(0, P.hurtCd - dt);
   if(P.hurtCd < 0.85) $('hurtFlash').classList.remove('on');
 }


    const anyGuardAlert = G.updateGuards(dt, t);

 // --- SMOOTHED QUATERNION CANE SOLVER + REAL-TIME RIBBON SLASH TRAIL ---
 if(!G.caneOnBack){
   player.updateMatrixWorld(true);
   let tgtP, tgtY, tgtS, tgtSl;

   if(canePulling){
     // Live aimed cane-length hook reach pointing straight toward the latched pipe, wire, or parapet coping!
     const su = 1 - nav.snapT/Math.max(1e-4, nav.snapDur);
     const dpx = nav.pullPt.x - p.x, dpy = nav.pullPt.y - (p.y + 1.25), dpz = nav.pullPt.z - p.z;
     const hDist = Math.max(0.25, Math.hypot(dpx, dpz));
     tgtP = Math.max(0.18, Math.min(1.42, Math.atan2(hDist, dpy)));
     tgtY = 0.0; tgtS = 0.0; tgtSl = 0.72 - 0.24*su;
   } else if(onHang || onHook || onBar){
     // Hold near lower-mid shaft (cSlide = 0.42) so shaft & hook rise cleanly clear of head/cap!
     tgtP = 0.0; tgtY = 0.0; tgtS = Math.PI*0.5; tgtSl = 0.42;
   } else if(onSpire){
     // Reference-matched spire cane pose: held diagonally upright beside his right knee!
     tgtP = 0.30; tgtY = -0.26; tgtS = 0.16; tgtSl = 0.16;
   } else if(onRail){
     // Video-matched tightrope balancing cane (extends outward dynamically tilting with Sly's right arm!)
     const wBalC = Math.sin(t*2.35 + ph*0.35)*0.24;
     tgtP = nav.grinding ? 1.10 : (1.42 + wBalC);
     tgtY = nav.grinding ? -0.95 : (-0.88 + Math.sin(ph)*0.16*gait);
     tgtS = 0.34; tgtSl = 0.24;
   } else {
     const swCane  = Math.cos(ph)*k*gait;
     const caneMid = (1 - Math.cos(ph)*Math.cos(ph))*k*gait;
     // Continuous branch across Idle / Sneak / Walk / Run / Air (zero 180° flip!):
     // Idle opens hook inward (+X); Walk/Run sweeps cane forward-right with hook arch cleanly UP & INWARD (zero floor clip!)
     const idleP = -0.42 - 0.04*alertShift, idleY = 0.96, idleS = 0.39, idleSl = 0.16;
     const runP  = 0.80*(1-n) + (1.00 - swCane*0.50 - caneMid*0.52)*n;
     const runY  = -0.48*(1-n) + (-0.44 - swCane*0.12)*n;
     const runS  = 0.62*(1-n) + (0.68 + swCane*0.10)*n;
     let gndP  = runP*(1-idleW) + idleP*idleW;
     let gndY  = runY*(1-idleW) + idleY*idleW;
     let gndS  = runS*(1-idleW) + idleS*idleW;
     if(sneakW > 0.01){
       const snMoveC = smoothstep(0.08, 0.55, sp);
       // Tucked neatly back-right behind Sly's shoulder/hip with golden hook facing inward!
       gndP = gndP*(1-sneakW) + (-0.62 - Math.cos(ph)*0.07*snMoveC)*sneakW;
       gndY = gndY*(1-sneakW) + (0.88)*sneakW;
       gndS = gndS*(1-sneakW) + (0.39)*sneakW;
     }
     // Raised golden cane silhouette during "Arms-Up Y" jump takeoff, settling cleanly on descent!
     const airP  = (-0.46*ascentW - 0.92*(1-ascentW))*(1-flipEnv) - 0.86*flipEnv;
     tgtP  = gndP*(1-aw) + airP*aw;
     tgtY  = gndY*(1-aw) + (1.12*ascentW + 1.26*(1-ascentW))*aw;
     tgtS  = gndS*(1-aw) + (0.39)*aw;
     tgtSl = ((0.14*(1-n) + 0.16*n)*(1-idleW) + idleSl*idleW)*(1-aw) + 0.18*aw;
   }

   if(P.diving){
     tgtP = 2.68; tgtY = 0.0; tgtS = 0.0; tgtSl = 0.66;
   } else if(P.gadgetT > 0 && P.gadgetAnim === 'pick'){
     const gu = 1 - P.gadgetT/Math.max(1e-4, P.gadgetDur);
     const yank = smoothstep(0.45, 0.92, gu);
     tgtP = 1.48 - 0.45*yank; tgtY = 0.0; tgtS = 0.0; tgtSl = 0.68 - 0.32*yank;
   } else if(env>0){
     if(isSpin){
       // Hold golden cane straight out horizontally while Sly whirls 720°!
       tgtP  = tgtP*(1-env) + 1.54*env;
       tgtY  = tgtY*(1-env);
       tgtS  = tgtS*(1-env) + Math.PI*0.5*env;
       tgtSl = tgtSl*(1-env) + 0.68*env;
     } else if(upAtk){
       // Sweeps cane from low-back (2.36) through forward straight skyward (0.12) for a crisp uppercut!
       const upPitch = 2.36 - 2.24 * swingNorm;
       tgtP  = tgtP*(1-env) + upPitch*env;
       tgtY  = tgtY*(1-env) + (-0.14 + 0.22*swingNorm)*env;
       tgtS  = tgtS*(1-env);
       tgtSl = tgtSl*(1-env) + 0.60*env;
     } else if(isFinisher){
       // 3rd-Hit Overhead Finisher: whips from high behind (-0.48) into explosive downward chop (+2.24)!
       const finPitch = -0.48 + 2.72 * swingNorm;
       tgtP  = tgtP*(1-env) + finPitch*env;
       tgtY  = tgtY*(1-env) + (-0.12 + 0.20*swingNorm)*env;
       tgtS  = tgtS*(1-env);
       tgtSl = tgtSl*(1-env) + 0.65*env;
     } else if(airAtk){
       // Wide diagonal-horizontal aerial slash matching Sly 3 mid-air strikes!
       const spinDir = isBackhand ? -Math.PI*0.44 : Math.PI*0.44;
       const extraYaw = (isBackhand ? (0.48 - 0.96*swingNorm) : (-0.48 + 0.96*swingNorm)) * env;
       const diagP = 1.12 + 0.56 * swingNorm;
       tgtP  = tgtP*(1-env) + diagP*env;
       tgtY  = tgtY*(1-env) + extraYaw;
       tgtS  = tgtS*(1-env) + spinDir*env;
       tgtSl = tgtSl*(1-env) + 0.62*env;
     } else {
       // Wide sweeping Sly 3 horizontal forehand/backhand arcs!
       const spinDir = isBackhand ? -Math.PI*0.5 : Math.PI*0.5;
       const extraYaw = (isBackhand ? (0.50 - 1.02*swingNorm) : (-0.50 + 1.02*swingNorm)) * env;
       tgtP  = tgtP*(1-env) + 1.52*env;
       tgtY  = tgtY*(1-env) + extraYaw;
       tgtS  = tgtS*(1-env) + spinDir*env;
       tgtSl = tgtSl*(1-env) + 0.62*env;
     }
   }

   const cLerp = 1 - Math.exp(-(P.atk>0 ? 30 : 18)*dt);
   P.cPitch += (tgtP  - P.cPitch)*cLerp;
   P.cYaw   += (tgtY  - P.cYaw)  *cLerp;
   P.cSpin  += (tgtS  - P.cSpin) *cLerp;
   P.cSlide += (tgtSl - P.cSlide)*cLerp;

   caneInner.position.set(0, P.cSlide, 0);
   _qRig.setFromEuler(_eulCane.set(flipA, P.face + body.rotation.y + upperTorso.rotation.y + chest.rotation.y, 0, 'YXZ'));
   _qCaneWant.setFromEuler(_eulCane.set(P.cPitch, P.cYaw, 0, 'YXZ'));
   _qBladeSpin.setFromAxisAngle(_yAxis, P.cSpin);
   _qCaneWant.multiply(_qBladeSpin);
   _qRig.multiply(_qCaneWant);

   if((onHang || onHook || onBar) && nav.obj && !canePulling){
     // Right-handed SO(3) Hook-on-Cable / Hook-on-Ring Solver:
     G.caneHand.quaternion.identity();
     player.updateMatrixWorld(true);
     G.caneHand.getWorldQuaternion(_qHandW);

     _vGy.set(0, 1, 0).applyQuaternion(_qPend).normalize(); // up along pendulum rod
     if(onHook){
       _vGx.set(Math.cos(nav.hookYaw), 0, -Math.sin(nav.hookYaw));
       _vGx.addScaledVector(_vGy, -_vGx.dot(_vGy));
     } else if(onBar) _vGx.copy(nav.obj.axis).addScaledVector(_vGy, -nav.obj.axis.dot(_vGy));
     else _vGx.copy(nav.obj.dir).addScaledVector(_vGy, -nav.obj.dir.dot(_vGy));
     if(_vGx.lengthSq() < 0.01) _vGx.set(1, 0, 0);
     _vGx.normalize();
     _vGz.crossVectors(_vGx, _vGy).normalize();
     _mGrip.makeBasis(_vGx, _vGy, _vGz);
     _qRig.setFromRotationMatrix(_mGrip);
     cane.quaternion.copy(_qHandW).conjugate().multiply(_qRig);

     // EXACT 0.000m HOOK-TO-WIRE WELDING: shift player so `hookSaddlePt` lands DEAD-ON `nav.wirePt`!
     if(nav.snapT <= 0){
       player.updateMatrixWorld(true);
       hookSaddlePt.getWorldPosition(_vSaddle);
       player.position.add(_vWirePt.copy(nav.wirePt).sub(_vSaddle));
       P.pos.copy(player.position);
     }
   } else {
     // True Wrist-to-Cane Grip Solver: orient `caneHand` so its +X fist-tunnel runs collinearly along the wooden shaft (+Y of cane)
     armR.el.getWorldQuaternion(_qElW);
     _vGx.set(0, 1, 0).applyQuaternion(_qRig).normalize();
     _vFaUp.set(0, 1, 0).applyQuaternion(_qElW);
     _vGy.copy(_vFaUp).addScaledVector(_vGx, -_vFaUp.dot(_vGx));
     if(_vGy.lengthSq() < 0.02) _vGy.set(0, 0, 1).applyQuaternion(_qElW).addScaledVector(_vGx, -_vGx.z);
     _vGy.normalize();
     _vGz.crossVectors(_vGx, _vGy).normalize();
     _mGrip.makeBasis(_vGx, _vGy, _vGz);
     _qHandW.setFromRotationMatrix(_mGrip);
     G.caneHand.quaternion.copy(_qElW).conjugate().multiply(_qHandW);
     cane.quaternion.copy(_qHandW).conjugate().multiply(_qRig);
   }
 } else {
   // Reset right wrist cleanly when cane is stowed on back (gliding / pipe climbing / ledge grab)
   G.caneHand.quaternion.identity();
 }
 trailMesh.material.opacity = (P.surgeT>0 || P.upg.magnet || P.upg.shock) ? 1.0 : 0.92;
 trailMesh.material.color.setHex(P.upg.shock ? 0x9cf0ff : 0xffffff);
 updateTrail(dt, (P.diving || onTakedown || (P.gadgetT>0 && P.gadgetAnim==='pick') || (P.atk>0 && at>0.10 && at<0.78)) && !G.caneOnBack);

 // --- CONTINUOUS SMOOTH STRIPED TAIL PHYSICS ---
 const safeTurn = Number.isFinite(turn) ? turn : 0;
 const grindStream = (onRail && nav.grinding) ? Math.min(1, sp / 20.0) : 0;
 const crouchTailComp = (!onPipe && !onLedge && !onSpire) ? -Math.max(0, J.bX)*(0.34*(1-k) + 0.16*k) : 0;
 const rootTailComp = (!onPipe && !onLedge && !onSpire) ? -Math.max(0, J.bX - 0.34)*0.82*Math.min(1, k + aw*0.35) : 0;
 const inY = Math.max(-0.95,Math.min(0.95,-safeTurn*0.08)) + Math.sin(t*1.9)*(0.09 + 0.14*(idleW+(onSpire||onRail?1:0))) - Math.cos(ph*0.5)*0.20*k*(1-aw) - stillSwingTorque*0.42;
 const inP = crouchTailComp - P.vel.y*0.045 - k*(0.20 - 0.10*n) - grindStream*0.26 + Math.sin(t*2.3)*0.045 - flipEnv*0.48 + (onSpire?0.22:0) - (onPipe||onLedge?0.55:0) + (P.gliding||onHang?0.16:0) + Math.abs(stillSwingTorque)*0.14;
 for(let i=0;i<NT;i++){
  const N=tailNodes[i];
  if(!Number.isFinite(N.u)) N.u=0;
  if(!Number.isFinite(N.w)) N.w=0;
  const py=i?tailNodes[i-1].u:inY, pp=i?tailNodes[i-1].w:inP, r=1-Math.exp(-(13.5-i*.85)*dt);
  N.u+=(py-N.u)*r; N.w+=(pp-N.w)*r;
 }
 updateTailMesh(Math.min(1, k + aw*0.45), rootTailComp);


    G.frameMeta.sp = sp;
    G.frameMeta.mag = mag;
    G.frameMeta.onLedge = onLedge;
    G.frameMeta.anyGuardAlert = anyGuardAlert;
    return anyGuardAlert;
  }

  Object.assign(G, {
    findWallKick, setGlide, pressGlide, solidBlocksBetween,
    findNearestBlueSparkle, findLedgeGrab, startLedgeGrab, ledgeLandBlocked, startMantle,
    attachToNav, detachNav, triggerSnapBurst,
    getCurrentMoveInput, pressJump, releaseJump, interact,
    solidTopAt, groundAt, resolveWalls,
    updateMovers, updateSprings, updatePlayerPhysicsAndAnim,
  });
}
