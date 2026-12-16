// Raccoon Rogue — Spires, Wires/Ziplines, Pipes, Lamp Hooks, Spin-Bars, Springs, Cannons, Boost Rings & Movers
export function initMovers(G) {
  const { T, world, solids, STREET_Y, M, addInkOutline, makeSlateDeckMat } = G;

// ---------- DYNAMIC MOVERS ENGINE (Rotating Brass Clockwork Gears + Ridable Parisian Sky-Gondolas!) ----------
const movers = [];
const boostRings = [];

function addSpinGear(parent, cx, y, cz, rad, angVel, colHex=0xe4b430){
  const g = new T.Group(); g.position.set(cx, y, cz); parent.add(g);
  const gearM = M(colHex, .38, .55), rimM = M(0x3a425e, .48, .50), hubGlowM = new T.MeshBasicMaterial({color:0x5ceeff});
  const disc = new T.Mesh(new T.CylinderGeometry(rad, rad*0.96, 0.46, 18), gearM);
  disc.position.y = -0.23; disc.receiveShadow = true; addInkOutline(disc, 0.014); g.add(disc);
  const rim = new T.Mesh(new T.TorusGeometry(rad*0.76, 0.10, 6, 18), rimM);
  rim.rotation.x = Math.PI/2; rim.position.y = 0.02; g.add(rim);
  const nTeeth = Math.max(8, Math.round(rad * 3.6));
  const toothGeo = new T.BoxGeometry(0.46, 0.40, 0.56);
  for(let i=0;i<nTeeth;i++){
    const a = (i/nTeeth)*Math.PI*2;
    const th = new T.Mesh(toothGeo, gearM);
    th.position.set(Math.sin(a)*(rad+0.16), -0.23, Math.cos(a)*(rad+0.16));
    th.rotation.y = a; g.add(th);
  }
  const hub = new T.Mesh(new T.CylinderGeometry(0.55, 0.62, 0.54, 10), rimM); hub.position.y = -0.22; g.add(hub);
  const core = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.58, 10), hubGlowM); core.position.y = -0.22; g.add(core);
  const solid = {x:cx, z:cz, hw:rad, hd:rad, rad, isCircle:true, top:y, bottom:y-0.55, interior:true, vaultLedge:true, mover:null};
  const mv = {type:'gear', g, solid, cx, y, cz, rad, ang:0, angVel, dx:0, dy:0, dz:0, vx:0, vz:0};
  solid.mover = mv;
  solids.push(solid);
  movers.push(mv);
  return mv;
}

const cableM = M(0x181c2a, .45, .60);
function addSkyGondola(ax, az, bx, bz, y, spd=0.32, ph=0, name='Sky-Gondola'){
  const g = new T.Group(); g.position.set(ax, y, az); world.add(g);
  const blueM = M(0x2344a8, .50, .30), goldM2 = M(0xe6b62c, .35, .58), darkM = M(0x1f2438, .48, .52);
  const winGlowM = new T.MeshBasicMaterial({color:0xffe494});
  // Walkable flat top roof deck at local y = 0 (`solid.top = y`)!
  const deck = new T.Mesh(new T.BoxGeometry(4.6, 0.32, 2.8), makeSlateDeckMat(4.6, 2.8));
  deck.position.y = -0.16; deck.receiveShadow = true; deck.castShadow = true; g.add(deck);
  const trim = new T.Mesh(new T.BoxGeometry(4.78, 0.16, 2.98), goldM2); trim.position.y = -0.04; g.add(trim);
  for(const [sx,sz] of [[-2.15,-1.25],[2.15,-1.25],[-2.15,1.25],[2.15,1.25]]){
    const st = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.58, 6), goldM2); st.position.set(sx, 0.29, sz); g.add(st);
  }
  const cab = new T.Mesh(new T.BoxGeometry(4.3, 2.15, 2.55), blueM); cab.position.y = -1.35; cab.castShadow = true; addInkOutline(cab, 0.018); g.add(cab);
  const winF = new T.Mesh(new T.BoxGeometry(3.6, 0.85, 2.62), winGlowM); winF.position.y = -1.15; g.add(winF);
  const winS = new T.Mesh(new T.BoxGeometry(4.38, 0.85, 1.85), winGlowM); winS.position.y = -1.15; g.add(winS);
  const skirt = new T.Mesh(new T.BoxGeometry(4.45, 0.28, 2.68), goldM2); skirt.position.y = -2.36; g.add(skirt);
  for(const sx of [-1.4, 1.4]){
    const arm = new T.Mesh(new T.CylinderGeometry(0.055, 0.065, 3.4, 6), darkM);
    arm.position.set(sx, 1.70, -1.25); g.add(arm);
  }
  const barTop = new T.Mesh(new T.BoxGeometry(3.1, 0.16, 0.22), darkM); barTop.position.set(0, 3.42, -1.25); g.add(barTop);
  const wheel  = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.14, 10), goldM2); wheel.rotation.x = Math.PI/2; wheel.position.set(0, 3.55, -1.25); g.add(wheel);

  const cY = y + 3.55, cZ = az - 1.25;
  const len = Math.hypot(bx - ax, bz - az) + 5.0;
  const cable = new T.Mesh(new T.CylinderGeometry(0.042, 0.042, len, 6), cableM);
  cable.position.set((ax+bx)*0.5, cY, cZ); cable.rotation.z = Math.PI/2; world.add(cable);
  for(const endX of [ax - 2.5, bx + 2.5]){
    const pylonH = Math.max(4.0, (cY + 1.2) - STREET_Y);
    const py = new T.Mesh(new T.CylinderGeometry(0.14, 0.22, pylonH, 7), darkM);
    py.position.set(endX, STREET_Y + pylonH*0.5, cZ); world.add(py);
    const orb = new T.Mesh(new T.SphereGeometry(0.24, 8, 6), winGlowM);
    orb.position.set(endX, cY + 1.3, cZ); world.add(orb);
  }

  const solid = {x:ax, z:az, hw:2.35, hd:1.45, top:y, bottom:y-2.5, roof:true, mover:null};
  const mv = {type:'tram', name, g, solid, ax, az, bx, bz, y, spd, ph, dx:0, dy:0, dz:0, vx:0, vz:0};
  solid.mover = mv;
  solids.push(solid);
  movers.push(mv);
  return mv;
}


  Object.assign(G, { movers, boostRings, cableM, addSpinGear, addSkyGondola });
}

export function buildTraversal(G) {
  const {
    T, scene, world, solids, mesh, STREET_Y,
    celGrad4, applyMoonRim, M, addInkOutline, sparkleTex,
    ironM, ironLightM, spireGoldM,
    movers, boostRings, cableM, addSkyGondola,
    vPipeQueue, vSpringQueue, sparkleAnims, cannons,
  } = G;

// --- Spawn 2 Ridable Parisian Sky-Gondola Cable Trams! ---
addSkyGondola(-28.0, -16.8,  30.0, -16.8,  6.4, 0.28, 0.4, 'Boulevard Express');
addSkyGondola(-20.0,-157.0,  52.0,-157.0, 27.6, 0.24, 2.2, 'Citadel Sky-Gondola');

// --- Spawn 8 Spinning Golden Skyline Boost-Rings (Free-Roam Aerial Flow & Speed Bursts!) ---
{
  const brGeo = new T.TorusGeometry(1.55, 0.14, 10, 24);
  const brInGeo = new T.TorusGeometry(1.22, 0.055, 6, 20);
  const brSpecs = [
    [  0.0,  5.6, -11.5, 0.0   ], // StartRoof North Launch -> Roof 1
    [ 28.5,  5.6,   4.5, Math.PI/2 ], // StartRoof East Launch -> East Terrace
    [-31.5,  9.2,  14.0, Math.PI/2 ], // Le Château East Launch -> StartRoof
    [-68.5, 20.5, -34.0, 0.0   ], // Montmartre Windmill South Launch
    [ 62.0, 14.2,  25.0, Math.PI/2 ], // Opera East -> Seine Observatory
    [ 76.0, 23.8, -10.5, 0.0   ], // Grand Promenade South Chute -> Observatory
    [ 62.0, 39.2,-130.0, 0.45  ], // Cooper Vault Roof SW Escape Ramp
    [  0.0, 33.8,-166.5, 0.0   ]  // Tour d'Or Summit South Leap -> Goal Roof
  ];
  for(let i=0;i<brSpecs.length;i++){
    const [bx, by, bz, ry] = brSpecs[i];
    const g = new T.Group(); g.position.set(bx, by, bz); g.rotation.y = ry; world.add(g);
    const outM = new T.MeshBasicMaterial({color:0xffdf4a, transparent:true, opacity:0.92});
    const inM  = new T.MeshBasicMaterial({color:0x62f2ff, transparent:true, opacity:0.75});
    const mOut = new T.Mesh(brGeo, outM);
    const mIn  = new T.Mesh(brInGeo, inM);
    g.add(mOut, mIn);
    boostRings.push({g, mOut, mIn, outM, inM, x:bx, y:by, z:bz, cd:0, ph:i*0.9});
  }
}


// ---------- 3 INTERACTIVE "BENTLEY PNEUMATIC LAUNCH CANNONS" (Press USE [F] -> BLAST Across Paris!) ----------
{
  const cBaseM = M(0x283048, .48, .55), cBrassM = M(0xe6b62c, .35, .60), cBlueM = M(0x2b5ce0, .52, .28);
  const cGlowM = new T.MeshBasicMaterial({color:0x62f2ff});
  function addLaunchCannon(x, y, z, vx, vy, vz, label){
    const g = new T.Group(); g.position.set(x, y, z); world.add(g);
    const yaw = Math.atan2(vx, vz);
    const pitch = Math.atan2(vy, Math.hypot(vx, vz));
    g.rotation.y = yaw;
    const base = new T.Mesh(new T.CylinderGeometry(0.75, 0.92, 0.42, 10), cBaseM); base.position.y=0.21; addInkOutline(base,0.014); g.add(base);
    const barrelG = new T.Group(); barrelG.position.set(0, 0.72, 0); barrelG.rotation.x = Math.PI/2 - pitch; g.add(barrelG);
    const tube = new T.Mesh(new T.CylinderGeometry(0.42, 0.54, 1.75, 12), cBlueM); tube.position.y=0.45; tube.castShadow=true; addInkOutline(tube,0.015); barrelG.add(tube);
    const rim = new T.Mesh(new T.TorusGeometry(0.45, 0.09, 6, 14), cBrassM); rim.rotation.x=Math.PI/2; rim.position.y=1.32; barrelG.add(rim);
    const glow = new T.Mesh(new T.CircleGeometry(0.36, 10), cGlowM); glow.rotation.x=-Math.PI/2; glow.position.y=1.34; barrelG.add(glow);
    const id = 'cannon_' + cannons.length;
    cannons.push({id, g, barrelG, x, y, z, vx, vy, vz, yaw, label, recoilT:0, cd:0});
    sparkleAnims.push({type:'spireOrb', pos:new T.Vector3(x, y+1.55, z), ang:0, ph:cannons.length*1.6});
  }
  addLaunchCannon(-11.5, -9.6, -24.0,  16.5, 25.5, -3.5, 'Boulevard Sky-Cannon');
  addLaunchCannon( 49.5,  3.8,   0.5,  14.5, 24.5, -13.5,'East Terrace Cannon');
  addLaunchCannon(-62.0,  9.4, -12.0,  -2.0, 23.5, -17.5,'Château Windmill Cannon');
}

// 6 Bouncy Parisian Striped Bistro Spring Canopies (taut canvas launchers beside tall towers!)
const springs=[];
{
  const canGeo=new T.CylinderGeometry(1.48, 1.62, 0.28, 12);
  const rimGeo=new T.TorusGeometry(1.52, 0.08, 6, 18); rimGeo.rotateX(Math.PI/2);
  const legGeo=new T.CylinderGeometry(0.06, 0.08, 0.72, 6);
  const sprTex=(()=>{
    const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');
    for(let i=0;i<8;i++){
      g.fillStyle=i%2?'#d63448':'#f5e4b4';
      g.beginPath();g.moveTo(64,64);g.arc(64,64,64,(i/8)*Math.PI*2,((i+1)/8)*Math.PI*2);g.closePath();g.fill();
    }
    g.strokeStyle='#e8b828';g.lineWidth=8;g.beginPath();g.arc(64,64,58,0,Math.PI*2);g.stroke();
    g.fillStyle='#ffd848';g.beginPath();g.arc(64,64,16,0,Math.PI*2);g.fill();
    const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
  })();
  const sprTopM=applyMoonRim(new T.MeshToonMaterial({map:sprTex,gradientMap:celGrad4}), 0.24);
  const sprRimM=M(0xe6b62c,.38,.55), sprLegM=M(0x282d42,.5,.5);
  function addSpring(x, y, z, power=19.8){
    const sg=new T.Group(); sg.position.set(x, y, z); world.add(sg);
    for(const [lx,lz] of [[-1.05,-1.05],[1.05,-1.05],[-1.05,1.05],[1.05,1.05]]){
      const l=new T.Mesh(legGeo, sprLegM); l.position.set(lx, 0.36, lz); sg.add(l);
    }
    const pad=new T.Group(); pad.position.y=0.72; sg.add(pad);
    const top=new T.Mesh(canGeo, sprTopM); top.castShadow=true; top.receiveShadow=true; pad.add(top);
    const rim=new T.Mesh(rimGeo, sprRimM); rim.position.y=0.05; pad.add(rim);
    springs.push({g:sg, pad, x, baseY:y, y:y+0.86, z, r:1.88, power, bounceT:0, cd:0});
  }
  addSpring(-12.2,  0.0,   4.5, 26.2); // Start Roof -> rockets straight onto West Penthouse / Spire chain!
  addSpring( 12.2,  0.0,  16.5, 23.6); // Start Roof East -> rockets onto East Lookout / Opera crossing!
  addSpring( -3.0,  0.0, -32.2, 24.8); // Roof 1 North -> rockets up to Roof 2 / West Plaza!
  addSpring(-38.0,  3.2, -33.2, 26.4); // West Plaza -> rockets up to West Clocktower!
  addSpring( 46.5,  3.8,  -7.5, 25.8); // East Terrace -> rockets up to East Bell Roof!
  addSpring(  0.0, 25.2,-150.5, 25.4); // Goal Roof -> rockets straight up to Lookout / Tour d'Or Sky-Bridge!
  // 7 Street-Level Bistro Spring Canopies (fast launch back up from Parisian streets onto rooftops!)
  addSpring(-30.0, -9.6,  22.5, 27.5); // West Château Alley -> launches up to Start Roof / Le Château!
  addSpring( 30.0, -9.6,  26.0, 28.5); // East Opera Alley -> launches up to Start Roof / Opera House!
  addSpring( -4.0, -9.6, -13.5, 27.5); // Grand Boulevard -> launches up to Start Roof / Roof 1!
  addSpring(-16.5, -9.6, -28.0, 28.5); // West Plaza Boulevard -> launches up to West Plaza / Roof 1!
  addSpring( 32.0, -9.6, -14.0, 28.5); // East Avenue -> launches up to Roof 2 / East Terrace!
  addSpring(-17.5, -9.6, -66.0, 31.5); // Central West Courtyard -> launches high toward Clocktower / Roof 4!
  addSpring( 17.0, -9.6, -96.0, 31.5); // Northern Promenade -> launches up toward East High Loft / Spine!
  addSpring( 65.5, -9.6,   0.0, 30.0); // Grand Sky-Run Promenade -> rockets straight onto Observatory / East Terrace!
  addSpring( 71.5, 16.8, -35.0, 25.5); // Grand Promenade Deck -> bounces high onto Pavilion Tower / Express Zipline!
  addSpring( 85.0, 26.0,-131.5, 24.5); // Vault Forecourt East Spring -> bounces straight up onto Cooper Vault Roof!
  addSpring(-64.0,  9.4, -10.5, 24.5); // Château Bistro Terrace Spring -> rockets up toward Montmartre Windmill!
  addSpring(-60.0, 18.6,-121.0, 24.8); // Montmartre North Bastion Spring -> launches up to Watchtower / NW Observatory!
  addSpring( 52.0, -9.6,-134.0, 32.5); // NE Boulevard Street Spring -> boosts street players up to Vault West Bastion!
  for(const vs of vSpringQueue){
    addSpring(vs.x, vs.y, vs.z, vs.power);
    const spObj=springs[springs.length-1];
    spObj.r = 1.15; spObj.vaultExit = true;
    spObj.g.scale.set(0.76, 0.85, 0.76);
  }
}

const spires=[], rails=[], pipes=[], hooks=[];
// Shared static prop geometries (reused across all spires, rails & pipes -> tiny VRAM & fast draw!)
const _spBaseG=new T.CylinderGeometry(.22,.34,.45,7), _spShaftG=new T.CylinderGeometry(.065,.11,1,7);
const _spRingG=new T.TorusGeometry(.18,.032,6,12), _spTipG=new T.ConeGeometry(.09,.44,7);
const _rlCableG=new T.CylinderGeometry(.028,.028,1,6), _rlPostG=new T.CylinderGeometry(.058,.075,1,6), _rlCapG=new T.SphereGeometry(.085,7,6);
const _ppCylG=new T.CylinderGeometry(.115,.115,1,8), _ppRingG=new T.CylinderGeometry(.145,.145,.10,8), _ppBrkG=new T.BoxGeometry(.16,.09,.36), _ppTopG=new T.SphereGeometry(.125,7,6), _ppElbG=new T.CylinderGeometry(.105,.105,.55,7);
const _upY=new T.Vector3(0,1,0);
function freezeObj(o){o.matrixAutoUpdate=false; o.updateMatrix(); return o;}

// 1. Ninja Spire Points (zero shadow bloat, shared geometries, batched GPU sparkle!)
function addSpire(x, baseY, z, h){
  const tipY = baseY + h;
  const g=new T.Group(); g.position.set(x,baseY,z); world.add(g);
  const addM=(geo,mat,py,sy=1)=>{const o=new T.Mesh(geo,mat);o.position.y=py;if(sy!==1)o.scale.y=sy;g.add(freezeObj(o));return o;};
  addM(_spBaseG, ironM, .225);
  addM(_spShaftG, ironM, .45+(h-.75)/2, Math.max(0.2, h-.75));
  const rg=new T.Mesh(_spRingG, ironLightM); rg.position.y=h-.52; rg.rotation.x=Math.PI/2; g.add(freezeObj(rg));
  addM(_spTipG, spireGoldM, h-.16);
  freezeObj(g);
  const tip=new T.Vector3(x,tipY,z);
  const id='spire_'+spires.length;
  spires.push({id,tip,baseY,h});
  sparkleAnims.push({type:'spireOrb',pos:tip.clone(),ang:0,ph:Math.random()*6.28});
  sparkleAnims.push({type:'spireOrb',pos:tip.clone(),ang:Math.PI,ph:Math.random()*6.28});
}

// 2. Tightrope Wires / Long Ziplines (shared geometries, crisp dark steel cables!)
function addRail(ax, ay, az, bx, by, bz, postH=1.4){
  const a=new T.Vector3(ax,ay,az), b=new T.Vector3(bx,by,bz);
  const dir=b.clone().sub(a), len=dir.length();
  const unit=dir.clone().divideScalar(len);
  const mid=a.clone().add(b).multiplyScalar(.5);
  const cable=new T.Mesh(_rlCableG, cableM);
  cable.position.copy(mid); cable.scale.y=len;
  cable.quaternion.setFromUnitVectors(_upY, unit);
  world.add(freezeObj(cable));
  for(const pt of [a,b]){
    let floorY = pt.y - postH;
    for(const so of solids){
      if(Math.abs(pt.x-so.x)<=so.hw+0.15 && Math.abs(pt.z-so.z)<=so.hd+0.15 && so.top<=pt.y+0.1){
        floorY = Math.max(floorY, so.top);
      }
    }
    const ph = Math.max(0.4, pt.y - floorY);
    const post=new T.Mesh(_rlPostG, ironM);
    post.position.set(pt.x, floorY + ph/2, pt.z); post.scale.y=ph;
    world.add(freezeObj(post));
    const cap=new T.Mesh(_rlCapG, ironLightM);
    cap.position.copy(pt); world.add(freezeObj(cap));
  }
  const id='rail_'+rails.length;
  rails.push({id,a,b,dir:unit,len});
  const nSp=len>45 ? 3 : 2;
  for(let i=0;i<nSp;i++){
    sparkleAnims.push({type:'rail',a,b,u:i/nSp,spd:0.13 + (i%2)*0.035,ph:i*2.1});
  }
}

// 3. Climbable Vertical Pipes (lean bracket count + shared geometries!)
function addPipe(x, botY, topY, z, wallNx, wallNz, exitX, exitY, exitZ){
  const h=topY-botY;
  const g=new T.Group(); world.add(g);
  const cyl=new T.Mesh(_ppCylG, ironLightM);
  cyl.position.set(x, botY+h/2, z); cyl.scale.y=h; g.add(freezeObj(cyl));
  const nB=Math.max(2, Math.min(5, Math.floor(h/2.8)));
  const bRot=Math.atan2(wallNx, wallNz);
  for(let i=0;i<=nB;i++){
    const by=botY + 0.35 + (i/nB)*(h-0.65);
    const ring=new T.Mesh(_ppRingG, ironM); ring.position.set(x,by,z); g.add(freezeObj(ring));
    const br=new T.Mesh(_ppBrkG, ironM); br.position.set(x - wallNx*0.16, by, z - wallNz*0.16); br.rotation.y=bRot; g.add(freezeObj(br));
  }
  const topCap=new T.Mesh(_ppTopG, ironLightM); topCap.position.set(x,topY,z); g.add(freezeObj(topCap));
  const elbow=new T.Mesh(_ppElbG, ironLightM);
  elbow.position.set(x - wallNx*0.26, topY, z - wallNz*0.26);
  elbow.quaternion.setFromUnitVectors(_upY, new T.Vector3(-wallNx,0,-wallNz).normalize());
  g.add(freezeObj(elbow));
  freezeObj(g);

  const id='pipe_'+pipes.length;
  const exitPos=new T.Vector3(exitX,exitY,exitZ);
  pipes.push({id,x,z,botY,topY,nx:wallNx,nz:wallNz,exitPos});
  sparkleAnims.push({type:'pipe',x,z,botY,topY,nx:wallNx,nz:wallNz,u:0.0,ph:0});
  sparkleAnims.push({type:'pipe',x,z,botY,topY,nx:wallNx,nz:wallNz,u:0.5,ph:2.1});
}

// --- Place 29 Spires (Chains, Tower Pinnacles & Crowning Tour d'Or Finial!) ---
addSpire(-9.5,  0.0,  12.0, 3.2);  addSpire(-9.5,  0.0,   3.5, 4.1);  addSpire(-9.5,  0.0,  -4.8, 5.0);
addSpire(12.0,  0.0,  -4.8, 3.6);  addSpire( 6.5,  0.0, -22.5, 4.8);  addSpire(22.0,  4.4, -32.2, 4.8);
addSpire(17.5,  9.2, -60.5, 4.8);  addSpire(-9.0, 18.0, -99.8, 3.0);  addSpire( 9.0, 22.0,-127.8, 3.2);
addSpire(22.5,  0.0,  -2.5, 4.2);  addSpire(44.0,  3.8,   5.0, 3.8);  addSpire(40.0, 11.2, -39.0, 4.2);
addSpire(49.0, 19.0, -50.0, 3.4);  addSpire(37.0, 17.6, -93.0, 3.8);  addSpire(45.0, 24.2,-101.0, 3.2);
addSpire(36.0, 22.4,-146.5, 3.8);  addSpire(-28.0, 3.2, -33.5, 4.4);  addSpire(-39.0, 3.2, -23.0, 3.8);
addSpire(-29.5,12.0, -66.0, 4.2);  addSpire(-39.0,20.8, -76.0, 3.4);  addSpire(-31.0,19.0,-124.5, 3.8);
// 8 NEW Spires across Nightclub, Opera House, Windmill, Sky-Bridges & Tour d'Or Summit!
addSpire(-37.5, 4.2,  21.0, 3.8);  addSpire(-51.8,12.4,  26.8, 3.4);
addSpire( 36.5, 6.4,  33.0, 3.8);  addSpire( 49.8,13.6,  36.8, 4.2);
addSpire(-59.0,14.8, -46.0, 4.0);  addSpire(-32.0,24.8,-161.5, 3.8);
addSpire( 32.0,24.8,-161.5, 3.8);  addSpire(  0.0,39.2,-189.0, 5.2); // Crowning Golden Spire atop Tour d'Or (y=44.4!)
// Tightrope Quarter Spire Hop-Chain & Grand Sky-Run Pinnacles (clean & purposeful!)
addSpire(-27.2,  2.6,  -5.5, 3.6);  addSpire(-33.5,  2.6, -11.5, 3.8);
addSpire(-16.0, 12.6, -79.5, 3.8);  addSpire(-49.8, 14.6, -79.8, 4.0);
addSpire( 70.0, 10.8,  18.0, 4.0);  addSpire( 71.5, 24.4, -88.0, 4.2);
// Cooper Vault Interior Sunken-Chasm Acrobat Spires (center parkour line!)
addSpire( 76.0, 20.8,-156.5, 6.2);  addSpire( 76.0, 20.8,-166.5, 6.8);
// Cooper Vault Exterior Approach & Roof Finial Spires
addSpire( 76.0, 24.4,-102.0, 3.6);  addSpire( 76.0, 26.0,-118.0, 3.8);  addSpire( 57.5, 24.8,-134.0, 3.8);
// Northwest & Southwest Expansion Spires
addSpire(-64.0,  9.4, -21.5, 4.0);  addSpire(-58.0, 18.6,-116.5, 3.8);  addSpire(-55.5, 24.4,-164.0, 4.0);

// --- Place 44 Dual-Mode Wires & High-Speed Sky-King Ziplines (12m – 98.1m!) ---
addRail( -7.5,  3.85,  17.5,   8.5,  3.85,  17.5, 3.85);
addRail( 12.0,  3.60,  26.0,  12.0,  3.60,  -1.0, 3.60);
addRail(-16.4, 10.90,   1.4,  16.6,  7.50,  16.0, 1.40);
addRail(-16.4, 10.90,  -2.6,  -5.5,  1.60, -22.0, 1.40);
addRail( -2.5,  1.60,  -5.2,  -2.5,  1.60, -21.8, 1.60);
addRail(  6.2,  1.60, -28.0,  17.8,  5.80, -28.0, 1.50);
addRail( 22.0,  5.80, -32.4,  22.0, 10.60, -50.6, 1.50);
addRail( 17.6, 10.60, -59.5,   6.8, 15.60, -64.5, 1.50);
addRail(  0.0, 15.60, -72.2,  -8.5, 19.40, -96.2, 1.50);
addRail(  0.0, 21.40,-110.2,   0.0, 26.60,-137.8, 1.50);
addRail(-20.4, 10.80,  -2.5, -31.5,  4.60, -21.0, 1.40);
addRail(-26.8,  4.60, -28.0,  -6.2,  1.60, -28.0, 1.50);
addRail(-34.0,  4.60, -35.2, -35.0, 13.40, -63.8, 1.50);
addRail(-36.8, 22.10, -73.8,  -6.5, 15.60, -66.0, 1.40);
addRail(-38.5, 22.10, -73.8, -34.0,  4.60, -32.0, 1.40);
addRail( 20.4,  7.50,  14.2,  36.5,  5.20,   4.5, 1.40);
addRail( 44.0,  5.20,  -9.8,  45.5, 12.60, -37.8, 1.50);
addRail( 46.8, 20.30, -50.0,  26.2, 10.60, -56.0, 1.40);
addRail( 44.0, 12.60, -54.2,  42.0, 19.00, -91.2, 1.50);
addRail( 43.0, 25.50,-101.0,   2.0, 21.40,-112.0, 1.40);
addRail( 40.0, 19.00,-104.8,  36.0, 23.80,-136.2, 1.50);
addRail( 30.2, 23.80,-142.0,   8.2, 26.60,-146.0, 1.50);
addRail( -6.0, 32.10,-148.5, -34.0, 20.40,-120.0, 1.40);
addRail(-36.0, 20.40,-113.2, -36.0, 13.40, -80.2, 1.40);
addRail( -3.8, 32.10,-148.5,  37.5, 19.00, -98.0, 1.40);
addRail( 46.8, 20.30, -50.0,   6.5, 15.60, -66.0, 1.40);
addRail(-29.5, 20.40,-120.0,  -2.0, 21.40,-112.0, 1.50);
addRail( 36.5,  5.20,  -8.5,  26.2,  5.80, -24.5, 1.50);
// 16 NEW Wires linking Nightclub, Opera House, Montmartre Windmill, Sky-Bridges & Tour d'Or Summit!
addRail(-20.4, 10.80,   1.4, -38.5,  5.60,  14.0, 1.40); // StartW -> Le Château Nightclub zipline
addRail(-48.5, 13.80,  25.5, -18.5,  1.60,  20.0, 1.40); // Nightclub DJ Loft -> StartRoof express return
addRail(-44.0,  5.60,   9.8, -36.0,  4.60, -21.0, 1.50); // Nightclub -> WestPlaza boulevard wire
addRail( 20.4,  7.50,  17.8,  36.5,  7.80,  26.5, 1.40); // StartE -> Opera House bridge wire
addRail( 46.5, 15.00,  34.0,  14.0,  1.60,  28.0, 1.40); // Opera Balcony -> StartRoof soaring zipline
addRail( 44.5,  7.80,  22.8,  44.5,  5.20,   5.8, 1.50); // Opera House -> EastTerrace boot-slide
addRail(-41.2, 22.10, -74.0, -58.5, 16.20, -54.0, 1.40); // WestClockTwr -> Montmartre Windmill zipline
addRail(-67.1, 26.40, -55.2, -36.0,  4.60, -28.0, 1.40); // 46.8m MEGA Windmill -> WestPlaza plunge!
addRail(-67.5, 26.40, -57.5, -39.0, 20.40,-114.0, 1.40); // 63.5m MEGA Windmill -> WestOverlook soaring zipline!
addRail( -8.0, 26.60,-152.0, -26.0, 26.20,-164.0, 1.50); // GoalRoof -> WestSkyBridge wire
addRail(  8.0, 26.60,-152.0,  26.0, 26.20,-164.0, 1.50); // GoalRoof -> EastSkyBridge wire
addRail(-26.0, 26.20,-169.0, -10.0, 30.40,-182.0, 1.50); // WestSkyBridge -> Citadel wire
addRail( 26.0, 26.20,-169.0,  10.0, 30.40,-182.0, 1.50); // EastSkyBridge -> Citadel wire
addRail(  1.2, 40.60,-186.2,   7.5, 26.60,-142.0, 1.40); // 46.8m Tour d'Or Summit -> GoalRoof express plunge!
addRail( -2.8, 40.60,-186.2, -36.0, 20.40,-120.0, 1.40); // 76.6m SKY-KING WEST ZIPLINE (from `Top`!)
addRail(  2.8, 40.60,-186.6,  40.0, 19.00, -98.0, 1.40); // 98.4m SKY-KING EAST MEGA ZIPLINE (from `Top`!)
// Clean Tightrope Quarter Web & Street Crossing Cables (zero tangled clutter!)
addRail(-24.2,   1.60,  -4.0, -28.0,  4.00,  -6.5, 1.40);
addRail(-30.5,   4.00, -12.0, -32.0,  4.60, -21.0, 1.40);
addRail(-19.5,  14.00, -79.0,  -6.8, 15.60, -68.0, 1.40);
addRail(-15.8,  14.00, -83.5,  -2.2, 17.40, -85.0, 1.40);
addRail(-53.5,  16.00, -79.2, -61.0, 16.20, -60.5, 1.40);
// === ZONE B: GRAND SKY-RUN LONG EXPRESS ZIPLINES & BOOT-SLIDES (7 soaring 28m-78m spans!) ===
addRail( 78.2,  19.80,  26.5,  50.0,  7.80,  28.0, 1.40); // Seine Observatory Tower -> Opera House 30m express!
addRail( 78.2,  19.80,  28.5,  20.0,  1.60,  22.0, 1.40); // Seine Observatory Tower -> Start Roof 61m mega-zipline!
addRail( 80.2,  26.20, -20.5,  76.0, 12.20,  18.0, 1.40); // Grand Promenade Tower -> Seine Observatory 41m express!
addRail( 80.2,  26.20, -24.5,  48.0,  5.20,  -2.0, 1.40); // Grand Promenade Tower -> East Terrace 44m speed-plunge!
addRail( 78.2,  35.40, -96.5,  78.0, 18.20, -34.0, 1.40); // Sky-Run Beacon Tower -> Grand Promenade 65m mega-slide!
addRail( 78.2,  35.40, -98.5,  46.0, 12.60, -46.0, 1.40); // Sky-Run Beacon Tower -> East Belfry 65m vista plunge!
addRail( 38.0,  26.20,-166.0,  76.0, 25.80, -88.0, 1.40); // East Sky-Bridge -> Sky-Run Beacon 86m high sky-cable!
// === GRAND COOPER VAULT INTERIOR CHASM FLANKING TIGHTROPES (angle cleanly onto Sanctum Bridge corners!) ===
addRail( 65.0,  27.20,-153.2,  69.5, 28.60,-170.0, 1.20); // Vault Interior West Tightrope -> Bridge West!
addRail( 87.0,  27.20,-153.2,  82.5, 28.60,-170.0, 1.20); // Vault Interior East Tightrope -> Bridge East!
// === COOPER VAULT APPROACH & GRAND ESCAPE EXPRESS ZIPLINES ===
addRail( 76.0,  26.00,-101.5,  76.0, 27.60,-118.2, 1.50); // SkyBeacon -> Cooper Vault Forecourt high-wire!
addRail(  8.5,  26.60,-146.0,  46.5, 26.20,-134.0, 1.50); // Goal Roof -> Vault West Bastion direct sky-wire!
addRail(  3.2,  40.60,-186.2,  66.5, 27.60,-126.0, 1.40); // 88m Tour d'Or Summit -> Cooper Vault Forecourt express zipline!
addRail( 38.5,  26.20,-166.0,  60.5, 37.40,-166.0, 1.40); // East Sky-Bridge -> Cooper Vault Roof high cable!
addRail( 76.0,  37.60,-142.0,  46.0, 12.60, -46.0, 1.40); // 104m VAULT ROOF GRAND ESCAPE ZIPLINE -> East Belfry!
addRail( 61.5,  37.60,-142.0,   4.0, 15.60, -66.0, 1.40); // 98m VAULT ROOF EXPRESS ESCAPE ZIPLINE -> Roof 4 -> Cooper Van!
// === NORTHWEST & SOUTHWEST EMPTY-SPACE INTERCONNECTED WIRES ===
addRail(-53.5,  16.00, -88.5, -62.0, 20.00,-116.0, 1.40); // TQ_West -> Montmartre North Bastion wire
addRail(-68.5,  27.60,-128.5, -38.0, 20.40,-120.0, 1.40); // NW Bastion Watchtower -> West Overlook zipline!
addRail(-64.0,  20.00,-132.5, -62.0, 25.80,-156.5, 1.40); // NW Bastion -> NW Observatory high-wire
addRail(-54.5,  25.80,-164.0, -38.5, 26.20,-166.0, 1.40); // NW Observatory -> West Sky-Bridge wire
addRail(-58.5,  25.80,-168.0, -10.5, 30.40,-184.0, 1.40); // NW Observatory -> Tour d'Or Citadel soaring cable!
addRail(-54.0,   5.60,  10.0, -62.0, 10.80,  -6.5, 1.40); // Le Château -> Château Bistro Terrace wire
addRail(-64.0,  10.80, -21.5, -66.0, 16.20, -43.5, 1.40); // Château Bistro Terrace -> Montmartre Windmill wire
addRail(-56.5,  10.80, -14.0, -38.0,  4.60, -24.0, 1.40); // Château Bistro Terrace -> West Plaza boot-slide!

// 4. Suspended Parisian Streetlamp Grapple-Swings (single-arc canyon pendulum vaults!)
const lampGlobeM=new T.MeshBasicMaterial({color:0xffe494});
const lampHaloM=new T.SpriteMaterial({map:sparkleTex,color:0xffdc78,transparent:true,opacity:0.42,blending:T.AdditiveBlending,depthWrite:false});
const hkChainG=new T.CylinderGeometry(0.032,0.032,4.8,6);
const hkCapG=new T.ConeGeometry(0.46,0.42,6);
const hkLanG=new T.CylinderGeometry(0.28,0.22,0.48,6);
const hkBaseG=new T.CylinderGeometry(0.20,0.08,0.16,6);
const hkRingG=new T.TorusGeometry(0.25,0.052,8,18);
const hkRingM=M(0xf0be2e,.30,.68);
const hkShortChainG = new T.CylinderGeometry(0.032, 0.032, 2.35, 6);
const fpFinG = new T.SphereGeometry(0.115, 8, 6);
const fpGoldM = M(0xf0be2e, .32, .65);
function addHookSuspension(hx, hy, hz){
  const topY = hy + 3.05;
  // 1. Check if directly over a solid rooftop -> erect a graceful Parisian wrought-iron courtyard arch rooted into the roof!
  let underRoof = null;
  for(const so of solids){
    if(!so.roof || so.disabled) continue;
    if(Math.abs(hx - so.x) <= so.hw - 0.5 && Math.abs(hz - so.z) <= so.hd - 0.5 && so.top < hy - 0.5){
      if(!underRoof || so.top > underRoof.top) underRoof = so;
    }
  }
  const addWire=(ax,ay,az,bx,by,bz)=>{
    const a=new T.Vector3(ax,ay,az), b=new T.Vector3(bx,by,bz);
    const d=b.clone().sub(a), len=d.length();
    if(len < 0.2) return;
    const m=new T.Mesh(_rlCableG, cableM);
    m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.y=len;
    m.quaternion.setFromUnitVectors(_upY, d.divideScalar(len));
    world.add(freezeObj(m));
  };
  const addMast=(mx, botY, topMastY, mz)=>{
    const h = Math.max(0.5, Math.min(12.0, topMastY - botY));
    const p = new T.Mesh(_rlPostG, ironM);
    p.position.set(mx, botY + h*0.5, mz); p.scale.set(0.82, h, 0.82);
    world.add(freezeObj(p));
    const fin = new T.Mesh(fpFinG, fpGoldM); fin.position.set(mx, botY + h + 0.06, mz); world.add(freezeObj(fin));
  };
  if(underRoof){
    const rY = underRoof.top;
    const span = Math.min(4.0, Math.max(2.4, Math.min(underRoof.hw, underRoof.hd) - 1.2));
    const useX = underRoof.hw >= underRoof.hd;
    const p1x = hx - (useX?span:0), p1z = hz - (useX?0:span);
    const p2x = hx + (useX?span:0), p2z = hz + (useX?0:span);
    addMast(p1x, rY, topY + 0.35, p1z);
    addMast(p2x, rY, topY + 0.35, p2z);
    addWire(p1x, topY + 0.28, p1z, hx, topY, hz);
    addWire(p2x, topY + 0.28, p2z, hx, topY, hz);
    return;
  }
  // 2. Over a Parisian alley/boulevard -> find flanking roofs along X or Z and string a real overhead catenary cable between them!
  const findPair=(axisX)=>{
    let nNeg=null, nPos=null, dNeg=1e9, dPos=1e9;
    for(const so of solids){
      if(!so.roof || so.disabled) continue;
      if(axisX){
        if(Math.abs(hz - so.z) > so.hd + 3.5) continue;
        const eR = so.x + so.hw, eL = so.x - so.hw;
        if(eR <= hx + 0.4 && (hx - eR) < dNeg){dNeg = hx - eR; nNeg = {so, ax:eR - 0.15, az:Math.max(so.z-so.hd+0.5, Math.min(so.z+so.hd-0.5, hz))};}
        if(eL >= hx - 0.4 && (eL - hx) < dPos){dPos = eL - hx; nPos = {so, ax:eL + 0.15, az:Math.max(so.z-so.hd+0.5, Math.min(so.z+so.hd-0.5, hz))};}
      } else {
        if(Math.abs(hx - so.x) > so.hw + 3.5) continue;
        const eF = so.z + so.hd, eB = so.z - so.hd;
        if(eF <= hz + 0.4 && (hz - eF) < dNeg){dNeg = hz - eF; nNeg = {so, ax:Math.max(so.x-so.hw+0.5, Math.min(so.x+so.hw-0.5, hx)), az:eF - 0.15};}
        if(eB >= hz - 0.4 && (eB - hz) < dPos){dPos = eB - hz; nPos = {so, ax:Math.max(so.x-so.hw+0.5, Math.min(so.x+so.hw-0.5, hx)), az:eB + 0.15};}
      }
    }
    if(nNeg && nPos && dNeg < 24 && dPos < 24) return {a:nNeg, b:nPos, score:dNeg + dPos};
    return null;
  };
  const px = findPair(true), pz = findPair(false);
  const pair = (px && pz) ? (px.score <= pz.score ? px : pz) : (px || pz);
  if(pair){
    for(const end of [pair.a, pair.b]){
      const ancY = Math.max(topY + 0.75, end.so.top + 0.9);
      if(ancY > end.so.top + 0.25) addMast(end.ax, end.so.top, ancY, end.az);
      addWire(end.ax, ancY - 0.08, end.az, hx, topY, hz);
    }
    return;
  }
  // 3. Fallback: tall street-level Parisian gooseneck mast rooted cleanly into cobblestone floor (`STREET_Y`)!
  addMast(hx + 2.4, STREET_Y, topY + 0.85, hz);
  addWire(hx + 2.4, topY + 0.75, hz, hx, topY, hz);
  const arm = new T.Mesh(new T.BoxGeometry(2.5, 0.10, 0.10), ironM);
  arm.position.set(hx + 1.2, topY + 0.12, hz); world.add(arm);
}
function addLampHook(x, y, z, interiorCeilY=null){
  const g=new T.Group(); g.position.set(x, y, z); world.add(g);
  if(interiorCeilY !== null){
    const cLen = Math.max(0.5, interiorCeilY - (y + 0.72));
    const chain=new T.Mesh(new T.CylinderGeometry(0.036, 0.036, cLen, 6), ironM);
    chain.position.y = 0.72 + cLen*0.5; g.add(chain);
  } else {
    const chain=new T.Mesh(hkShortChainG,ironM); chain.position.y=1.90; g.add(chain);
  }
  const cap=new T.Mesh(hkCapG,ironM); cap.position.y=0.72; g.add(cap);
  const lantern=new T.Mesh(hkLanG,lampGlobeM); lantern.position.y=0.38; g.add(lantern);
  const halo=new T.Sprite(lampHaloM); halo.position.y=0.36; halo.scale.setScalar(1.95); g.add(halo);
  const base=new T.Mesh(hkBaseG,ironM); base.position.y=0.08; g.add(base);
  const ring=new T.Mesh(hkRingG,hkRingM); ring.position.y=-0.22; g.add(ring);
  if(interiorCeilY === null) addHookSuspension(x, y, z);
  const ringPos=new T.Vector3(x, y-0.22, z);
  const id='hook_'+hooks.length;
  hooks.push({id, pos:ringPos, g, ring, ph:hooks.length*0.95});
  sparkleAnims.push({type:'spireOrb', pos:ringPos.clone(), ang:0, ph:hooks.length*1.3});
  sparkleAnims.push({type:'spireOrb', pos:ringPos.clone(), ang:Math.PI, ph:hooks.length*1.3 + 1});
}
// 20 Clean, Intentional Canyon Grapple-Swings (zero rooftop-blocking pole clutter!)
[
  [-29.5,  9.6,   17.0],
  [ 29.5, 10.6,   25.0],
  [  3.0,  7.6,  -13.5],
  [-17.0,  8.8,  -28.0],
  [ 33.5, 10.6,  -14.5],
  [-18.5, 19.8,  -68.5],
  [ 23.5, 19.6,  -54.0],
  [-18.0, 29.2, -133.0],
  [ 18.5, 30.8, -144.0],
  [  0.0, 34.4, -166.5],
  [  0.0,  8.2,  -42.0],
  [ -4.5, 22.8,  -91.5],
  [  4.5, 26.8, -119.0],
  [-35.5, 12.2,  -44.0],
  [-51.5, 19.6,  -56.0],
  [ 45.0, 14.2,  -20.0],
  [-30.0,  9.2,  -15.5],
  [ 62.5, 16.2,   24.0],
  [ 62.5, 22.4,  -28.0],
  [ 60.5, 29.8,  -94.0],
  // Cooper Vault & Clockwork Archive Interior Ceiling Pendulum Hooks!
  [ 76.0, 32.0, -161.5, 36.2],
  [ 78.0, 12.8,  -28.0, 16.8],
  [-33.2, -0.2,  -25.2,  3.2], // Palais d'Art Museum Chandelier Hook South
  [-30.2, -0.2,  -29.8,  3.2], // Palais d'Art Museum Chandelier Hook East
  // Cooper Vault Approach & Expanded Western Canyon Hooks
  [ 76.0, 31.2, -109.5],
  [ 61.0, 31.0, -130.0],
  [ 49.0, 31.6, -164.0],
  [-63.0, 26.8, -144.5],
  [-46.5, 30.8, -165.0],
  [-65.0, 17.8,  -32.5]
].forEach(h=>addLampHook(...h));

// 5. 14 Classic Sly Cooper Horizontal Parisian Flagpole Spin-Bars (360° gymnastic wall-pole swings + fluttering pennants!)
const flagpoles=[];
const fpBarG = new T.CylinderGeometry(0.052, 0.058, 2.25, 8); fpBarG.rotateZ(Math.PI/2);
const fpBrkG = new T.BoxGeometry(0.18, 0.34, 0.24);
const fpFlagG = new T.PlaneGeometry(0.88, 0.56, 4, 1);
const fpFlagMats = [
  applyMoonRim(new T.MeshToonMaterial({color:0x2b5ce0,gradientMap:celGrad4,side:T.DoubleSide}), 0.32),
  applyMoonRim(new T.MeshToonMaterial({color:0xd43848,gradientMap:celGrad4,side:T.DoubleSide}), 0.32),
  applyMoonRim(new T.MeshToonMaterial({color:0xe8b62c,gradientMap:celGrad4,side:T.DoubleSide}), 0.36)
];
const fpBraceG = new T.CylinderGeometry(0.032, 0.036, 0.86, 6);
const fpBaseG  = new T.BoxGeometry(0.28, 0.20, 0.28);
function addFlagpole(x, y, z, nx, nz, ci=0, baseY=null){
  const g=new T.Group(); g.position.set(x, y, z);
  g.rotation.y = Math.atan2(-nz, nx);
  world.add(g);
  if(baseY !== null){
    // Rooftop-edge Parisian parapet stanchion post firmly bolted down into the roof deck (ZERO floating!)
    const postH = Math.max(0.6, (y - baseY) + 0.36);
    const post = new T.Mesh(new T.CylinderGeometry(0.078, 0.105, postH, 8), ironM);
    post.position.set(-0.04, 0.22 - postH*0.5, 0); post.castShadow=true; g.add(post);
    const foot = new T.Mesh(fpBaseG, ironM);
    foot.position.set(-0.04, (baseY - y) + 0.08, 0); g.add(foot);
    const topCap = new T.Mesh(fpFinG, fpGoldM);
    topCap.position.set(-0.04, 0.26, 0); g.add(topCap);
  }
  // Heavy iron mounting flange embedded slightly (-0.04) into wall/stanchion + angled under-brace strut!
  const brk = new T.Mesh(fpBrkG, ironM); brk.position.set(0.02, 0, 0); g.add(brk);
  const brace = new T.Mesh(fpBraceG, ironM);
  brace.position.set(0.30, -0.32, 0); brace.rotation.z = -0.76; g.add(brace);
  const bar = new T.Mesh(fpBarG, ironLightM); bar.position.set(1.12, 0, 0); bar.castShadow=true; g.add(bar);
  const fin = new T.Mesh(fpFinG, fpGoldM); fin.position.set(2.26, 0, 0); g.add(fin);
  const flag = new T.Mesh(fpFlagG, fpFlagMats[ci%3]);
  flag.position.set(1.62, -0.32, 0);
  g.add(flag);
  const axis = new T.Vector3(nx, 0, nz).normalize();
  const grabPos = new T.Vector3(x + nx*1.25, y, z + nz*1.25);
  const id = 'bar_' + flagpoles.length;
  flagpoles.push({id, g, flag, pos:grabPos, axis, nx, nz, ph:flagpoles.length*1.1});
  sparkleAnims.push({type:'spireOrb', pos:grabPos.clone(), ang:0, ph:flagpoles.length*1.5});
  sparkleAnims.push({type:'spireOrb', pos:grabPos.clone(), ang:Math.PI, ph:flagpoles.length*1.5 + 1});
}
[
  [-16.10,  7.2,   0.5,  1,  0, 0, null], // StartW Penthouse wall-bolted
  [ 16.30,  4.8,  15.0, -1,  0, 1, null], // StartE Lookout wall-bolted
  [ -6.50,  1.6,  -6.0,  0, -1, 2,  0.0], // StartRoof North parapet stanchion
  [  7.00,  2.2, -28.0,  1,  0, 0,  0.0], // Roof1 East parapet stanchion
  [ 22.00,  6.8, -33.0,  0, -1, 1,  4.4], // Roof2 North parapet stanchion
  [ 17.00, 11.4, -56.0, -1,  0, 2,  9.2], // Roof3 West parapet stanchion
  [-26.00,  5.6, -28.0,  1,  0, 0,  3.2], // WestPlaza East parapet stanchion
  [-36.50, 17.4, -74.8,  1,  0, 1, null], // WestClock Tower wall-bolted
  [ 35.50,  6.2,  -2.0, -1,  0, 2,  3.8], // EastTerrace West parapet stanchion
  [ 46.60, 16.2, -48.8, -1,  0, 0, null], // EastBell Tower wall-bolted
  [-36.00,  6.8,  17.5,  1,  0, 1,  4.2], // Le Château East parapet stanchion
  [ 35.00,  8.8,  29.5, -1,  0, 0,  6.4], // Opera West parapet stanchion
  [-57.00, 17.6, -52.0,  1,  0, 1, 14.8], // Windmill East parapet stanchion
  [ -3.60, 28.4,-149.5,  1,  0, 2, null], // Goal Lookout Tower wall-bolted
  // Tightrope Quarter Dense Alley Spin-Bars (4 — anchored squarely onto new alley roofs/walls!)
  [-34.50,  4.8,  -8.5, -1,  0, 0,  2.6], // TQ_South West parapet stanchion
  [-15.25, 14.8, -83.5,  1,  0, 2, 12.6], // TQ_North East parapet stanchion
  [-58.00, 16.8, -84.0, -1,  0, 0, 14.6], // TQ_West West parapet stanchion
  // Grand Sky-Run Vista Tower Wall-Bolted Spin-Bars (2)
  [ 78.10, 16.4,  28.5, -1,  0, 1, null], // Seine Observatory Tower West wall-bolted
  [ 80.10, 22.8, -22.5, -1,  0, 2, null], // Grand Promenade Tower West wall-bolted
  // Cooper Vault Interior Flanking Chasm Wall Spin-Bars (fling straight onto Upper Treasure Balconies!)
  [ 61.00, 29.4,-166.5,  1,  0, 2, null],
  [ 91.00, 29.4,-166.5, -1,  0, 2, null],
  // Vault West Bastion & NW Bastion Spin-Bars
  [ 58.00, 27.6,-134.0,  1,  0, 0, 24.8],
  [-66.10, 23.2,-128.5,  1,  0, 1, null]
].forEach(fp=>addFlagpole(...fp));

// --- Place 16 Climbable Pipes ---
addPipe(-15.95,  0.2,  9.75,  -0.5,  1, 0, -17.2,  9.65,  -0.5);
addPipe( 16.15,  0.2,  6.35,  16.0, -1, 0,  17.4,  6.25,  16.0);
addPipe( 16.55, -0.5,  4.55, -26.0, -1, 0,  17.8,  4.45, -26.0);
addPipe( 22.00,  3.8,  9.35, -49.55, 0, 1,  22.0,  9.25, -51.0);
addPipe(  7.95,  8.6, 14.35, -63.0,  1, 0,   6.5, 14.25, -63.0);
addPipe(  4.50, 19.2, 25.35,-136.55, 0, 1,   4.5, 25.25,-138.0);
addPipe(-36.35, 12.2, 20.95, -76.0,  1, 0, -37.7, 20.85, -76.0);
addPipe( 35.05, -0.5,  3.95,   2.0, -1, 0,  36.4,  3.85,   2.0);
addPipe( 46.45, 11.4, 19.15, -50.0, -1, 0,  47.8, 19.05, -50.0);
addPipe( 42.65, 17.8, 24.35,-101.0, -1, 0,  44.0, 24.25,-101.0);
addPipe( -3.45, 25.4, 30.95,-150.5,  1, 0,  -4.8, 30.85,-150.5);
// 5 NEW Climbable Pipes for Nightclub, Opera House, Windmill, Citadel & Tour d'Or Summit!
addPipe(-47.95,  4.4, 12.55,  25.5,  1, 0, -49.3, 12.45,  25.5);
addPipe( 45.75,  6.6, 13.75,  35.5, -1, 0,  47.2, 13.65,  35.5);
addPipe(-66.85, 15.0, 25.15, -55.5,  1, 0, -68.2, 25.05, -55.5);
addPipe(  0.00, 29.2, 39.35,-185.65, 0, 1,   0.0, 39.25,-187.2);
addPipe( -6.00, 24.0, 29.15,-175.55, 0, 1,  -6.0, 29.05,-177.2);
// 8 Street-Level-to-Roof Climbable Drainpipes (walk up on street & press USE/F to climb right back up!)
addPipe(-24.40, -9.4,  0.15,  22.0, -1,  0, -22.8,  0.10,  22.0); // Street West -> Start Roof
addPipe( 24.40, -9.4,  0.15,  10.0,  1,  0,  22.8,  0.10,  10.0); // Street East -> Start Roof
addPipe(  0.00, -9.4,  0.15,  -6.40, 0, -1,   0.0,  0.10,  -4.8); // Grand Blvd -> Start Roof North
addPipe(  0.00, -9.4,  0.15, -20.60, 0,  1,   0.0,  0.10, -22.2); // Grand Blvd -> Roof 1 South
addPipe(-25.60, -9.4,  3.35, -22.5,  1,  0, -27.2,  3.30, -22.5); // West Blvd -> Palais d'Art Roof
addPipe( 35.10, -9.4,  3.95,  -2.0, -1,  0,  36.8,  3.90,  -2.0); // East Ave -> East Terrace
addPipe(-35.60, -9.4,  4.35,  16.0,  1,  0, -37.2,  4.30,  16.0); // Château Alley -> Le Château
addPipe( 34.60, -9.4,  6.55,  28.0, -1,  0,  36.2,  6.50,  28.0); // Opera Alley -> Opera House
// 16 ADDITIONAL Street-to-Roof Climbable Drainpipes (24 street pipes total — ALWAYS a nearby climb-up wherever you drop!)
addPipe(  0.00, -9.4,  0.15,  38.40,  0,  1,   0.0,  0.10,  36.8);
addPipe( 16.60, -9.4,  4.55, -28.00, -1,  0,  18.2,  4.50, -28.0);
addPipe( 16.60, -9.4,  9.35, -56.00, -1,  0,  18.2,  9.30, -56.0);
addPipe(  7.90, -9.4, 14.35, -66.00,  1,  0,   6.2, 14.30, -66.0);
addPipe(-27.60, -9.4, 12.15, -76.50,  1,  0, -29.2, 12.10, -76.5);
addPipe(-28.10, -9.4, 19.15,-120.00,  1,  0, -29.8, 19.10,-120.0);
addPipe( 37.60, -9.4, 11.35, -46.00, -1,  0,  39.2, 11.30, -46.0);
addPipe( 34.10, -9.4, 17.75, -98.00, -1,  0,  35.8, 17.70, -98.0);
addPipe(-56.60, -9.4, 14.95, -52.00,  1,  0, -58.2, 14.90, -52.0);
addPipe( -9.40, -9.4, 25.35,-146.00, -1,  0,  -7.8, 25.30,-146.0);
// Grand Sky-Run Vista Tower Climbable Pipes & Street Access Drainpipes
addPipe( 77.95, 11.0, 18.75,  28.5, -1,  0,  79.4, 18.65,  28.5); // Seine Observatory Tower pipe
addPipe( 79.95, 17.0, 25.15, -22.5, -1,  0,  81.4, 25.05, -22.5); // Grand Promenade Tower pipe
addPipe( 77.85, 24.6, 34.35, -98.5, -1,  0,  79.4, 34.25, -98.5); // Sky-Run Beacon Tower pipe
addPipe( 67.60, -9.4, 10.95,  24.0, -1,  0,  69.2, 10.90,  24.0); // Street -> Seine Observatory
addPipe( 69.60, -9.4, 16.95, -28.0, -1,  0,  71.2, 16.90, -28.0); // Street -> Grand Promenade
addPipe( 67.60, -9.4, 24.55, -94.0, -1,  0,  69.2, 24.50, -94.0); // Street -> Sky-Run Beacon
// Cooper Vault Exterior Drainpipes & Roof Access Pipe
addPipe( 63.60, -9.4, 26.15,-126.0, -1,  0,  65.2, 26.10,-126.0); // Street -> Cooper Vault Forecourt
addPipe( 66.50, 26.2, 36.35,-140.65, 0,  1,  66.5, 36.30,-142.4); // Forecourt -> Cooper Vault Roof Deck
// Northwest & Southwest Expansion Drainpipes & Watchtower Pipe
addPipe(-65.95, 18.8, 26.35,-128.5,  1,  0, -67.4, 26.25,-128.5); // NW Bastion Watchtower pipe
addPipe(-55.60, -9.4, 18.75,-124.0,  1,  0, -57.2, 18.70,-124.0); // Street -> NW Bastion
addPipe(-53.60, -9.4, 24.55,-164.0,  1,  0, -55.2, 24.50,-164.0); // Street -> NW Observatory
addPipe(-55.60, -9.4,  9.55, -14.0,  1,  0, -57.2,  9.50, -14.0); // Street -> Château Bistro Terrace

for(const vp of vPipeQueue) addPipe(...vp);
// SINGLE-DRAW-CALL GPU BATCHED BLUE SPARKLES (replaces ~450 individual Sprite draw calls with 1 Points draw call!)
const sparkleGeo = (()=>{
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(sparkleAnims.length * 3), 3));
  return g;
})();
const sparklePoints = new T.Points(
  sparkleGeo,
  new T.PointsMaterial({map:sparkleTex, color:0x52c8ff, size:0.62, sizeAttenuation:true, transparent:true, opacity:0.86, blending:T.AdditiveBlending, depthWrite:false})
);
sparklePoints.frustumCulled = false;
world.add(sparklePoints);

// 3D Blue Lock-On Indicator Halo
const lockHalo=new T.Group();
{
  const r1=new T.Mesh(new T.RingGeometry(.20,.28,24),new T.MeshBasicMaterial({color:0x4cc8ff,transparent:true,opacity:.72,side:T.DoubleSide,depthWrite:false}));
  r1.rotation.x=-Math.PI/2;
  const star=new T.Sprite(new T.SpriteMaterial({map:sparkleTex,color:0x8ce6ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  star.scale.setScalar(0.56);
  lockHalo.add(r1,star);
  lockHalo.visible=false;
  scene.add(lockHalo);
}
const snapBurst=new T.Sprite(new T.SpriteMaterial({map:sparkleTex,color:0x7ce6ff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));
snapBurst.scale.setScalar(0.1);
scene.add(snapBurst);
const zipSpark=new T.Sprite(new T.SpriteMaterial({map:sparkleTex,color:0xffdc66,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));
zipSpark.scale.setScalar(0.55);
scene.add(zipSpark);
const bootSpark=new T.Sprite(new T.SpriteMaterial({map:sparkleTex,color:0x78e8ff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));
bootSpark.scale.setScalar(0.50);
scene.add(bootSpark);
// Glowing Emerald-Gold Triple-Jump Aerial Shockwave Ring!
const tripleRing=new T.Mesh(
  new T.RingGeometry(.28,.62,28),
  new T.MeshBasicMaterial({color:0x58ff9a,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
);
tripleRing.rotation.x=-Math.PI/2;
scene.add(tripleRing);

  Object.assign(G, {
    springs,
    spires, rails, pipes, hooks, flagpoles,
    freezeObj, addSpire, addRail, addPipe, addHookSuspension, addLampHook, addFlagpole,
    sparkleGeo, sparklePoints, lockHalo, snapBurst, zipSpark, bootSpark, tripleRing,
  });
}
