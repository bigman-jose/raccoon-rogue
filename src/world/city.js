// Raccoon Rogue — Parisian Rooftops, Playable Streets, Smuggler Tunnels, Ramps, Skyline & Weather
export function buildCity(G) {
  const {
    T, scene,
    celGrad4, applyMoonRim, M, addInkOutline,
    makeSlateDeckMat, facade,
    parapetCopingM, corniceTrimM, finialStoneM,
    tunnelWallM, tunnelRibM, tunnelArchM,
  } = G;

// ---------- Level ----------
const world=new T.Group();scene.add(world);const solids=[];
function mesh(g,m,x,y,z,cast=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;o.matrixAutoUpdate=false;o.updateMatrix();world.add(o);return o}
const STREET_Y = -9.6;
const tunnels = [];

// Moody, richly distinct nocturnal Parisian district wall palette (zero washed-out pastels!)
const WALLS=['#5e3844','#2c505c','#6a523e','#443c66','#58364e'];
const SKY_WALLS=['#1c1a38','#221e40','#191b34'];

function addRoofTrim(x, z, w, d, top){
  mesh(new T.BoxGeometry(w+.5,.4,d+.5), makeSlateDeckMat(w,d), x, top-.2, z, false);
  mesh(new T.BoxGeometry(w+.78,.24,d+.78), corniceTrimM, x, top-.52, z, false);
  [[0,d/2+.1,w+.5,.3],[0,-d/2-.1,w+.5,.3],[w/2+.1,0,.3,d+.5],[-w/2-.1,0,.3,d+.5]].forEach(a=>mesh(new T.BoxGeometry(a[2],.22,a[3]),parapetCopingM,x+a[0],top+.11,z+a[1],false));
}

function buildTunnelArch(x, z, w, d, top, ci, tun){
  const ceilY = tun.ceilY;
  const floorY = STREET_Y;
  const tunH = ceilY - floorY;
  const fMat = facade(WALLS[ci%5], Math.max(w,d), Math.max(8, top - ceilY));
  const lowMat = facade(WALLS[ci%5], Math.max(w,d), tunH + 4);

  // 1. Upper building volume strictly ABOVE the tunnel ceiling (`bottom = ceilY`) — `solids[0]` stays StartRoof!
  const upH = Math.max(1.0, (top - 0.4) - ceilY);
  mesh(new T.BoxGeometry(w, upH, d), fMat, x, ceilY + upH*0.5, z);
  addRoofTrim(x, z, w, d, top);
  solids.push({x, z, hw:w/2+.25, hd:d/2+.25, top, bottom:ceilY, roof:true});

  // 2. Flanking solid lower masonry foundations below `ceilY` leaving the tunnel passage completely open!
  const fBot = floorY - 6.0, fH = ceilY - fBot;
  const tGrp = new T.Group(); world.add(tGrp);
  const lanternGlowM = new T.MeshBasicMaterial({color:tun.glowCol});
  const sconceIronM  = M(0x232638, .5, .5);
  const halfW = tun.halfW;

  if(tun.axis === 'x'){
    const zMin = z - d/2, zMax = z + d/2;
    const tZ0 = tun.center - halfW, tZ1 = tun.center + halfW;
    const nDepth = tZ0 - zMin, sDepth = zMax - tZ1;
    if(nDepth > 0.2){
      const cz = zMin + nDepth*0.5;
      mesh(new T.BoxGeometry(w, fH, nDepth), lowMat, x, fBot + fH*0.5, cz);
      solids.push({x, z:cz, hw:w/2+0.25, hd:nDepth*0.5, top:ceilY, bottom:fBot, tunnelWall:true});
    }
    if(sDepth > 0.2){
      const cz = tZ1 + sDepth*0.5;
      mesh(new T.BoxGeometry(w, fH, sDepth), lowMat, x, fBot + fH*0.5, cz);
      solids.push({x, z:cz, hw:w/2+0.25, hd:sDepth*0.5, top:ceilY, bottom:fBot, tunnelWall:true});
    }
    const ceilSlab = new T.Mesh(new T.BoxGeometry(w+0.3, 0.36, halfW*2+0.4), tunnelWallM);
    ceilSlab.position.set(x, ceilY+0.12, tun.center); tGrp.add(ceilSlab);
    const nRibs = Math.max(3, Math.floor(w / 6.5));
    for(let i=0;i<=nRibs;i++){
      const rx = (x - w/2 + 0.35) + (i/nRibs)*(w - 0.70);
      const isPortal = (i===0 || i===nRibs);
      const rMat = isPortal ? tunnelArchM : tunnelRibM;
      const thick = isPortal ? 0.65 : 0.36;
      for(const sd of [-1, 1]){
        const pil = new T.Mesh(new T.BoxGeometry(thick, tunH, 0.42), rMat);
        pil.position.set(rx, floorY + tunH*0.5, tun.center + sd*(halfW - 0.16)); tGrp.add(pil);
      }
      const beam = new T.Mesh(new T.BoxGeometry(thick, 0.48, halfW*2+0.3), rMat);
      beam.position.set(rx, ceilY - 0.20, tun.center); tGrp.add(beam);
      for(const sd of [-1, 1]){
        const haunch = new T.Mesh(new T.BoxGeometry(thick*0.92, 0.95, 0.95), rMat);
        haunch.position.set(rx, ceilY - 0.48, tun.center + sd*(halfW - 0.38));
        haunch.rotation.x = Math.PI/4; tGrp.add(haunch);
      }
      if(!isPortal && i%2===1){
        for(const sd of [-1, 1]){
          const sc = new T.Mesh(new T.BoxGeometry(0.18, 0.32, 0.18), lanternGlowM);
          sc.position.set(rx, floorY + 2.85, tun.center + sd*(halfW - 0.46)); tGrp.add(sc);
          const brk = new T.Mesh(new T.BoxGeometry(0.12, 0.12, 0.34), sconceIronM);
          brk.position.set(rx, floorY + 2.68, tun.center + sd*(halfW - 0.32)); tGrp.add(brk);
        }
      }
    }
    tunnels.push({name:tun.name, minX:x-w/2-0.4, maxX:x+w/2+0.4, minZ:tZ0, maxZ:tZ1, floorY, ceilY, glowCol:tun.glowCol});
  } else {
    const xMin = x - w/2, xMax = x + w/2;
    const tX0 = tun.center - halfW, tX1 = tun.center + halfW;
    const wWidth = tX0 - xMin, eWidth = xMax - tX1;
    if(wWidth > 0.2){
      const cx = xMin + wWidth*0.5;
      mesh(new T.BoxGeometry(wWidth, fH, d), lowMat, cx, fBot + fH*0.5, z);
      solids.push({x:cx, z, hw:wWidth*0.5, hd:d/2+0.25, top:ceilY, bottom:fBot, tunnelWall:true});
    }
    if(eWidth > 0.2){
      const cx = tX1 + eWidth*0.5;
      mesh(new T.BoxGeometry(eWidth, fH, d), lowMat, cx, fBot + fH*0.5, z);
      solids.push({x:cx, z, hw:eWidth*0.5, hd:d/2+0.25, top:ceilY, bottom:fBot, tunnelWall:true});
    }
    const ceilSlab = new T.Mesh(new T.BoxGeometry(halfW*2+0.4, 0.36, d+0.3), tunnelWallM);
    ceilSlab.position.set(tun.center, ceilY+0.12, z); tGrp.add(ceilSlab);
    const nRibs = Math.max(3, Math.floor(d / 5.0));
    for(let i=0;i<=nRibs;i++){
      const rz = (z - d/2 + 0.35) + (i/nRibs)*(d - 0.70);
      const isPortal = (i===0 || i===nRibs);
      const rMat = isPortal ? tunnelArchM : tunnelRibM;
      const thick = isPortal ? 0.65 : 0.36;
      for(const sd of [-1, 1]){
        const pil = new T.Mesh(new T.BoxGeometry(0.42, tunH, thick), rMat);
        pil.position.set(tun.center + sd*(halfW - 0.16), floorY + tunH*0.5, rz); tGrp.add(pil);
      }
      const beam = new T.Mesh(new T.BoxGeometry(halfW*2+0.3, 0.48, thick), rMat);
      beam.position.set(tun.center, ceilY - 0.20, rz); tGrp.add(beam);
      for(const sd of [-1, 1]){
        const haunch = new T.Mesh(new T.BoxGeometry(0.95, 0.95, thick*0.92), rMat);
        haunch.position.set(tun.center + sd*(halfW - 0.38), ceilY - 0.48, rz);
        haunch.rotation.z = Math.PI/4; tGrp.add(haunch);
      }
      if(!isPortal){
        for(const sd of [-1, 1]){
          const sc = new T.Mesh(new T.BoxGeometry(0.18, 0.32, 0.18), lanternGlowM);
          sc.position.set(tun.center + sd*(halfW - 0.46), floorY + 2.85, rz); tGrp.add(sc);
          const brk = new T.Mesh(new T.BoxGeometry(0.34, 0.12, 0.12), sconceIronM);
          brk.position.set(tun.center + sd*(halfW - 0.32), floorY + 2.68, rz); tGrp.add(brk);
        }
      }
    }
    tunnels.push({name:tun.name, minX:tX0, maxX:tX1, minZ:z-d/2-0.4, maxZ:z+d/2+0.4, floorY, ceilY, glowCol:tun.glowCol});
  }
}

function roof(x,z,w,d,top,ci,tunCfg=null){
  if(tunCfg){buildTunnelArch(x,z,w,d,top,ci,tunCfg); return;}
  mesh(new T.BoxGeometry(w,60,d),facade(WALLS[ci%5],Math.max(w,d),60),x,top-30.4,z,false);
  addRoofTrim(x,z,w,d,top);
  solids.push({x,z,hw:w/2+.25,hd:d/2+.25,top,bottom:top-60,roof:true});
}

// Upgraded Architectural Rooftop Units (beveled cap trim + metal louver band — no plain bare cubes!)
const unitCapM = M(0x3a405a, .65, .35), unitTrimM = M(0x24293d, .55, .45);
function block(x,z,w,d,h,base,col){
  const b=mesh(new T.BoxGeometry(w,h,d),M(col,.75),x,base+h/2,z);
  if(h>=0.75 && h<=3.2 && w<=8 && d<=8){
    mesh(new T.BoxGeometry(w+0.14, 0.12, d+0.14), unitCapM, x, base+h-0.05, z, false);
    mesh(new T.BoxGeometry(w+0.06, Math.min(0.36, h*0.32), d+0.06), unitTrimM, x, base+h*0.52, z, false);
  }
  solids.push({x,z,hw:w/2,hd:d/2,top:base+h,bottom:base});
}
// [x, z, width, depth, top height, colour, optional tunnel] — Grand Expanded Parisian Skyline (23 Rooftops + 3 Smuggler Tunnels!)
[
  // Core ascending spine (0..9) — StartRoof & Roof4 feature vaulted street-level Smuggler Tunnels!
  [0,16,48,44,0,0,{axis:'x',center:16.0,halfW:3.0,ceilY:-5.0,glowCol:0xffcf6a,name:'Cooper Alley Tunnel'}],
  [0,-28,14,14,0,1],[22,-28,10,10,4.4,2],[22,-56,10,12,9.2,3],
  [0,-66,15,14,14.2,4,{axis:'z',center:0.0,halfW:2.8,ceilY:-5.0,glowCol:0x54ffc2,name:'Catacomb Canal Passage'}],
  [0,-85,5.0,5.0,16.0,0],[-9.0,-98,5.0,5.0,18.0,1],[0,-112,5.0,5.0,20.0,2],[9.0,-126,5.0,5.0,22.0,3],[0,-146,18,18,25.2,4],
  // West flanking district — WestClock features an East-West Underpass straight to Montmartre!
  [-36,-72,16,18,12.0,2,{axis:'x',center:-72.0,halfW:2.8,ceilY:-5.0,glowCol:0xffd86e,name:'Clocktower Underpass'}],
  [-36,-120,15,15,19.0,0],
  // East flanking district (East Terrace -> East Bell -> East High Loft -> East Summit)
  [44,-2,17,17,3.8,1],[46,-46,16,18,11.2,4],[42,-98,15,15,17.6,2],[36,-142,13,13,22.4,1],
  // Far-West "Montmartre Windmill"
  [-66,-52,18,18,14.8,0],
  // Northern Sky-Bridges
  [-32,-166,14,14,24.8,2],[32,-166,14,14,24.8,0]
].forEach(a=>roof(...a));

// Curated District Architecture (Open Parisian Boulevards + Distinct Tightrope Quarter & Grand Sky-Run — ZERO Clutter!)
{
  const mansardCapM = M(0x282d46, .80), dormerM = M(0x525a78, .75), pergWoodM = M(0x4a2c1e, .78), ironRailM = M(0x1d2030, .5, .5);
  function addInfillTownhouse(x, z, w, d, top, ci, style){
    roof(x, z, w, d, top, ci);
    if(style === 'mansard'){
      const gw = w*0.34, gd = d*0.72, gh = 2.1;
      const gx = x - w*0.26;
      const cap = new T.Mesh(new T.CylinderGeometry(Math.min(gw,gd)*0.32, Math.min(gw,gd)*0.72, gh, 4), mansardCapM);
      cap.position.set(gx, top + gh*0.5, z); cap.rotation.y = Math.PI/4; cap.matrixAutoUpdate=false; cap.updateMatrix(); world.add(cap);
      const dorm = new T.Mesh(new T.BoxGeometry(0.95, 1.05, 0.95), dormerM);
      dorm.position.set(gx + gw*0.36, top + 0.72, z); dorm.matrixAutoUpdate=false; dorm.updateMatrix(); world.add(dorm);
      solids.push({x:gx, z, hw:gw*0.52, hd:gd*0.36, top:top+gh*0.82, bottom:top});
    } else if(style === 'terrace'){
      for(const sx of [-w*0.34, w*0.34]){
        mesh(new T.CylinderGeometry(0.08, 0.09, 2.5, 6), pergWoodM, x+sx, top+1.25, z-d*0.34, false);
      }
      mesh(new T.BoxGeometry(w*0.76, 0.14, 0.22), pergWoodM, x, top+2.48, z-d*0.34, false);
      mesh(new T.BoxGeometry(w-0.4, 0.09, 0.09), ironRailM, x, top+0.88, z+d*0.48, false);
    } else {
      const tx = x + w*0.30, tz = z - d*0.30;
      mesh(new T.CylinderGeometry(1.15, 1.25, 2.4, 8), corniceTrimM, tx, top+1.2, tz, false);
      mesh(new T.ConeGeometry(1.38, 1.7, 8), mansardCapM, tx, top+3.25, tz, false);
      solids.push({x:tx, z:tz, hw:1.05, hd:1.05, top:top+2.4, bottom:top});
    }
  }
  // === INTENTIONAL ZONE A: THE TIGHTROPE QUARTER (3 Clean Old-Quarter Alley Townhouses — Crisp Sightlines!) ===
  [
    [-30.5,  -8.5,  8.0,  8.0,  2.6, 0, 'terrace'], // TQ_South (links StartRoof, Chateau & WestPlaza)
    [-19.5, -83.5,  8.5,  9.5, 12.6, 1, 'corner' ], // TQ_North (links Roof4, WestClock & Step1)
    [-53.5, -84.0,  9.0, 10.0, 14.6, 4, 'mansard']  // TQ_West  (links WestClock directly to Montmartre Windmill)
  ].forEach(b=>addInfillTownhouse(...b));

  // === INTENTIONAL ZONE B: THE GRAND SKY-RUN (3 Wide-Spaced Parisian Seine Waterfront Vista Towers — 22–34m Soaring Spans!) ===
  [
    [ 76.0,  24.0, 16.0, 16.0, 10.8, 2], // Seine Observatory Deck (East of Opera House)
    [ 76.0, -94.0, 16.0, 16.0, 24.4, 1], // Sky-Run Beacon Deck (East of EastLoft -> leads North to Cooper Vault!)
    // === ZONE C: COOPER VAULT APPROACH & EMPTY-SPACE EXPANSION (Northeast, Northwest & Southwest!) ===
    [ 76.0,-126.0, 24.0, 18.0, 26.0, 3], // Cooper Vault Forecourt Plaza (South entry to the Grand Cooper Vault Fortress!)
    [ 52.0,-134.0, 12.0, 14.0, 24.8, 0], // Vault West Bastion (bridges East Summit / Goal Roof -> Vault Forecourt!)
    [-64.0,-124.0, 16.0, 18.0, 18.6, 1], // Montmartre North Bastion (fills empty NW corridor!)
    [-62.0,-164.0, 16.0, 16.0, 24.4, 3], // Northwest Observatory (fills far-NW corner -> links to West Sky-Bridge!)
    [-64.0, -14.0, 16.0, 16.0,  9.4, 2]  // Château Bistro Terrace (fills empty SW pocket between Château & Windmill!)
  ].forEach(a=>roof(...a));
}

// ---------- True Sloped Parisian Mansard Chutes & Ball-Roll Launch Ramps (`addRamp`) + Ornate Sky-Arches (`addSkyBridge`) ----------
const rampDeckTex=(()=>{
  const c=document.createElement('canvas'); c.width=128; c.height=128; const g=c.getContext('2d');
  g.fillStyle='#4a5474'; g.fillRect(0,0,128,128);
  for(let r=0;r<4;r++){
    g.fillStyle=r%2?'#525d80':'#454e6c';
    g.fillRect(0, r*32, 128, 30);
    g.strokeStyle='rgba(20,18,36,0.45)'; g.lineWidth=2; g.strokeRect(0, r*32, 128, 32);
  }
  // Subtle golden Parisian directional chevrons signaling a Ball-Roll speed slope / launch ramp!
  g.strokeStyle='rgba(255,214,88,0.68)'; g.lineWidth=7; g.lineCap='round'; g.lineJoin='round';
  for(const cy of [34, 86]){
    g.beginPath(); g.moveTo(30, cy+16); g.lineTo(64, cy-12); g.lineTo(98, cy+16); g.stroke();
  }
  const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; t.anisotropy=4;
  return t;
})();
const rampTopMat  = applyMoonRim(new T.MeshToonMaterial({map:rampDeckTex, gradientMap:celGrad4}), 0.22);
const rampSideMat = M(0x525672, .80);
const rampTrimMat = M(0xe8b62c, .38, .55);

// dir = 'N'|'S'|'E'|'W' points toward the HIGH edge of the ramp!
function addRamp(x, z, w, d, lowY, highY, dir='N', isLaunch=true){
  const rise = Math.max(0.4, highY - lowY);
  const run  = (dir==='N'||dir==='S') ? d : w;
  const span = (dir==='N'||dir==='S') ? w : d;
  const sh = new T.Shape();
  sh.moveTo(-run*0.5, 0);
  sh.lineTo( run*0.5, 0);
  sh.lineTo( run*0.5, rise);
  sh.closePath();
  const geo = new T.ExtrudeGeometry(sh, {depth:span, bevelEnabled:false});
  geo.translate(0, 0, -span*0.5);
  // Orient so local +X (high end) points along `dir`!
  const rotY = dir==='E' ? 0 : (dir==='N' ? Math.PI/2 : (dir==='W' ? Math.PI : -Math.PI/2));
  const grp = new T.Group();
  grp.position.set(x, lowY, z);
  grp.rotation.y = rotY;
  world.add(grp);
  const bodyM = new T.Mesh(geo, rampSideMat);
  bodyM.castShadow = true; bodyM.receiveShadow = true;
  addInkOutline(bodyM, 0.012);
  grp.add(bodyM);
  // Sloped top deck plate with golden speed chevrons + twin iron curb rails!
  const diag = Math.hypot(run, rise);
  const ang  = Math.atan2(rise, run);
  const deck = new T.Mesh(new T.BoxGeometry(diag, 0.14, span+0.12), rampTopMat);
  deck.position.set(0, rise*0.5 + 0.02, 0);
  deck.rotation.z = ang;
  deck.receiveShadow = true;
  grp.add(deck);
  for(const sd of [-1, 1]){
    const rail = new T.Mesh(new T.BoxGeometry(diag, 0.16, 0.14), rampTrimMat);
    rail.position.set(0, rise*0.5 + 0.10, sd*(span*0.5 + 0.04));
    rail.rotation.z = ang;
    grp.add(rail);
  }
  // Downhill unit gravity vector (points opposite `dir`, scaled by sin(ang))!
  const sinA = rise / diag, tanA = rise / run;
  const ux = dir==='E' ? 1 : (dir==='W' ? -1 : 0);
  const uz = dir==='S' ? 1 : (dir==='N' ? -1 : 0);
  solids.push({
    x, z, hw:w*0.5, hd:d*0.5, top:highY, bottom:lowY,
    ramp:true, rampDir:dir, lowY, highY,
    slopeNx: -ux * sinA, slopeNz: -uz * sinA,
    upX: ux, upZ: uz, slopeTan: tanA, isLaunch
  });
}

// Ornate Parisian Stone Sky-Arch / Wrought-Iron Rooftop Footbridge (cohesive multi-building connector!)
function addSkyBridge(ax, az, bx, bz, y, w=2.6){
  const dx=bx-ax, dz=bz-az, len=Math.hypot(dx,dz);
  const cx=(ax+bx)*0.5, cz=(az+bz)*0.5;
  const isX = Math.abs(dx) >= Math.abs(dz);
  const bw = isX ? len : w, bd = isX ? w : len;
  mesh(new T.BoxGeometry(bw, 0.34, bd), makeSlateDeckMat(bw, bd), cx, y-0.17, cz);
  const railM = M(0x282d42, .45, .55), archStone = M(0x6e7694, .78);
  if(isX){
    for(const sd of [-1,1]){
      mesh(new T.BoxGeometry(len, 0.09, 0.09), railM, cx, y+0.78, cz+sd*(w*0.5-0.08), false);
      for(let i=-1;i<=1;i++) mesh(new T.BoxGeometry(0.10, 0.78, 0.10), railM, cx+i*(len*0.34), y+0.39, cz+sd*(w*0.5-0.08), false);
    }
    mesh(new T.BoxGeometry(len, 0.24, w+0.26), archStone, cx, y-0.42, cz, false);
  } else {
    for(const sd of [-1,1]){
      mesh(new T.BoxGeometry(0.09, 0.09, len), railM, cx+sd*(w*0.5-0.08), y+0.78, cz, false);
      for(let i=-1;i<=1;i++) mesh(new T.BoxGeometry(0.10, 0.78, 0.10), railM, cx+sd*(w*0.5-0.08), y+0.39, cz+i*(len*0.34), false);
    }
    mesh(new T.BoxGeometry(w+0.26, 0.24, len), archStone, cx, y-0.42, cz, false);
  }
  solids.push({x:cx, z:cz, hw:bw*0.5, hd:bd*0.5, top:y, bottom:y-0.55, roof:true});
}

// --- Place 10 Sloped Ball-Roll Launch Ramps & Mansard Chutes across Paris! ---
addRamp(  0.0,  -1.8, 4.4, 7.6,  0.0,  2.8, 'N', true ); // StartRoof North -> Ball-Roll catapult over Grand Blvd to Roof 1!
addRamp( 19.6,   4.5, 7.6, 4.2,  0.0,  2.6, 'E', true ); // StartRoof East -> launches toward East Terrace / Opera!
addRamp(-39.6,  14.0, 6.2, 4.0,  4.2,  6.8, 'E', true ); // Le Château East -> launches back over Neon Alley to StartRoof!
addRamp(-68.5, -47.0, 4.4, 7.6, 14.8, 18.2, 'S', true ); // Montmartre Windmill South Launch Lip -> rockets to Inf_W3 / WestPlaza!
addRamp( 51.0,  26.0, 6.8, 4.2,  6.4,  9.4, 'E', true ); // Opera House East Launch -> catapults into Seine Thermal -> Observatory!
addRamp( 76.0, -33.2, 4.6, 8.8, 16.8, 20.6, 'N', false); // Grand Promenade North Speed Chute (roll SOUTH downhill past 32 m/s!)
addRamp( 76.0, -21.8, 4.6, 6.8, 16.8, 19.8, 'S', true ); // Grand Promenade South Launch Lip -> rockets across to Seine Observatory!
addRamp( 71.5, -94.0, 6.4, 4.4, 24.4, 27.4, 'W', true ); // Sky-Run Beacon West Launch -> soars straight onto East High Loft!
addRamp( 47.4, -40.2, 4.2, 6.2, 11.2, 13.8, 'S', true ); // East Belfry South Launch -> catapults down to Inf_E2 / East Terrace!
addRamp(  5.2,-178.5, 4.2, 6.4, 29.0, 32.0, 'S', true ); // Tour d'Or Citadel Grand Summit Launch -> massive reverse skyline glide!

// New Ball-Roll Launch Ramps & Mansard Chutes for Cooper Vault Roof & Expanded Western Skyline!
addRamp( 64.5,-146.5, 4.6, 7.6, 36.2, 39.4, 'S', true ); // Cooper Vault Roof SW Escape Launch -> catapults toward Goal/Roof4!
addRamp(-64.0,-118.5, 4.4, 6.8, 18.6, 21.6, 'N', true ); // NW Bastion North Launch -> launches toward NW Observatory!
addRamp(-64.0, -19.2, 4.4, 6.4,  9.4, 12.2, 'N', true ); // Château Bistro Terrace North Launch -> boosts toward Windmill!
addRamp( 76.0,-174.4, 4.6, 2.4, 27.4, 28.65, 'N', false); // Cooper Vault Interior Golden Sanctum Steps (Bridge -> Dais!)

// --- Place Cohesive Parisian Sky-Bridges (Tightrope Quarter & Cooper Vault Approach!) ---
addSkyBridge(-26.5,  -8.5, -24.0,  -8.5,  2.6, 2.6); // TQ_South <-> StartRoof West parapet arch
addSkyBridge(-44.0, -80.0, -49.0, -80.0, 14.2, 2.4); // WestClock <-> TQ_West wrought-iron catwalk
addSkyBridge( 42.5,-138.0,  46.2,-138.0, 24.4, 2.8); // East Summit <-> Vault West Bastion ornate bridge


// Clean rooftop architectural detail helpers (skylights & penthouse towers — climbable without clutter!)
function skylight(x,z,w,d,base,tint=0x76b8e8,em=0x1b3a66){
  block(x,z,w,d,0.55,base,0x58607c);
  mesh(new T.BoxGeometry(w-.35,0.28,d-.35),new T.MeshStandardMaterial({color:tint,emissive:em,emissiveIntensity:.48,roughness:.22,metalness:.2}),x,base+0.64,z);
  mesh(new T.BoxGeometry(w-.28,0.32,0.09), unitTrimM, x, base+0.65, z, false);
  mesh(new T.BoxGeometry(0.09,0.32,d-.28), unitTrimM, x, base+0.65, z, false);
}
const beaconMat=new T.MeshBasicMaterial({color:0xffdf88});
const twrWinMat=new T.MeshBasicMaterial({color:0xffe298});
function tower(x,z,w,d,h,base,col){
  block(x,z,w,d,h,base,col);
  mesh(new T.BoxGeometry(w+.48,.30,d+.48),parapetCopingM,x,base+h+0.05,z);
  mesh(new T.BoxGeometry(w+.68,.18,d+.68),corniceTrimM,x,base+h-0.24,z,false);
  for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
    mesh(new T.BoxGeometry(0.32, h, 0.32), corniceTrimM, x+sx*(w*0.5-0.06), base+h*0.5, z+sz*(d*0.5-0.06), false);
  }
  const wy=base + h - Math.min(2.2, h*0.34);
  mesh(new T.BoxGeometry(1.15, 1.45, d+0.08), twrWinMat, x, wy, z, false);
  mesh(new T.BoxGeometry(w+0.08, 1.45, 1.15), twrWinMat, x, wy, z, false);
  const lx=x+(w*0.5-0.15), lz=z+(d*0.5-0.15), ly=base+h+0.19;
  mesh(new T.CylinderGeometry(.045,.06,.55,6),M(0x282d3f,.5,.4),lx,ly+0.27,lz,false);
  mesh(new T.SphereGeometry(.12,8,6),beaconMat,lx,ly+0.60,lz,false);
}

// Spacious rooftop vents, crates & skylights across all 23 rooftops (clear parkour & guard lanes everywhere!)
block(-4.5,7.5,2.6,2.2,1.3,0,0x4d8c96);block(5.5,-1.5,1.6,1.6,2.6,0,0xa5584a);block(-5.5,-3.2,1.8,1.8,1.0,0,0xc9a05a);
block(-15.5,26,2.2,7.5,1.1,0,0x4d8c96);block(16.5,29.5,2.6,2.6,2.6,0,0xc9a05a);block(-4,31,5.5,2.2,.8,0,0xa5584a);
block(-4.0,-28,2.0,2.0,.9,0,0xc9a05a);block(-2.0,-28,2.0,2.0,1.8,0,0xb88a46);block(4.5,-67,2.2,2.2,1.2,14.2,0x4d8c96);
skylight(0,22,4.4,3.2,0);
skylight(45,-1,4.0,3.6,3.8);
skylight(41,-99,3.8,3.2,17.6);
block(-33,-68,2.2,2.0,1.2,12.0,0xc9a05a);
block(43,-42,2.2,2.2,1.2,11.2,0x4d8c96);
// Skylights & stepping crates on the new rooftops (Château, Opera & Tour d'Or skylights are smashable Laser Vaults!)
skylight(-62.5,-47.5,3.6,3.2,14.8,0xffca7a,0x5a3210); // Warm Montmartre loft skylight!
block(-35.5,-169.5,2.2,2.0,1.2,24.8,0xc9a05a);
block( 35.5,-169.5,2.2,2.0,1.2,24.8,0x4d8c96);

// 10 Pipe-Climbable Penthouse & Landmark Towers (high launch perches for 22m-98m ziplines & paragliding!)
tower(-18.5,  -0.5, 4.8, 4.8,  9.6,  0.0, 0x495b78); // Start Roof West Penthouse (top y=9.6)
tower( 18.5,  16.0, 4.4, 4.4,  6.2,  0.0, 0x664e78); // Start Roof East Lookout (top y=6.2)
tower(-39.0, -76.0, 5.0, 5.0,  8.8, 12.0, 0x556482); // West Clocktower Loft (top y=20.8)
tower( 49.0, -50.0, 4.8, 4.8,  7.8, 11.2, 0x73526e); // East Bell Tower (top y=19.0)
tower( 45.0,-101.0, 4.4, 4.4,  6.6, 17.6, 0x4a6b7c); // East High Loft Tower (top y=24.2)
tower( -5.8,-150.5, 4.4, 4.4,  5.6, 25.2, 0x4f5f82); // Goal Roof Lookout (top y=30.8)
tower(-50.5,  25.5, 4.8, 4.8,  8.2,  4.2, 0x562b6a); // NEW Le Château DJ Loft (top y=12.4)
tower( 48.5,  35.5, 5.2, 5.2,  7.2,  6.4, 0x466d6c); // NEW Opera House Balcony Tower (top y=13.6)
tower(-69.5, -55.5, 5.0, 5.0, 10.2, 14.8, 0x863644); // NEW Montmartre Windmill Tower (top y=25.0)
tower(  0.0,-189.0, 6.4, 6.4, 10.2, 29.0, 0x3e4866); // NEW Tour d'Or Summit Deck (top y=39.2 — `Top` spawn!)
// 3 Grand Sky-Run Waterfront Vista Towers (epic soaring & express-zipline launch perches!)
tower( 80.5,  28.5, 4.8, 4.8,  7.8, 10.8, 0x3e6678); // Seine Observatory Tower (top y=18.6)
tower( 82.5, -22.5, 4.8, 4.8,  8.2, 16.8, 0x624672); // Grand Promenade Pavilion Tower (top y=25.0)
tower( 80.5, -98.5, 5.0, 5.0,  9.8, 24.4, 0x3a4d74); // Sky-Run Beacon Spire Tower (top y=34.2)
tower(-68.5,-128.5, 4.8, 4.8,  7.6, 18.6, 0x48587a); // Montmartre North Bastion Watchtower (top y=26.2)

// Distant Parisian Twilight Skyline Silhouette (36 clean moody indigo towers — zero bright clutter!)
const mansardM=new T.MeshLambertMaterial({color:0x1b1936});
const skyCapGeo=new T.CylinderGeometry(0.32, 0.68, 1, 4);
const skySpkGeo=new T.ConeGeometry(0.55, 1, 5);
for(let i=0;i<36;i++){
  const a=(i/36)*6.283 + (Math.random()-.5)*.08,r=175+Math.random()*85,w=14+Math.random()*18,h=32+Math.random()*76,d=14+Math.random()*18;
  const bx=-4+Math.cos(a)*r, by=-24+h/2+Math.random()*16, bz=-76+Math.sin(a)*r;
  mesh(new T.BoxGeometry(w,h,d), facade(SKY_WALLS[i%3], w, h, true), bx, by, bz, false);
  if(i%2===0){
    const rh=4.5+Math.random()*5.0, md=Math.min(w,d);
    const cap=new T.Mesh(skyCapGeo, mansardM);
    cap.position.set(bx,by+h/2+rh/2,bz); cap.scale.set(md, rh, md); cap.rotation.y=Math.PI/4;
    cap.matrixAutoUpdate=false; cap.updateMatrix(); world.add(cap);
    if(i%6===0){
      const sh=10+Math.random()*6;
      const spk=new T.Mesh(skySpkGeo, mansardM);
      spk.position.set(bx,by+h/2+rh+sh*0.5,bz); spk.scale.set(1, sh, 1);
      spk.matrixAutoUpdate=false; spk.updateMatrix(); world.add(spk);
    }
  }
}

// Distant Parisian Eiffel Tower Horizon Silhouette rising softly in the northern twilight mist!
{
  const ef=new T.Group(); ef.position.set(-46, -24, -335); world.add(ef);
  const efM=new T.MeshBasicMaterial({color:0x3c2c58,fog:true});
  const legG=new T.CylinderGeometry(1.1, 3.6, 56, 6);
  for(const [sx,sz] of [[-12,-12],[12,-12],[-12,12],[12,12]]){
    const l=new T.Mesh(legG,efM); l.position.set(sx*0.65, 28, sz*0.65);
    l.rotation.z = sx>0 ? 0.16 : -0.16; l.rotation.x = sz>0 ? -0.16 : 0.16; ef.add(l);
  }
  const d1=new T.Mesh(new T.BoxGeometry(20,3.2,20),efM); d1.position.y=32; ef.add(d1);
  const d2=new T.Mesh(new T.BoxGeometry(12,2.8,12),efM); d2.position.y=60; ef.add(d2);
  const mid=new T.Mesh(new T.CylinderGeometry(4.2,9.5,32,4),efM); mid.position.y=46; mid.rotation.y=Math.PI/4; ef.add(mid);
  const top=new T.Mesh(new T.ConeGeometry(4.5,64,4),efM); top.position.y=94; top.rotation.y=Math.PI/4; ef.add(top);
  const tipLight=new T.Mesh(new T.SphereGeometry(1.5,8,6),new T.MeshBasicMaterial({color:0xffe498,fog:false}));
  tipLight.position.y=127; ef.add(tipLight);
}

// Shimmering Midnight Parisian Seine Canal Water Plane far below the rooftops (y = -22)!
{
  const wc=document.createElement('canvas');wc.width=256;wc.height=256;const wg=wc.getContext('2d');
  wg.fillStyle='#19183a';wg.fillRect(0,0,256,256);
  for(let i=0;i<90;i++){
    wg.fillStyle=i%3===0?'rgba(255,214,126,0.14)':(i%3===1?'rgba(140,115,215,0.12)':'rgba(85,155,220,0.10)');
    wg.fillRect(Math.random()*240, Math.random()*252, 10+Math.random()*36, 2+Math.random()*3);
  }
  const wt=new T.CanvasTexture(wc);wt.wrapS=wt.wrapT=T.RepeatWrapping;wt.repeat.set(22,22);wt.encoding=T.sRGBEncoding;
  G.waterTex=wt;
  const water=new T.Mesh(new T.PlaneGeometry(660,660),new T.MeshStandardMaterial({map:wt,color:0x2a2958,roughness:0.26,metalness:0.35}));
  water.rotation.x=-Math.PI/2; water.position.set(0,-13.4,-75); world.add(water);
}

// Stars + iconic glowing Sly 2 Parisian Harvest Moon hanging over the northern skyline!
const sp=[];for(let i=0;i<320;i++){const a=Math.random()*6.283,e=.15+Math.random()*1.2,r=440;sp.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r)}
const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));
const stars=new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,fog:false}));scene.add(stars);
const moonGroup=new T.Group();
{
  const mDisc=new T.Mesh(new T.SphereGeometry(20,24,18),new T.MeshBasicMaterial({color:0xfff4cc,fog:false}));
  const mc=document.createElement('canvas');mc.width=mc.height=128;const mg=mc.getContext('2d');
  const mrg=mg.createRadialGradient(64,64,14,64,64,64);
  mrg.addColorStop(0,'rgba(255,238,180,0.45)');mrg.addColorStop(0.45,'rgba(200,175,255,0.16)');mrg.addColorStop(1,'rgba(160,120,255,0)');
  mg.fillStyle=mrg;mg.fillRect(0,0,128,128);
  const mHalo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(mc),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
  mHalo.scale.setScalar(105);
  moonGroup.add(mDisc,mHalo);
  scene.add(moonGroup);
}
// Goal Ring atop GoalRoof (y = 25.2)
const goalPos=new T.Vector3(0,26.8,-146);
const goal=new T.Mesh(new T.TorusGeometry(1.2,.14,12,32),applyMoonRim(new T.MeshToonMaterial({color:0xffc83c,gradientMap:celGrad4,emissive:0xffa000,emissiveIntensity:.75}),0.38));goal.position.copy(goalPos);scene.add(goal);
const beam=new T.Mesh(new T.CylinderGeometry(.95,.95,52,16,1,true),new T.MeshBasicMaterial({color:0xffd870,transparent:true,opacity:.18,side:T.DoubleSide,depthWrite:false,fog:false}));beam.position.set(0,46,-146);scene.add(beam);


// 3 Parisian Courtyard Thermal Updraft Columns (soar straight back up to high rooftops while Paragliding!)
const thermals=[];
{
  const thMatRing=new T.MeshBasicMaterial({color:0x76e8ff,transparent:true,opacity:0.26,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
  const thMatCol=new T.MeshBasicMaterial({color:0x52c8ff,transparent:true,opacity:0.065,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
  const thBaseM=new T.MeshBasicMaterial({color:0x8cf2ff,transparent:true,opacity:0.24,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
  for(const [tx,ty,tz,th,tr] of [
    [-6.5,  0.0,   2.5, 25.5, 2.9], // Start Roof Thermal -> soars above West Penthouse, Spine & Nightclub
    [-15.5,-9.6, -13.5, 36.0, 3.0], // Grand Boulevard Street Thermal -> lifts from street right up to rooftops!
    [10.5, -9.6, -42.0, 44.0, 3.1], // Central Avenue Street Thermal -> lifts from street all the way to Clocktower & Roof 4!
    [-16.0,14.0,-138.0, 38.5, 3.1], // Northern Citadel Thermal -> soars above Goal Lookout, Sky-Bridges & Tour d'Or
    [ 61.5, -9.6,  24.0, 38.0, 3.2], // Grand Sky-Run South Thermal -> lifts Opera Ball-Roll launch right up to Seine Observatory!
    [ 62.5, -9.6, -24.0, 44.0, 3.2], // Grand Sky-Run Mid Thermal -> bridges East Belfry & Grand Promenade Pavilion!
    [ 60.5, -9.6, -96.0, 48.0, 3.3], // Grand Sky-Run North Thermal -> links East High Loft & Sky-Run Beacon!
    [ 76.0, 28.6,-179.5, 16.5, 2.7], // Cooper Vault Sanctum Escape Thermal -> soars straight out Skylight Dome!
    [-54.0, -9.6,-142.0, 42.0, 3.2], // Northwest Canyon Street Thermal -> lifts street explorers straight to NW Bastion & Observatory!
    [-54.0, -9.6, -14.0, 32.0, 3.0]  // Southwest Château Street Thermal -> links Château & Bistro Terrace!
  ]){
    const grp=new T.Group(); grp.position.set(tx,ty,tz); world.add(grp);
    const col=new T.Mesh(new T.CylinderGeometry(tr*0.76, tr*0.92, th, 14, 1, true), thMatCol);
    col.position.y=th*0.5; grp.add(col);
    const baseR=new T.Mesh(new T.RingGeometry(tr*0.58, tr*0.86, 24), thBaseM);
    baseR.rotation.x=-Math.PI/2; baseR.position.y=0.08; grp.add(baseR);
    const rings=[];
    for(let ri=0;ri<6;ri++){
      const rg=new T.Mesh(new T.TorusGeometry(tr*(0.55+(ri%4)*0.07), 0.045, 6, 20), thMatRing.clone());
      rg.rotation.x=Math.PI/2;
      grp.add(rg);
      rings.push({m:rg, ph:ri/6});
    }
    thermals.push({x:tx, y:ty, z:tz, h:th, r:tr, grp, rings});
  }
}

// 90 Drifting Parisian Twilight Fireflies / Rooftop Embers (single GPU draw call!)
const emberData=[];
const emberGeo=(()=>{
  const cnt=90, pos=new Float32Array(cnt*3), cols=new Float32Array(cnt*3);
  const cGold=new T.Color(0xffdc84), cLav=new T.Color(0xb8a4ff), cCyan=new T.Color(0x7ee6ff);
  for(let i=0;i<cnt;i++){
    const bx=-74 + Math.random()*132, by=2.5 + Math.random()*40, bz=-196 + Math.random()*236;
    pos[i*3]=bx; pos[i*3+1]=by; pos[i*3+2]=bz;
    const cc = (i%5===0) ? cCyan : ((i%3===0) ? cLav : cGold);
    cols[i*3]=cc.r; cols[i*3+1]=cc.g; cols[i*3+2]=cc.b;
    emberData.push({bx,by,bz,ph:Math.random()*6.28,sp:0.45+Math.random()*0.85,rad:0.8+Math.random()*1.6});
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos,3));
  g.setAttribute('color', new T.BufferAttribute(cols,3));
  return g;
})();
const embers=new T.Points(emberGeo, new T.PointsMaterial({size:3.2,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:0.72,blending:T.AdditiveBlending,depthWrite:false}));
world.add(embers);

// Toggleable Parisian Midnight Rain (single GPU LineSegments draw call — 320 streaks tracking the camera!)
const RAIN_N=320;
const rainDrops=[];
const rainGeo=(()=>{
  const pos=new Float32Array(RAIN_N*2*3);
  for(let i=0;i<RAIN_N;i++){
    const rx=(Math.random()-.5)*44, ry=Math.random()*28 - 4, rz=(Math.random()-.5)*44;
    rainDrops.push({x:rx, y:ry, z:rz, sp:22+Math.random()*9});
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos,3));
  return g;
})();
const rainLines=new T.LineSegments(rainGeo, new T.LineBasicMaterial({color:0xa8d4ff,transparent:true,opacity:0.34,depthWrite:false}));
rainLines.visible=false; rainLines.frustumCulled=false; scene.add(rainLines);

// 12 Pooled Midnight Rain Rooftop Splash Rings (zero per-frame allocations!)
const rainSplashes=[];
{
  const splGeo=new T.RingGeometry(0.06, 0.16, 12); splGeo.rotateX(-Math.PI/2);
  for(let i=0;i<12;i++){
    const m=new T.Mesh(splGeo, new T.MeshBasicMaterial({color:0xa8e0ff,transparent:true,opacity:0,depthWrite:false}));
    m.visible=false; scene.add(m);
    rainSplashes.push({m, age:Math.random()*0.5, dur:0.42+Math.random()*0.18});
  }
}


// 11. PLAYABLE PARISIAN COBBLESTONE STREET FLOOR (`STREET_Y = -9.6`), STONE QUAY WALLS, LAMPS, CAFÉS & LIVING PIGEONS!
const pigeons=[];
{
  const cobTex=(()=>{
    const c=document.createElement('canvas'); c.width=128; c.height=128; const g=c.getContext('2d');
    g.fillStyle='#353752'; g.fillRect(0,0,128,128);
    const cols=['#434666','#3a3d5a','#4b4f72','#383b56'];
    for(let r=0;r<8;r++){
      const off=(r%2)*10;
      for(let k=-1;k<8;k++){
        g.fillStyle=cols[(r*5+k+8)%4];
        g.fillRect(k*20+off+1, r*16+1, 18, 14);
      }
    }
    g.strokeStyle='rgba(16,14,30,0.48)'; g.lineWidth=1.5;
    for(let r=0;r<=8;r++){g.beginPath(); g.moveTo(0,r*16); g.lineTo(128,r*16); g.stroke();}
    const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(34, 52); t.encoding=T.sRGBEncoding; t.anisotropy=4;
    return t;
  })();
  const streetMat = applyMoonRim(new T.MeshToonMaterial({map:cobTex, gradientMap:celGrad4}), 0.14);
  const stW=190, stD=252, stX=11, stZ=-78;
  const stMesh=new T.Mesh(new T.BoxGeometry(stW, 4.2, stD), streetMat);
  stMesh.position.set(stX, STREET_Y - 2.1, stZ); stMesh.receiveShadow=true; world.add(stMesh);
  solids.push({x:stX, z:stZ, hw:stW*0.5, hd:stD*0.5, top:STREET_Y, bottom:STREET_Y - 4.2, street:true});

  // Sculpted Parisian Stone Quai Parapet Balustrades framing the waterfront Seine Canal rim!
  const quayM=M(0x6c7292, .78), quayCapM=M(0x8890b2, .72), quayLampM=new T.MeshBasicMaterial({color:0xffe290});
  const addQuayWall=(qx, qz, qw, qd)=>{
    mesh(new T.BoxGeometry(qw, 1.15, qd), quayM, qx, STREET_Y + 0.575, qz, false);
    mesh(new T.BoxGeometry(qw+0.16, 0.18, qd+0.16), quayCapM, qx, STREET_Y + 1.18, qz, false);
    solids.push({x:qx, z:qz, hw:qw*0.5, hd:qd*0.5, top:STREET_Y + 1.24, bottom:STREET_Y});
  };
  addQuayWall(stX,  47.5, stW, 1.0);
  addQuayWall(stX,-203.5, stW, 1.0);
  addQuayWall(-83.5, stZ, 1.0, stD);
  addQuayWall(105.5, stZ, 1.0, stD);
  for(let qz=-188; qz<=36; qz+=28){
    for(const qx of [-83.5, 105.5]){
      mesh(new T.BoxGeometry(0.95, 1.65, 0.95), quayCapM, qx, STREET_Y+0.82, qz, false);
      mesh(new T.SphereGeometry(0.24, 8, 6), quayLampM, qx, STREET_Y+1.92, qz, false);
    }
  }

  // Subtle Avenue Flagstone Curb Runners guiding eyes cleanly along the main Parisian boulevards!
  const runnerM=M(0x4f5476, .84);
  for(const [rx,rz,rw,rd] of [
    [-6, -13.5, 118, 4.4],
    [-30,  16.0, 4.4, 52],
    [ 30,  16.0, 4.4, 58],
    [ 12, -52.0, 4.4, 72],
    [-18, -68.0, 4.4, 86],
    [  0,-118.0, 62, 4.6]
  ]){
    const rM=new T.Mesh(new T.BoxGeometry(rw, 0.06, rd), runnerM);
    rM.position.set(rx, STREET_Y+0.02, rz); rM.receiveShadow=true; world.add(rM);
  }

  // 22 Perimeter Parisian Gooseneck Streetlamps with warm glowing pools (strictly hugging building edges — ZERO lane clutter!)
  const lpPoleM=M(0x232738, .48, .55), lpGlobeM=new T.MeshBasicMaterial({color:0xffe494});
  const lpPoolGeo=new T.CircleGeometry(3.2, 16); lpPoolGeo.rotateX(-Math.PI/2);
  const lpPoolM=new T.MeshBasicMaterial({color:0xffd472, transparent:true, opacity:0.12, depthWrite:false, blending:T.AdditiveBlending});
  const lpPoleGeo=new T.CylinderGeometry(0.065, 0.11, 4.4, 7);
  const lpArmGeo=new T.BoxGeometry(0.85, 0.09, 0.09);
  const lpCapGeo=new T.ConeGeometry(0.32, 0.28, 6);
  const lpLanGeo=new T.CylinderGeometry(0.18, 0.14, 0.34, 6);
  function addStreetLamp(x, z, rotY=0){
    const lg=new T.Group(); lg.position.set(x, STREET_Y, z); lg.rotation.y=rotY; world.add(lg);
    const pole=new T.Mesh(lpPoleGeo, lpPoleM); pole.position.y=2.2; lg.add(pole);
    const arm=new T.Mesh(lpArmGeo, lpPoleM); arm.position.set(0.38, 4.35, 0); lg.add(arm);
    const cap=new T.Mesh(lpCapGeo, lpPoleM); cap.position.set(0.76, 4.24, 0); lg.add(cap);
    const lan=new T.Mesh(lpLanGeo, lpGlobeM); lan.position.set(0.76, 3.96, 0); lg.add(lan);
    const pool=new T.Mesh(lpPoolGeo, lpPoolM); pool.position.set(0.76, 0.06, 0); lg.add(pool);
  }
  [
    [-25.4, 12.2, Math.PI], [-25.4, 19.8, Math.PI],
    [ 25.4, 12.2, 0],       [ 25.4, 19.8, 0],
    [-14.0, -7.2, -Math.PI/2], [ 14.0, -7.2, -Math.PI/2],
    [ -8.2,-20.2,  Math.PI/2], [  8.2,-20.2,  Math.PI/2],
    [-34.8, 10.5, 0],       [-34.8, 28.0, 0],
    [ 33.8, 23.0, Math.PI], [ 33.8, 38.0, Math.PI],
    [-25.0,-34.0, 0],       [ 34.4, -8.5, Math.PI],
    [ -3.8,-58.2, Math.PI/2], [  3.8,-73.8, -Math.PI/2],
    [-27.0,-68.5, 0],       [-45.0,-68.5, Math.PI],
    [ 37.0,-46.0, Math.PI], [-27.5,-118.0, 0],
    [ 28.5,-140.0, Math.PI], [ -9.8,-146.0, Math.PI]
  ].forEach(l=>addStreetLamp(...l));

  // 10 Tucked Parisian Sidewalk Café Bistro Sets (marble table + twin chairs + warm candle, flush against storefronts!)
  const cafTopM=M(0xe6e0d4, .55), cafIronM=M(0x262a3e, .5, .5), cafCndM=new T.MeshBasicMaterial({color:0xffe478});
  const cafTopGeo=new T.CylinderGeometry(0.46, 0.46, 0.06, 10);
  const cafLegGeo=new T.CylinderGeometry(0.04, 0.14, 0.72, 6);
  const cafSeatGeo=new T.CylinderGeometry(0.22, 0.22, 0.05, 8);
  const cafBackGeo=new T.BoxGeometry(0.36, 0.46, 0.05);
  function addCafeTable(x, z, rotY=0){
    const cg=new T.Group(); cg.position.set(x, STREET_Y, z); cg.rotation.y=rotY; world.add(cg);
    const tL=new T.Mesh(cafLegGeo, cafIronM); tL.position.y=0.36; cg.add(tL);
    const tT=new T.Mesh(cafTopGeo, cafTopM); tT.position.y=0.73; cg.add(tT);
    const cn=new T.Mesh(new T.CylinderGeometry(0.035,0.04,0.14,6), cafCndM); cn.position.y=0.83; cg.add(cn);
    for(const s of [-1,1]){
      const st=new T.Mesh(cafSeatGeo, cafIronM); st.position.set(s*0.64, 0.44, 0); cg.add(st);
      const bk=new T.Mesh(cafBackGeo, cafIronM); bk.position.set(s*0.80, 0.68, 0); bk.rotation.y=Math.PI/2; cg.add(bk);
    }
  }
  [
    [-34.6, 13.0, 0], [-34.6, 25.0, 0],
    [ 33.6, 26.5, 0], [ 33.6, 35.5, 0],
    [-16.0, -7.2, Math.PI/2], [ 16.0, -7.2, Math.PI/2],
    [ 34.4,  2.5, 0], [-25.0,-24.0, 0],
    [ 36.8,-41.5, 0], [-26.8,-66.0, 0]
  ].forEach(c=>addCafeTable(...c));

  // 5 Flocks of Living Cel-Shaded Parisian Pigeons (calm when sneaking slowly, burst upward if sprinting!)
  const pigBodyM=M(0x7c86a2, .75), pigWingM=M(0x4c5470, .78), pigBeakM=M(0xe6a832, .5);
  const pigBodyG=new T.SphereGeometry(0.14, 7, 6); pigBodyG.scale(0.85, 0.9, 1.35);
  const pigHeadG=new T.SphereGeometry(0.085, 6, 6);
  const pigWingG=new T.BoxGeometry(0.24, 0.03, 0.16);
  function addPigeonFlock(cx, cy, cz, count=4){
    for(let i=0;i<count;i++){
      const a=(i/count)*Math.PI*2 + Math.random()*0.6, r=0.35 + Math.random()*0.65;
      const px=cx+Math.cos(a)*r, pz=cz+Math.sin(a)*r;
      const g=new T.Group(); g.position.set(px, cy+0.11, pz); g.rotation.y=Math.random()*6.28; world.add(g);
      const bd=new T.Mesh(pigBodyG, pigBodyM); g.add(bd);
      const hd=new T.Mesh(pigHeadG, pigBodyM); hd.position.set(0, 0.11, 0.12); g.add(hd);
      const bk=new T.Mesh(new T.ConeGeometry(0.025, 0.08, 4), pigBeakM); bk.rotation.x=Math.PI/2; bk.position.set(0, 0.10, 0.21); g.add(bk);
      const wL=new T.Mesh(pigWingG, pigWingM); wL.position.set( 0.14, 0.04, 0); g.add(wL);
      const wR=new T.Mesh(pigWingG, pigWingM); wR.position.set(-0.14, 0.04, 0); g.add(wR);
      pigeons.push({g, hd, wL, wR, homeX:px, homeY:cy+0.11, homeZ:pz, state:'perch', flyT:0, vx:0, vy:0, vz:0, ph:Math.random()*6.28});
    }
  }
  addPigeonFlock(-10.0,  0.0,  26.0, 4);
  addPigeonFlock(  0.0, -9.6, -13.5, 4);
  addPigeonFlock(-30.0, -9.6,  16.0, 3);
  addPigeonFlock( 44.0,  3.8,   1.5, 3);
  addPigeonFlock( -3.0, 25.2,-142.0, 4);

  // --- ALIVE PARISIAN STREET LANDMARKS (Fountain, Metro Kiosks, Vintage Delivery Trucks, Linden Trees, Benches & Street Arches!) ---
  {
    const fg = new T.Group(); fg.position.set(-16.5, STREET_Y, -46.0); world.add(fg);
    const fStoneM = M(0x7c84a4, .74), fCapM = M(0x9aa2c2, .68), fWaterM = new T.MeshBasicMaterial({color:0x66dcff, transparent:true, opacity:0.78});
    const basin = new T.Mesh(new T.CylinderGeometry(2.65, 2.85, 0.85, 8), fStoneM); basin.position.y=0.425; basin.receiveShadow=true; fg.add(basin);
    const rim   = new T.Mesh(new T.TorusGeometry(2.58, 0.16, 6, 8), fCapM); rim.rotation.x=Math.PI/2; rim.position.y=0.85; fg.add(rim);
    const wDisc = new T.Mesh(new T.CircleGeometry(2.48, 8), fWaterM); wDisc.rotation.x=-Math.PI/2; wDisc.position.y=0.78; fg.add(wDisc);
    const col   = new T.Mesh(new T.CylinderGeometry(0.32, 0.52, 2.35, 8), fStoneM); col.position.y=1.35; fg.add(col);
    const bowl  = new T.Mesh(new T.CylinderGeometry(1.15, 0.42, 0.36, 8), fCapM); bowl.position.y=2.25; fg.add(bowl);
    const jet   = new T.Mesh(new T.CylinderGeometry(0.14, 0.38, 1.45, 8), new T.MeshBasicMaterial({color:0x9ef0ff, transparent:true, opacity:0.65, blending:T.AdditiveBlending}));
    jet.position.y=2.95; fg.add(jet);
    solids.push({x:-16.5, z:-46.0, hw:2.45, hd:2.45, top:STREET_Y+0.92, bottom:STREET_Y});
  }

  const kGreenM = M(0x286e5c, .62, .22), kRoofM = M(0x1f4f46, .58, .28), kSignM = new T.MeshBasicMaterial({color:0xffe488});
  function addParisKiosk(kx, kz, ry=0){
    const kg = new T.Group(); kg.position.set(kx, STREET_Y, kz); kg.rotation.y=ry; world.add(kg);
    const base = new T.Mesh(new T.CylinderGeometry(1.32, 1.42, 2.75, 8), kGreenM); base.position.y=1.375; base.castShadow=true; addInkOutline(base, 0.016); kg.add(base);
    const win  = new T.Mesh(new T.CylinderGeometry(1.36, 1.36, 0.72, 8), kSignM); win.position.y=1.92; kg.add(win);
    const dome = new T.Mesh(new T.ConeGeometry(1.68, 1.35, 8), kRoofM); dome.position.y=3.42; addInkOutline(dome, 0.014); kg.add(dome);
    const orb  = new T.Mesh(new T.SphereGeometry(0.22, 8, 6), kSignM); orb.position.y=4.18; kg.add(orb);
    solids.push({x:kx, z:kz, hw:1.35, hd:1.35, top:STREET_Y+3.1, bottom:STREET_Y});
  }
  addParisKiosk( 21.0, -13.5, 0.2);
  addParisKiosk(-52.0, -38.0, 0.5);
  addParisKiosk(-14.0,-105.0, 0.0);

  const trkBodyM = [M(0x465a7e,.62,.22), M(0x883b3b,.66,.18), M(0x3e6a62,.64,.20)];
  const trkCabG  = new T.BoxGeometry(1.68, 1.28, 1.35), trkBoxG = new T.BoxGeometry(1.86, 1.62, 2.55);
  const trkWhG   = new T.CylinderGeometry(0.36, 0.36, 0.24, 10); trkWhG.rotateZ(Math.PI/2);
  const trkDarkM = M(0x1b1e2e, .55, .4), trkHlM = new T.MeshBasicMaterial({color:0xfff0aa});
  [
    [-30.0,  -6.5, 0, 0], [ 28.5,  -4.0, Math.PI, 1], [-14.0,  41.5, Math.PI/2, 2],
    [ 14.5, -78.0, 0, 1], [ 30.5, -62.0, Math.PI, 0], [ 18.0,-128.0, Math.PI/2, 2]
  ].forEach(([tx, tz, ry, ci])=>{
    const tg = new T.Group(); tg.position.set(tx, STREET_Y, tz); tg.rotation.y=ry; world.add(tg);
    const bx = new T.Mesh(trkBoxG, trkBodyM[ci%3]); bx.position.set(0, 1.24, -0.58); bx.castShadow=true; addInkOutline(bx,0.016); tg.add(bx);
    const cb = new T.Mesh(trkCabG, trkBodyM[(ci+1)%3]); cb.position.set(0, 1.06, 1.34); cb.castShadow=true; addInkOutline(cb,0.014); tg.add(cb);
    for(const [wx,wz] of [[-0.90,1.25],[0.90,1.25],[-0.90,-1.25],[0.90,-1.25]]){
      const wh = new T.Mesh(trkWhG, trkDarkM); wh.position.set(wx, 0.36, wz); tg.add(wh);
    }
    for(const hx of [-0.55, 0.55]){
      const hl = new T.Mesh(new T.SphereGeometry(0.12, 6, 6), trkHlM); hl.position.set(hx, 0.72, 2.04); tg.add(hl);
    }
    const rot90 = Math.abs(Math.sin(ry)) > 0.7;
    solids.push({x:tx, z:tz, hw:rot90?2.0:0.96, hd:rot90?0.96:2.0, top:STREET_Y+2.06, bottom:STREET_Y});
  });

  const trTrunkM = M(0x583824, .82), trLeafM = M(0x2c6e58, .78), trLeaf2M = M(0x3a8468, .76), planM = M(0x6c7290, .80);
  const trTrunkG = new T.CylinderGeometry(0.16, 0.24, 2.2, 7), trCrownG = new T.DodecahedronGeometry(1.32, 0), planG = new T.BoxGeometry(1.55, 0.55, 1.55);
  [
    [-25.5,  -4.0], [ 25.5,  -4.0], [-22.0, -21.0], [ 14.5, -21.0],
    [-35.0,  33.0], [ 34.5,  19.0], [-25.5, -44.0], [ 36.0, -34.0],
    [ -9.0, -56.0], [ 28.5, -48.0], [-26.5, -86.0], [ 34.0, -84.0],
    [-26.5,-106.0], [ 32.0,-112.0], [-14.0,-132.0], [ 14.0,-132.0]
  ].forEach(([tx, tz], idx)=>{
    const tg = new T.Group(); tg.position.set(tx, STREET_Y, tz); world.add(tg);
    const pl = new T.Mesh(planG, planM); pl.position.y=0.275; tg.add(pl);
    const tk = new T.Mesh(trTrunkG, trTrunkM); tk.position.y=1.55; tg.add(tk);
    const cr = new T.Mesh(trCrownG, idx%2 ? trLeafM : trLeaf2M); cr.position.y=3.25; cr.scale.set(1.05, 1.25, 1.05); cr.rotation.y=idx*0.9; addInkOutline(cr,0.014); tg.add(cr);
    solids.push({x:tx, z:tz, hw:0.78, hd:0.78, top:STREET_Y+0.55, bottom:STREET_Y});
  });

  const bnWoodM = M(0x6b4226, .80), bnSeatG = new T.BoxGeometry(1.85, 0.10, 0.52), bnBackG = new T.BoxGeometry(1.85, 0.42, 0.08);
  [
    [-19.5, -7.2, 0], [ 19.5, -7.2, 0], [-34.6, 18.8, Math.PI/2], [ 33.6, 31.0, -Math.PI/2],
    [-25.0,-34.5, Math.PI/2], [ 34.4, -4.5, -Math.PI/2], [-10.5,-44.0, 0], [ 29.0,-38.0, Math.PI/2],
    [-26.0,-76.0, Math.PI/2], [ 14.0,-115.5, 0]
  ].forEach(([bx, bz, ry])=>{
    const bg = new T.Group(); bg.position.set(bx, STREET_Y, bz); bg.rotation.y=ry; world.add(bg);
    const s = new T.Mesh(bnSeatG, bnWoodM); s.position.y=0.46; bg.add(s);
    const bk= new T.Mesh(bnBackG, bnWoodM); bk.position.set(0, 0.72, -0.22); bk.rotation.x=-0.16; bg.add(bk);
    for(const lx of [-0.78, 0.78]){const lg=new T.Mesh(new T.BoxGeometry(0.08, 0.46, 0.48), cafIronM); lg.position.set(lx, 0.23, 0); bg.add(lg);}
  });

  const archBulbG = new T.SphereGeometry(0.14, 6, 6);
  const archCols  = [new T.MeshBasicMaterial({color:0xffe27a}), new T.MeshBasicMaterial({color:0xff9c66}), new T.MeshBasicMaterial({color:0x7eeeff})];
  for(const [ax,az,bx,bz,yH] of [
    [-24.2, 6.0, -35.8, 6.0, -3.4], [ 24.2, 24.0, 34.8, 24.0, -3.2],
    [ -7.2,-13.5, 7.2,-13.5, -3.0], [-25.8,-38.0,-16.5,-38.0, -3.2],
    [ 27.2,-28.0, 38.8,-28.0, -2.8]
  ]){
    const pts=[];
    for(let i=0;i<=6;i++){
      const u=i/6;
      const px=ax+(bx-ax)*u, pz=az+(bz-az)*u, py=yH - Math.sin(u*Math.PI)*0.85;
      pts.push(new T.Vector3(px,py,pz));
      if(i>0 && i<6){const bb=new T.Mesh(archBulbG, archCols[i%3]); bb.position.set(px,py-0.15,pz); world.add(bb);}
    }
    world.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 10, 0.02, 5, false), cafIronM));
  }

  // Clean Peripheral Parisian Backdrop Buildings strictly OUTSIDE the quay walls (zero street interference!)
  const periphBuildings=[
    [-98, 20,18,22, 4.0],[-98,-35,20,22, 8.5],[-98,-90,20,24,12.0],[-98,-155,20,24,16.0],
    [122, 20,18,22, 5.0],[122,-35,20,22, 9.5],[122,-95,20,24,13.5],[122,-155,20,24,17.0],
    [-40, 64,22,16, 3.0],[ 10, 66,24,16, 4.5],[ 52, 64,20,16, 5.5],
    [-46,-220,22,18,18.0],[  0,-224,26,18,22.0],[ 46,-220,22,18,18.0]
  ];
  const lowerRoofM=M(0x363354,.88);
  periphBuildings.forEach((b,idx)=>{
    const [mx,mz,mw,md,mtop]=b;
    const h=42;
    mesh(new T.BoxGeometry(mw,h,md),facade(SKY_WALLS[idx%3],mw,h,true),mx,mtop-h/2,mz,false);
    const rh=3.2+(idx%3)*1.1;
    const cap=new T.Mesh(new T.CylinderGeometry(Math.min(mw,md)*0.34,Math.min(mw,md)*0.68,rh,4),lowerRoofM);
    cap.position.set(mx,mtop+rh/2,mz); cap.rotation.y=Math.PI/4; world.add(cap);
  });
}


  Object.assign(G, {
    world, solids, mesh, STREET_Y, tunnels, WALLS,
    addRoofTrim, buildTunnelArch, roof, block, unitTrimM, beaconMat,
    addRamp, addSkyBridge,
    skylight, tower,
    stars, moonGroup, goalPos, goal, beam,
    thermals, emberData, emberGeo, embers,
    RAIN_N, rainDrops, rainGeo, rainLines, rainSplashes,
    pigeons,
  });
}
