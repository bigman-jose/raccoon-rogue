// Raccoon Rogue — Clue Bottles, Crates, Safes, Hiding Barrels, Searchlights/Relays, Fireworks & Landmarks
import { SFX } from '../audio.js';

export function buildProps(G) {
  const {
    T, scene, world, solids, mesh, STREET_Y, block, beaconMat, unitTrimM, vaultGlowMeshes,
    celGrad4, applyMoonRim, M, addInkOutline,
    sparkleTex, awnRedM, awnTealM, awnPurpM,
    sparkleAnims, fireworkCrates, fwRockets, fwSparks,
  } = G;

// ---------- 4 INTERACTIVE PARISIAN FIREWORKS MORTAR CRATES (Whack to Launch Sky-Burst Fireworks!) ----------
{
  const fwWoodM = M(0x8c2838, .72), fwBandM = M(0xe6b830, .38, .55);
  const fwCols  = [0xffdf58, 0x5ceeff, 0xff58c8, 0x58ff9a];
  function addFireworkCrate(x, y, z, name){
    const g = new T.Group(); g.position.set(x, y, z); world.add(g);
    const box = new T.Mesh(new T.BoxGeometry(1.1, 0.92, 1.1), fwWoodM); box.position.y=0.46; box.castShadow=true; addInkOutline(box,0.013); g.add(box);
    const band = new T.Mesh(new T.BoxGeometry(1.15, 0.14, 1.15), fwBandM); band.position.y=0.72; g.add(band);
    for(let i=0;i<3;i++){
      const rx = (i-1)*0.28;
      const rk = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.55, 6), new T.MeshBasicMaterial({color:fwCols[i]}));
      rk.position.set(rx, 1.06, 0); g.add(rk);
      const tip = new T.Mesh(new T.ConeGeometry(0.09, 0.22, 6), fwBandM);
      tip.position.set(rx, 1.44, 0); g.add(tip);
    }
    fireworkCrates.push({g, x, y, z, name, cd:0});
  }
  addFireworkCrate( 15.0,  0.0,  32.5, 'Start Plaza Fireworks');
  addFireworkCrate( 48.0,  6.4,  24.5, 'Opera Gala Fireworks');
  addFireworkCrate( -6.5, 29.0,-183.5, "Tour d'Or Summit Fireworks");
  addFireworkCrate( 86.5, 36.2,-145.0, 'Cooper Vault Celebration');
}

// ---------- Parisian Rooftop Landmarks, Chimneys, Smoke Wisps, Bistro Lanterns, Awnings & Mid-Level Street Depth ----------
// 1. Climbable Parisian Terracotta Chimney Stacks (16 stacks + gentle drifting smoke puffs!)
const potM=M(0x9a4834,.82);
const smokeTex=(()=>{
  const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');
  const rg=g.createRadialGradient(32,32,4,32,32,30);
  rg.addColorStop(0,'rgba(235,220,245,0.34)');rg.addColorStop(0.6,'rgba(180,160,210,0.12)');rg.addColorStop(1,'rgba(150,130,190,0)');
  g.fillStyle=rg;g.fillRect(0,0,64,64);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
})();
const smokePuffs=[];
function chimney(x,z,h,base,withSmoke=false){
  block(x,z,1.5,1.5,h,base,0x6e484a);
  mesh(new T.BoxGeometry(1.72,.22,1.72),M(0x8890ad,.8),x,base+h+0.04,z);
  for(const [dx,dz] of [[-.32,-.26],[.32,.26],[-.28,.30]]){
    mesh(new T.CylinderGeometry(.14,.18,.48,8),potM,x+dx,base+h+0.34,z+dz);
    mesh(new T.CylinderGeometry(.18,.16,.08,8),potM,x+dx,base+h+0.58,z+dz,false);
  }
  if(withSmoke){
    for(let i=0;i<2;i++){
      const sm=new T.Sprite(new T.SpriteMaterial({map:smokeTex,transparent:true,opacity:0.35,depthWrite:false}));
      sm.scale.setScalar(1.2);
      world.add(sm);
      smokePuffs.push({sp:sm, bx:x+0.32, by:base+h+0.72, bz:z+0.26, ph:i*0.5 + Math.random()*0.4});
    }
  }
}
[
  [21.2,34.0,1.9,0,true],[-21.2,34.0,1.6,0,false],[-4.5,-33.0,1.4,0,true],[5.5,-60.5,1.6,14.2,false],
  [-40.5,-34.0,1.6,3.2,true],[-42.0,-65.0,1.9,12.0,false],[50.5,-8.5,1.6,3.8,true],[52.0,-39.0,1.8,11.2,false],
  [47.5,-92.5,1.6,17.6,true],[40.5,-146.5,1.6,22.4,false],
  [-53.5,11.5,1.8,4.2,true],[52.5,24.5,1.8,6.4,true],[-72.5,-45.5,1.8,14.8,true],
  [-37.0,-161.0,1.6,24.8,false],[37.0,-161.0,1.6,24.8,false],[8.5,-193.5,1.8,29.0,true]
].forEach(c=>chimney(...c));


function addAwning(x,y,z,w,rotY,mat){
  const a=new T.Mesh(new T.BoxGeometry(w,0.12,1.65),mat);
  a.position.set(x,y,z);a.rotation.set(0.32,rotY,0,'YXZ');world.add(a);
}
addAwning(-10,-3.2,-6.5,6.5,Math.PI,awnRedM);
addAwning( 10,-3.2,-6.5,6.5,Math.PI,awnTealM);
addAwning(  0,-3.2,-20.5,5.5,0,awnRedM);
addAwning(-25.5,0.2,-28,6.0,Math.PI/2,awnTealM);
addAwning( 35.0,0.8,-2,6.0,-Math.PI/2,awnRedM);
addAwning( 37.5,8.2,-46,6.0,-Math.PI/2,awnTealM);
addAwning(-35.4,1.2,20,7.0,Math.PI/2,awnPurpM);
addAwning( 34.4,3.4,32,7.0,-Math.PI/2,awnTealM);
addAwning(-56.4,11.6,-52,6.5,Math.PI/2,awnRedM);
addAwning(  0.0,25.6,-175.4,7.5,0,awnRedM);

// 3. Festive Glowing Parisian Bistro Lantern Strings slung high over courtyards (pure atmosphere, zero clutter!)
{
  const bulbGeo=new T.SphereGeometry(0.16,6,6);
  const bulbMats=[
    new T.MeshBasicMaterial({color:0xffe07a}),
    new T.MeshBasicMaterial({color:0xff9c66}),
    new T.MeshBasicMaterial({color:0x8ce8ff}),
    new T.MeshBasicMaterial({color:0xf284ff})
  ];
  function addLanternString(ax,ay,az,bx,by,bz,sag=1.6,n=7,colMode=0){
    const pts=[];
    for(let i=0;i<=n+1;i++){
      const u=i/(n+1);
      const px=ax+(bx-ax)*u, pz=az+(bz-az)*u;
      const py=ay+(by-ay)*u - Math.sin(u*Math.PI)*sag;
      pts.push(new T.Vector3(px,py,pz));
      if(i>0 && i<=n){
        const b=new T.Mesh(bulbGeo, bulbMats[colMode ? (2 + (i%2)) : (i%2)]);
        b.position.set(px,py-0.16,pz); world.add(b);
      }
    }
    const crv=new T.CatmullRomCurve3(pts);
    world.add(new T.Mesh(new T.TubeGeometry(crv,14,0.022,5,false),M(0x232538,.6,.4)));
  }
  addLanternString(-22,7.5,14,  -37,8.2,14, 1.5, 6, 1); // StartRoof <-> Le Château Neon lanterns!
  addLanternString( 22,7.5,24,   36,9.5,24, 1.4, 6, 0); // StartRoof <-> Opera warm café lanterns!
  addLanternString(-12,18.5,-66,-29,17.5,-66,1.6,6, 0); // Roof4 <-> WestClock warm lanterns!
  addLanternString( 10,29.5,-146,30,27.0,-142,1.8,6,0); // GoalRoof <-> EastSummit warm lanterns!
  addLanternString(-26,30.0,-166,26,30.0,-166,2.8,9,0); // WestSkyBridge <-> EastSkyBridge festive sky-garland!
}

// 4. LANDMARK A — Glowing Parisian Clocktower Dial with Moving Hands on WestClockTwr (-39, -76, top=20.8)!
const clockHands=[];
{
  const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');
  const rg=g.createRadialGradient(128,128,12,128,128,122);
  rg.addColorStop(0,'#fff8d6');rg.addColorStop(0.75,'#f4d984');rg.addColorStop(1,'#c29234');
  g.fillStyle=rg;g.beginPath();g.arc(128,128,120,0,Math.PI*2);g.fill();
  g.strokeStyle='#241e38';g.lineWidth=10;g.stroke();
  g.fillStyle='#241e38';g.font='bold 24px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
  const rom=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  for(let i=0;i<12;i++){
    const a=(i/12)*Math.PI*2 - Math.PI/2;
    g.fillText(rom[i],128+Math.cos(a)*92,128+Math.sin(a)*92);
  }
  const dialM=new T.MeshStandardMaterial({map:new T.CanvasTexture(c),emissive:0xffd86e,emissiveIntensity:0.42,roughness:0.4});
  dialM.map.encoding=T.sRGBEncoding;
  const handM=M(0x1b182c,.4,.5), rimM=M(0xd4a428,.38,.55);
  for(const [cx,cy,cz,ry] of [[-39.0,17.4,-73.42,0],[-39.0,17.4,-78.58,Math.PI]]){
    const cg=new T.Group(); cg.position.set(cx,cy,cz); cg.rotation.y=ry; world.add(cg);
    const face=new T.Mesh(new T.CircleGeometry(1.75,24),dialM); cg.add(face);
    const rim=new T.Mesh(new T.TorusGeometry(1.78,0.11,8,24),rimM); cg.add(rim);
    const hHand=new T.Group(); hHand.position.z=0.06;
    const hBar=new T.Mesh(new T.BoxGeometry(0.13,0.95,0.05),handM); hBar.position.y=0.40; hHand.add(hBar);
    const mHand=new T.Group(); mHand.position.z=0.09;
    const mBar=new T.Mesh(new T.BoxGeometry(0.09,1.35,0.05),handM); mBar.position.y=0.58; mHand.add(mBar);
    cg.add(hHand,mHand);
    clockHands.push({h:hHand,m:mHand});
  }
}

// 5. LANDMARK B — East Belfry Canopy & Swinging Golden Cathedral Bell on EastBellTwr (49, -50, top=19.0)!
const bellPos=new T.Vector3(50.2, 20.6, -51.2);
const bellRingMesh=new T.Mesh(
  new T.RingGeometry(0.55, 1.05, 32),
  new T.MeshBasicMaterial({color:0xffdf66,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
);
bellRingMesh.rotation.x=-Math.PI/2; bellRingMesh.position.set(50.2, 19.3, -51.2); scene.add(bellRingMesh);
{
  const bg=new T.Group(); bg.position.set(50.2,19.15,-51.2); world.add(bg);
  const colM=M(0x3a3d56,.6,.35), roofM=M(0x282744,.8);
  for(const [px,pz] of [[-0.95,-0.95],[0.95,-0.95],[-0.95,0.95],[0.95,0.95]]){
    const p=new T.Mesh(new T.CylinderGeometry(0.09,0.11,2.7,8),colM); p.position.set(px,1.35,pz); bg.add(p);
  }
  const cap=new T.Mesh(new T.ConeGeometry(1.85,1.9,4),roofM); cap.position.y=3.55; cap.rotation.y=Math.PI/4; bg.add(cap);
  const bellPivot=new T.Group(); bellPivot.position.y=2.55; bg.add(bellPivot);
  const bMat=applyMoonRim(new T.MeshToonMaterial({color:0xebb834,gradientMap:celGrad4,emissive:0x422600,emissiveIntensity:0.22}), 0.42);
  const bell=new T.Mesh(new T.CylinderGeometry(0.28,0.62,0.92,12),bMat); bell.position.y=-0.62; addInkOutline(bell,0.014); bellPivot.add(bell);
  const clapper=new T.Mesh(new T.SphereGeometry(0.14,8,6),M(0x2a2434,.4,.6)); clapper.position.y=-1.12; bellPivot.add(clapper);
  G.belfryBell=bellPivot;
}

// 6. LANDMARK C — Goal Roof Summit Triumph Arch & Northwest Observatory Copper Telescope Dome!
{
  // Sleek Summit Triumph Arch on Goal Roof framing the Northern Citadel & pointing East to the Grand Cooper Vault!
  const ga=new T.Group(); ga.position.set(1.0, 25.2, -153.8); world.add(ga);
  const archM=M(0x3d4462,.65,.25), trimM=M(0xe0b22c,.38,.55);
  for(const s of [-1,1]){
    const pil=new T.Mesh(new T.BoxGeometry(0.95, 4.6, 0.95), archM); pil.position.set(s*2.4, 2.3, 0); ga.add(pil);
    const orb=new T.Mesh(new T.SphereGeometry(0.28, 8, 6), beaconMat); orb.position.set(s*2.4, 4.95, 0); ga.add(orb);
  }
  const lin=new T.Mesh(new T.BoxGeometry(6.0, 0.72, 1.1), archM); lin.position.set(0, 4.65, 0); ga.add(lin);
  const emb=new T.Mesh(new T.OctahedronGeometry(0.55, 0), trimM); emb.position.set(0, 5.45, 0); ga.add(emb);

  // Northwest Observatory Green-Copper Telescope Dome (-62, 24.4, -166.5)
  const ob=new T.Group(); ob.position.set(-62.0, 24.4, -166.5); world.add(ob);
  const obBase=new T.Mesh(new T.CylinderGeometry(2.6, 2.8, 3.2, 14), M(0x5a6280,.74)); obBase.position.y=1.6; ob.add(obBase);
  const obDome=new T.Mesh(new T.SphereGeometry(2.6, 14, 10, 0, Math.PI*2, 0, Math.PI*0.55), M(0x3ba088,.42,.38)); obDome.position.y=3.15; ob.add(obDome);
  const obTube=new T.Mesh(new T.CylinderGeometry(0.36, 0.44, 3.4, 10), M(0xe6b832,.36,.58)); obTube.position.set(1.3, 4.7, 0.8); obTube.rotation.set(0.45, 0, -0.78); ob.add(obTube);
  solids.push({x:-62.0, z:-166.5, hw:2.4, hd:2.4, top:24.4+3.2, bottom:24.4});
}


// Cooper Gang Getaway Van parked on Start Roof South-West (-18.0, 0.0, 31.5) + Heist Extraction Beacon!
const vanPos=new T.Vector3(-18.0, 0.0, 31.5);
const vanBeacon=new T.Mesh(
  new T.CylinderGeometry(1.5, 2.0, 56, 16, 1, true),
  new T.MeshBasicMaterial({color:0x48e6ff,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,fog:false})
);
vanBeacon.position.set(vanPos.x, 28, vanPos.z);
scene.add(vanBeacon);
{
  const vg=new T.Group(); vg.position.copy(vanPos); vg.rotation.y=0.35; world.add(vg);
  solids.push({x:vanPos.x, z:vanPos.z, hw:1.25, hd:2.20, top:1.98, bottom:0});
  const vBlue=M(0x284db8,.55,.25), vGold=M(0xe4b426,.4,.45), vDark=M(0x1b1f32,.5,.4), vGlass=new T.MeshStandardMaterial({color:0x76d4ff,emissive:0x1b4c6e,emissiveIntensity:0.55,roughness:0.2});
  const bodyM=new T.Mesh(new T.BoxGeometry(2.35,1.55,4.4),vBlue); bodyM.position.y=1.15; bodyM.castShadow=true; addInkOutline(bodyM,0.022); vg.add(bodyM);
  const stripe=new T.Mesh(new T.BoxGeometry(2.40,0.22,4.44),vGold); stripe.position.y=0.95; vg.add(stripe);
  const wind=new T.Mesh(new T.BoxGeometry(2.0,0.58,0.12),vGlass); wind.position.set(0,1.42,2.18); vg.add(wind);
  const roofRack=new T.Mesh(new T.BoxGeometry(1.9,0.14,2.8),vDark); roofRack.position.set(0,1.98,-0.35); vg.add(roofRack);
  const dish=new T.Mesh(new T.ConeGeometry(0.42,0.34,10),vGold); dish.position.set(0,2.30,-0.45); dish.rotation.x=0.55; addInkOutline(dish,0.010); vg.add(dish);
  const wGeo=new T.CylinderGeometry(0.42,0.42,0.28,12); wGeo.rotateZ(Math.PI/2);
  for(const [wx,wz] of [[-1.18,1.35],[1.18,1.35],[-1.18,-1.35],[1.18,-1.35]]){
    const wh=new T.Mesh(wGeo,vDark); wh.position.set(wx,0.42,wz); vg.add(wh);
  }
  const hlM=new T.MeshBasicMaterial({color:0xfff0a8});
  for(const hx of [-0.76, 0.76]){
    const hl=new T.Mesh(new T.SphereGeometry(0.16,8,6),hlM); hl.position.set(hx,0.82,2.22); vg.add(hl);
  }
  // Authentic Sly Cooper Raccoon Emblem stamped cleanly on both side panels of the Cooper Gang Van!
  const slyDecalTex=(()=>{
    const c=document.createElement('canvas'); c.width=256; c.height=144; const g2=c.getContext('2d');
    g2.save(); g2.translate(28, 22); g2.scale(1.0, 1.0);
    // Crisp dark outline + exact Sly Cooper logo vector path!
    g2.lineJoin='miter'; g2.lineWidth=11; g2.strokeStyle='#101222'; g2.fillStyle='#ffffff';
    g2.beginPath();
    g2.moveTo(0,0.3); g2.lineTo(43,14.2); g2.quadraticCurveTo(100,-8.3,157,14.2); g2.lineTo(200,0.3);
    g2.lineTo(186.6,28.4); g2.lineTo(199.7,38.6); g2.quadraticCurveTo(163.5,81,100,95.7);
    g2.quadraticCurveTo(36.5,81,0.3,38.6); g2.lineTo(13.4,28.4); g2.closePath();
    g2.stroke(); g2.fill();
    g2.fillStyle='#0208b4';
    g2.beginPath();
    g2.moveTo(0,0.3); g2.lineTo(43,14.2); g2.quadraticCurveTo(100,-8.3,157,14.2); g2.lineTo(200,0.3);
    g2.lineTo(186.6,28.4); g2.lineTo(199.7,38.6); g2.quadraticCurveTo(165,69.5,121.5,76.4);
    g2.lineTo(100,67.6); g2.lineTo(78.5,76.4); g2.quadraticCurveTo(35,69.5,0.3,38.6); g2.lineTo(13.4,28.4); g2.closePath();
    g2.fill();
    g2.fillStyle='#ffffff';
    g2.beginPath(); g2.moveTo(16.1,43.2); g2.lineTo(39.5,37.0); g2.lineTo(77.2,68.1); g2.quadraticCurveTo(44.6,61.3,16.1,43.2); g2.closePath(); g2.fill();
    g2.beginPath(); g2.moveTo(183.9,43.2); g2.lineTo(160.5,37.0); g2.lineTo(122.8,68.1); g2.quadraticCurveTo(155.4,61.3,183.9,43.2); g2.closePath(); g2.fill();
    g2.fillStyle='#0208b4';
    g2.beginPath(); g2.moveTo(90.6,79.8); g2.quadraticCurveTo(100,77.2,109.4,79.8); g2.quadraticCurveTo(104.5,86.2,100,88.2); g2.quadraticCurveTo(95.5,86.2,90.6,79.8); g2.closePath(); g2.fill();
    g2.restore();
    const tx=new T.CanvasTexture(c); tx.encoding=T.sRGBEncoding; return tx;
  })();
  const decalMat=new T.MeshBasicMaterial({map:slyDecalTex, transparent:true});
  for(const sd of [-1, 1]){
    const dec=new T.Mesh(new T.PlaneGeometry(1.75, 0.98), decalMat);
    dec.position.set(sd*1.205, 1.38, -0.35);
    dec.rotation.y = sd>0 ? Math.PI/2 : -Math.PI/2;
    vg.add(dec);
  }
}

// ---------- 24 Breakable Rooftop Loot Crates (18 Wooden Crates + 6 Gold-Banded Treasure Chests!) ----------
const crates=[], lootCoins=[], splinters=[];
const crateWoodMat=(()=>{
  const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');
  g.fillStyle='#8c562c';g.fillRect(0,0,64,64);
  g.strokeStyle='#4a2810';g.lineWidth=6;g.strokeRect(3,3,58,58);
  g.beginPath();g.moveTo(6,6);g.lineTo(58,58);g.moveTo(58,6);g.lineTo(6,58);g.stroke();
  g.fillStyle='#a86c3a';g.fillRect(10,27,44,10);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;
  return applyMoonRim(new T.MeshToonMaterial({map:t,gradientMap:celGrad4}), 0.24);
})();
const chestMat=applyMoonRim(new T.MeshToonMaterial({color:0x68308a,gradientMap:celGrad4,emissive:0x220c36,emissiveIntensity:0.38}), 0.36);
const chestTrimM=applyMoonRim(new T.MeshToonMaterial({color:0xf2be2c,gradientMap:celGrad4,emissive:0x4a2e00,emissiveIntensity:0.32}), 0.42);
const crateGeo=new T.BoxGeometry(1.05,1.05,1.05);
const chestBodyGeo=new T.BoxGeometry(1.22,0.88,0.88);
const chestBandGeo=new T.BoxGeometry(1.26,0.16,0.92);
const coinGeo=new T.CylinderGeometry(0.20,0.20,0.06,12); coinGeo.rotateX(Math.PI/2);
const coinMat=applyMoonRim(new T.MeshToonMaterial({color:0xffd842,gradientMap:celGrad4,emissive:0x664400,emissiveIntensity:0.55}), 0.46);
const splinterGeo=new T.BoxGeometry(0.32,0.08,0.11);
const splinterWoodM=new T.MeshBasicMaterial({color:0x9e6232,transparent:true,opacity:0.95});
const splinterGoldM=new T.MeshBasicMaterial({color:0xffd44c,transparent:true,opacity:0.95});
const miniSafeAssets=(()=>{
  const bodyG=new T.BoxGeometry(0.92, 0.92, 0.80); bodyG.translate(0, 0.46, 0);
  const trimG=new T.BoxGeometry(0.96, 0.11, 0.84); trimG.translate(0, 0.88, 0);
  const dialG=new T.TorusGeometry(0.16, 0.036, 6, 12);
  const gemG =new T.OctahedronGeometry(0.11, 0);
  const bodyM=M(0x28324c, .4, .55), trimM=M(0xe8b82c, .3, .6), gemM=new T.MeshBasicMaterial({color:0x66ffaa});
  return {bodyG, trimG, dialG, gemG, bodyM, trimM, gemM};
})();
function makeMiniSafeMesh(){
  const ms=miniSafeAssets;
  const g=new T.Group();
  const b=new T.Mesh(ms.bodyG, ms.bodyM); b.castShadow=true; b.receiveShadow=true; addInkOutline(b, 0.012); g.add(b);
  g.add(new T.Mesh(ms.trimG, ms.trimM));
  const dl=new T.Mesh(ms.dialG, ms.trimM); dl.position.set(0, 0.46, 0.42); g.add(dl);
  const gm=new T.Mesh(ms.gemG, ms.gemM); gm.position.set(0, 0.46, 0.45); g.add(gm);
  return {g, gem:gm};
}

function addCrate(x, y, z, isChest=false, isSafe=false){
  let g, safeGem=null;
  if(isSafe){
    const built=makeMiniSafeMesh(); g=built.g; safeGem=built.gem;
    g.position.set(x, y, z); world.add(g);
  } else {
    g=new T.Group(); g.position.set(x, y, z); world.add(g);
    if(isChest){
      const b=new T.Mesh(chestBodyGeo, chestMat); b.position.y=0.44; b.castShadow=true; b.receiveShadow=true; addInkOutline(b,0.015); g.add(b);
      const t1=new T.Mesh(chestBandGeo, chestTrimM); t1.position.y=0.68; g.add(t1);
      const t2=new T.Mesh(chestBandGeo, chestTrimM); t2.position.y=0.20; g.add(t2);
      const gem=new T.Mesh(new T.OctahedronGeometry(0.14,0), new T.MeshBasicMaterial({color:0x66ffaa})); gem.position.set(0,0.56,0.48); g.add(gem);
    } else {
      const b=new T.Mesh(crateGeo, crateWoodMat); b.position.y=0.525; b.castShadow=true; b.receiveShadow=true; addInkOutline(b, 0.011); g.add(b);
      const strap=new T.Mesh(new T.BoxGeometry(1.08, 0.10, 1.08), unitTrimM); strap.position.y=0.525; g.add(strap);
    }
  }
  const maxHp = isSafe ? 3 : 1;
  crates.push({g, safeGem, x, y, z, isChest, isSafe, hp:maxHp, maxHp, hitT:0, broken:false, ph:crates.length*0.7});
}
[
  // Start Roof (3)
  [  9.5, 0.0,  18.5, false], [ -9.5, 0.0,  29.0, false], [ 14.5, 0.0,  22.0, true ],
  // Main Spine (5)
  [ -4.5, 0.0, -24.5, false], [ 24.5, 4.4, -24.5, false], [ 19.5, 9.2, -59.5, false],
  [ -5.0,14.2, -62.5, true ], [ -5.5,25.2,-140.0, false],
  // West District & Montmartre Windmill (5)
  [-38.5, 3.2, -32.0, false], [-31.0,12.0, -76.5, false], [-39.5,19.0,-124.5, false],
  [-59.5,14.8, -50.5, false], [-71.0,14.8, -50.5, true ],
  // East District (4)
  [ 49.5, 3.8,   3.5, false], [ 41.5,11.2, -39.5, false], [ 46.5,17.6, -93.5, false],
  [ 39.5,22.4,-138.0, true ],
  // Nightclub, Opera House, Sky-Bridges & Tour d'Or Citadel (7)
  [-49.0, 4.2,  12.5, false], [-39.5, 4.2,  27.5, true ], [ 37.5, 6.4,  37.5, false],
  [ 42.0, 6.4,  38.5, true ], [-35.5,24.8,-163.0, false], [ 35.5,24.8,-163.0, false],
  [  6.5,29.0,-184.5, false],
  // Little 3-Hit Loot Safes scattered across Parisian rooftops & ledges!
  [  6.2, 0.0,  27.5, false, true ],
  [-29.5, 3.2, -29.0, false, true ],
  [ 48.0,11.2, -45.5, false, true ],
  [ -4.5,14.2, -69.5, false, true ],
  [-32.5,19.0,-118.5, false, true ],
  [ 34.0,22.4,-144.5, false, true ],
  // 5 Underground Smuggler Tunnel & Parisian Street 3-Hit Safes!
  [  0.0, -9.6,  14.0, false, true ], // Inside Cooper Alley Tunnel (north alcove)
  [ -1.6, -9.6, -66.0, false, true ], // Inside Catacomb Canal Passage (west alcove)
  [-36.0, -9.6, -70.4, false, true ], // Inside Clocktower Underpass (north alcove)
  [ 30.0, -9.6, -44.0, false, true ], // East Avenue Courtyard
  [-50.0, -9.6, -28.0, false, true ], // West Windmill Approach
  // 8 Street-Level Wooden Loot Crates tucked neatly against alley walls!
  [-26.2, -9.6,  -2.0, false], [ 26.2, -9.6,   2.0, false],
  [-10.5, -9.6,  -8.2, false], [ 11.5, -9.6, -24.5, false],
  [-24.2, -9.6, -42.0, false], [ 34.2, -9.6, -34.0, false],
  [-11.5, -9.6, -82.0, false], [ 16.5, -9.6, -72.0, false],
  // Cooper Vault Interior Ancestral Treasure Chests & Balcony Mini-Safes!
  [ 64.5, 28.6,-182.5, true ], [ 87.5, 28.6,-182.5, true ],
  [ 63.8, 30.8,-175.5, false, true ], [ 88.2, 30.8,-175.5, false, true ],
  [ 66.5, 26.0,-145.5, false], [ 85.5, 26.0,-145.5, false],
  // New Western Districts Loot (NW Bastion, NW Observatory & Château Bistro Terrace)
  [-61.5, 18.6,-126.5, false, true ], [-60.5, 18.6,-118.5, false],
  [-66.5, 24.4,-160.0, true ],        [-58.5, 24.4,-160.5, false],
  [-68.0,  9.4, -16.5, false, true ], [-60.5,  9.4, -10.5, false],
  [ 74.5, 11.4, -34.6, true ] // Grand Clockwork Archive Balcony Treasure Chest!
].forEach(c=>addCrate(...c));

const rubyGeo=new T.OctahedronGeometry(0.24, 0);
const rubyMat=applyMoonRim(new T.MeshToonMaterial({color:0xff3868,gradientMap:celGrad4,emissive:0x881034,emissiveIntensity:0.65}), 0.52);
const watchGeo=new T.TorusGeometry(0.20, 0.075, 7, 14);
const watchMat=applyMoonRim(new T.MeshToonMaterial({color:0xffe466,gradientMap:celGrad4,emissive:0x885c00,emissiveIntensity:0.60}), 0.54);
function spawnLootCoins(x, y, z, count){
  const hasWatch = count >= 8;
  const hasRuby  = count >= 5;
  const nCoins   = Math.max(1, count - (hasWatch?2:0) - (hasRuby?1:0));
  const addLootItem=(geo, mat, val, isTr, idx, tot)=>{
    const m=new T.Mesh(geo, mat);
    m.position.set(x, y+0.68, z);
    scene.add(m);
    const a=(idx/Math.max(1,tot))*Math.PI*2 + Math.random()*0.5, spd=2.1+Math.random()*2.6;
    lootCoins.push({m, val, isTr, vx:Math.cos(a)*spd, vy:4.9+Math.random()*2.8, vz:Math.sin(a)*spd, baseY:y+(isTr?0.38:0.28), age:0});
  };
  for(let i=0;i<nCoins;i++) addLootItem(coinGeo, coinMat, 1, false, i, nCoins);
  if(hasRuby)  addLootItem(rubyGeo, rubyMat, 5, true, 0, 2);
  if(hasWatch) addLootItem(watchGeo, watchMat, 8, true, 1, 2);
}

// ---------- 6 Parisian Rooftop Searchlights & Smashable Power Relay Boxes ----------
const searchlights=[];
const relayBoxM=M(0x2a3148,.45,.55), relayLedOnM=new T.MeshBasicMaterial({color:0xff4438}), relayLedOffM=new T.MeshBasicMaterial({color:0x32404e});
const slConeGeo=(()=>{const g=new T.ConeGeometry(2.65, 9.6, 18, 1, true); g.translate(0,-4.8,0); g.rotateX(-Math.PI/2); return g;})();
const slPoolGeo=(()=>{const g=new T.CircleGeometry(2.45, 20); g.rotateX(-Math.PI/2); return g;})();
const objDiaGeo=new T.OctahedronGeometry(0.42, 0);

function addSearchlight(sx, sy, sz, rx, ry, rz, baseYaw, sweepAmp, sweepSpd){
  const sg=new T.Group(); sg.position.set(sx, sy, sz); world.add(sg);
  const stand=new T.Mesh(new T.CylinderGeometry(0.14,0.22,1.65,8),M(0x222638,.5,.6)); stand.position.y=0.825; sg.add(stand);
  const headG=new T.Group(); headG.position.y=1.72; sg.add(headG);
  const housing=new T.Mesh(new T.CylinderGeometry(0.32,0.22,0.58,10),M(0x30364c,.45,.55)); housing.rotation.x=Math.PI/2; headG.add(housing);
  const lensM=new T.MeshBasicMaterial({color:0xfff0aa});
  const lens=new T.Mesh(new T.CircleGeometry(0.30,10),lensM); lens.position.z=0.30; headG.add(lens);
  const coneM=new T.MeshBasicMaterial({color:0xffd86a,transparent:true,opacity:0.13,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
  const cone=new T.Mesh(slConeGeo, coneM); cone.position.z=0.28; cone.rotation.x=0.24; headG.add(cone);
  const poolM=new T.MeshBasicMaterial({color:0xffd86a,transparent:true,opacity:0.20,depthWrite:false,blending:T.AdditiveBlending});
  const pool=new T.Mesh(slPoolGeo, poolM); pool.position.set(sx, sy+0.06, sz); world.add(pool);

  // Linked Smashable Security Power Relay Box nearby on the same roof!
  const rg=new T.Group(); rg.position.set(rx, ry, rz); world.add(rg);
  const rBox=new T.Mesh(new T.BoxGeometry(0.76,1.15,0.62),relayBoxM); rBox.position.y=0.575; rBox.castShadow=true; rg.add(rBox);
  const rAnt=new T.Mesh(new T.CylinderGeometry(0.035,0.05,0.72,6),M(0x64708c,.4,.6)); rAnt.position.y=1.48; rg.add(rAnt);
  const rLed=new T.Mesh(new T.SphereGeometry(0.16,8,6),relayLedOnM.clone()); rLed.position.y=1.88; rg.add(rLed);
  const rCoil=new T.Mesh(new T.TorusGeometry(0.28,0.04,6,14), new T.MeshBasicMaterial({color:0x54d8ff})); rCoil.position.set(0,0.68,0.34); rg.add(rCoil);
  // Heist Stage-1 Objective Diamond (shown when Heist Mode is active and relay is intact!)
  const objDia=new T.Mesh(objDiaGeo, new T.MeshBasicMaterial({color:0xffd84a,transparent:true,opacity:0.9}));
  objDia.position.set(0, 3.1, 0); objDia.visible=false; rg.add(objDia);

  // Physical Glowing Power Conduit Cable snaking along the rooftop from Relay Box to Searchlight Stand!
  const midX = (rx + sx)*0.5 + (rz - sz)*0.12, midZ = (rz + sz)*0.5 + (sx - rx)*0.12;
  const cabCurve = new T.CatmullRomCurve3([
    new T.Vector3(rx, ry + 0.34, rz),
    new T.Vector3(rx + (midX-rx)*0.45, ry + 0.06, rz + (midZ-rz)*0.45),
    new T.Vector3(midX, (ry+sy)*0.5 + 0.06, midZ),
    new T.Vector3(sx, sy + 0.24, sz)
  ]);
  const cableMat = new T.MeshBasicMaterial({color:0x4ce8ff});
  const cableMesh = new T.Mesh(new T.TubeGeometry(cabCurve, 12, 0.045, 6, false), cableMat);
  world.add(cableMesh);

  searchlights.push({
    sg, headG, lensM, cone, coneM, pool, poolM, rg, rLed, rCoil, objDia, cableMat,
    sx, sy, sz, rx, ry, rz, baseYaw, sweepAmp, sweepSpd, ph:searchlights.length*1.15,
    px:sx, pz:sz, active:true, alertCd:0
  });
}
[
  [-12.5,  0.0,    2.5, -14.2,  0.0,    5.5,  0.55, 0.72, 0.72], // Start Roof West Courtyard
  [-39.0, 12.0,  -67.0, -41.5, 12.0,  -69.8,  1.25, 0.65, 0.80], // West Clocktower Roof
  [ 49.5, 11.2,  -41.5,  51.4, 11.2,  -44.2, -1.65, 0.68, 0.76], // East Bell Roof
  [-42.0,  4.2,   19.0, -45.2,  4.2,   12.5, -0.55, 0.75, 0.84], // Le Château Nightclub
  [ 46.0,  6.4,   26.5,  50.5,  6.4,   29.0, -2.30, 0.70, 0.78], // Parisienne Opera House
  [ -5.5, 25.2, -142.0,  -7.2, 25.2, -145.5,  1.45, 0.70, 0.88], // Goal Roof Security
  [ 67.5, 26.0, -126.5,  66.0, 26.0, -123.0,  1.35, 0.65, 0.84]  // Cooper Vault Forecourt Security (Relay also disables exterior lasers!)
].forEach(s=>addSearchlight(...s));

// 7. NEW LANDMARK D — "LE CHÂTEAU NOIR" Glowing Neon Nightclub Sign on NightclubDJ (-52.8, 15.2, 25.5)!
{
  const nc=document.createElement('canvas');nc.width=512;nc.height=192;const ng=nc.getContext('2d');
  ng.fillStyle='#190c2b';ng.fillRect(0,0,512,192);
  ng.strokeStyle='#ff3be8';ng.lineWidth=12;ng.strokeRect(10,10,492,172);
  ng.strokeStyle='#3ef2ff';ng.lineWidth=4;ng.strokeRect(22,22,468,148);
  ng.fillStyle='#ff66f4';ng.font='bold 64px Georgia,serif';ng.textAlign='center';ng.textBaseline='middle';
  ng.fillText('LE CHÂTEAU',256,82);
  ng.fillStyle='#62f8ff';ng.font='bold 28px sans-serif';
  ng.fillText('★ PARIS NIGHTCLUB ★',256,142);
  const nt=new T.CanvasTexture(nc);nt.encoding=T.sRGBEncoding;
  G.neonSignMat=new T.MeshBasicMaterial({map:nt,side:T.DoubleSide});
  const sgN=new T.Group(); sgN.position.set(-52.85, 14.8, 25.5); sgN.rotation.y=Math.PI/2; world.add(sgN);
  const board=new T.Mesh(new T.BoxGeometry(6.4,2.4,0.26),G.neonSignMat); sgN.add(board);
  const strutM=M(0x282d3f,.5,.5);
  for(const sx of [-2.4, 2.4]){
    const st=new T.Mesh(new T.CylinderGeometry(0.08,0.08,3.6,6),strutM); st.position.set(sx,-1.8,0); sgN.add(st);
  }
  // Interactive Le Château DJ Turntable Console (-49.5, 12.4, 24.5) — whack to trigger Disco Strobe!
  const djG = new T.Group(); djG.position.set(-49.5, 12.4, 24.5); world.add(djG);
  const djDesk = new T.Mesh(new T.BoxGeometry(1.6, 0.95, 0.85), M(0x241638, .55, .4)); djDesk.position.y=0.475; addInkOutline(djDesk,0.012); djG.add(djDesk);
  const djDeckM = new T.MeshBasicMaterial({color:0x5ceeff});
  for(const dx of [-0.42, 0.42]){
    const pl = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.08, 12), djDeckM); pl.position.set(dx, 0.98, 0); djG.add(pl);
  }
  const djOrb = new T.Mesh(new T.OctahedronGeometry(0.24, 0), new T.MeshBasicMaterial({color:0xff58f2})); djOrb.position.set(0, 1.48, 0); djG.add(djOrb);
  window._djToy = {pos:new T.Vector3(-49.5, 13.0, 24.5), orb:djOrb, t:0, cd:0};
  // Neon purple roof-edge strip facing Start Roof!
  G.neonTrimMat=new T.MeshBasicMaterial({color:0xf052ff});
  const trimNeon=new T.Mesh(new T.BoxGeometry(0.18,0.22,21.4),G.neonTrimMat);
  trimNeon.position.set(-35.9,4.35,20); world.add(trimNeon);
}

// 8. NEW LANDMARK E — Parisienne Opera House Patina Green-Copper Dome on OperaBalcony (50.0, 13.6, 37.0)!
{
  const og=new T.Group(); og.position.set(50.2, 13.65, 37.2); world.add(og);
  const patinaM=M(0x3ea48b,.42,.38), goldTrim=M(0xe6b832,.36,.58), stoneM=M(0x6c728e,.75);
  for(let i=0;i<6;i++){
    const a=(i/6)*Math.PI*2;
    const col=new T.Mesh(new T.CylinderGeometry(0.10,0.12,2.6,8),stoneM);
    col.position.set(Math.cos(a)*1.25, 1.3, Math.sin(a)*1.25); og.add(col);
  }
  const drum=new T.Mesh(new T.CylinderGeometry(1.42,1.48,0.45,14),stoneM); drum.position.y=2.65; og.add(drum);
  const dome=new T.Mesh(new T.SphereGeometry(1.42,14,10,0,Math.PI*2,0,Math.PI*0.55),patinaM); dome.position.y=2.82; og.add(dome);
  const ring=new T.Mesh(new T.TorusGeometry(1.44,0.09,6,16),goldTrim); ring.rotation.x=Math.PI/2; ring.position.y=2.84; og.add(ring);
  const fin=new T.Mesh(new T.ConeGeometry(0.22,1.1,8),goldTrim); fin.position.y=4.68; og.add(fin);
}

// 9. NEW LANDMARK F — Spinning Montmartre Crimson Windmill on WindmillTwr (-69.5, 21.2, -52.85)!
{
  // Iconic red conical mill roof perched atop the NW corner of WindmillTwr
  const mRoof=new T.Mesh(new T.ConeGeometry(2.6,3.4,10),M(0xa62432,.72));
  mRoof.position.set(-70.8, 26.8, -56.8); world.add(mRoof);
  const mFin=new T.Mesh(new T.SphereGeometry(0.28,8,6),M(0xe8ba32,.35,.6));
  mFin.position.set(-70.8, 28.6, -56.8); world.add(mFin);
  // Interactive Montmartre Windmill Overdrive Lever (-66.8, 14.8, -51.5) — whack to turbo-spin sails & spawn Mega Gust!
  const wlG = new T.Group(); wlG.position.set(-66.8, 14.8, -51.5); world.add(wlG);
  const wlBox = new T.Mesh(new T.BoxGeometry(0.75, 0.85, 0.65), M(0x3a202c, .55, .4)); wlBox.position.y=0.425; addInkOutline(wlBox,0.012); wlG.add(wlBox);
  const wlArm = new T.Group(); wlArm.position.set(0, 0.85, 0); wlG.add(wlArm);
  const wlRod = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.95, 6), M(0xe6b832, .35, .6)); wlRod.position.y=0.45; wlArm.add(wlRod);
  const wlKnob = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), new T.MeshBasicMaterial({color:0xff4458})); wlKnob.position.y=0.95; wlArm.add(wlKnob);
  window._windmillToy = {pos:new T.Vector3(-66.8, 15.6, -51.5), arm:wlArm, t:0, cd:0};
  // Giant spinning 4-blade illuminated red-and-amber windmill sails facing south (+Z) over West Plaza!
  G.moulinBlades=new T.Group(); G.moulinBlades.position.set(-69.5, 21.2, -52.82); world.add(G.moulinBlades);
  const hub=new T.Mesh(new T.CylinderGeometry(0.42,0.48,0.55,10),M(0xe6b832,.35,.6)); hub.rotation.x=Math.PI/2; G.moulinBlades.add(hub);
  const armM=M(0x4a221c,.75), sailM=applyMoonRim(new T.MeshToonMaterial({color:0xd82e3c,gradientMap:celGrad4,emissive:0x661218,emissiveIntensity:0.45}), 0.28);
  const glowBarM=new T.MeshBasicMaterial({color:0xffd878});
  for(let i=0;i<4;i++){
    const bg=new T.Group(); bg.rotation.z = i*(Math.PI/2); G.moulinBlades.add(bg);
    const spar=new T.Mesh(new T.BoxGeometry(0.16,3.6,0.12),armM); spar.position.y=1.8; bg.add(spar);
    const sail=new T.Mesh(new T.BoxGeometry(0.86,2.6,0.06),sailM); sail.position.set(0.43,2.05,0.04); bg.add(sail);
    const lit=new T.Mesh(new T.BoxGeometry(0.08,2.5,0.09),glowBarM); lit.position.set(0.86,2.05,0.06); bg.add(lit);
  }
}

// 10. NEW LANDMARK G — "TOUR D'OR" Grand Parisian Iron Lattice Summit Tower framing (0, 29.0..39.2, -189)!
{
  const tg=new T.Group(); tg.position.set(0,29.0,-189.0); world.add(tg);
  const latM=M(0x28304a,.45,.55), goldRail=M(0xe6ba34,.35,.55);
  for(const [sx,sz] of [[-3.3,-3.3],[3.3,-3.3],[-3.3,3.3],[3.3,3.3]]){
    const col=new T.Mesh(new T.CylinderGeometry(0.18,0.34,10.5,8),latM); col.position.set(sx,5.25,sz); tg.add(col);
    const lamp=new T.Mesh(new T.SphereGeometry(0.26,8,6),beaconMat); lamp.position.set(sx,10.8,sz); tg.add(lamp);
  }
  // Ornate golden summit crown parapet railing along the 3 sides (leaving South launch gap open!)
  const rN=new T.Mesh(new T.BoxGeometry(6.8,0.16,0.16),goldRail); rN.position.set(0,10.55,-3.3); tg.add(rN);
  const rW=new T.Mesh(new T.BoxGeometry(0.16,0.16,6.8),goldRail); rW.position.set(-3.3,10.55,0); tg.add(rW);
  const rE=new T.Mesh(new T.BoxGeometry(0.16,0.16,6.8),goldRail); rE.position.set( 3.3,10.55,0); tg.add(rE);
}


// ---------- 14 Classic Sly Cooper Jump-In Wooden Hiding Barrels (Rooftops, Streets & Tunnel Alcoves!) ----------
const barrels=[];
const barrelAssets=(()=>{
  const staveG = new T.CylinderGeometry(0.46, 0.44, 1.18, 12);
  const hoopG  = new T.TorusGeometry(0.47, 0.032, 6, 14); hoopG.rotateX(Math.PI/2);
  const woodM  = M(0x7c4824, .78), hoopM = M(0x24293a, .45, .55);
  return {staveG, hoopG, woodM, hoopM};
})();
function buildBarrelMesh(withEyes=false){
  const g=new T.Group();
  const body=new T.Mesh(barrelAssets.staveG, barrelAssets.woodM); body.position.y=0.59; body.castShadow=true; body.receiveShadow=true; addInkOutline(body, 0.012); g.add(body);
  for(const hy of [0.22, 0.59, 0.96]){
    const hp=new T.Mesh(barrelAssets.hoopG, barrelAssets.hoopM); hp.position.y=hy; g.add(hp);
  }
  if(withEyes){
    const slit=new T.Mesh(new T.BoxGeometry(0.42, 0.14, 0.12), new T.MeshBasicMaterial({color:0x0e0c18})); slit.position.set(0, 0.78, 0.42); g.add(slit);
    const eyeM=new T.MeshBasicMaterial({color:0xfff2a8});
    for(const ex of [-0.11, 0.11]){const ey=new T.Mesh(new T.SphereGeometry(0.048, 7, 6), eyeM); ey.position.set(ex, 0.78, 0.47); g.add(ey);}
  }
  return g;
}
[
  [ -7.5,  0.0,  13.5], [ 11.5,  0.0,  11.0], [ -2.5,  0.0, -25.0],
  [ -2.8, 14.2, -63.0], [-33.0, 12.0, -75.0], [ 42.5, 11.2, -49.5],
  [  4.5, 25.2,-143.0], [-41.5,  4.2,  12.5],
  [-10.5, -9.6,  14.1], [ 10.5, -9.6,  17.9],
  [  1.6, -9.6, -63.5], [-32.5, -9.6, -73.8],
  [-11.0, -9.6, -10.0], [ 26.5, -9.6,  18.5],
  [ 64.5, 26.0,-143.8], [ 87.5, 26.0,-143.8],
  [-39.6, -9.6, -22.4], [-28.4, -9.6, -33.4]
].forEach(([bx, by, bz], idx)=>{
  const bm=buildBarrelMesh(false); bm.position.set(bx, by, bz); world.add(bm);
  barrels.push({id:'barrel_'+idx, g:bm, x:bx, y:by, z:bz, origX:bx, origY:by, origZ:bz});
});

// ---------- Lucky Horseshoe Health Recovery Charms & 10-Ring Skyline Dash Course ----------
const healthCharms=[];
const charmGeo=new T.TorusGeometry(0.24, 0.065, 8, 16, Math.PI*1.35);
const charmMat=applyMoonRim(new T.MeshToonMaterial({color:0x58ff9c, gradientMap:celGrad4, emissive:0x188a48, emissiveIntensity:0.65}), 0.48);
function spawnHealthCharm(x, y, z){
  if(G.P.hp >= G.P.maxHp || healthCharms.length >= 6) return;
  const m=new T.Mesh(charmGeo, charmMat);
  m.position.set(x, y+0.85, z); m.rotation.z = -Math.PI*0.18;
  scene.add(m);
  healthCharms.push({m, baseY:y+0.55, vy:4.5, age:0});
}

const DASH_COORDS=[
  [  0.0,  2.2,   2.0], [ -6.5,  5.5, -13.5], [-26.5, -6.8,  16.0],
  [  0.0, -7.2,  16.0], [ 26.5, -6.8,  16.0], [ 30.0,  3.5,  26.0],
  [ 22.0,  6.5, -28.0], [ 22.0, 11.5, -56.0], [  0.0, 16.5, -66.0],
  [  0.0, 27.0,-146.0]
];
const dashRingGeo=new T.TorusGeometry(1.75, 0.16, 10, 24);
const dashRingMat=new T.MeshBasicMaterial({color:0xffe258, transparent:true, opacity:0.92});
const dashRingMesh=new T.Mesh(dashRingGeo, dashRingMat);
dashRingMesh.visible=false; scene.add(dashRingMesh);

// ---------- 30 Authentic Sly 2 Breakable Green Glass Clue Bottles (Unlocking all 30 Opens the Vault & Grants TRIPLE JUMP!) ----------
const bottleGlassMat=new T.MeshStandardMaterial({
  color:0x38d874,emissive:0x145e2e,emissiveIntensity:0.55,
  roughness:0.18,metalness:0.10,transparent:true,opacity:0.86,flatShading:true
});
const bottleLabelMat=(()=>{
  const c=document.createElement('canvas');c.width=128;c.height=160;const g=c.getContext('2d');
  g.clearRect(0,0,128,160);
  g.fillStyle='#f3ea96';g.strokeStyle='#226e3a';g.lineWidth=7;g.lineJoin='round';
  g.beginPath();
  g.moveTo(64,12);g.lineTo(112,38);g.lineTo(106,126);g.lineTo(64,148);g.lineTo(22,126);g.lineTo(16,38);g.closePath();
  g.fill();g.stroke();
  g.fillStyle='#217a3e';g.font='bold 92px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText('?',64,84);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;
  return applyMoonRim(new T.MeshToonMaterial({map:t,gradientMap:celGrad4,transparent:true,emissive:0x323010,emissiveIntensity:0.25}), 0.25);
})();
const bottleScrollMat=applyMoonRim(new T.MeshToonMaterial({color:0xf8f5ec,gradientMap:celGrad4,emissive:0x444238,emissiveIntensity:0.35}), 0.28);
const bottleGlowMat=new T.SpriteMaterial({map:sparkleTex,color:0x48ff8a,transparent:true,opacity:0.46,blending:T.AdditiveBlending,depthWrite:false});
const shardGeo=new T.OctahedronGeometry(0.085,0);
const shardMat=new T.MeshBasicMaterial({color:0x52ff92,transparent:true,opacity:0.92});
const bottleBodyGeo=(()=>{
  const g=new T.CylinderGeometry(0.19,0.20,0.52,8);
  g.scale(1.0,1.0,0.62);
  g.translate(0,0.28,0);
  return g;
})();
const bottleShoulderGeo=(()=>{
  const g=new T.CylinderGeometry(0.068,0.19,0.16,8);
  g.scale(1.0,1.0,0.65);
  g.translate(0,0.61,0);
  return g;
})();
const bottleNeckGeo=new T.CylinderGeometry(0.058,0.065,0.22,8); bottleNeckGeo.translate(0,0.78,0);
const bottleLipGeo=new T.CylinderGeometry(0.095,0.072,0.065,8); bottleLipGeo.translate(0,0.90,0);
// Scroll base sits cleanly INSIDE the translucent neck (-0.05..+0.29 local) and pivots at y=0.87 -> ZERO floating!
const bottleScrollGeo=new T.CylinderGeometry(0.072,0.032,0.34,8); bottleScrollGeo.translate(0,0.12,0);
const paperScrollGeo=new T.CylinderGeometry(0.075,0.038,0.30,7);
const bottleLabelGeo=new T.PlaneGeometry(0.27,0.34);

const bottles=[], shards=[];
function addBottle(x,y,z,grounded=true){
  const g=new T.Group();
  g.position.set(x, grounded ? y + 0.02 : y, z);
  const b1=new T.Mesh(bottleBodyGeo,bottleGlassMat);
  const b2=new T.Mesh(bottleShoulderGeo,bottleGlassMat);
  const b3=new T.Mesh(bottleNeckGeo,bottleGlassMat);
  const b4=new T.Mesh(bottleLipGeo,bottleGlassMat);
  const sc=new T.Mesh(bottleScrollGeo,bottleScrollMat);
  sc.position.set(0, 0.87, 0);
  sc.rotation.set(0.06, 0, -0.11);
  const lblF=new T.Mesh(bottleLabelGeo,bottleLabelMat); lblF.position.set(0,0.29, 0.128);
  const lblB=new T.Mesh(bottleLabelGeo,bottleLabelMat); lblB.position.set(0,0.29,-0.128); lblB.rotation.y=Math.PI;
  const glow=new T.Sprite(bottleGlowMat.clone()); glow.position.set(0,0.52,0); glow.scale.setScalar(1.05);
  g.add(b1,b2,b3,b4,sc,lblF,lblB,glow);
  world.add(g);
  bottles.push({g,glow,baseY:grounded ? y + 0.02 : y,grounded,got:false,ph:bottles.length*0.63});
}

function shatterBottle(bt){
  if(bt.got) return;
  bt.got = true;
  bt.g.visible = false;
  G.P.coins++;
  const origin = bt.g.position.clone().add(new T.Vector3(0,0.45,0));
  for(let i=0;i<10;i++){
    const m=new T.Mesh(shardGeo, shardMat.clone());
    m.position.copy(origin);
    m.scale.set(0.6+Math.random()*0.8, 0.4+Math.random()*0.9, 0.35+Math.random()*0.6);
    const a=Math.random()*Math.PI*2, spd=2.2+Math.random()*4.2;
    scene.add(m);
    shards.push({m, vx:Math.cos(a)*spd, vy:2.6+Math.random()*4.4, vz:Math.sin(a)*spd, rx:(Math.random()-.5)*14, ry:(Math.random()-.5)*14, age:0, dur:0.72});
  }
  const paper=new T.Mesh(paperScrollGeo, bottleScrollMat.clone());
  paper.material.transparent=true;
  paper.position.copy(origin).add(new T.Vector3(0,0.28,0));
  scene.add(paper);
  shards.push({m:paper, vx:(Math.random()-.5)*1.2, vy:4.8, vz:(Math.random()-.5)*1.2, rx:4, ry:9, age:0, dur:0.85, isPaper:true});
  G.snapBurst.position.copy(origin);
  G.snapBurst.material.color.setHex(0x66ff99);
  G.P.nav.burstT = 0.24;
  SFX.bottleBreak();
  // 30/30 Clue Bottle Completion -> Open Cooper Vault & UNLOCK TRIPLE JUMP!
  if(G.P.coins >= bottles.length && !G.P.tripleUnlocked){
    G.P.tripleUnlocked = true;
    $('coins').classList.add('done');
    SFX.allClues();
    G.showToast('30/30 CLUES! TRIPLE JUMP UNLOCKED!', 'em', 3.2);
    for(const vm of vaultGlowMeshes){
      vm.color.setHex(0x66ffaa);
      if(vm.emissive){vm.emissive.setHex(0x22cc66); vm.emissiveIntensity=1.2;}
    }
  }
}

// Place all 30 Green Clue Bottles across ALL districts (Start, Nightclub, Opera, Spine, West, Windmill, East, Sky-Bridges & Tour d'Or!)
[
  // Start Roof & Courtyard (5)
  [-11.0,  0.0,  22.0, true],  [  8.0,  0.0,  24.0, true],  [  0.0,  0.55, 22.0, true],
  [-18.5,  9.6,  -0.5, true],  [  1.2,  2.4,  17.5, false],
  // NEW Le Château Nightclub & Parisienne Opera House (4)
  [-43.0,  4.2,  16.0, true],  [-49.6, 12.4,  24.2, true],
  [ 42.0,  6.4,  33.0, true],  [ 47.4, 13.6,  34.2, true],
  // Main Spine (6)
  [  0.1,  9.1,   8.7, false], [ -9.5,  5.0,   3.5, false], [  0.0,  0.0, -28.0, true],
  [ 22.0,  4.4, -26.0, true],  [ 22.0,  9.2, -55.0, true],  [ -2.0, 14.2, -66.0, true],
  // West District + NEW Montmartre Windmill (5)
  [-34.0,  3.2, -26.0, true],  [-34.0, 12.0, -70.0, true],  [-36.0, 19.0,-120.0, true],
  [-62.5, 14.8, -54.0, true],  [-69.5, 25.0, -55.5, true],
  // East District (4)
  [ 44.0,  3.8,   0.0, true],  [ 44.0, 11.2, -45.0, true],
  [ 42.0, 17.6, -96.0, true],  [ 36.0, 22.4,-140.0, true],
  // High Spine, Goal Roof, Sky-Bridges & Tour d'Or Citadel (6)
  [  0.0, 20.0,-112.0, true],  [  5.0, 25.2,-144.0, true],  [-32.0, 24.8,-166.0, true],
  [ 32.0, 24.8,-166.0, true],  [  0.0, 29.62,-181.6, false], [  2.1, 39.2,-187.2, true]
].forEach(b=>addBottle(...b));


  Object.assign(G, {
    smokePuffs, chimney, addAwning,
    clockHands, bellPos, bellRingMesh,
    vanPos, vanBeacon,
    crates, lootCoins, splinters, splinterGeo, splinterWoodM, splinterGoldM, coinGeo, coinMat, makeMiniSafeMesh, addCrate, spawnLootCoins,
    searchlights, objDiaGeo, addSearchlight,
    barrels, buildBarrelMesh,
    healthCharms, spawnHealthCharm,
    DASH_COORDS, dashRingMesh,
    bottles, shards, shardGeo, addBottle, shatterBottle,
  });
}
