// Sloppy Sly — Smashable Laser Vaults, Grand Cooper Vault, Clockwork Archive & Palais d'Art Museum
export function buildInteriors(G) {
  const {
    T, scene, world, solids, mesh, STREET_Y, WALLS,
    celGrad4, applyMoonRim, M, addInkOutline, makeSlateDeckMat, parapetCopingM, facade, makeVaultFloorMat, makeCooperCrestTex, makePaintingTex,
    sparkleTex, addSpinGear,
    vPipeQueue, vSpringQueue, sparkleAnims,
  } = G;

// ---------- 3 Smashable Skylight Interiors (Le Château Noir, Parisienne Opera & Tour d'Or Laser Vaults!) ----------
const vaults=[];
const vaultLight=new T.PointLight(0xffd89c, 0, 18, 1.5);
scene.add(vaultLight);

function roofWithVault(rx, rz, rw, rd, top, ci, hx, hz, hw, hd, vx, vz, vw, vd, cfg){
  const fm=facade(WALLS[ci%5], Math.max(rw,rd), 60);
  const deckM=M(0x59607a,.9), cm=M(0x8a92b0,.8);
  const rMinX=rx-rw/2-0.25, rMaxX=rx+rw/2+0.25, rMinZ=rz-rd/2-0.25, rMaxZ=rz+rd/2+0.25;
  const hMinX=hx-hw/2, hMaxX=hx+hw/2, hMinZ=hz-hd/2, hMaxZ=hz+hd/2;
  const vMinX=vx-vw/2, vMaxX=vx+vw/2, vMinZ=vz-vd/2, vMaxZ=vz+vd/2;
  const floorY = top - 5.4;

  const fT=0.50;
  mesh(new T.BoxGeometry(rw, 60, fT), fm, rx, top-30.4, rz - rd/2 + fT/2, false);
  mesh(new T.BoxGeometry(rw, 60, fT), fm, rx, top-30.4, rz + rd/2 - fT/2, false);
  mesh(new T.BoxGeometry(fT, 60, rd-fT*2), fm, rx - rw/2 + fT/2, top-30.4, rz, false);
  mesh(new T.BoxGeometry(fT, 60, rd-fT*2), fm, rx + rw/2 - fT/2, top-30.4, rz, false);
  mesh(new T.BoxGeometry(rw-0.2, 54, rd-0.2), fm, rx, floorY-27.5, rz, false);
  [[0,rd/2+.1,rw+.5,.3],[0,-rd/2-.1,rw+.5,.3],[rw/2+.1,0,.3,rd+.5],[-rw/2-.1,0,.3,rd+.5]].forEach(a=>mesh(new T.BoxGeometry(a[2],.22,a[3]),cm,rx+a[0],top+.11,rz+a[1],false));

  function addDeckSlab(x0, x1, z0, z1){
    const sw=x1-x0, sd=z1-z0;
    if(sw<0.1 || sd<0.1) return null;
    const cx=(x0+x1)*0.5, cz=(z0+z1)*0.5;
    mesh(new T.BoxGeometry(sw, 0.44, sd), makeSlateDeckMat(sw, sd), cx, top-0.22, cz, false);
    const sObj={x:cx, z:cz, hw:sw*0.5, hd:sd*0.5, top, bottom:top-0.75, roof:true};
    solids.push(sObj);
    return sObj;
  }
  const wSlab = addDeckSlab(rMinX, hMinX, rMinZ, rMaxZ);
  addDeckSlab(hMaxX, rMaxX, rMinZ, rMaxZ);
  addDeckSlab(hMinX, hMaxX, rMinZ, hMinZ);
  addDeckSlab(hMinX, hMaxX, hMaxZ, rMaxZ);
  const addSkirt=(x0,x1,z0,z1)=>{
    const sw=x1-x0, sd=z1-z0;
    if(sw<0.2 || sd<0.2) return;
    solids.push({x:(x0+x1)*0.5, z:(z0+z1)*0.5, hw:sw*0.5, hd:sd*0.5, top:top-0.75, bottom:top-60});
  };
  addSkirt(rMinX, vMinX, rMinZ, rMaxZ);
  addSkirt(vMaxX, rMaxX, rMinZ, rMaxZ);
  addSkirt(vMinX, vMaxX, rMinZ, vMinZ);
  addSkirt(vMinX, vMaxX, vMaxZ, rMaxZ);
  if(cfg.isCitadel) G.citadelRoofSolid = wSlab;

  const curbM=M(0x646c88,.75);
  const cT=0.22, cH=0.52;
  mesh(new T.BoxGeometry(hw+cT*2, cH, cT), curbM, hx, top+cH/2, hMinZ-cT/2, false);
  mesh(new T.BoxGeometry(hw+cT*2, cH, cT), curbM, hx, top+cH/2, hMaxZ+cT/2, false);
  mesh(new T.BoxGeometry(cT, cH, hd), curbM, hMinX-cT/2, top+cH/2, hz, false);
  mesh(new T.BoxGeometry(cT, cH, hd), curbM, hMaxX+cT/2, top+cH/2, hz, false);
  const glassMat=new T.MeshStandardMaterial({color:cfg.tint,emissive:cfg.em,emissiveIntensity:0.62,roughness:0.18,metalness:0.25,transparent:true,opacity:0.84});
  const glassMesh=mesh(new T.BoxGeometry(hw-0.08, 0.24, hd-0.08), glassMat, hx, top+0.44, hz, false);
  const bar1=new T.Mesh(new T.BoxGeometry(hw-0.12, 0.28, 0.08), curbM);
  const bar2=new T.Mesh(new T.BoxGeometry(0.08, 0.28, hd-0.12), curbM);
  glassMesh.add(bar1, bar2);
  const lidSolid={x:hx, z:hz, hw:hw*0.5+0.12, hd:hd*0.5+0.12, top:top+0.56, bottom:top, disabled:false, skylightLid:true};
  solids.push(lidSolid);

  const vGrp=new T.Group(); world.add(vGrp);
  const wallM=M(cfg.wallCol, .82), trimNeonM=new T.MeshBasicMaterial({color:cfg.trimCol});
  const flrHex='#'+cfg.floorCol.toString(16).padStart(6,'0'), accHex='#'+cfg.trimCol.toString(16).padStart(6,'0');
  const flrM=makeVaultFloorMat(flrHex, accHex, vw, vd);
  const flrMesh=new T.Mesh(new T.BoxGeometry(vw+0.8, 0.5, vd+0.8), flrM);
  flrMesh.position.set(vx, floorY-0.25, vz); flrMesh.receiveShadow=true; vGrp.add(flrMesh);
  solids.push({x:vx, z:vz, hw:vw*0.5+0.4, hd:vd*0.5+0.4, top:floorY, bottom:floorY-2.2, interior:true});
  solids.push({x:vx, z:vz, hw:vw*0.5+0.4, hd:vd*0.5+0.4, top:floorY-2.2, bottom:top-60});
  const wH=5.4, wT=0.45;
  const addVWall=(wx, wz, ww, wd)=>{
    const wm=new T.Mesh(new T.BoxGeometry(ww, wH, wd), wallM);
    wm.position.set(wx, floorY+wH*0.5, wz); wm.receiveShadow=true; vGrp.add(wm);
    solids.push({x:wx, z:wz, hw:ww*0.5, hd:wd*0.5, top:top, bottom:floorY, interior:true});
  };
  addVWall(vx, vMinZ-wT/2, vw+wT*2, wT);
  addVWall(vx, vMaxZ+wT/2, vw+wT*2, wT);
  addVWall(vMinX-wT/2, vz, wT, vd);
  addVWall(vMaxX+wT/2, vz, wT, vd);
  // Steel skylight shaft collar framing the ceiling opening cleanly from inside!
  const shaftFrameM=M(0x3a425c, .55, .45);
  for(const [sx,sz,sw,sd] of [[hx,hMinZ-0.08,hw+0.24,0.16],[hx,hMaxZ+0.08,hw+0.24,0.16],[hMinX-0.08,hz,0.16,hd],[hMaxX+0.08,hz,0.16,hd]]){
    const sf=new T.Mesh(new T.BoxGeometry(sw, 0.46, sd), shaftFrameM); sf.position.set(sx, top-0.24, sz); vGrp.add(sf);
  }
  for(const [sx,sz,sw,sd] of [[vx,vMinZ+0.05,vw-0.2,0.08],[vx,vMaxZ-0.05,vw-0.2,0.08],[vMinX+0.05,vz,0.08,vd-0.2],[vMaxX-0.05,vz,0.08,vd-0.2]]){
    const st=new T.Mesh(new T.BoxGeometry(sw, 0.14, sd), trimNeonM); st.position.set(sx, floorY+0.28, sz); vGrp.add(st);
    const st2=new T.Mesh(new T.BoxGeometry(sw, 0.10, sd), trimNeonM); st2.position.set(sx, floorY+3.8, sz); vGrp.add(st2);
  }
  const shaftBeam=new T.Mesh(
    new T.CylinderGeometry(Math.min(hw,hd)*0.44, Math.min(hw,hd)*0.56, 5.2, 12, 1, true),
    new T.MeshBasicMaterial({color:cfg.tint,transparent:true,opacity:0.0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
  );
  shaftBeam.position.set(hx, floorY+2.6, hz); vGrp.add(shaftBeam);
  // Glowing upward exit chevrons guiding Sly cleanly to both the Exit Spring Pad and Exit Pipe!
  const exitInds=[];
  const chevMat=new T.MeshBasicMaterial({color:0x66f0ff,transparent:true,opacity:0.78});
  const chevGeo=new T.ConeGeometry(0.24, 0.42, 4);
  for(const [ex,ey,ez] of [[hx+hw*0.26, floorY+2.0, hz], [hMinX+0.42, floorY+2.5, hz]]){
    const ch=new T.Mesh(chevGeo, chevMat); ch.position.set(ex, ey, ez); vGrp.add(ch);
    exitInds.push({m:ch, baseY:ey});
  }

  const safeG=new T.Group(); safeG.position.set(cfg.safeX, floorY, cfg.safeZ); vGrp.add(safeG);
  const ped=new T.Mesh(new T.BoxGeometry(1.75, 0.32, 1.55), M(0x30364c,.6,.3)); ped.position.y=0.16; safeG.add(ped);
  const sBody=new T.Mesh(new T.BoxGeometry(1.36, 1.38, 1.18), M(0x28324c,.4,.55)); sBody.position.y=1.01; sBody.castShadow=true; addInkOutline(sBody, 0.018); safeG.add(sBody);
  const sTrim=new T.Mesh(new T.BoxGeometry(1.42, 0.16, 1.24), M(0xe8b82c,.3,.6)); sTrim.position.y=1.64; safeG.add(sTrim);
  const sDoor=new T.Group(); sDoor.position.set(-0.62, 1.01, 0.60); safeG.add(sDoor);
  const sDoorM=new T.Mesh(new T.BoxGeometry(1.24, 1.24, 0.12), M(0x3a4464,.35,.55)); sDoorM.position.x=0.62; addInkOutline(sDoorM, 0.014); sDoor.add(sDoorM);
  const sDial=new T.Mesh(new T.TorusGeometry(0.24, 0.055, 6, 14), M(0xf2c434,.25,.7)); sDial.position.set(0.62, 0, 0.08); sDoor.add(sDial);
  const sGem=new T.Mesh(new T.OctahedronGeometry(0.18, 0), new T.MeshBasicMaterial({color:cfg.trimCol})); sGem.position.set(0.62, 0, 0.11); sDoor.add(sGem);
  const sLoot=new T.Mesh(new T.OctahedronGeometry(0.32, 0), new T.MeshBasicMaterial({color:0xffe466})); sLoot.position.set(0, 1.02, 0.05); safeG.add(sLoot);
  solids.push({x:cfg.safeX, z:cfg.safeZ, hw:0.78, hd:0.68, top:floorY+1.68, bottom:floorY, interior:true});

  const laserMat=new T.MeshBasicMaterial({color:cfg.laserCol,transparent:true,opacity:0.88,blending:T.AdditiveBlending});
  const emitM=M(0x23283c,.45,.6), railTrackM=M(0x383f58,.5,.5);
  const lasers=[];
  const makeSweepEmitter=(iy, spd, ph, minZ, maxZ, len)=>{
    // Wall-mounted horizontal guide rails on left/right walls + sliding emitter carriages so sweeping beams never float!
    for(const sx of [vMinX+0.08, vMaxX-0.08]){
      const trk=new T.Mesh(new T.BoxGeometry(0.10, 0.14, vd-1.2), railTrackM); trk.position.set(sx, floorY+iy, vz); vGrp.add(trk);
    }
    const grp=new T.Group(); grp.position.set(vx, floorY+iy, vz); vGrp.add(grp);
    const bm=new T.Mesh(new T.CylinderGeometry(0.055,0.055,len,8), laserMat); bm.rotation.z=Math.PI/2; grp.add(bm);
    for(const side of [-1,1]){
      const cap=new T.Mesh(new T.BoxGeometry(0.24, 0.28, 0.28), emitM); cap.position.x = side*(vw*0.5 - 0.12); grp.add(cap);
      const lens=new T.Mesh(new T.SphereGeometry(0.09,6,6), laserMat); lens.position.x = side*(vw*0.5 - 0.24); grp.add(lens);
    }
    lasers.push({type:'sweepZ', mesh:grp, cx:vx, minZ, maxZ, y:floorY+iy, halfLen:len*0.5, spd, ph, curZ:vz});
  };
  if(cfg.laserType==='rotCross'){
    const hub=new T.Group(); hub.position.set(vx, floorY, vz); vGrp.add(hub);
    const post=new T.Mesh(new T.CylinderGeometry(0.22,0.28,1.55,10), emitM); post.position.y=0.775; addInkOutline(post,0.012); hub.add(post);
    const len=vw-1.2;
    const b1=new T.Mesh(new T.CylinderGeometry(0.055,0.055,len,8), laserMat); b1.rotation.z=Math.PI/2; b1.position.y=0.92; hub.add(b1);
    const b2=new T.Mesh(new T.CylinderGeometry(0.055,0.055,len,8), laserMat); b2.rotation.x=Math.PI/2; b2.position.y=0.92; hub.add(b2);
    lasers.push({type:'rotCross', hub, cx:vx, cz:vz, y:floorY+0.92, halfLen:len*0.5, spd:cfg.laserSpd||1.05, ang:0});
  } else if(cfg.laserType==='sweep'){
    const len=vw-0.5;
    for(const [iy, spd, ph] of [[0.82, 1.55, 0.0], [1.95, 1.25, 1.9]]){
      makeSweepEmitter(iy, spd, ph, vMinZ+1.3, vMaxZ-1.3, len);
    }
  } else {
    const hub=new T.Group(); hub.position.set(vx, floorY, vz-0.4); vGrp.add(hub);
    const post=new T.Mesh(new T.CylinderGeometry(0.22,0.28,1.35,10), emitM); post.position.y=0.675; addInkOutline(post,0.012); hub.add(post);
    const lenR=Math.min(vw,vd)-1.5;
    const b1=new T.Mesh(new T.CylinderGeometry(0.055,0.055,lenR,8), laserMat); b1.rotation.z=Math.PI/2; b1.position.y=0.88; hub.add(b1);
    lasers.push({type:'rotBar', hub, cx:vx, cz:vz-0.4, y:floorY+0.88, halfLen:lenR*0.5, spd:1.35, ang:0});
    makeSweepEmitter(1.95, 1.45, 0.8, vMinZ+1.4, vMaxZ-1.6, vw-0.5);
  }

  vSpringQueue.push({x: hx + hw*0.26, y: floorY, z: hz, power: 23.8, vaultExit:true});
  vPipeQueue.push([hMinX + 0.20, floorY + 0.20, top + 0.15, hz, 1, 0, hMinX - 0.85, top + 0.05, hz]);

  // Ornate Swinging Parisian Vault Chandelier suspended cleanly from ceiling beside the skylight shaft!
  const chPivot = new T.Group();
  const chX = vx + (hx > vx ? -2.4 : 2.4), chZ = vz + (hz > vz ? -1.8 : 1.8);
  chPivot.position.set(chX, top - 0.35, chZ); vGrp.add(chPivot);
  const chIron = M(0x282d42, .45, .55), chGold = M(0xe8bc34, .32, .62), chBulbM = new T.MeshBasicMaterial({color:0xffe494});
  const chChain = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1.05, 6), chIron); chChain.position.y = -0.525; chPivot.add(chChain);
  const chRing = new T.Mesh(new T.TorusGeometry(0.68, 0.042, 6, 16), chGold); chRing.rotation.x = Math.PI/2; chRing.position.y = -1.08; chPivot.add(chRing);
  for(let ci2=0;ci2<6;ci2++){
    const a2=(ci2/6)*Math.PI*2, cx2=Math.cos(a2)*0.68, cz2=Math.sin(a2)*0.68;
    const arm = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.72, 5), chIron);
    arm.position.set(cx2*0.5, -0.92, cz2*0.5); arm.rotation.set(Math.sin(a2)*0.6, 0, -Math.cos(a2)*0.6); chPivot.add(arm);
    const bulb = new T.Mesh(new T.SphereGeometry(0.085, 6, 6), chBulbM); bulb.position.set(cx2, -0.95, cz2); chPivot.add(bulb);
  }
  vaults.push({
    name:cfg.name, rx, rz, roofTop:top, floorY,
    hx, hz, hw, hd, vx, vz, vw, vd, vMinX, vMaxX, vMinZ, vMaxZ,
    glassMesh, glassMat, exitInds, lidSolid, shaftBeam, chandelier:chPivot, lightCol:cfg.trimCol,
    safeG, sDoor, sDial, sGem, sLoot, safeX:cfg.safeX, safeZ:cfg.safeZ, safeHp:5, safeMaxHp:5, safeHitT:0, safeBroken:false,
    lasers, broken:false, laserHitCd:0
  });
}

roofWithVault(-46, 20, 20, 22, 4.2, 4,  -42.5, 24.5, 4.2, 3.4,  -43.5, 23.0, 11.0, 11.0, {
  name:'Le Château Laser Vault', tint:0xdf72ff, em:0x58146e, wallCol:0x2b153d, floorCol:0x1b102c, trimCol:0xf058ff, laserCol:0xff1828,
  safeX:-46.8, safeZ:19.2, laserType:'rotCross', laserSpd:1.10
});
roofWithVault( 45, 32, 20, 20, 6.4, 3,   40.5, 27.5, 4.2, 3.6,   42.5, 29.5, 11.0, 11.0, {
  name:'Opera House Vault', tint:0x7ee6c4, em:0x145044, wallCol:0x163638, floorCol:0x102428, trimCol:0x58ffb8, laserCol:0xff1c2c,
  safeX: 46.2, safeZ:33.2, laserType:'sweep'
});
roofWithVault(  0,-186,22, 20,29.0, 1,    0.0,-181.6, 4.0, 2.6,    0.0,-183.5, 12.0, 10.6, {
  name:"Tour d'Or Royal Vault", tint:0xffe488, em:0x5a4010, wallCol:0x242848, floorCol:0x181c36, trimCol:0xffdc58, laserCol:0xff1828,
  safeX: 0.0, safeZ:-187.2, laserType:'combo', isCitadel:true
});

// ---------- LANDMARK MASTERPIECE: THE GRAND COOPER VAULT FORTRESS (Walk-In Interior + 4-Stage Laser Parkour!) ----------
const COOPER_VAULT_POS = new T.Vector3(76.0, 28.6, -179.5); // Ancestral Sanctum Relic coordinates
const exteriorLasers = [];
const vaultGlowMeshes = [];
const vaultBeam = new T.Mesh(
  new T.CylinderGeometry(1.45, 2.05, 74, 16, 1, true),
  new T.MeshBasicMaterial({color:0x58ff9c,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,fog:false})
);
vaultBeam.position.set(76.0, 28.6 + 37, -179.5);
scene.add(vaultBeam);



(function buildGrandCooperVault(){
  const cx=76.0, cz=-164.0, outerW=34.0, outerD=46.0;
  const xMin=59.0, xMax=93.0, zMin=-187.0, zMax=-141.0;
  const inX0=61.0, inX1=91.0, inZ0=-185.0, inZ1=-142.4;
  const pitY=20.8, entryY=26.0, bridgeY=27.4, daisY=28.6, roofY=36.2;
  const hx=76.0, hz=-179.5, hw=7.0, hd=7.0; // 7m x 7m Sanctum Escape Skylight directly over Relic!

  const cvGrp=new T.Group(); world.add(cvGrp);
  const fMat = facade('#3a3560', 34, 46);
  const stoneM = M(0x3a4060, .74), stoneDarkM = M(0x232740, .82);
  const goldTrimM = M(0xe6b830, .35, .58), sapphireM = M(0x1e387a, .55, .25);
  const neonGoldM = new T.MeshBasicMaterial({color:0xffdf68});
  const neonBlueM = new T.MeshBasicMaterial({color:0x4ce4ff});
  const crestTex  = makeCooperCrestTex('#e8b828');
  const crestMat  = new T.MeshBasicMaterial({map:crestTex, transparent:true});

  // 1. Solid Lower Bastion Base rising from Street (-13.4) up to Sunken Pit Floor (20.8)
  const baseH = pitY - (-13.4);
  mesh(new T.BoxGeometry(outerW, baseH, outerD), fMat, cx, -13.4 + baseH*0.5, cz, false);
  solids.push({x:cx, z:cz, hw:outerW*0.5, hd:outerD*0.5, top:pitY, bottom:-13.4, interior:true});

  // 2. Hollow Outer Fortress Walls (y = 20.8..36.2) with an 8m-wide x 6.2m-tall South Grand Entrance Archway!
  const wallH = roofY - pitY;
  const addFWall=(wx, wz, ww, wd, y0=pitY, y1=roofY)=>{
    const h=y1-y0;
    mesh(new T.BoxGeometry(ww, h, wd), stoneM, wx, y0+h*0.5, wz, false);
    solids.push({x:wx, z:wz, hw:ww*0.5, hd:wd*0.5, top:y1, bottom:y0, interior:true});
  };
  addFWall(60.0, cz, 2.0, outerD);                      // West wall [59..61]
  addFWall(92.0, cz, 2.0, outerD);                      // East wall [91..93]
  addFWall(cx, -186.0, outerW, 2.0);                    // North wall [-187..-185]
  addFWall(65.5, -141.7, 13.0, 1.4);                    // South-West wall [59..72]
  addFWall(86.5, -141.7, 13.0, 1.4);                    // South-East wall [80..93]
  addFWall(cx, -141.7, 8.0, 1.4, 32.2, roofY);          // South Doorway Lintel above y=32.2!
  // Ornamental corner fortress turrets & exterior Cooper Clan golden buttresses!
  for(const [tx,tz] of [[59.4,-141.4],[92.6,-141.4],[59.4,-186.6],[92.6,-186.6]]){
    mesh(new T.BoxGeometry(2.6, wallH+2.6, 2.6), stoneDarkM, tx, pitY+(wallH+2.6)*0.5, tz, false);
    mesh(new T.ConeGeometry(2.0, 3.2, 4), sapphireM, tx, roofY+4.2, tz, false);
    const orbM=new T.MeshBasicMaterial({color:0xffdf68});
    mesh(new T.SphereGeometry(0.42, 8, 6), orbM, tx, roofY+6.0, tz, false);
    vaultGlowMeshes.push(orbM);
  }

  // 3. Walkable Cooper Vault Roof Deck (y = 36.2) split cleanly around the 7m x 7m Sanctum Skylight!
  const addRoofSlab=(x0,x1,z0,z1)=>{
    const sw=x1-x0, sd=z1-z0;
    if(sw<0.2||sd<0.2) return;
    const rx=(x0+x1)*0.5, rz=(z0+z1)*0.5;
    mesh(new T.BoxGeometry(sw, 0.55, sd), makeSlateDeckMat(sw, sd), rx, roofY-0.275, rz, false);
    solids.push({x:rx, z:rz, hw:sw*0.5, hd:sd*0.5, top:roofY, bottom:roofY-0.75, roof:true});
  };
  const hX0=hx-hw*0.5, hX1=hx+hw*0.5, hZ0=hz-hd*0.5, hZ1=hz+hd*0.5;
  addRoofSlab(xMin-0.25, hX0, zMin-0.25, zMax+0.25);
  addRoofSlab(hX1, xMax+0.25, zMin-0.25, zMax+0.25);
  addRoofSlab(hX0, hX1, zMin-0.25, hZ0);
  addRoofSlab(hX0, hX1, hZ1, zMax+0.25);
  // Roof parapet coping & golden cornice trim
  [[0,outerD/2+.1,outerW+.5,.35],[0,-outerD/2-.1,outerW+.5,.35],[outerW/2+.1,0,.35,outerD+.5],[-outerW/2-.1,0,.35,outerD+.5]].forEach(a=>{
    mesh(new T.BoxGeometry(a[2],.28,a[3]), goldTrimM, cx+a[0], roofY+.14, cz+a[1], false);
  });

  // Smashable Royal Cooper Crest Skylight Dome over Sanctum (x=76, z=-179.5, y=36.2)
  const curbM=M(0x4a5270, .7);
  mesh(new T.BoxGeometry(hw+0.6, 0.65, 0.30), curbM, hx, roofY+0.32, hZ0-0.15, false);
  mesh(new T.BoxGeometry(hw+0.6, 0.65, 0.30), curbM, hx, roofY+0.32, hZ1+0.15, false);
  mesh(new T.BoxGeometry(0.30, 0.65, hd), curbM, hX0-0.15, roofY+0.32, hz, false);
  mesh(new T.BoxGeometry(0.30, 0.65, hd), curbM, hX1+0.15, roofY+0.32, hz, false);
  const glassMat=new T.MeshStandardMaterial({color:0x68e4ff,emissive:0x1b6898,emissiveIntensity:0.65,roughness:0.18,metalness:0.25,transparent:true,opacity:0.78});
  const glassMesh=mesh(new T.BoxGeometry(hw-0.1, 0.26, hd-0.1), glassMat, hx, roofY+0.48, hz, false);
  const gBar1=new T.Mesh(new T.BoxGeometry(hw-0.12, 0.30, 0.14), goldTrimM);
  const gBar2=new T.Mesh(new T.BoxGeometry(0.14, 0.30, hd-0.12), goldTrimM);
  glassMesh.add(gBar1, gBar2);
  const lidSolid={x:hx, z:hz, hw:hw*0.5+0.12, hd:hd*0.5+0.12, top:roofY+0.62, bottom:roofY, disabled:false, skylightLid:true};
  solids.push(lidSolid);

  // 4. Grand South Entry Causeway (connects Forecourt Plaza z=-135 flush into Entry Hall z=-142!)
  const causeM = makeVaultFloorMat('#1c2444', '#ffd858', 14, 7.5);
  const cMesh = new T.Mesh(new T.BoxGeometry(14.0, 1.2, 7.6), causeM);
  cMesh.position.set(cx, entryY-0.6, -138.2); cMesh.receiveShadow=true; cvGrp.add(cMesh);
  solids.push({x:cx, z:-138.2, hw:7.0, hd:3.8, top:entryY, bottom:entryY-1.2, roof:true});
  for(const sd of [-1, 1]){
    mesh(new T.BoxGeometry(0.45, 0.75, 7.6), goldTrimM, cx+sd*6.8, entryY+0.38, -138.2, false);
    mesh(new T.CylinderGeometry(0.28, 0.36, 2.2, 8), stoneDarkM, cx+sd*6.8, entryY+1.1, -135.2, false);
    mesh(new T.SphereGeometry(0.26, 8, 6), neonGoldM, cx+sd*6.8, entryY+2.45, -135.2, false);
  }

  // Monumental South Gate Archway + Giant Cooper Raccoon Crest + Twin Swinging Vault Doors!
  const gateG=new T.Group(); gateG.position.set(cx, entryY, -141.3); cvGrp.add(gateG);
  for(const sd of [-1, 1]){
    const pil=new T.Mesh(new T.BoxGeometry(1.5, 6.8, 1.8), stoneDarkM); pil.position.set(sd*4.4, 3.4, 0); gateG.add(pil);
    const orbM=new T.MeshBasicMaterial({color:0xffdc66});
    const orb=new T.Mesh(new T.SphereGeometry(0.40, 10, 8), orbM); orb.position.set(sd*4.4, 7.15, 0); gateG.add(orb);
    vaultGlowMeshes.push(orbM);
  }
  const archTop=new T.Mesh(new T.BoxGeometry(10.6, 1.2, 2.0), stoneDarkM); archTop.position.set(0, 6.6, 0); gateG.add(archTop);
  const archGold=new T.Mesh(new T.TorusGeometry(3.8, 0.24, 8, 24, Math.PI), goldTrimM); archGold.position.set(0, 6.0, 0.92); gateG.add(archGold);
  const crestBig=new T.Mesh(new T.PlaneGeometry(4.8, 3.0), crestMat); crestBig.position.set(0, 7.8, 1.05); gateG.add(crestBig);
  // Twin hinged Vault Doors (swing cleanly open as Sly approaches so he walks right in!)
  G.vaultDoorL=new T.Group(); G.vaultDoorL.position.set(-3.85, 0, 0.15); gateG.add(G.vaultDoorL);
  const dL=new T.Mesh(new T.BoxGeometry(3.82, 6.1, 0.36), sapphireM); dL.position.set(1.91, 3.05, 0); G.vaultDoorL.add(dL);
  const sL=new T.Mesh(new T.BoxGeometry(0.55, 2.0, 0.44), goldTrimM); sL.position.set(3.45, 3.05, 0); G.vaultDoorL.add(sL);
  G.vaultDoorR=new T.Group(); G.vaultDoorR.position.set( 3.85, 0, 0.15); gateG.add(G.vaultDoorR);
  const dR=new T.Mesh(new T.BoxGeometry(3.82, 6.1, 0.36), sapphireM); dR.position.set(-1.91, 3.05, 0); G.vaultDoorR.add(dR);
  const sR=new T.Mesh(new T.BoxGeometry(0.55, 2.0, 0.44), goldTrimM); sR.position.set(-3.45, 3.05, 0); G.vaultDoorR.add(sR);

  // 5. INTERIOR FLOOR PLATFORMS & ARCHITECTURAL DETAIL (4-Stage Cooper Vault Sanctum!)
  const flrEntryM  = makeVaultFloorMat('#1a2042', '#ffd858', 30, 12);
  const flrPitM    = makeVaultFloorMat('#0f142c', '#38c8ff', 30, 16);
  const flrDaisM   = makeVaultFloorMat('#24224a', '#ffe266', 30, 10);

  // Stage 1: South Entry Hall (y = 26.0, z = -153.5..-142.0)
  const fEntry = new T.Mesh(new T.BoxGeometry(30.0, 5.2, 11.5), flrEntryM);
  fEntry.position.set(cx, entryY-2.6, -147.75); fEntry.receiveShadow=true; cvGrp.add(fEntry);
  solids.push({x:cx, z:-147.75, hw:15.0, hd:5.75, top:entryY, bottom:pitY, interior:true, vaultLedge:true, checkpoint:true});

  // Stage 2: Central Sunken Laser Chasm Pit Floor (y = 20.8, z = -169.5..-153.5)
  const fPit = new T.Mesh(new T.BoxGeometry(30.0, 0.5, 16.0), flrPitM);
  fPit.position.set(cx, pitY-0.25, -161.5); fPit.receiveShadow=true; cvGrp.add(fPit);
  for(const pz of [-153.5, -169.5]){
    const rim=new T.Mesh(new T.BoxGeometry(29.8, 0.18, 0.22), neonBlueM); rim.position.set(cx, entryY+0.05, pz); cvGrp.add(rim);
  }

  // Stage 3: Sanctum Approach Bridge (y = 27.4, x = 68..84, z = -175.5..-169.5)
  const fBridge = new T.Mesh(new T.BoxGeometry(16.0, 6.6, 6.0), flrEntryM);
  fBridge.position.set(cx, bridgeY-3.3, -172.5); fBridge.receiveShadow=true; cvGrp.add(fBridge);
  solids.push({x:cx, z:-172.5, hw:8.0, hd:3.0, top:bridgeY, bottom:pitY, interior:true, vaultLedge:true});

  // Stage 4: North Ancestral Sanctum Dais (y = 28.6, x = 61..91, z = -185.0..-175.5)
  const fDais = new T.Mesh(new T.BoxGeometry(30.0, 7.8, 9.5), flrDaisM);
  fDais.position.set(cx, daisY-3.9, -180.25); fDais.receiveShadow=true; cvGrp.add(fDais);
  solids.push({x:cx, z:-180.25, hw:15.0, hd:4.75, top:daisY, bottom:pitY, interior:true, vaultLedge:true, checkpoint:true});

  // Twin Elevated Upper Treasure Balconies along West & East Walls (y = 30.8!)
  for(const [bx, sx] of [[63.8, -1], [88.2, 1]]){
    const bal=new T.Mesh(new T.BoxGeometry(5.4, 0.75, 9.0), flrDaisM);
    bal.position.set(bx, 30.8-0.375, -174.5); bal.receiveShadow=true; cvGrp.add(bal);
    const bTrim=new T.Mesh(new T.BoxGeometry(0.18, 0.24, 9.0), neonGoldM);
    bTrim.position.set(bx - sx*2.65, 30.85, -174.5); cvGrp.add(bTrim);
    solids.push({x:bx, z:-174.5, hw:2.7, hd:4.5, top:30.8, bottom:30.0, interior:true, vaultLedge:true});
  }

  // Interior Architectural Grandeur: Colonnade Pillars, Wall Neon Trim, Cooper Tapestries & Crest Mural!
  for(const pz of [-146.0, -153.0, -161.5, -170.0, -178.0, -184.2]){
    for(const sd of [-1, 1]){
      const col=new T.Mesh(new T.BoxGeometry(0.95, wallH, 0.95), stoneDarkM);
      col.position.set(cx+sd*14.5, pitY+wallH*0.5, pz); cvGrp.add(col);
      const cap=new T.Mesh(new T.BoxGeometry(1.15, 0.28, 1.15), goldTrimM);
      cap.position.set(cx+sd*14.5, roofY-0.55, pz); cvGrp.add(cap);
    }
    const rib=new T.Mesh(new T.BoxGeometry(30.0, 0.45, 0.55), stoneDarkM);
    rib.position.set(cx, roofY-0.45, pz); cvGrp.add(rib);
  }
  for(const sd of [-1, 1]){
    const stripL=new T.Mesh(new T.BoxGeometry(0.12, 0.16, 42.0), neonGoldM);
    stripL.position.set(cx+sd*14.92, 32.8, -163.5); cvGrp.add(stripL);
    const stripB=new T.Mesh(new T.BoxGeometry(0.12, 0.14, 42.0), neonBlueM);
    stripB.position.set(cx+sd*14.92, 26.35, -163.5); cvGrp.add(stripB);
    for(const bz of [-157.0, -166.0]){
      const ban=new T.Mesh(new T.PlaneGeometry(2.2, 5.4), sapphireM);
      ban.position.set(cx+sd*14.85, 31.2, bz); ban.rotation.y = sd>0 ? -Math.PI/2 : Math.PI/2; cvGrp.add(ban);
      const bCr=new T.Mesh(new T.PlaneGeometry(1.8, 1.15), crestMat);
      bCr.position.set(cx+sd*14.78, 31.6, bz); bCr.rotation.y = sd>0 ? -Math.PI/2 : Math.PI/2; cvGrp.add(bCr);
    }
  }
  const northCrest=new T.Mesh(new T.PlaneGeometry(6.8, 4.25), crestMat);
  northCrest.position.set(cx, 32.6, -184.88); cvGrp.add(northCrest);

  // Sanctum Moonlight Shaft Beam + Exit Chevrons
  const shaftBeam=new T.Mesh(
    new T.CylinderGeometry(3.0, 3.8, 8.2, 16, 1, true),
    new T.MeshBasicMaterial({color:0xffe488,transparent:true,opacity:0.10,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
  );
  shaftBeam.position.set(hx, daisY+4.1, hz); cvGrp.add(shaftBeam);
  const exitInds=[];
  const chevMat=new T.MeshBasicMaterial({color:0x66f0ff,transparent:true,opacity:0.82});
  const chevGeo=new T.ConeGeometry(0.28, 0.48, 4);
  for(const [ex,ey,ez] of [[78.2, daisY+2.2, -179.0], [72.9, daisY+2.6, -179.0]]){
    const ch=new T.Mesh(chevGeo, chevMat); ch.position.set(ex, ey, ez); cvGrp.add(ch);
    exitInds.push({m:ch, baseY:ey});
  }
  // Warm Sanctum & Entry Floor Glow Pools for rich nocturnal Cooper Vault atmosphere!
  const poolSanct = new T.Mesh(new T.CircleGeometry(4.6, 24), new T.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:0.16,depthWrite:false,blending:T.AdditiveBlending}));
  poolSanct.rotation.x = -Math.PI/2; poolSanct.position.set(hx, daisY+0.04, hz); cvGrp.add(poolSanct);
  const poolEntry = new T.Mesh(new T.CircleGeometry(4.2, 24), new T.MeshBasicMaterial({color:0x5ce4ff,transparent:true,opacity:0.12,depthWrite:false,blending:T.AdditiveBlending}));
  poolEntry.rotation.x = -Math.PI/2; poolEntry.position.set(cx, entryY+0.04, -145.5); cvGrp.add(poolEntry);

  // Hovering Ancestral Thievius Raccoonus Relic on the Golden Center Pedestal (76, 28.6, -179.5)
  const pedD=new T.Mesh(new T.CylinderGeometry(1.15, 1.45, 0.72, 8), stoneDarkM);
  pedD.position.set(hx, daisY+0.36, hz); cvGrp.add(pedD);
  const pedTrim=new T.Mesh(new T.TorusGeometry(1.22, 0.09, 6, 16), goldTrimM);
  pedTrim.rotation.x=Math.PI/2; pedTrim.position.set(hx, daisY+0.72, hz); cvGrp.add(pedTrim);
  solids.push({x:hx, z:hz, hw:1.05, hd:1.05, top:daisY+0.72, bottom:daisY, interior:true});
  G.vaultRelic=new T.Group(); G.vaultRelic.position.set(hx, daisY+2.15, hz); cvGrp.add(G.vaultRelic);
  const rCore=new T.Mesh(new T.OctahedronGeometry(0.58, 0), new T.MeshStandardMaterial({color:0x66ff9e,emissive:0x22cc66,emissiveIntensity:0.95,roughness:0.2,metalness:0.4}));
  const rRing=new T.Mesh(new T.TorusGeometry(0.86, 0.08, 8, 22), goldTrimM);
  G.vaultRelic.add(rCore, rRing);

  // Master Cooper Vault Safe (5 HP -> cracks open for +50G, Golden Surge & shuts down ALL Vault Lasers!)
  const safeX=76.0, safeZ=-183.4;
  const safeG=new T.Group(); safeG.position.set(safeX, daisY, safeZ); cvGrp.add(safeG);
  const sPed=new T.Mesh(new T.BoxGeometry(2.1, 0.34, 1.7), stoneDarkM); sPed.position.y=0.17; safeG.add(sPed);
  const sBody=new T.Mesh(new T.BoxGeometry(1.65, 1.62, 1.35), sapphireM); sBody.position.y=1.15; sBody.castShadow=true; addInkOutline(sBody, 0.020); safeG.add(sBody);
  const sTrim=new T.Mesh(new T.BoxGeometry(1.72, 0.18, 1.42), goldTrimM); sTrim.position.y=1.88; safeG.add(sTrim);
  const sDoor=new T.Group(); sDoor.position.set(-0.76, 1.15, 0.69); safeG.add(sDoor);
  const sDoorM=new T.Mesh(new T.BoxGeometry(1.52, 1.48, 0.14), M(0x2e4588, .35, .55)); sDoorM.position.x=0.76; addInkOutline(sDoorM, 0.015); sDoor.add(sDoorM);
  const sDial=new T.Mesh(new T.TorusGeometry(0.30, 0.065, 6, 16), goldTrimM); sDial.position.set(0.76, 0, 0.09); sDoor.add(sDial);
  const sGem=new T.Mesh(new T.OctahedronGeometry(0.22, 0), new T.MeshBasicMaterial({color:0x66ff9e})); sGem.position.set(0.76, 0, 0.13); sDoor.add(sGem);
  const sLoot=new T.Mesh(new T.OctahedronGeometry(0.38, 0), new T.MeshBasicMaterial({color:0xffe466})); sLoot.position.set(0, 1.18, 0.05); safeG.add(sLoot);
  solids.push({x:safeX, z:safeZ, hw:0.95, hd:0.78, top:daisY+1.96, bottom:daisY, interior:true});

  // 6. 4-STAGE COOPER VAULT INTERIOR LASER GAUNTLET!
  const lasers=[];
  const emitM=M(0x22263c, .42, .62), railTrackM=M(0x3a405c, .5, .5);
  const laserRedM  = new T.MeshBasicMaterial({color:0xff1828,transparent:true,opacity:0.90,blending:T.AdditiveBlending});
  const laserCyanM = new T.MeshBasicMaterial({color:0xff2434,transparent:true,opacity:0.88,blending:T.AdditiveBlending});

  const addSweepZ=(iy, minZ, maxZ, spd, ph, mat=laserRedM)=>{
    for(const sx of [inX0+0.12, inX1-0.12]){
      const trk=new T.Mesh(new T.BoxGeometry(0.12, 0.16, maxZ-minZ+0.6), railTrackM);
      trk.position.set(sx, iy, (minZ+maxZ)*0.5); cvGrp.add(trk);
    }
    const grp=new T.Group(); grp.position.set(cx, iy, (minZ+maxZ)*0.5); cvGrp.add(grp);
    const len = (inX1 - inX0) - 0.3;
    const bm=new T.Mesh(new T.CylinderGeometry(0.065,0.065,len,8), mat); bm.rotation.z=Math.PI/2; grp.add(bm);
    for(const sd of [-1,1]){
      const cap=new T.Mesh(new T.BoxGeometry(0.28,0.32,0.32), emitM); cap.position.x=sd*(len*0.5); grp.add(cap);
    }
    lasers.push({type:'sweepZ', mesh:grp, cx, minZ, maxZ, y:iy, halfLen:len*0.5, spd, ph, curZ:(minZ+maxZ)*0.5});
  };

  const addSweepY=(zPos, minY, maxY, spd, ph, mat=laserRedM)=>{
    for(const sx of [inX0+0.12, inX1-0.12]){
      const trk=new T.Mesh(new T.BoxGeometry(0.12, maxY-minY+0.8, 0.16), railTrackM);
      trk.position.set(sx, (minY+maxY)*0.5, zPos); cvGrp.add(trk);
    }
    const grp=new T.Group(); grp.position.set(cx, (minY+maxY)*0.5, zPos); cvGrp.add(grp);
    const len = (inX1 - inX0) - 0.3;
    const bm=new T.Mesh(new T.CylinderGeometry(0.068,0.068,len,8), mat); bm.rotation.z=Math.PI/2; grp.add(bm);
    for(const sd of [-1,1]){
      const cap=new T.Mesh(new T.BoxGeometry(0.28,0.32,0.32), emitM); cap.position.x=sd*(len*0.5); grp.add(cap);
    }
    lasers.push({type:'sweepY', mesh:grp, cx, cz:zPos, minY, maxY, curY:(minY+maxY)*0.5, halfLen:len*0.5, spd, ph});
  };

  const addRotPylon=(px, baseY, pz, beamOffY, len, spd, cross=false)=>{
    const hub=new T.Group(); hub.position.set(px, baseY, pz); cvGrp.add(hub);
    const post=new T.Mesh(new T.CylinderGeometry(0.24,0.32,beamOffY+0.48,10), emitM); post.position.y=(beamOffY+0.48)*0.5; addInkOutline(post,0.012); hub.add(post);
    const b1=new T.Mesh(new T.CylinderGeometry(0.062,0.062,len,8), laserRedM); b1.rotation.z=Math.PI/2; b1.position.y=beamOffY; hub.add(b1);
    if(cross){
      const b2=new T.Mesh(new T.CylinderGeometry(0.062,0.062,len,8), laserRedM); b2.rotation.x=Math.PI/2; b2.position.y=beamOffY; hub.add(b2);
    }
    lasers.push({type:cross?'rotCross':'rotBar', hub, cx:px, cz:pz, y:baseY+beamOffY, halfLen:len*0.5, spd, ang:0});
  };

  const addPulseBarrier=(px, py, pz, len, period, phase)=>{
    const pMat = new T.MeshBasicMaterial({color:0xff1828,transparent:true,opacity:0.9,blending:T.AdditiveBlending});
    const grp=new T.Group(); grp.position.set(px, py, pz); cvGrp.add(grp);
    const bm=new T.Mesh(new T.CylinderGeometry(0.062,0.062,len,8), pMat); bm.rotation.z=Math.PI/2; grp.add(bm);
    for(const sd of [-1,1]){
      const cap=new T.Mesh(new T.BoxGeometry(0.26,0.30,0.30), emitM); cap.position.x=sd*(len*0.5); grp.add(cap);
    }
    lasers.push({type:'pulseBar', mesh:grp, mat:pMat, cx:px, cz:pz, y:py, halfLen:len*0.5, period, phase, activeNow:false});
  };

  // Stage 1 Entry Hall Sweeping Lasers (cleanly behind Foyer Patrol @ -143.8: jump low @ 26.78, crouch/roll under high @ 27.48!)
  addSweepZ(entryY+0.78, -152.6, -145.8, 1.35, 0.0);
  addSweepZ(entryY+1.48, -152.6, -145.8, 1.15, 2.2, laserCyanM);

  // Stage 2 Sunken Chasm Pit Cross-Lasers (y = 21.68) + Vertical Chasm Parkour Laser Gates!
  addRotPylon(69.5, pitY, -161.5, 0.88, 12.5,  1.15, true);
  addRotPylon(82.5, pitY, -161.5, 0.88, 12.5, -1.15, true);
  addSweepY(-159.0, 26.8, 30.8, 1.45, 0.0);
  addSweepY(-164.0, 27.2, 31.4, 1.35, 2.6);
  // Flanking Tightrope Mid-Wire Pulsing Laser Gates (aligned cleanly across angled Tightropes!)
  addPulseBarrier(67.25, 28.45, -161.6, 5.4, 2.6, 0.0);
  addPulseBarrier(84.75, 28.45, -161.6, 5.4, 2.6, 1.3);

  // Stage 3 Sanctum Bridge Counter-Rotating Laser Pylons!
  addRotPylon(71.8, bridgeY, -172.2, 0.86, 7.6,  1.30, false);
  addRotPylon(80.2, bridgeY, -172.2, 0.86, 7.6, -1.30, false);

  // Interior Pit Return Springs + Sanctum Escape Spring (squarely inside 7m×7m Skylight!) + Exit Pipe!
  vSpringQueue.push({x:65.5, y:pitY, z:-156.0, power:23.0, vaultExit:true});
  vSpringQueue.push({x:86.5, y:pitY, z:-156.0, power:23.0, vaultExit:true});
  vSpringQueue.push({x:78.2, y:daisY, z:-179.0, power:26.2, vaultExit:true});
  vPipeQueue.push([72.7, daisY+0.2, roofY+0.2, -179.0, 1, 0, 71.2, roofY+0.08, -179.0]);

  G.cooperVault = {
    name:'Grand Cooper Vault', grandCooper:true, rx:cx, rz:cz, roofTop:roofY, floorY:pitY, safeY:daisY,
    hx, hz, hw, hd, vx:cx, vz:cz, vw:30.0, vd:42.6, vMinX:inX0, vMaxX:inX1, vMinZ:inZ0, vMaxZ:inZ1,
    glassMesh, glassMat, exitInds, lidSolid, shaftBeam, chandelier:null, lightCol:0xffdc66,
    safeG, sDoor, sDial, sGem, sLoot, safeX, safeZ, safeHp:5, safeMaxHp:5, safeHitT:0, safeBroken:false,
    lasers, broken:false, laserHitCd:0
  };
  vaults.push(G.cooperVault);

  // 7. EXTERIOR FORECOURT LASER PARKOUR APPROACH (2 Pulsing Laser Gates on Cooper Vault Forecourt Plaza!)
  const addExtPulse=(px, py, pz, len, period, phase)=>{
    const pMat = new T.MeshBasicMaterial({color:0xff1828,transparent:true,opacity:0.9,blending:T.AdditiveBlending});
    const grp=new T.Group(); grp.position.set(px, py, pz); world.add(grp);
    const bm=new T.Mesh(new T.CylinderGeometry(0.068,0.068,len,8), pMat); bm.rotation.z=Math.PI/2; grp.add(bm);
    for(const sd of [-1,1]){
      const post=new T.Mesh(new T.CylinderGeometry(0.16,0.22,1.65,8), emitM); post.position.set(sd*(len*0.5), -0.35, 0); grp.add(post);
      const cap=new T.Mesh(new T.SphereGeometry(0.18,8,6), pMat); cap.position.set(sd*(len*0.5), 0.50, 0); grp.add(cap);
    }
    exteriorLasers.push({mesh:grp, mat:pMat, cx:px, cz:pz, y:py, halfLen:len*0.5, period, phase, activeNow:false, hitCd:0});
  };
  addExtPulse(76.0, 26.82, -122.0, 12.0, 2.5, 0.0);
  addExtPulse(76.0, 27.45, -130.5, 12.0, 2.5, 1.25);
})();




// ---------- NEW WALK-IN VERTICAL INTERIOR: THE GRAND CLOCKWORK ARCHIVE (Grand Promenade 78, -28!) ----------
(function buildClockworkArchive(){
  const cx=78.0, cz=-28.0, outerW=16.0, outerD=20.0;
  const xMin=70.0, xMax=86.0, zMin=-38.0, zMax=-18.0;
  const inX0=71.2, inX1=84.8, inZ0=-36.8, inZ1=-19.2;
  const floorY=STREET_Y, balY=11.4, roofY=16.8;
  const hx=71.9, hz=-27.1, hw=3.2, hd=3.2; // 100% clear of both rooftop ramps, tower & spring!

  const cwGrp = new T.Group(); world.add(cwGrp);
  const fMat = facade(WALLS[4], 20, 28);
  const stoneM = M(0x363252, .78), brassM = M(0xe2b22e, .36, .58), tealNeonM = new T.MeshBasicMaterial({color:0x4ceeff});
  const goldNeonM = new T.MeshBasicMaterial({color:0xffe268});

  // 1. Hollow Outer Tower Walls (y = -9.6..16.8) with a Grand 6m-wide West Street Archway (z = -31..-25, y = -9.6..-3.0)!
  const addCWall=(wx, wz, ww, wd, y0=floorY, y1=roofY)=>{
    const h = y1 - y0;
    mesh(new T.BoxGeometry(ww, h, wd), fMat, wx, y0+h*0.5, wz, false);
    solids.push({x:wx, z:wz, hw:ww*0.5, hd:wd*0.5, top:y1, bottom:y0, interior:true});
  };
  addCWall(85.4, cz, 1.2, outerD);                 // East wall [84.8..86.0]
  addCWall(cx, -37.4, outerW, 1.2);                // North wall [-38.0..-36.8]
  addCWall(cx, -18.6, outerW, 1.2);                // South wall [-19.2..-18.0]
  addCWall(70.6, -34.5, 1.2, 7.0);                 // West-North wall [-38..-31]
  addCWall(70.6, -21.5, 1.2, 7.0);                 // West-South wall [-25..-18]
  addCWall(70.6, -28.0, 1.2, 6.0, -3.0, roofY);    // West Entrance Lintel above y=-3.0!

  // Ornate West Street Clockwork Portal Arch & Glowing Sign!
  for(const pz of [-31.0, -25.0]){
    const pil = new T.Mesh(new T.BoxGeometry(1.5, 7.0, 0.9), stoneM); pil.position.set(69.8, floorY+3.5, pz); cwGrp.add(pil);
    const orb = new T.Mesh(new T.SphereGeometry(0.32, 8, 6), tealNeonM); orb.position.set(69.8, floorY+7.25, pz); cwGrp.add(orb);
  }
  const pArch = new T.Mesh(new T.TorusGeometry(3.0, 0.22, 8, 20, Math.PI), brassM);
  pArch.position.set(69.7, -3.4, -28.0); pArch.rotation.y = Math.PI/2; cwGrp.add(pArch);
  {
    const c=document.createElement('canvas'); c.width=384; c.height=96; const g2=c.getContext('2d');
    g2.fillStyle='#141834'; g2.fillRect(0,0,384,96);
    g2.strokeStyle='#4ceeff'; g2.lineWidth=6; g2.strokeRect(5,5,374,86);
    g2.fillStyle='#ffe268'; g2.font='bold 30px Georgia,serif'; g2.textAlign='center'; g2.textBaseline='middle';
    g2.fillText('CLOCKWORK ARCHIVE', 192, 48);
    const tx=new T.CanvasTexture(c); tx.encoding=T.sRGBEncoding;
    const sign=new T.Mesh(new T.PlaneGeometry(5.6, 1.4), new T.MeshBasicMaterial({map:tx}));
    sign.position.set(69.7, -1.6, -28.0); sign.rotation.y = -Math.PI/2; cwGrp.add(sign);
  }

  // 2. Walkable Roof Deck (y = 16.8) split cleanly around the 3.2m x 3.2m Clockwork Skylight!
  const addCRoof=(x0, x1, z0, z1)=>{
    const sw=x1-x0, sd=z1-z0;
    if(sw<0.15||sd<0.15) return;
    const rx=(x0+x1)*0.5, rz=(z0+z1)*0.5;
    mesh(new T.BoxGeometry(sw, 0.50, sd), makeSlateDeckMat(sw, sd), rx, roofY-0.25, rz, false);
    solids.push({x:rx, z:rz, hw:sw*0.5, hd:sd*0.5, top:roofY, bottom:roofY-0.70, roof:true});
  };
  const hX0=hx-hw*0.5, hX1=hx+hw*0.5, hZ0=hz-hd*0.5, hZ1=hz+hd*0.5;
  addCRoof(xMin-0.25, hX0, zMin-0.25, zMax+0.25);
  addCRoof(hX1, xMax+0.25, zMin-0.25, zMax+0.25);
  addCRoof(hX0, hX1, zMin-0.25, hZ0);
  addCRoof(hX0, hX1, hZ1, zMax+0.25);
  [[0,outerD/2+.1,outerW+.5,.28],[0,-outerD/2-.1,outerW+.5,.28],[outerW/2+.1,0,.28,outerD+.5],[-outerW/2-.1,0,.28,outerD+.5]].forEach(a=>{
    mesh(new T.BoxGeometry(a[2],.22,a[3]), parapetCopingM, cx+a[0], roofY+.11, cz+a[1], false);
  });

  // Smashable Clockwork Skylight Dome (71.9, 16.8, -27.1)
  const curbM=M(0x4a5270, .7);
  mesh(new T.BoxGeometry(hw+0.44, 0.52, 0.22), curbM, hx, roofY+0.26, hZ0-0.11, false);
  mesh(new T.BoxGeometry(hw+0.44, 0.52, 0.22), curbM, hx, roofY+0.26, hZ1+0.11, false);
  mesh(new T.BoxGeometry(0.22, 0.52, hd), curbM, hX0-0.11, roofY+0.26, hz, false);
  mesh(new T.BoxGeometry(0.22, 0.52, hd), curbM, hX1+0.11, roofY+0.26, hz, false);
  const glassMat=new T.MeshStandardMaterial({color:0x5ceeff,emissive:0x14647a,emissiveIntensity:0.65,roughness:0.18,metalness:0.25,transparent:true,opacity:0.80});
  const glassMesh=mesh(new T.BoxGeometry(hw-0.08, 0.24, hd-0.08), glassMat, hx, roofY+0.44, hz, false);
  glassMesh.add(new T.Mesh(new T.BoxGeometry(hw-0.1,0.28,0.1), brassM), new T.Mesh(new T.BoxGeometry(0.1,0.28,hd-0.1), brassM));
  const lidSolid={x:hx, z:hz, hw:hw*0.5+0.12, hd:hd*0.5+0.12, top:roofY+0.58, bottom:roofY, disabled:false, skylightLid:true};
  solids.push(lidSolid);

  // 3. Interior Floor, Entry Step, Glowing Rib Strips & High Horologist's Balcony (y = 11.4)!
  const flrM = makeVaultFloorMat('#161b38', '#4ceeff', 14, 18);
  const flr = new T.Mesh(new T.BoxGeometry(14.0, 0.24, 18.0), flrM);
  flr.position.set(cx, floorY+0.04, cz); flr.receiveShadow=true; cwGrp.add(flr);
  const stepB = new T.Mesh(new T.BoxGeometry(2.6, 1.8, 3.0), M(0x3a4262, .7));
  stepB.position.set(72.6, floorY+0.9, -24.5); stepB.receiveShadow=true; cwGrp.add(stepB);
  solids.push({x:72.6, z:-24.5, hw:1.3, hd:1.5, top:floorY+1.8, bottom:floorY, interior:true, vaultLedge:true});

  const balN = new T.Mesh(new T.BoxGeometry(13.6, 0.65, 5.2), flrM);
  balN.position.set(cx, balY-0.325, -34.2); balN.receiveShadow=true; cwGrp.add(balN);
  solids.push({x:cx, z:-34.2, hw:6.8, hd:2.6, top:balY, bottom:balY-0.65, interior:true, vaultLedge:true, checkpoint:true});
  const balW = new T.Mesh(new T.BoxGeometry(3.4, 0.65, 6.6), flrM);
  balW.position.set(72.9, balY-0.325, -28.3); balW.receiveShadow=true; cwGrp.add(balW);
  solids.push({x:72.9, z:-28.3, hw:1.7, hd:3.3, top:balY, bottom:balY-0.65, interior:true, vaultLedge:true});
  const balTrim = new T.Mesh(new T.BoxGeometry(13.6, 0.16, 0.16), goldNeonM); balTrim.position.set(cx, balY+0.04, -31.65); cwGrp.add(balTrim);

  for(const yL of [-5.5, 0.5, 6.5, 13.5]){
    const stE = new T.Mesh(new T.BoxGeometry(0.12, 0.14, 17.2), tealNeonM); stE.position.set(84.72, yL, cz); cwGrp.add(stE);
    const stN = new T.Mesh(new T.BoxGeometry(13.2, 0.14, 0.12), goldNeonM); stN.position.set(cx, yL, -36.72); cwGrp.add(stN);
  }

  // 4. FIVE INTERLOCKING ROTATING BRASS CLOCKWORK GEARS (Real Turntable Physics!)
  addSpinGear(cwGrp, 75.5, -6.6, -24.0, 3.1,  0.55, 0xe2b22e);
  addSpinGear(cwGrp, 80.6, -2.4, -30.5, 3.2, -0.62, 0xc89628);
  addSpinGear(cwGrp, 75.4,  2.0, -32.8, 3.1,  0.68, 0xe8bc38);
  addSpinGear(cwGrp, 80.4,  6.6, -25.2, 3.2, -0.74, 0xd09e2a);
  addSpinGear(cwGrp, 75.6, 11.2, -23.0, 2.7,  0.80, 0xf0c642);

  // 5. Grand Chronometer Safe (5 HP -> +55G, disables Clockwork lasers & opens roof skylight!)
  const safeX=81.8, safeZ=-34.6;
  const safeG=new T.Group(); safeG.position.set(safeX, balY, safeZ); cwGrp.add(safeG);
  const sPed=new T.Mesh(new T.BoxGeometry(1.9, 0.30, 1.6), stoneM); sPed.position.y=0.15; safeG.add(sPed);
  const sBody=new T.Mesh(new T.BoxGeometry(1.48, 1.48, 1.24), M(0x1f3a52, .4, .58)); sBody.position.y=1.04; sBody.castShadow=true; addInkOutline(sBody,0.018); safeG.add(sBody);
  const sTrim=new T.Mesh(new T.BoxGeometry(1.54, 0.16, 1.30), brassM); sTrim.position.y=1.72; safeG.add(sTrim);
  const sDoor=new T.Group(); sDoor.position.set(-0.68, 1.04, 0.63); safeG.add(sDoor);
  const sDoorM=new T.Mesh(new T.BoxGeometry(1.36, 1.34, 0.13), M(0x284e6c,.35,.55)); sDoorM.position.x=0.68; addInkOutline(sDoorM,0.014); sDoor.add(sDoorM);
  const sDial=new T.Mesh(new T.TorusGeometry(0.28, 0.058, 6, 16), brassM); sDial.position.set(0.68, 0, 0.08); sDoor.add(sDial);
  const sGem=new T.Mesh(new T.OctahedronGeometry(0.20, 0), new T.MeshBasicMaterial({color:0x4ceeff})); sGem.position.set(0.68, 0, 0.12); sDoor.add(sGem);
  const sLoot=new T.Mesh(new T.OctahedronGeometry(0.35, 0), new T.MeshBasicMaterial({color:0xffe466})); sLoot.position.set(0, 1.06, 0.05); safeG.add(sLoot);
  solids.push({x:safeX, z:safeZ, hw:0.86, hd:0.72, top:balY+1.78, bottom:balY, interior:true});

  // 6. 2 Rhythmic Mid-Shaft Clockwork Sweeping Lasers!
  const lasers=[];
  const emitM=M(0x22263c,.42,.62), laserMat=new T.MeshBasicMaterial({color:0xff1828,transparent:true,opacity:0.90,blending:T.AdditiveBlending});
  for(const [iy, spd, ph] of [[0.2, 1.20, 0.0], [8.6, 1.35, 2.0]]){
    const grp=new T.Group(); grp.position.set(cx, iy, cz); cwGrp.add(grp);
    const len = 13.2;
    const bm=new T.Mesh(new T.CylinderGeometry(0.06,0.06,len,8), laserMat); bm.rotation.z=Math.PI/2; grp.add(bm);
    for(const sd of [-1,1]){const cap=new T.Mesh(new T.BoxGeometry(0.26,0.30,0.30), emitM); cap.position.x=sd*(len*0.5); grp.add(cap);}
    lasers.push({type:'sweepZ', mesh:grp, cx, minZ:-35.5, maxZ:-20.5, y:iy, halfLen:len*0.5, spd, ph, curZ:cz});
  }

  const shaftBeam=new T.Mesh(
    new T.CylinderGeometry(1.3, 1.7, 5.4, 12, 1, true),
    new T.MeshBasicMaterial({color:0x5ceeff,transparent:true,opacity:0.12,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
  );
  shaftBeam.position.set(hx, balY+2.7, hz); cwGrp.add(shaftBeam);
  const exitInds=[];
  const chExit=new T.Mesh(new T.ConeGeometry(0.25, 0.44, 4), new T.MeshBasicMaterial({color:0x66f0ff,transparent:true,opacity:0.82}));
  chExit.position.set(hx, balY+2.1, hz); cwGrp.add(chExit); exitInds.push({m:chExit, baseY:balY+2.1});

  vSpringQueue.push({x:hx, y:balY, z:hz, power:24.8, vaultExit:true});
  vPipeQueue.push([71.35, balY+0.2, roofY+0.2, -29.8, 1, 0, 72.5, roofY+0.08, -29.8]);

  G.clockworkVault = {
    name:'Grand Clockwork Archive', grandClockwork:true, grandCooper:true, rx:cx, rz:cz, roofTop:roofY, floorY:floorY, safeY:balY,
    hx, hz, hw, hd, vx:cx, vz:cz, vw:13.6, vd:17.6, vMinX:inX0, vMaxX:inX1, vMinZ:inZ0, vMaxZ:inZ1,
    glassMesh, glassMat, exitInds, lidSolid, shaftBeam, chandelier:null, lightCol:0x5ceeff,
    safeG, sDoor, sDial, sGem, sLoot, safeX, safeZ, safeHp:5, safeMaxHp:5, safeHitT:0, safeBroken:false,
    lasers, broken:false, laserHitCd:0
  };
  vaults.push(G.clockworkVault);
})();

// ---------- NEW WALK-IN LANDMARK INTERIOR: PALAIS D'ART (ROYAL PARISIAN MUSEUM @ West Plaza -34, -28!) ----------
const museumArtifacts = [];


(function buildPalaisDartMuseum(){
  const cx=-34.0, cz=-28.0, outerW=16.0, outerD=16.0;
  const xMin=-42.0, xMax=-26.0, zMin=-36.0, zMax=-20.0;
  const inX0=-40.8, inX1=-27.2, inZ0=-34.8, inZ1=-21.2;
  const floorY=STREET_Y, mezY=-3.6, roofY=3.2;
  const hx=-33.0, hz=-29.0, hw=4.0, hd=3.4;

  const mGrp = new T.Group(); world.add(mGrp);
  const fMat = facade(WALLS[3], 16, 16);
  const marbleWallM = M(0x3a3456, .76), goldM2 = M(0xe6b830, .35, .58), velvetM = M(0x881e36, .78);
  const goldNeonM = new T.MeshBasicMaterial({color:0xffe26e});
  const cyanNeonM = new T.MeshBasicMaterial({color:0x5ceeff});

  // 1. Hollow Museum Exterior Walls with 6m-wide East Street Colonnade Entrance (z = -31..-25, y = -9.6..-3.0)!
  const addMWall=(wx, wz, ww, wd, y0=floorY, y1=roofY)=>{
    const h = y1 - y0;
    mesh(new T.BoxGeometry(ww, h, wd), fMat, wx, y0+h*0.5, wz, false);
    solids.push({x:wx, z:wz, hw:ww*0.5, hd:wd*0.5, top:y1, bottom:y0, interior:true});
  };
  addMWall(-41.4, cz, 1.2, outerD);                 // West wall
  addMWall(cx, -35.4, outerW, 1.2);                 // North wall
  addMWall(cx, -20.6, outerW, 1.2);                 // South wall
  addMWall(-26.6, -33.5, 1.2, 5.0);                 // East-North wall [-36..-31]
  addMWall(-26.6, -22.5, 1.2, 5.0);                 // East-South wall [-25..-20]
  addMWall(-26.6, -28.0, 1.2, 6.0, -3.0, roofY);    // East Entrance Lintel above y=-3.0!

  // Grand East Street Colonnade Entrance & Glowing "PALAIS D'ART" Sign!
  for(const pz of [-31.0, -25.0]){
    const col = new T.Mesh(new T.CylinderGeometry(0.42, 0.50, 6.8, 10), M(0x868eac, .72));
    col.position.set(-25.8, floorY+3.4, pz); mGrp.add(col);
    const orb = new T.Mesh(new T.SphereGeometry(0.30, 8, 6), goldNeonM);
    orb.position.set(-25.8, floorY+7.1, pz); mGrp.add(orb);
  }
  const entArch = new T.Mesh(new T.TorusGeometry(3.0, 0.20, 8, 20, Math.PI), goldM2);
  entArch.position.set(-25.7, -3.2, -28.0); entArch.rotation.y = Math.PI/2; mGrp.add(entArch);
  {
    const c=document.createElement('canvas'); c.width=384; c.height=96; const g2=c.getContext('2d');
    g2.fillStyle='#241338'; g2.fillRect(0,0,384,96);
    g2.strokeStyle='#ffd858'; g2.lineWidth=6; g2.strokeRect(5,5,374,86);
    g2.fillStyle='#ffe884'; g2.font='bold 32px Georgia,serif'; g2.textAlign='center'; g2.textBaseline='middle';
    g2.fillText("PALAIS D'ART · MUSÉE", 192, 48);
    const tx=new T.CanvasTexture(c); tx.encoding=T.sRGBEncoding;
    const sign=new T.Mesh(new T.PlaneGeometry(5.6, 1.4), new T.MeshBasicMaterial({map:tx}));
    sign.position.set(-25.65, -1.6, -28.0); sign.rotation.y = Math.PI/2; mGrp.add(sign);
  }

  // 2. Walkable West Plaza Roof Deck (y = 3.2) split cleanly around the Louvre Glass Pyramid Skylight!
  const addMRoof=(x0, x1, z0, z1)=>{
    const sw=x1-x0, sd=z1-z0;
    if(sw<0.15||sd<0.15) return;
    const rx=(x0+x1)*0.5, rz=(z0+z1)*0.5;
    mesh(new T.BoxGeometry(sw, 0.48, sd), makeSlateDeckMat(sw, sd), rx, roofY-0.24, rz, false);
    solids.push({x:rx, z:rz, hw:sw*0.5, hd:sd*0.5, top:roofY, bottom:roofY-0.68, roof:true});
  };
  const hX0=hx-hw*0.5, hX1=hx+hw*0.5, hZ0=hz-hd*0.5, hZ1=hz+hd*0.5;
  addMRoof(xMin-0.25, hX0, zMin-0.25, zMax+0.25);
  addMRoof(hX1, xMax+0.25, zMin-0.25, zMax+0.25);
  addMRoof(hX0, hX1, zMin-0.25, hZ0);
  addMRoof(hX0, hX1, hZ1, zMax+0.25);
  [[0,outerD/2+.1,outerW+.5,.28],[0,-outerD/2-.1,outerW+.5,.28],[outerW/2+.1,0,.28,outerD+.5],[-outerW/2-.1,0,.28,outerD+.5]].forEach(a=>{
    mesh(new T.BoxGeometry(a[2],.22,a[3]), parapetCopingM, cx+a[0], roofY+.11, cz+a[1], false);
  });

  // Smashable Louvre-Style Faceted Glass Pyramid Skylight (-33, 3.2, -29)!
  const curbM = M(0x525a78, .72);
  mesh(new T.BoxGeometry(hw+0.44, 0.48, 0.22), curbM, hx, roofY+0.24, hZ0-0.11, false);
  mesh(new T.BoxGeometry(hw+0.44, 0.48, 0.22), curbM, hx, roofY+0.24, hZ1+0.11, false);
  mesh(new T.BoxGeometry(0.22, 0.48, hd), curbM, hX0-0.11, roofY+0.24, hz, false);
  mesh(new T.BoxGeometry(0.22, 0.48, hd), curbM, hX1+0.11, roofY+0.24, hz, false);
  const glassMat = new T.MeshStandardMaterial({color:0x82ecff,emissive:0x1b5a7c,emissiveIntensity:0.62,roughness:0.15,metalness:0.28,transparent:true,opacity:0.74});
  const pyrGeo = new T.ConeGeometry(Math.max(hw,hd)*0.68, 2.25, 4);
  const glassMesh = new T.Mesh(pyrGeo, glassMat);
  glassMesh.position.set(hx, roofY+1.40, hz); glassMesh.rotation.y = Math.PI/4;
  glassMesh.scale.set(hw/Math.max(hw,hd), 1, hd/Math.max(hw,hd));
  world.add(glassMesh);
  const lidSolid = {x:hx, z:hz, hw:hw*0.5+0.12, hd:hd*0.5+0.12, top:roofY+0.55, bottom:roofY, disabled:false, skylightLid:true};
  solids.push(lidSolid);

  // 3. Royal Marble Gallery Floor, Crimson Carpet Runner, Elevated Mezzanine & Framed Masterpiece Paintings!
  const flrM = makeVaultFloorMat('#201c3a', '#ffd858', 14, 14);
  const flr = new T.Mesh(new T.BoxGeometry(14.0, 0.24, 14.0), flrM);
  flr.position.set(cx, floorY+0.04, cz); flr.receiveShadow=true; mGrp.add(flr);
  const runner = new T.Mesh(new T.BoxGeometry(10.5, 0.06, 2.6), velvetM);
  runner.position.set(-32.2, floorY+0.16, -28.0); mGrp.add(runner);

  // Elevated Marble Mezzanine Catwalk (y = -3.6) along North & West Gallery Walls!
  const mezN = new T.Mesh(new T.BoxGeometry(13.4, 0.56, 3.6), flrM);
  mezN.position.set(cx, mezY-0.28, -33.0); mezN.receiveShadow=true; mGrp.add(mezN);
  solids.push({x:cx, z:-33.0, hw:6.7, hd:1.8, top:mezY, bottom:mezY-0.56, interior:true, vaultLedge:true, checkpoint:true});
  const mezW = new T.Mesh(new T.BoxGeometry(3.8, 0.56, 10.0), flrM);
  mezW.position.set(-38.9, mezY-0.28, -26.2); mezW.receiveShadow=true; mGrp.add(mezW);
  solids.push({x:-38.9, z:-26.2, hw:1.9, hd:5.0, top:mezY, bottom:mezY-0.56, interior:true, vaultLedge:true});
  const mTrimN = new T.Mesh(new T.BoxGeometry(13.4, 0.14, 0.14), goldNeonM); mTrimN.position.set(cx, mezY+0.04, -31.22); mGrp.add(mTrimN);
  const mTrimW = new T.Mesh(new T.BoxGeometry(0.14, 0.14, 10.0), goldNeonM); mTrimW.position.set(-37.02, mezY+0.04, -26.2); mGrp.add(mTrimW);

  // 4 Procedurally-Painted Framed Masterpiece Paintings hung proudly on the gallery walls!
  const pSpecs = [
    [0, -40.72, -6.4, -28.0,  Math.PI/2], // La Mona Raccoon (West wall lower)
    [1, -34.0,  -0.4, -34.72, 0        ], // Starry Paris Night (North mezzanine)
    [2, -34.0,  -6.4, -21.28, Math.PI  ], // Golden Cooper Cane (South wall lower)
    [3, -40.72, -0.4, -26.0,  Math.PI/2]  // Inspector Foxx Portrait (West mezzanine)
  ];
  for(const [kind, px, py, pz, ry] of pSpecs){
    const frame = new T.Mesh(new T.PlaneGeometry(2.6, 3.2), makePaintingTex(kind));
    frame.position.set(px, py, pz); frame.rotation.y = ry; mGrp.add(frame);
  }

  // 4. 3 Stealable Priceless Museum Artifacts on Velvet Pedestals!
  const artDefs = [
    {id:'art_crown', name:'Ruby Imperial Crown',   x:-38.2, y:floorY, z:-23.6, col:0xff3468, shape:'crown'},
    {id:'art_scarab',name:"Pharaoh's Gold Scarab", x:-29.8, y:floorY, z:-32.8, col:0xffd844, shape:'scarab'},
    {id:'art_vase',  name:'Royal Emerald Chalice', x:-33.5, y:mezY,   z:-33.4, col:0x42ff9a, shape:'chalice'}
  ];
  for(const ad of artDefs){
    const pg = new T.Group(); pg.position.set(ad.x, ad.y, ad.z); mGrp.add(pg);
    const ped = new T.Mesh(new T.CylinderGeometry(0.58, 0.72, 1.05, 8), marbleWallM); ped.position.y=0.525; pg.add(ped);
    const cloth = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 0.14, 8), velvetM); cloth.position.y=1.06; pg.add(cloth);
    const caseM = new T.Mesh(new T.BoxGeometry(1.12, 1.15, 1.12), new T.MeshBasicMaterial({color:0x76e8ff,transparent:true,opacity:0.20,depthWrite:false}));
    caseM.position.y = 1.66; pg.add(caseM);
    const artM = applyMoonRim(new T.MeshToonMaterial({color:ad.col, gradientMap:celGrad4, emissive:ad.col, emissiveIntensity:0.42}), 0.50);
    const artG = new T.Group(); artG.position.y = 1.62; pg.add(artG);
    if(ad.shape==='crown'){
      const band = new T.Mesh(new T.TorusGeometry(0.28, 0.08, 6, 12), goldM2); band.rotation.x=Math.PI/2; artG.add(band);
      const gem  = new T.Mesh(new T.OctahedronGeometry(0.26, 0), artM); gem.position.y=0.14; artG.add(gem);
    } else if(ad.shape==='scarab'){
      const sc = new T.Mesh(new T.OctahedronGeometry(0.32, 0), artM); sc.scale.set(0.85, 0.65, 1.25); artG.add(sc);
      const rg = new T.Mesh(new T.TorusGeometry(0.38, 0.05, 6, 14), goldM2); artG.add(rg);
    } else {
      const cup = new T.Mesh(new T.CylinderGeometry(0.26, 0.12, 0.52, 8), artM); artG.add(cup);
      const rim = new T.Mesh(new T.TorusGeometry(0.26, 0.045, 6, 14), goldM2); rim.rotation.x=Math.PI/2; rim.position.y=0.25; artG.add(rim);
    }
    const glow = new T.Sprite(new T.SpriteMaterial({map:sparkleTex,color:ad.col,transparent:true,opacity:0.65,blending:T.AdditiveBlending,depthWrite:false}));
    glow.scale.setScalar(1.3); artG.add(glow);
    solids.push({x:ad.x, z:ad.z, hw:0.62, hd:0.62, top:ad.y+1.12, bottom:ad.y, interior:true});
    museumArtifacts.push({id:ad.id, name:ad.name, x:ad.x, y:ad.y, z:ad.z, col:ad.col, artG, caseM, stolen:false, ph:museumArtifacts.length*1.7});
  }

  // 5. Mezzanine Laser Security Override Switch (-39.6, mezY, -33.4) — whack to kill all museum lasers!
  const ovG = new T.Group(); ovG.position.set(-39.6, mezY, -33.4); mGrp.add(ovG);
  const ovBox = new T.Mesh(new T.BoxGeometry(0.82, 1.15, 0.66), M(0x232940, .48, .55)); ovBox.position.y=0.575; addInkOutline(ovBox,0.012); ovG.add(ovBox);
  const ovLedM = new T.MeshBasicMaterial({color:0xff3848});
  const ovLed = new T.Mesh(new T.SphereGeometry(0.18, 8, 6), ovLedM); ovLed.position.set(0, 1.32, 0); ovG.add(ovLed);
  G.museumOverride = {x:-39.6, y:mezY, z:-33.4, ledM:ovLedM, disabled:false};

  // 6. Master Museum Vault Safe (5 HP, NW Mezzanine Corner -> +50G!)
  const safeX=-39.2, safeZ=-22.8;
  const safeG=new T.Group(); safeG.position.set(safeX, mezY, safeZ); mGrp.add(safeG);
  const sPed=new T.Mesh(new T.BoxGeometry(1.8, 0.30, 1.5), marbleWallM); sPed.position.y=0.15; safeG.add(sPed);
  const sBody=new T.Mesh(new T.BoxGeometry(1.42, 1.42, 1.20), velvetM); sBody.position.y=1.01; sBody.castShadow=true; addInkOutline(sBody,0.018); safeG.add(sBody);
  const sTrim=new T.Mesh(new T.BoxGeometry(1.48, 0.16, 1.26), goldM2); sTrim.position.y=1.68; safeG.add(sTrim);
  const sDoor=new T.Group(); sDoor.position.set(-0.66, 1.01, 0.61); safeG.add(sDoor);
  const sDoorM=new T.Mesh(new T.BoxGeometry(1.32, 1.30, 0.12), M(0x64182e,.38,.52)); sDoorM.position.x=0.66; addInkOutline(sDoorM,0.014); sDoor.add(sDoorM);
  const sDial=new T.Mesh(new T.TorusGeometry(0.26, 0.055, 6, 16), goldM2); sDial.position.set(0.66, 0, 0.08); sDoor.add(sDial);
  const sGem=new T.Mesh(new T.OctahedronGeometry(0.19, 0), new T.MeshBasicMaterial({color:0xff5888})); sGem.position.set(0.66, 0, 0.12); sDoor.add(sGem);
  const sLoot=new T.Mesh(new T.OctahedronGeometry(0.34, 0), new T.MeshBasicMaterial({color:0xffe466})); sLoot.position.set(0, 1.04, 0.05); safeG.add(sLoot);
  solids.push({x:safeX, z:safeZ, hw:0.82, hd:0.70, top:mezY+1.74, bottom:mezY, interior:true});

  // 7. 2 Sweeping Museum Security Lasers (lower gallery & upper mezzanine)
  const lasers=[];
  const emitM=M(0x22263c,.42,.62), laserMat=new T.MeshBasicMaterial({color:0xff1828,transparent:true,opacity:0.90,blending:T.AdditiveBlending});
  for(const [iy, minZ, maxZ, spd, ph] of [[floorY+0.88, -32.2, -23.4, 1.15, 0.0], [mezY+0.88, -34.2, -31.6, 1.25, 1.7]]){
    const grp=new T.Group(); grp.position.set(cx, iy, (minZ+maxZ)*0.5); mGrp.add(grp);
    const len = 13.0;
    const bm=new T.Mesh(new T.CylinderGeometry(0.058,0.058,len,8), laserMat); bm.rotation.z=Math.PI/2; grp.add(bm);
    for(const sd of [-1,1]){const cap=new T.Mesh(new T.BoxGeometry(0.24,0.28,0.28), emitM); cap.position.x=sd*(len*0.5); grp.add(cap);}
    lasers.push({type:'sweepZ', mesh:grp, cx, minZ, maxZ, y:iy, halfLen:len*0.5, spd, ph, curZ:(minZ+maxZ)*0.5});
  }

  const shaftBeam=new T.Mesh(
    new T.CylinderGeometry(1.5, 2.2, 12.6, 14, 1, true),
    new T.MeshBasicMaterial({color:0x82ecff,transparent:true,opacity:0.11,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
  );
  shaftBeam.position.set(hx, floorY+6.3, hz); mGrp.add(shaftBeam);
  const exitInds=[];
  const chEx=new T.Mesh(new T.ConeGeometry(0.26, 0.46, 4), cyanNeonM);
  chEx.position.set(hx, floorY+2.2, hz); mGrp.add(chEx); exitInds.push({m:chEx, baseY:floorY+2.2});

  // Interior Skylight Escape Spring (power=32.5 launches cleanly up 14.6m right through the Glass Pyramid onto Roof!)
  // + Climbable Gold Column Pipe to Mezzanine & Skylight Roof Exit Pipe!
  vSpringQueue.push({x:hx, y:floorY, z:hz, power:32.5, vaultExit:true});
  vPipeQueue.push([-27.45, floorY+0.2, mezY+0.15, -32.6, -1, 0, -28.6, mezY+0.08, -32.6]);
  vPipeQueue.push([-34.85, mezY+0.2, roofY+0.2, -29.0, 1, 0, -35.8, roofY+0.08, -29.0]);

  G.museumVault = {
    name:"Palais d'Art Museum", grandMuseum:true, grandCooper:true, rx:cx, rz:cz, roofTop:roofY, floorY:floorY, safeY:mezY,
    hx, hz, hw, hd, vx:cx, vz:cz, vw:13.6, vd:13.6, vMinX:inX0, vMaxX:inX1, vMinZ:inZ0, vMaxZ:inZ1,
    glassMesh, glassMat, exitInds, lidSolid, shaftBeam, chandelier:null, lightCol:0xffe078,
    safeG, sDoor, sDial, sGem, sLoot, safeX, safeZ, safeHp:5, safeMaxHp:5, safeHitT:0, safeBroken:false,
    lasers, broken:false, laserHitCd:0
  };
  vaults.push(G.museumVault);
})();


  Object.assign(G, {
    vaults, vaultLight, roofWithVault,
    COOPER_VAULT_POS, exteriorLasers, vaultGlowMeshes, vaultBeam,
    museumArtifacts,
  });
}
