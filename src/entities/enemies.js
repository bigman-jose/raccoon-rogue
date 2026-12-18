// Sloppy Sly — Weasel Gendarmes, Bulldog Brutes, Crow Snipers, Inspector Foxx & Interpol Blimp
import { SFX } from '../audio.js';

export function buildEnemies(G) {
  const {
    T, scene, camera, world, solids,
    celGrad4, applyMoonRim, M, addInkOutline, sparkleTex,
    sCol, FM, buildLoft, toFaceted, G3, addPart, S, B,
    goldM, goldEdgeM, blk, white,
    eyeMatL, eyeMatR, confuseMat, hitSpark, snapBurst, slamRing, radioRing,
    lureCoins, smokeClouds,
  } = G;

// High-Altitude Drifting Interpol Police Blimp / Airship patrolling the Parisian twilight skyline!
const blimp=(()=>{
  const bg=new T.Group(); bg.position.set(0, 78, -90); world.add(bg);
  const hullGeo=new T.SphereGeometry(1, 16, 12); hullGeo.scale(4.6, 4.2, 12.5);
  const hull=new T.Mesh(hullGeo, M(0x2a3358, .55, .25)); bg.add(hull);
  const stripe=new T.Mesh(new T.CylinderGeometry(4.32, 4.32, 3.6, 16, 1, true), new T.MeshBasicMaterial({color:0xdca830,side:T.DoubleSide}));
  stripe.rotation.x=Math.PI/2; bg.add(stripe);
  const finM=M(0x222944, .65, .2);
  const finH=new T.Mesh(new T.BoxGeometry(11.5, 0.35, 4.0), finM); finH.position.set(0, 0, -9.5); bg.add(finH);
  const finV=new T.Mesh(new T.BoxGeometry(0.35, 9.2, 4.0), finM); finV.position.set(0, 0.8, -9.5); bg.add(finV);
  const gond=new T.Mesh(new T.BoxGeometry(2.2, 1.8, 5.4), M(0x1b2136, .5, .4)); gond.position.set(0, -4.6, 0.8); bg.add(gond);
  const win=new T.Mesh(new T.BoxGeometry(2.3, 0.55, 3.8), new T.MeshBasicMaterial({color:0xffe488})); win.position.set(0, -4.5, 0.9); bg.add(win);
  const bBeamGeo=new T.ConeGeometry(10.5, 62, 14, 1, true); bBeamGeo.translate(0,-31,0);
  const bBeam=new T.Mesh(bBeamGeo, new T.MeshBasicMaterial({color:0xffe28a,transparent:true,opacity:0.055,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
  bBeam.position.set(0, -5.2, 3.2); bBeam.rotation.x = 0.28; bg.add(bBeam);
  const bPool = new T.Mesh(new T.CircleGeometry(3.8, 22), new T.MeshBasicMaterial({color:0xff4458,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
  bPool.rotation.x=-Math.PI/2; world.add(bPool);
  return {g:bg, beam:bBeam, beamMat:bBeam.material, pool:bPool, x:0, y:78, z:-90, poolX:0, poolY:25.2, poolZ:-146, mineCd:3.5};
})();


const targets=[]; // Populated with 20 sculpted Crimson Sly-Model Patrolling Guards right after Sly's rig helpers!

// ---------- Sculpted Crimson Patrolling Guards (14 Standard 5-HP + 6 Heavy 9-HP Armored Brutes!) ----------
const guards=[];
const guardAssets=(()=>{
  const gRed      = FM(0xc4222c, .72, .04); // Bold crimson guard uniform (tunic, sleeves, pelvis, cap, gloves, boots!)
  const gRedD     = FM(0x7c121a, .78, .04); // Deep crimson shadow (cap band & boot soles)
  const gHeavyRed = FM(0x8c1622, .62, .12); // Imperial burgundy-crimson coat for Heavy Brutes
  const gIron     = FM(0x2a3044, .38, .62); // Dark gunmetal plate armor
  const gBrass    = FM(0xdca628, .35, .58); // Burnished brass armor trim & rivets
  const gPants    = FM(0x4a4658, .86);      // Dark charcoal guard breeches
  const gFur      = FM(0x666270, .88);      // Grizzled dark-grey guard fur
  const gFurL     = FM(0x8c8896, .86);      // Guard muzzle/cheek fur
  const gFlash    = FM(0x222634, .42, .55); // Guard flashlight baton handle
  const gLens     = new T.MeshBasicMaterial({color:0xfff4aa});
  const gShock    = new T.MeshBasicMaterial({color:0xffaa38});

  // Alert '!' comic billboard texture
  const alertTex=(()=>{
    const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');
    g.fillStyle='#ff2c24';g.strokeStyle='#14101e';g.lineWidth=6;g.lineJoin='round';
    g.beginPath();g.moveTo(24,8);g.lineTo(40,8);g.lineTo(37,40);g.lineTo(27,40);g.closePath();g.fill();g.stroke();
    g.beginPath();g.arc(32,52,7,0,Math.PI*2);g.fill();g.stroke();
    const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
  })();
  const alertMat=new T.SpriteMaterial({map:alertTex,transparent:true,depthTest:false});

  // Shared Sly-silhouette geometries (built ONCE, reused across all 14 guards for silky 60 FPS!)
  const torsoGeo=toFaceted(buildLoft([
    {y:0.02,rx:0.112,rz:0.092},{y:0.07,rx:0.108,rz:0.088},{y:0.18,rx:0.144,rz:0.104},
    {y:0.31,rx:0.190,rz:0.120,oz:0.005},{y:0.44,rx:0.214,rz:0.122,oz:0.004},{y:0.51,rx:0.176,rz:0.105},{y:0.56,rx:0.086,rz:0.080}
  ],12,true,true));
  const pelvisGeo=toFaceted(buildLoft([{y:-0.100,rx:0.150,rz:0.118},{y:-0.025,rx:0.160,rz:0.126},{y:0.042,rx:0.128,rz:0.102}],12,true,true));
  const beltGeo=toFaceted(buildLoft([{y:0.024,rx:0.134,rz:0.108},{y:0.056,rx:0.138,rz:0.112},{y:0.088,rx:0.130,rz:0.106}],12,true,true));
  const collarGeo=toFaceted(buildLoft([{y:0.530,rx:0.110,rz:0.098,oz:0.005},{y:0.560,rx:0.102,rz:0.092,oz:0.004},{y:0.584,rx:0.084,rz:0.078,oz:0.002}],10,true,true));
  const neckGeo=toFaceted(buildLoft([{y:0.57,rx:0.056,rz:0.056},{y:0.70,rx:0.050,rz:0.052}],8,false,true));
  // Guard head (matching Sly's exact faceted silhouette!)
  const headGeo=(()=>{
    const g=new T.SphereGeometry(0.165,10,8);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      let x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      if(z>0.04 && y<0.02 && y>-0.09){z*=1.55; x*=0.82;} // raccoon snout
      if(Math.abs(x)>0.09 && y<-0.01 && y>-0.08){x*=1.38;} // swept cheek tufts
      p.setXYZ(i,x,y*0.92,z);
    }
    p.needsUpdate=true;
    return toFaceted(g);
  })();
  const maskBandGeo=toFaceted(buildLoft([{y:0.002,rx:0.172,rz:0.168},{y:0.064,rx:0.168,rz:0.165}],10,false,false));
  const capGeo=toFaceted(buildLoft([
    {y:0.088,rx:0.162,rz:0.170,oz:0.002},{y:0.128,rx:0.170,rz:0.178},{y:0.172,rx:0.148,rz:0.156,oz:-0.004},{y:0.205,rx:0.050,rz:0.050,oz:-0.006}
  ],10,true,true));
  const visorGeo=toFaceted(new T.BoxGeometry(0.26,0.026,0.16));
  const earGeo=toFaceted(buildLoft([{y:-0.02,rx:0.048,rz:0.024},{y:0.08,rx:0.036,rz:0.016},{y:0.18,rx:0.005,rz:0.005}],6,true,true));
  const thighGeo=toFaceted(buildLoft([{y:-0.44,rx:0.102,rz:0.100},{y:-0.28,rx:0.136,rz:0.130},{y:-0.14,rx:0.146,rz:0.136},{y:0.01,rx:0.072,rz:0.072}],10,true,true));
  const calfGeo=toFaceted(buildLoft([{y:-0.45,rx:0.032,rz:0.036},{y:-0.25,rx:0.044,rz:0.048},{y:-0.03,rx:0.058,rz:0.058}],8,true,true));
  const bootGeo=toFaceted(new T.BoxGeometry(0.095,0.078,0.28)); bootGeo.translate(0,-0.036,0.08);
  const sleeveGeo=toFaceted(buildLoft([{y:-0.264,rx:0.054,rz:0.052},{y:-0.120,rx:0.060,rz:0.058},{y:0.010,rx:0.068,rz:0.066},{y:0.055,rx:0.034,rz:0.034}],10,true,true));
  const forearmGeo=toFaceted(buildLoft([{y:-0.252,rx:0.040,rz:0.040},{y:0.010,rx:0.048,rz:0.048}],8,true,true));
  const cuffGeo=toFaceted(buildLoft([{y:-0.268,rx:0.045,rz:0.042},{y:-0.212,rx:0.056,rz:0.052}],8,true,true));
  const gloveGeo=toFaceted(new T.SphereGeometry(0.058,8,6)); gloveGeo.scale(0.95,1.25,0.75); gloveGeo.translate(0,-0.055,0);
  // Sleek static striped tail (sways via rotation.y -> 0 per-frame vertex cost!)
  const gTailGeo=toFaceted(buildLoft([
    {y:0.00,rx:0.06,rz:0.06},{y:0.28,rx:0.14,rz:0.14},{y:0.62,rx:0.17,rz:0.17},{y:0.96,rx:0.10,rz:0.10},{y:1.18,rx:0.01,rz:0.01}
  ],10,true,true));
  gTailGeo.rotateX(-Math.PI*0.44);
  const batonGeo=new T.CylinderGeometry(0.036,0.026,0.44,8); batonGeo.rotateX(Math.PI/2); batonGeo.translate(0,0,0.16);
  const lensGeo=new T.CircleGeometry(0.038,8); lensGeo.translate(0,0,0.382);
  // Soft ground-projected flashlight spotlight fan (matches Sly 2 floor light pool with zero floating 3D air cone!)
  const visionSpotTex=(()=>{
    const c=document.createElement('canvas'); c.width=128; c.height=128; const ctx=c.getContext('2d');
    ctx.clearRect(0,0,128,128);
    // Canvas top (y=6 -> v=1 -> near guard feet) fans smoothly to wide rounded pool at bottom (y=122 -> v=0 -> +7.6m forward)
    const grad=ctx.createRadialGradient(64, 76, 6, 64, 68, 58);
    grad.addColorStop(0.0, 'rgba(255,255,255,0.88)');
    grad.addColorStop(0.55,'rgba(255,255,255,0.58)');
    grad.addColorStop(0.85,'rgba(255,255,255,0.18)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle=grad;
    ctx.beginPath();
    ctx.moveTo(57, 6);
    ctx.quadraticCurveTo(10, 70, 18, 100);
    ctx.bezierCurveTo(28, 122, 100, 122, 110, 100);
    ctx.quadraticCurveTo(118, 70, 71, 6);
    ctx.closePath();
    ctx.fill();
    const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; return t;
  })();
  const coneGeo=null;
  const discGeo=new T.PlaneGeometry(5.8, 7.6);
  discGeo.rotateX(-Math.PI/2);
  discGeo.translate(0, 0, 3.85);
  const hpPipGeo=new T.BoxGeometry(0.11,0.075,0.04);
  const hpPipSmGeo=new T.BoxGeometry(0.088,0.072,0.04);
  const armorDiaGeo=new T.OctahedronGeometry(0.085,0);
  // Shared Heavy Armored Brute Geometries (cuirass, shoulder pauldrons, crested iron helmet, shock-halberd & smash telegraph ring!)
  const cuirassGeo=toFaceted(buildLoft([
    {y:0.10,rx:0.155,rz:0.120},{y:0.26,rx:0.215,rz:0.145,oz:0.012},{y:0.44,rx:0.242,rz:0.148,oz:0.010},{y:0.53,rx:0.182,rz:0.116}
  ],10,true,true));
  const pauldronGeo=(()=>{
    const g=new T.SphereGeometry(0.145,10,8,0,Math.PI*2,0,Math.PI*0.62);
    g.scale(1.18,0.92,1.08);
    return toFaceted(g);
  })();
  const helmetGeo=toFaceted(buildLoft([
    {y:0.080,rx:0.175,rz:0.184,oz:0.004},{y:0.140,rx:0.186,rz:0.194},{y:0.205,rx:0.148,rz:0.156},{y:0.238,rx:0.064,rz:0.064}
  ],10,true,true));
  const crestGeo=toFaceted(new T.BoxGeometry(0.042,0.125,0.28));
  const halberdShaftGeo=new T.CylinderGeometry(0.026,0.024,1.32,8); halberdShaftGeo.rotateX(Math.PI/2); halberdShaftGeo.translate(0,0,0.44);
  const halberdBladeGeo=toFaceted(new T.BoxGeometry(0.045,0.34,0.26)); halberdBladeGeo.translate(0,0.07,1.04);
  const halberdGlowGeo=new T.SphereGeometry(0.095,8,6); halberdGlowGeo.translate(0,-0.02,1.12);
  const teleOuterGeo=new T.RingGeometry(2.15,2.45,28); teleOuterGeo.rotateX(-Math.PI/2);
  const teleFillGeo=new T.CircleGeometry(2.25,28); teleFillGeo.rotateX(-Math.PI/2);
  const pouchGeo=new T.SphereGeometry(0.115,8,6); pouchGeo.scale(0.95,1.18,0.78);
  const pouchNeckGeo=new T.CylinderGeometry(0.055,0.085,0.06,7);
  const pouchMat=applyMoonRim(new T.MeshToonMaterial({color:sCol(0xf0be26),gradientMap:celGrad4,emissive:sCol(0x664000),emissiveIntensity:0.44,flatShading:true}), 0.44);

  // --- SLY-STYLE ANIMAL GUARD ARCHETYPES (Parisian Trench-Coat Weasel Gendarmes & Bulldog/Boar Heavy Brutes!) ---
  const wCoatM    = FM(0x23345c, .74, .06);
  const wLapelM   = FM(0xb82432, .72, .04);
  const wFurM     = FM(0x9e7448, .86);
  const wCreamM   = FM(0xdcc6a0, .86);
  const wGloveM   = FM(0x282638, .55, .15);
  const bFurM     = FM(0x7c6054, .88);
  const bJowlM    = FM(0x9c8274, .86);
  const bTuskM    = FM(0xf4ecd8, .35);
  const bCoatM    = FM(0x521826, .68, .08);

  const wTorsoGeo = toFaceted(buildLoft([
    {y:-0.20, rx:0.195, rz:0.165, oz:-0.015},
    {y:-0.02, rx:0.155, rz:0.128},
    {y: 0.08, rx:0.118, rz:0.096},
    {y: 0.24, rx:0.152, rz:0.110, oz:0.008},
    {y: 0.44, rx:0.198, rz:0.118, oz:0.005},
    {y: 0.54, rx:0.148, rz:0.102},
    {y: 0.59, rx:0.082, rz:0.078}
  ], 12, true, true));
  const wHeadGeo = (()=>{
    const g=new T.SphereGeometry(0.145, 10, 8);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      let x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      if(z>0.02){z *= 1.38; y *= 0.90;}
      if(Math.abs(x)>0.08 && y<-0.01){x *= 1.18;}
      p.setXYZ(i, x*0.92, y*0.96, z);
    }
    p.needsUpdate=true;
    return toFaceted(g);
  })();
  const wSnoutGeo = toFaceted(buildLoft([
    {y:0.00, rx:0.068, rz:0.052},
    {y:0.11, rx:0.044, rz:0.036},
    {y:0.20, rx:0.022, rz:0.020}
  ], 8, true, true));
  wSnoutGeo.rotateX(Math.PI*0.52);
  const wKepiGeo = toFaceted(buildLoft([
    {y:0.075, rx:0.138, rz:0.146, oz:0.006},
    {y:0.145, rx:0.148, rz:0.154, oz:0.010},
    {y:0.215, rx:0.154, rz:0.162, oz:0.014},
    {y:0.228, rx:0.115, rz:0.120, oz:0.014}
  ], 10, true, true));
  const wKepiBandGeo = toFaceted(buildLoft([
    {y:0.082, rx:0.144, rz:0.152, oz:0.006},
    {y:0.132, rx:0.149, rz:0.156, oz:0.009}
  ], 10, false, false));
  const wEarGeo = toFaceted(buildLoft([
    {y:-0.01, rx:0.044, rz:0.020},
    {y: 0.11, rx:0.038, rz:0.016},
    {y: 0.22, rx:0.006, rz:0.006}
  ], 6, true, true));
  const wTailGeo = toFaceted(buildLoft([
    {y:0.00, rx:0.042, rz:0.042},
    {y:0.35, rx:0.085, rz:0.085},
    {y:0.78, rx:0.095, rz:0.095},
    {y:1.08, rx:0.022, rz:0.022}
  ], 8, true, true));
  wTailGeo.rotateX(-Math.PI*0.46);

  const bTorsoGeo = toFaceted(buildLoft([
    {y:-0.08, rx:0.165, rz:0.135},
    {y: 0.08, rx:0.185, rz:0.155},
    {y: 0.28, rx:0.275, rz:0.195, oz:0.022},
    {y: 0.48, rx:0.305, rz:0.205, oz:0.018},
    {y: 0.58, rx:0.225, rz:0.155, oz:0.010},
    {y: 0.63, rx:0.115, rz:0.105}
  ], 12, true, true));
  const bHeadGeo = toFaceted(buildLoft([
    {y:-0.12, rx:0.175, rz:0.168, oz:0.035},
    {y:-0.02, rx:0.185, rz:0.178, oz:0.028},
    {y: 0.08, rx:0.170, rz:0.168, oz:0.010},
    {y: 0.16, rx:0.135, rz:0.140, oz:0.000}
  ], 10, true, true));
  const bJawGeo = toFaceted(new T.BoxGeometry(0.24, 0.11, 0.17));
  const bTuskGeo = toFaceted(new T.ConeGeometry(0.024, 0.115, 6));
  const bEarGeo = toFaceted(buildLoft([
    {y:0.00, rx:0.044, rz:0.026},
    {y:0.06, rx:0.038, rz:0.022},
    {y:0.10, rx:0.018, rz:0.014}
  ], 6, true, true));
  const bTailGeo = toFaceted(buildLoft([
    {y:0.00, rx:0.055, rz:0.055},
    {y:0.18, rx:0.042, rz:0.042},
    {y:0.30, rx:0.014, rz:0.014}
  ], 7, true, true));
  bTailGeo.rotateX(-Math.PI*0.35);

  return {
    gRed,gRedD,gHeavyRed,gIron,gBrass,gPants,gFur,gFurL,gFlash,gLens,gShock,alertMat,
    torsoGeo,pelvisGeo,beltGeo,collarGeo,neckGeo,headGeo,maskBandGeo,capGeo,visorGeo,earGeo,
    thighGeo,calfGeo,bootGeo,sleeveGeo,forearmGeo,cuffGeo,gloveGeo,gTailGeo,batonGeo,lensGeo,
    coneGeo,discGeo,visionSpotTex,hpPipGeo,hpPipSmGeo,armorDiaGeo,cuirassGeo,pauldronGeo,helmetGeo,crestGeo,
    halberdShaftGeo,halberdBladeGeo,halberdGlowGeo,teleOuterGeo,teleFillGeo,pouchGeo,pouchNeckGeo,pouchMat,
    wCoatM,wLapelM,wFurM,wCreamM,wGloveM,bFurM,bJowlM,bTuskM,bCoatM,
    wTorsoGeo,wHeadGeo,wSnoutGeo,wKepiGeo,wKepiBandGeo,wEarGeo,wTailGeo,
    bTorsoGeo,bHeadGeo,bJawGeo,bTuskGeo,bEarGeo,bTailGeo
  };
})();

function addGuard(roofTopY, wps, bounds, heavy=false){
  const A=guardAssets;
  const g=new T.Group();
  const pos=new T.Vector3(wps[0][0], roofTopY, wps[0][1]);
  g.position.copy(pos);
  const coatM = heavy ? A.bCoatM : A.wCoatM;
  const sx = heavy ? 1.34 : 1.02, sy = heavy ? 1.16 : 1.10, sz = heavy ? 1.32 : 1.02;
  g.scale.set(sx, sy, sz);
  world.add(g);

  const gBody=G3(g, 0, heavy ? 0.88 : 0.94, 0);
  if(heavy){
    // Massive barrel-chested Bulldog/Boar Riot Enforcer torso + riveted iron cuirass & brass crest!
    addPart(gBody, A.bTorsoGeo, A.bCoatM, 0.0075);
    addPart(gBody, A.beltGeo, A.gBrass, 0);
    const cu=addPart(gBody, A.cuirassGeo, A.gIron, 0.007); cu.scale.set(1.22, 1.08, 1.32); cu.position.y=0.04;
    addPart(gBody, new T.BoxGeometry(0.18, 0.14, 0.04), A.gBrass, 0, 0, 0.38, 0.205);
    addPart(gBody, A.neckGeo, A.bFurM, 0, 0, 0.05, 0.02);
  } else {
    // Sleek Parisian Trench-Coat Weasel Gendarme (flared coat skirt, crimson lapels, double-breasted brass buttons!)
    addPart(gBody, A.wTorsoGeo, A.wCoatM, 0.007);
    addPart(gBody, A.beltGeo, A.wGloveM, 0);
    addPart(gBody, new T.BoxGeometry(0.065, 0.055, 0.03), A.gBrass, 0, 0, 0.055, 0.112);
    addPart(gBody, A.collarGeo, A.wLapelM, 0);
    for(const by of [0.22, 0.34, 0.44]){
      for(const bx of [-0.048, 0.048]){
        const btn=new T.Mesh(new T.SphereGeometry(0.015, 6, 5), A.gBrass);
        btn.position.set(bx, by, 0.116); gBody.add(btn);
      }
    }
    addPart(gBody, A.neckGeo, A.wFurM, 0);
  }

  const gHead=G3(gBody, 0, heavy ? 0.78 : 0.77, heavy ? 0.04 : 0.01);
  const gEars=[];
  if(heavy){
    // Sculpted Bulldog/Boar Head: wide heavy jowls, scowling brow, twin ivory lower tusks, cropped ears & Riot Helmet!
    addPart(gHead, A.bHeadGeo, A.bFurM, 0.007);
    addPart(gHead, A.bJawGeo, A.bJowlM, 0, 0, -0.065, 0.148);
    for(const s of [-1, 1]){
      const tk=addPart(gHead, A.bTuskGeo, A.bTuskM, 0, s*0.072, -0.010, 0.215);
      tk.rotation.set(0.28, 0, -s*0.18);
      const ear=addPart(gHead, A.bEarGeo, A.bFurM, 0, s*0.175, 0.048, 0.01);
      ear.rotation.set(0.08, s*0.55, -s*0.85);
      gEars.push({m:ear, s, baseZ:-s*0.85});
      const eye=new T.Mesh(new T.SphereGeometry(0.030, 8, 6), s>0?eyeMatL:eyeMatR);
      eye.position.set(s*0.074, 0.036, 0.165); eye.rotation.y=s*0.25; gHead.add(eye);
    }
    addPart(gHead, new T.BoxGeometry(0.22, 0.042, 0.08), A.bFurM, 0, 0, 0.072, 0.168);
    addPart(gHead, new T.BoxGeometry(0.082, 0.052, 0.052), blk, 0, 0, -0.012, 0.232);
    const hlm=addPart(gHead, A.helmetGeo, A.gIron, 0.007); hlm.scale.set(1.06, 1.0, 1.06); hlm.position.y=0.01;
    addPart(gHead, A.crestGeo, A.gBrass, 0, 0, 0.24, 0.01);
    const vis=addPart(gHead, A.visorGeo, A.gBrass, 0, 0, 0.098, 0.172); vis.rotation.x=0.22;
  } else {
    // Sculpted Parisian Weasel/Hound Gendarme Head: pointed snout, cream jaw, sharp notched ears & Tall French Kepi Cap!
    addPart(gHead, A.wHeadGeo, A.wFurM, 0.007);
    addPart(gHead, A.wSnoutGeo, A.wCreamM, 0, 0, -0.024, 0.135);
    const nose=new T.Mesh(new T.SphereGeometry(0.024, 6, 6), blk); nose.position.set(0, -0.022, 0.345); gHead.add(nose);
    addPart(gHead, new T.BoxGeometry(0.18, 0.030, 0.06), A.wFurM, 0, 0, 0.062, 0.138);
    for(const s of [-1, 1]){
      const ear=addPart(gHead, A.wEarGeo, A.wFurM, 0, s*0.132, 0.068, -0.018);
      ear.rotation.set(-0.18, s*0.65, -s*0.42);
      gEars.push({m:ear, s, baseZ:-s*0.42});
      const eye=new T.Mesh(new T.SphereGeometry(0.031, 8, 6), s>0?eyeMatL:eyeMatR);
      eye.position.set(s*0.066, 0.030, 0.145); eye.rotation.y=s*0.42; gHead.add(eye);
    }
    addPart(gHead, A.wKepiGeo, A.wCoatM, 0.0065);
    addPart(gHead, A.wKepiBandGeo, A.wLapelM, 0);
    const vis=addPart(gHead, A.visorGeo, A.wGloveM, 0, 0, 0.088, 0.155); vis.scale.set(0.88, 1, 0.92); vis.rotation.x=0.16;
    addPart(gHead, new T.OctahedronGeometry(0.032, 0), A.gBrass, 0, 0, 0.158, 0.168);
  }

  // Legs
  const gLegs=[];
  for(const s of [-1,1]){
    const hip=G3(gBody, s*(heavy ? 0.125 : 0.098), -0.035, 0);
    addPart(hip, A.thighGeo, heavy ? A.gPants : A.wCoatM, 0.007);
    const knee=G3(hip, 0, -0.44, 0);
    addPart(knee, A.calfGeo, heavy ? A.gIron : A.wGloveM, 0.006);
    const foot=G3(knee, 0, -0.45, 0);
    addPart(foot, A.bootGeo, heavy ? A.gIron : A.wGloveM, 0.006);
    gLegs.push({hip,knee,foot,s});
  }

  // Arms + Right-Hand Brass Inspector Flashlight-Baton (Weasel) or Glowing Shock-Halberd (Bulldog Brute!)
  const gArms=[];
  let coneMat=null, discMat=null, coneMesh=null, discMesh=null;
  for(const s of [-1,1]){
    const sh=G3(gBody, s*(heavy ? 0.285 : 0.200), heavy ? 0.48 : 0.44, 0);
    addPart(sh, A.sleeveGeo, coatM, 0.006);
    if(heavy){
      const pl=addPart(sh, A.pauldronGeo, A.gIron, 0.007, s*0.042, 0.022, 0);
      pl.scale.set(1.18, 1.12, 1.15);
      pl.rotation.z = -s*0.36;
      addPart(sh, new T.ConeGeometry(0.032, 0.11, 5), A.gBrass, 0, s*0.145, 0.085, 0.0);
    }
    const el=G3(sh, 0, -0.30, 0);
    addPart(el, A.forearmGeo, heavy ? A.bFurM : A.wCoatM, 0);
    addPart(el, A.cuffGeo, heavy ? A.gBrass : A.wLapelM, 0);
    const hand=G3(el, 0, -0.268, 0);
    addPart(hand, A.gloveGeo, heavy ? A.gIron : A.wGloveM, 0);
    if(s<0){
      if(heavy){
        const hs=new T.Mesh(A.halberdShaftGeo,A.gIron); hs.position.set(0,-0.055,-0.04); hand.add(hs);
        const hb=new T.Mesh(A.halberdBladeGeo,A.gBrass); hb.position.set(0,-0.055,-0.04); hand.add(hb);
        const hg=new T.Mesh(A.halberdGlowGeo,A.gShock); hg.position.set(0,-0.055,-0.04); hand.add(hg);
      } else {
        const baton=new T.Mesh(A.batonGeo,A.gFlash); baton.position.set(0,-0.055,-0.02); hand.add(baton);
        const bRing=new T.Mesh(new T.CylinderGeometry(0.042,0.042,0.05,8), A.gBrass); bRing.rotation.x=Math.PI/2; bRing.position.set(0,-0.055,0.31); hand.add(bRing);
        const lens=new T.Mesh(A.lensGeo,A.gLens); lens.position.set(0,-0.055,-0.02); hand.add(lens);
      }
    } else if(!heavy){
      // Walkie-Talkie Radio Prop held in standard guard's left hand (visible during Squad Radio Alerts!)
      const radG=G3(hand, 0, -0.06, 0.04); radG.visible=false;
      const rBody=new T.Mesh(new T.BoxGeometry(0.085, 0.16, 0.055), A.gFlash); radG.add(rBody);
      const rAnt=new T.Mesh(new T.CylinderGeometry(0.008, 0.010, 0.16, 6), A.gIron); rAnt.position.set(0.025, 0.15, 0); radG.add(rAnt);
      const rLedM=new T.MeshBasicMaterial({color:0xff3830});
      const rLed=new T.Mesh(new T.SphereGeometry(0.022, 6, 6), rLedM); rLed.position.set(0.025, 0.23, 0); radG.add(rLed);
      hand.userData.radioProp = radG; hand.userData.radioLed = rLed;
    }
    gArms.push({sh,el,hand,s});
  }

  // Species-Specific Tail (Sleek Weasel Tail with Cream Tip vs Stubby Bulldog/Boar Tail!) + Pickpocketable Gold Pouch!
  const gTail=G3(gBody, 0, -0.02, -0.14);
  if(heavy){
    addPart(gTail, A.bTailGeo, A.bFurM, 0.005);
  } else {
    addPart(gTail, A.wTailGeo, A.wFurM, 0.005);
    const tip=new T.Mesh(new T.ConeGeometry(0.068, 0.26, 7), A.wCreamM); tip.position.set(0, 0.14, -0.94); tip.rotation.x=-Math.PI*0.46; gTail.add(tip);
  }
  const gPouch=G3(gBody, 0.135, 0.01, -0.115);
  const pSack=new T.Mesh(A.pouchGeo, A.pouchMat); pSack.position.y=-0.06; gPouch.add(pSack);
  const pNeck=new T.Mesh(A.pouchNeckGeo, A.gRedD); pNeck.position.y=0.04; gPouch.add(pNeck);
  const pGlint=new T.Sprite(new T.SpriteMaterial({map:sparkleTex,color:0xffe46e,transparent:true,opacity:0.55,blending:T.AdditiveBlending,depthWrite:false}));
  pGlint.scale.setScalar(0.32); pGlint.position.set(0,-0.05,-0.07); gPouch.add(pGlint);

  // Ground-projected flashlight vision pool (zero floating 3D air cone!)
  const baseConeCol = heavy ? 0xd9a84c : 0xdfd068;
  coneMat = { color: new T.Color(baseConeCol) };
  coneMesh = new T.Object3D();
  discMat=new T.MeshBasicMaterial({map:A.visionSpotTex,color:baseConeCol,transparent:true,opacity:heavy?0.46:0.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  discMesh=new T.Mesh(A.discGeo,discMat);
  discMesh.position.set(-0.08, 0.045, 0.0);
  if(heavy) discMesh.scale.set(1.16, 1.0, 1.16);
  g.add(discMesh);

  // Telegraphed Smash Ground Ring for Heavy Armored Brutes!
  let teleRing=null, teleFill=null;
  if(heavy){
    teleRing=new T.Group(); teleRing.position.set(0, 0.06, 0.55); teleRing.visible=false;
    const tOut=new T.Mesh(A.teleOuterGeo, new T.MeshBasicMaterial({color:0xff5828,transparent:true,opacity:0.78,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
    teleFill=new T.Mesh(A.teleFillGeo, new T.MeshBasicMaterial({color:0xff8228,transparent:true,opacity:0.28,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
    teleRing.add(tOut, teleFill);
    // Keep ring in world meters independent of guard's body scale!
    teleRing.scale.set(1/sx, 1/sy, 1/sz);
    g.add(teleRing);
  }

  // Alert '!' & Confusion '?' Sprites + Overhead HP Pip Bar (7 pips Standard / 13 pips Heavy Brute + Armor Shield pip!)
  const alertIcon=new T.Sprite(A.alertMat.clone());
  alertIcon.position.set(0, heavy ? 2.54 : 2.38, 0); alertIcon.scale.setScalar(0.58); alertIcon.visible=false;
  g.add(alertIcon);
  const confIcon=new T.Sprite(confuseMat.clone());
  confIcon.position.set(0, heavy ? 2.54 : 2.38, 0); confIcon.scale.setScalar(0.58); confIcon.visible=false;
  g.add(confIcon);

  const maxHp = heavy ? 13 : 7;
  const hpGroup=G3(g,0, heavy ? 2.26 : 2.14, 0); hpGroup.visible=false;
  const hpPips=[];
  const pipGeo = heavy ? A.hpPipSmGeo : A.hpPipGeo;
  const pipStep = heavy ? 0.082 : 0.112;
  for(let hi=0;hi<maxHp;hi++){
    const pip=new T.Mesh(pipGeo, new T.MeshBasicMaterial({color:0xff4444}));
    pip.position.x = (hi - (maxHp-1)*0.5)*pipStep;
    hpGroup.add(pip);
    hpPips.push(pip);
  }
  let armorPip=null;
  if(heavy){
    armorPip=new T.Mesh(A.armorDiaGeo, new T.MeshBasicMaterial({color:0xffd24a}));
    armorPip.position.set(0, 0.16, 0);
    hpGroup.add(armorPip);
  }

  const face0 = wps.length>1 ? Math.atan2(wps[1][0]-wps[0][0], wps[1][1]-wps[0][1]) : 0;
  g.rotation.y = face0;

  guards.push({
    g, body:gBody, head:gHead, ears:gEars, legL:gLegs[1], legR:gLegs[0], armL:gArms[1], armR:gArms[0], tail:gTail, hitRecoilT:0, swungHit:false,
    coneMat, discMat, coneMesh, discMesh, alertIcon, confIcon, hpGroup, hpPips, armorPip, teleRing, teleFill,
    radioProp:gArms[1].hand.userData.radioProp||null, radioLed:gArms[1].hand.userData.radioLed||null,
    pouch:gPouch, pouchGlint:pGlint, hasLoot:true,
    lurePos:null, _lureV:new T.Vector3(), _radioV:new T.Vector3(), lureT:0,
    heavy, sx, sy, sz, baseConeCol,
    pos, spawnPos:pos.clone(), baseY:roofTopY, bounds, wps, wpIdx:1%wps.length, waitT:0,
    face:face0, spawnFace:face0, hp:maxHp, maxHp, regenIdleT:0, regenTickT:0, armorBrokenT:0,
    atkState:'none', atkT:0, atkCd:0,
    dead:false, koT:0, airborne:false, launchedT:0, launchedFromStealth:false, spiked:false, spikeHitFloor:false,
    vx:0, vy:0, vz:0, stunT:0, alertT:0, radioT:0, radioCd:0, radioAlertT:0, radioTarget:null, spinA:0, walkPh:Math.random()*6.28
  });
}

// Spawn 20 Patrolling Guards (14 Standard 5-HP Crimson Guards + 6 Heavy 9-HP Armored Brutes on Flagship Roofs!)
[
  [ 0.0, [[-14.5, 10.0], [-14.5, 19.5]], [-22.8,  22.8,  -4.8,  36.8], false], // Start Roof West
  [ 0.0, [[ 14.0,  2.0], [  6.5, 10.5]], [-22.8,  22.8,  -4.8,  36.8], false], // Start Roof East
  [ 0.0, [[  3.5,-24.0], [  3.5,-32.0]], [ -5.8,   5.8, -33.8, -22.2], false], // Roof 1
  [ 4.4, [[ 19.5,-25.5], [ 24.5,-30.5]], [ 18.2,  25.8, -31.8, -24.2], false], // Roof 2
  [ 9.2, [[ 19.5,-52.5], [ 24.5,-59.5]], [ 18.2,  25.8, -60.8, -51.2], false], // Roof 3
  [14.2, [[ -4.2,-62.0], [ -4.2,-70.0]], [ -6.2,   6.2, -71.8, -60.2], false], // Roof 4
  [25.2, [[  4.5,-141.0],[  4.5,-150.5]],[ -7.8,   7.8,-153.8,-138.2], true ], // Goal Roof — HEAVY BRUTE
  [ 3.2, [[-38.5,-23.0], [-29.5,-23.0]], [-40.8, -27.2, -34.8, -21.2], false], // West Plaza
  [12.0, [[-30.5,-78.0], [-30.5,-71.0]], [-42.8, -29.2, -79.8, -64.2], true ], // West Clocktower — HEAVY BRUTE
  [19.0, [[-39.5,-116.0],[-32.5,-124.0]],[-42.2, -29.8,-126.2,-113.8], false], // West Overlook
  [ 3.8, [[ 40.0,  3.5], [ 48.5,  3.5]], [ 36.8,  51.2,  -9.2,   5.2], false], // East Terrace
  [11.2, [[ 41.5,-52.5], [ 41.5,-46.0]], [ 39.2,  52.8, -53.8, -38.2], false], // East Bell Roof
  [17.6, [[ 37.5,-94.0], [ 37.5,-102.5]],[ 35.8,  48.2,-104.2, -91.8], false], // East High Loft
  [22.4, [[ 33.0,-138.5],[ 38.0,-144.0]],[ 30.8,  41.2,-147.2,-136.8], false], // East Summit
  [ 4.2, [[-40.0, 14.0], [-49.0, 16.5]], [-54.8, -37.2,  10.2,  29.8], true ], // Le Château Nightclub — HEAVY BRUTE
  [ 6.4, [[ 39.0, 35.5], [ 48.5, 28.0]], [ 36.2,  53.8,  23.2,  40.8], true ], // Parisienne Opera House — HEAVY BRUTE
  [14.8, [[-61.0,-57.5], [-61.0,-52.0]], [-73.8, -58.2, -59.8, -44.2], true ], // Montmartre Windmill — HEAVY BRUTE
  [24.8, [[-29.0,-162.5],[-29.0,-170.0]],[-37.8, -26.2,-171.8,-160.2], false], // West Sky-Bridge
  [24.8, [[ 29.0,-162.5],[ 29.0,-170.0]],[ 26.2,  37.8,-171.8,-160.2], false], // East Sky-Bridge
  [29.0, [[ -7.5,-178.0],[  7.5,-178.0]],[ -9.8,   9.8,-194.8,-177.2], true ], // Tour d'Or Grand Citadel — BULLDOG BRUTE
  // 6 NEW Street-Level Parisian Animal Patrols (4 Weasel Gendarmes + 2 Bulldog Brutes!)
  [-9.6, [[-16.0, -13.5], [  6.0, -13.5]], [-24.0,  16.0, -18.5,  -8.5], false], // Grand Boulevard West
  [-9.6, [[-30.0,   4.0], [-30.0,  28.0]], [-34.5, -25.5,  -4.0,  34.0], false], // Le Château Street
  [-9.6, [[ 30.0,   8.0], [ 30.0,  34.0]], [ 25.5,  34.5,   2.0,  40.0], false], // Opera House Street
  [-9.6, [[ 12.2, -40.0], [ 12.2, -64.0]], [  8.5,  16.0, -72.0, -34.0], true ], // Central Avenue — BULLDOG BRUTE
  [-9.6, [[-19.0, -52.0], [-19.0, -82.0]], [-26.5, -10.5, -88.0, -42.0], false], // Clocktower Plaza
  [-9.6, [[-20.0,-118.5], [ 20.0,-118.5]], [-25.0,  25.0,-122.5,-115.0], true ], // Northern Promenade — BULLDOG BRUTE
  // Cooper Vault Security & Expanded Western District Patrols!
  [26.0, [[ 71.0,-126.5], [ 81.0,-126.5]], [ 65.5,  86.5,-133.5,-118.5], true ], // Cooper Vault Forecourt — BULLDOG BRUTE
  [26.0, [[ 68.0,-143.8], [ 84.0,-143.8]], [ 62.5,  89.5,-145.2,-142.8], false], // Cooper Vault Entry Foyer — WEASEL GENDARME
  [18.6, [[-61.5,-119.5], [-61.5,-129.0]], [-70.5, -57.5,-131.5,-116.5], true ], // Montmartre North Bastion — BULLDOG BRUTE
  [24.4, [[-59.0,-159.0], [-67.0,-159.0]], [-68.5, -55.5,-170.5,-157.5], false], // NW Observatory — WEASEL GENDARME
  [ 9.4, [[-68.0, -10.5], [-60.0, -17.5]], [-70.5, -57.5, -20.5,  -7.5], false], // Château Bistro Terrace — WEASEL GENDARME
  [-9.6, [[-36.5, -26.5], [-29.0, -26.5]], [-39.8, -28.0, -30.5, -22.2], false]  // Palais d'Art Gallery Floor — MUSEUM GENDARME
].forEach(cfg=>addGuard(...cfg));

// ---------- RIVAL ROOFTOP BOSS: INSPECTOR FOXX (Sculpted Interpol Pursuit & Duel Encounter!) ----------
const foxBolts=[], blimpMines=[];
const mineGeo=new T.OctahedronGeometry(0.32, 0);
const mineRingGeo=new T.RingGeometry(1.9, 2.25, 24); mineRingGeo.rotateX(-Math.PI/2);
const mineMatHot=new T.MeshBasicMaterial({color:0xff4472});
const mineMatRefl=new T.MeshBasicMaterial({color:0xffdf48});
const mineRingMatShared=new T.MeshBasicMaterial({color:0xff4468,transparent:true,opacity:0.55,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
const boltGeo=new T.SphereGeometry(0.22, 10, 8);
const boltHaloGeo=new T.RingGeometry(0.24, 0.42, 14);
const FOX_PERCHES=[
  {x:  0.0, y:25.2, z:-146.0, name:'Goal Roof'},
  {x:  0.0, y:29.0, z:-184.0, name:"Tour d'Or"},
  {x:-32.0, y:24.8, z:-166.0, name:'West Sky-Bridge'},
  {x: 32.0, y:24.8, z:-166.0, name:'East Sky-Bridge'},
  {x: 36.0, y:22.4, z:-142.0, name:'East Summit'},
  {x:-36.0, y:19.0, z:-120.0, name:'West Overlook'},
  {x: 38.0, y:17.6, z: -94.0, name:'East High Loft'},
  {x:  0.0, y:14.2, z: -66.0, name:'Roof 4'},
  {x:-31.5, y:12.0, z: -75.5, name:'West Clocktower'},
  {x: 42.0, y:11.2, z: -48.5, name:'East Bell'},
  {x: 22.0, y: 9.2, z: -56.0, name:'Roof 3'},
  {x: 22.0, y: 4.4, z: -28.0, name:'Roof 2'},
  {x:  0.0, y: 0.0, z: -28.0, name:'Roof 1'},
  {x:  0.0, y: 0.0, z:  12.0, name:'Start Roof'},
  {x: 76.0, y:26.0, z:-126.0, name:'Cooper Vault Forecourt'},
  {x: 76.0, y:36.2, z:-164.0, name:'Cooper Vault Roof'},
  {x:-62.0, y:24.4, z:-160.0, name:'NW Observatory'}
];

const inspector=(()=>{
  const A=guardAssets;
  // Authentic PS2 Carmelita Montoya Fox Palette (orange fur, cream muzzle/under-tail, cobalt-blue hair, brown jacket & boots, yellow collar/gloves, navy top/pants!)
  const fOrange   = FM(0xde6420, .80);
  const fOrangeD  = FM(0xa43d12, .82);
  const fCream    = FM(0xf3d49e, .84);
  const fUnderTail= FM(0xd8b27c, .84);
  const fJacket   = FM(0x6b3a1c, .70, .08); // Cropped brown leather jacket & sleeves
  const fCollarY  = FM(0xf2cc20, .55, .10); // Upturned bright yellow collar & gauntlet gloves
  const fRedCuff  = FM(0xb82418, .62, .06); // Red inner wrist band
  const fNavy     = FM(0x1b2b68, .64, .08); // Zipped navy halter top, choker & curvy pants
  const fHair     = FM(0x1b3da8, .60, .10); // Cobalt-blue hair & braided ponytail
  const fHairHi   = FM(0x2d54cc, .56, .10);
  const fSilver   = FM(0xd8e0ee, .34, .62); // Silver zipper, sleeve stripe badge & boot toe plates
  const fBoot     = FM(0x4e2916, .64, .14); // Brown laced boots
  const fSole     = FM(0x2a1810, .74, .08);
  const fGunRed   = FM(0xd01c1c, .40, .25); // Shock Pistol crimson body
  const fGunGold  = FM(0xf2ca18, .32, .45); // Shock Pistol flared yellow muzzle horn & vents
  const fGunDark  = FM(0x261410, .56, .20); // Pistol chamber interior & grip
  const fGlowM    = new T.MeshBasicMaterial({color:0x42f4ff});

  const makeCarmEye=(sd)=>{
    const c=document.createElement('canvas'); c.width=128; c.height=128; const g2=c.getContext('2d');
    g2.fillStyle='#fbf6ec'; g2.fillRect(0,0,128,128);
    const cx=64 - sd*8, cy=72;
    const ir=g2.createRadialGradient(cx,cy,5,cx,cy,39);
    ir.addColorStop(0,'#9e5a24'); ir.addColorStop(0.55,'#5e2c10'); ir.addColorStop(0.9,'#261006'); ir.addColorStop(1,'#100808');
    g2.fillStyle=ir; g2.beginPath(); g2.arc(cx,cy,38,0,Math.PI*2); g2.fill();
    g2.fillStyle='#0c0708'; g2.beginPath(); g2.arc(cx,cy,17,0,Math.PI*2); g2.fill();
    g2.fillStyle='#ffffff'; g2.beginPath(); g2.arc(cx-10,cy-11,8.5,0,Math.PI*2); g2.fill();
    g2.beginPath(); g2.arc(cx+11,cy+10,3.5,0,Math.PI*2); g2.fill();
    g2.fillStyle='#140d14';
    g2.beginPath(); g2.moveTo(0,0); g2.lineTo(128,0); g2.lineTo(128,sd>0?38:54);
    g2.quadraticCurveTo(64,30, 0,sd>0?54:38); g2.closePath(); g2.fill();
    g2.fillRect(0,114,128,14);
    const tx=new T.CanvasTexture(c); tx.encoding=T.sRGBEncoding;
    return new T.MeshStandardMaterial({map:tx,roughness:.22,metalness:.02});
  };
  const cEyeL=makeCarmEye(1), cEyeR=makeCarmEye(-1);

  const g=new T.Group();
  const pos=new T.Vector3(0, 25.2, -142.5);
  g.position.copy(pos);
  g.scale.set(1.06, 1.12, 1.06);
  world.add(g);

  const fBody=G3(g, 0, 0.96, 0);

  // 1. Bare Orange Fox Midriff Waist + Curvy Navy Hips/Pelvis + Upper Hip Fur Side-Peeks
  const cMidriffGeo=toFaceted(buildLoft([
    {y:0.01, rx:0.118, rz:0.092},
    {y:0.09, rx:0.088, rz:0.072},
    {y:0.17, rx:0.102, rz:0.082},
    {y:0.24, rx:0.126, rz:0.094}
  ], 12, true, true));
  addPart(fBody, cMidriffGeo, fOrange, 0.006);

  // Navy Zipped Halter Top (y=0.19..0.46) with silver front zipper
  const cHalterGeo=toFaceted(buildLoft([
    {y:0.185, rx:0.116, rz:0.088, oz:0.008},
    {y:0.275, rx:0.150, rz:0.108, oz:0.018},
    {y:0.365, rx:0.168, rz:0.114, oz:0.020},
    {y:0.435, rx:0.138, rz:0.096, oz:0.008},
    {y:0.480, rx:0.088, rz:0.074, oz:0.002}
  ], 12, true, true));
  addPart(fBody, cHalterGeo, fNavy, 0.0065);
  // Sculpted silver halter zipper strip down center chest
  addPart(fBody, new T.BoxGeometry(0.036, 0.23, 0.024), fSilver, 0, 0, 0.305, 0.126);
  for(let zi=0;zi<4;zi++){
    addPart(fBody, new T.BoxGeometry(0.050, 0.012, 0.028), fGunDark, 0, 0, 0.22 + zi*0.055, 0.127);
  }
  addPart(fBody, new T.BoxGeometry(0.024, 0.040, 0.026), fSilver, 0, 0, 0.425, 0.126);

  // Cropped Open-Front Brown Leather Jacket (hugs torso cleanly with zero floating outline cage!)
  const jShape=new T.Shape();
  jShape.moveTo(-0.082, 0.095);
  jShape.quadraticCurveTo(-0.176, 0.052, -0.180, -0.018);
  jShape.quadraticCurveTo(-0.158, -0.110, 0, -0.118);
  jShape.quadraticCurveTo(0.158, -0.110, 0.180, -0.018);
  jShape.quadraticCurveTo(0.176, 0.052, 0.082, 0.095);
  jShape.lineTo(0.064, 0.064);
  jShape.quadraticCurveTo(0.126, 0.028, 0.130, -0.018);
  jShape.quadraticCurveTo(0.110, -0.074, 0, -0.078);
  jShape.quadraticCurveTo(-0.110, -0.074, -0.130, -0.018);
  jShape.quadraticCurveTo(-0.126, 0.028, -0.064, 0.064);
  jShape.closePath();
  const cJackGeo=new T.ExtrudeGeometry(jShape, {depth:0.265, bevelEnabled:true, bevelSegments:2, steps:2, bevelSize:0.009, bevelThickness:0.009});
  cJackGeo.rotateX(-Math.PI/2);
  cJackGeo.translate(0, 0.224, 0);
  {
    const jp=cJackGeo.attributes.position;
    for(let i=0;i<jp.count;i++){
      const jy=jp.getY(i), jx=jp.getX(i), jz=jp.getZ(i);
      const tH=Math.max(0, Math.min(1, (jy-0.224)/0.265));
      const flare=0.86 + 0.18*Math.sin(tH*Math.PI*0.72);
      jp.setXYZ(i, jx*flare, jy, jz*flare);
    }
    jp.needsUpdate=true;
  }
  addPart(fBody, toFaceted(cJackGeo), fJacket, 0);
  // Jacket shoulder yoke cap bridging upper back & shoulders smoothly
  addPart(fBody, toFaceted(buildLoft([
    {y:0.445, rx:0.176, rz:0.104, oz:-0.014},
    {y:0.512, rx:0.152, rz:0.092, oz:-0.010},
    {y:0.555, rx:0.086, rz:0.076, oz:-0.004}
  ], 10, true, true)), fJacket, 0.0045);

  // Single Continuous Upturned Bright-Yellow V-Collar wrapping neck & lapels seamlessly!
  {
    const cSh=new T.Shape();
    cSh.moveTo(-0.078, 0.062);
    cSh.quadraticCurveTo(-0.125, -0.010, -0.105, -0.088);
    cSh.quadraticCurveTo(0, -0.122, 0.105, -0.088);
    cSh.quadraticCurveTo(0.125, -0.010, 0.078, 0.062);
    cSh.lineTo(0.058, 0.046);
    cSh.quadraticCurveTo(0.092, -0.010, 0.076, -0.068);
    cSh.quadraticCurveTo(0, -0.092, -0.076, -0.068);
    cSh.quadraticCurveTo(-0.092, -0.010, -0.058, 0.046);
    cSh.closePath();
    const colGeo=new T.ExtrudeGeometry(cSh, {depth:0.125, bevelEnabled:true, bevelSegments:1, steps:2, bevelSize:0.006, bevelThickness:0.006});
    colGeo.rotateX(-Math.PI/2);
    colGeo.translate(0, 0.505, -0.012);
    const cp=colGeo.attributes.position;
    for(let i=0;i<cp.count;i++){
      const cy=cp.getY(i), cx=cp.getX(i), cz=cp.getZ(i);
      const tC=Math.max(0, Math.min(1, (cy-0.505)/0.125));
      const flare=0.92 + 0.34*tC;
      cp.setXYZ(i, cx*flare, cy, cz*flare - 0.015*tC);
    }
    cp.needsUpdate=true;
    addPart(fBody, toFaceted(colGeo), fCollarY, 0.004);
  }

  // Slender Fox Neck + Navy Choker + Gold Medallion Tag
  addPart(fBody, toFaceted(buildLoft([{y:0.53,rx:0.050,rz:0.050},{y:0.71,rx:0.044,rz:0.046}],8,false,true)), fOrange, 0.004);
  addPart(fBody, toFaceted(buildLoft([{y:0.605,rx:0.054,rz:0.054},{y:0.638,rx:0.054,rz:0.054}],8,true,true)), fNavy, 0);
  addPart(fBody, new T.OctahedronGeometry(0.028, 0), goldM, 0, 0, 0.592, 0.054);

  // Curvy Navy Pants Pelvis meeting the orange midriff cleanly (no poking hip cones!)
  const cPelvisGeo=toFaceted(buildLoft([
    {y:-0.105, rx:0.164, rz:0.122},
    {y:-0.035, rx:0.174, rz:0.126},
    {y: 0.036, rx:0.124, rz:0.094}
  ], 14, true, true));
  addPart(fBody, cPelvisGeo, fNavy, 0.006);

  // 2. Sculpted Head, Warm Brown Cartoon Eyes, Cream Muzzle, Tall Ears + Gold Earring + Zigzag Blue Hair!
  const fHead=G3(fBody, 0, 0.77, 0.01);
  const cHeadGeo=(()=>{
    const hg=new T.SphereGeometry(0.156, 12, 10);
    const hp=hg.attributes.position;
    for(let i=0;i<hp.count;i++){
      let x=hp.getX(i), y=hp.getY(i), z=hp.getZ(i);
      if(z>0.03 && y<0.02 && y>-0.10){z*=1.56; x*=0.72;}
      if(Math.abs(x)>0.085 && y<-0.015 && y>-0.085){x*=1.48; z+=0.014;}
      hp.setXYZ(i, x*0.95, y*0.96, z);
    }
    hp.needsUpdate=true;
    return toFaceted(hg);
  })();
  addPart(fHead, cHeadGeo, fOrange, 0.007);
  const cSnoutGeo=toFaceted(buildLoft([
    {y:0.00, rx:0.068, rz:0.050},{y:0.09, rx:0.042, rz:0.036},{y:0.17, rx:0.018, rz:0.018}
  ], 8, true, true));
  cSnoutGeo.rotateX(Math.PI*0.52);
  addPart(fHead, cSnoutGeo, fCream, 0.0045, 0, -0.038, 0.114);
  for(const s of [-1, 1]){
    const cheek=addPart(fHead, toFaceted(new T.ConeGeometry(0.048, 0.125, 5)), fCream, 0, s*0.172, -0.048, 0.032);
    cheek.rotation.set(0.10, s*0.20, -s*1.22);
    const eyeGeoC=new T.SphereGeometry(1, 14, 10, Math.PI*0.18, Math.PI*0.64, Math.PI*0.18, Math.PI*0.64);
    eyeGeoC.scale(0.062, 0.050, 0.025);
    const eye=new T.Mesh(eyeGeoC, s>0 ? cEyeL : cEyeR);
    eye.position.set(s*0.068, 0.032, 0.136); eye.rotation.set(-0.08, s*0.32, -s*0.04); fHead.add(eye);
    const brw=addPart(fHead, new T.BoxGeometry(0.072, 0.017, 0.020), fOrangeD, 0, s*0.070, 0.075, 0.146);
    brw.rotation.set(-0.12, s*0.32, -s*0.16);

    const earG=G3(fHead, s*0.116, 0.128, -0.010);
    earG.rotation.set(-0.08, s*0.45, -s*0.22);
    addPart(earG, toFaceted(buildLoft([
      {y:-0.02, rx:0.050, rz:0.026},{y:0.10, rx:0.040, rz:0.020},{y:0.21, rx:0.016, rz:0.010},{y:0.27, rx:0.004, rz:0.004}
    ], 7, true, true)), fOrange, 0.0055);
    addPart(earG, toFaceted(buildLoft([
      {y:0.18, rx:0.022, rz:0.014},{y:0.275, rx:0.005, rz:0.005}
    ], 6, false, true)), blk, 0);
    const inEar=new T.Mesh(toFaceted(buildLoft([
      {y:0.02, rx:0.028, rz:0.008},{y:0.15, rx:0.016, rz:0.006},{y:0.22, rx:0.004, rz:0.004}
    ], 5, true, true)), fCream);
    inEar.position.z = 0.016; earG.add(inEar);
    // Chunky gold hoop earring on RIGHT ear (s < 0)
    if(s < 0){
      const earRing=addPart(earG, new T.TorusGeometry(0.040, 0.012, 6, 12), goldM, 0, -0.032, 0.038, 0.006);
      earRing.rotation.set(0.18, 0.85, 0);
    }
  }
  const nose=new T.Mesh(new T.SphereGeometry(0.023, 7, 6), FM(0x521814, .4)); nose.position.set(0, -0.022, 0.285); fHead.add(nose);

  // Full Cobalt-Blue Hair Crown + Swept Forehead Pompadour Bangs + Jagged Side/Nape Spikes!
  addPart(fHead, toFaceted(buildLoft([
    {y:0.044, rx:0.164, rz:0.174, oz:-0.018},
    {y:0.118, rx:0.176, rz:0.186, oz:-0.016},
    {y:0.184, rx:0.142, rz:0.150, oz:-0.018},
    {y:0.218, rx:0.064, rz:0.068, oz:-0.020}
  ], 12, true, true)), fHair, 0.0065);
  // Swept cobalt pompadour bangs framing left/center brow
  const pomp=addPart(fHead, toFaceted(buildLoft([
    {y:-0.02, rx:0.065, rz:0.055},{y:0.05, rx:0.095, rz:0.072},{y:0.11, rx:0.060, rz:0.046}
  ], 7, true, true)), fHairHi, 0.0045, 0.046, 0.148, 0.128);
  pomp.rotation.set(-0.34, 0.22, 0.42);
  const bangTip=addPart(fHead, toFaceted(new T.ConeGeometry(0.055, 0.16, 5)), fHair, 0.004, -0.075, 0.125, 0.122);
  bangTip.rotation.set(0.45, -0.25, 2.35);
  for(const s of [-1, 1]){
    const sideLock=addPart(fHead, toFaceted(buildLoft([
      {y:0.00, rx:0.036, rz:0.028},{y:-0.12, rx:0.032, rz:0.024},{y:-0.22, rx:0.008, rz:0.008}
    ], 6, true, true)), fHair, 0.0045, s*0.148, 0.064, 0.032);
    sideLock.rotation.set(-0.14, 0, s*0.24);
    const napeSpike=addPart(fHead, toFaceted(new T.ConeGeometry(0.052, 0.18, 5)), fHair, 0.004, s*0.115, 0.00, -0.145);
    napeSpike.rotation.set(-2.35, 0, s*0.52);
  }

  // Continuous Sculpted Zigzag Blue Braided Ponytail + Orange Hair Tie + Tapered Pointed Tip!
  const ponytail=G3(fHead, -0.02, 0.090, -0.156);
  const braidGeo=toFaceted(buildLoft([
    {y: 0.00, rx:0.072, rz:0.056, ox: 0.000, oz: 0.000},
    {y:-0.08, rx:0.070, rz:0.054, ox: 0.022, oz:-0.032},
    {y:-0.16, rx:0.054, rz:0.042, ox:-0.016, oz:-0.062},
    {y:-0.23, rx:0.066, rz:0.050, ox:-0.032, oz:-0.086},
    {y:-0.30, rx:0.048, rz:0.038, ox: 0.014, oz:-0.106},
    {y:-0.37, rx:0.056, rz:0.044, ox: 0.024, oz:-0.122},
    {y:-0.44, rx:0.038, rz:0.032, ox:-0.012, oz:-0.138}
  ], 8, true, true));
  addPart(ponytail, braidGeo, fHair, 0.005);
  const ponytailTip=G3(ponytail, -0.012, -0.44, -0.138);
  const hairTie=addPart(ponytailTip, new T.TorusGeometry(0.038, 0.014, 6, 10), fOrange, 0, 0, 0.006, 0);
  hairTie.rotation.x = Math.PI/2;
  const tailEnd=addPart(ponytailTip, toFaceted(new T.ConeGeometry(0.050, 0.19, 6)), fHairHi, 0.004, 0, -0.095, -0.022);
  tailEnd.rotation.set(-2.86, 0, -0.14);

  // 3. Curvy Navy Pants Thighs & Contoured High-Heeled Laced Boots with Sleek Silver Toe Armor!
  const cThighGeo=toFaceted(buildLoft([
    {y:-0.44, rx:0.076, rz:0.078},{y:-0.28, rx:0.108, rz:0.104},{y:-0.12, rx:0.130, rz:0.118},{y:0.01, rx:0.070, rz:0.070}
  ], 10, true, true));
  const cCalfGeo=toFaceted(buildLoft([
    {y:-0.45, rx:0.042, rz:0.046},{y:-0.24, rx:0.062, rz:0.064},{y:-0.04, rx:0.076, rz:0.076},{y:0.02, rx:0.082, rz:0.082}
  ], 10, true, true));
  const cBootFootGeo=(()=>{
    const bs=new T.Shape();
    bs.moveTo(-0.058, -0.072);
    bs.lineTo(-0.018, -0.072);
    bs.lineTo(-0.014, -0.036);
    bs.quadraticCurveTo(0.055, -0.054, 0.168, -0.064);
    bs.quadraticCurveTo(0.184, -0.040, 0.156, -0.016);
    bs.quadraticCurveTo(0.085, 0.006, 0.045, 0.038);
    bs.lineTo(-0.052, 0.034);
    bs.closePath();
    const gB=new T.ExtrudeGeometry(bs, {depth:0.082, bevelEnabled:true, bevelSegments:1, steps:1, bevelSize:0.005, bevelThickness:0.005});
    gB.translate(0, 0, -0.041);
    gB.rotateY(-Math.PI/2);
    return toFaceted(gB);
  })();
  const cBootSoleGeo=(()=>{
    const ss=new T.Shape();
    ss.moveTo(-0.060, -0.076);
    ss.lineTo(-0.016, -0.076);
    ss.lineTo(-0.012, -0.048);
    ss.quadraticCurveTo(0.065, -0.066, 0.172, -0.072);
    ss.lineTo(0.176, -0.060);
    ss.quadraticCurveTo(0.060, -0.052, -0.014, -0.034);
    ss.lineTo(-0.058, -0.034);
    ss.closePath();
    const gS=new T.ExtrudeGeometry(ss, {depth:0.086, bevelEnabled:false});
    gS.translate(0, 0, -0.043);
    gS.rotateY(-Math.PI/2);
    return toFaceted(gS);
  })();
  const fLegs=[];
  for(const s of [-1,1]){
    const hip=G3(fBody, s*0.094, -0.040, 0);
    addPart(hip, cThighGeo, fNavy, 0.0065);
    const knee=G3(hip, 0, -0.44, 0);
    addPart(knee, cCalfGeo, fBoot, 0.006);
    // Gold crisscross laces up the front of each brown boot shaft!
    for(let li=0;li<3;li++){
      const ly=-0.10 - li*0.09;
      const lace1=addPart(knee, new T.BoxGeometry(0.065, 0.011, 0.012), goldM, 0, 0, ly, 0.066); lace1.rotation.z =  0.42;
      const lace2=addPart(knee, new T.BoxGeometry(0.065, 0.011, 0.012), goldM, 0, 0, ly, 0.066); lace2.rotation.z = -0.42;
    }
    const foot=G3(knee, 0, -0.45, 0);
    addPart(foot, cBootFootGeo, fBoot, 0.0045);
    addPart(foot, cBootSoleGeo, fSole, 0);
    const toePlate=addPart(foot, toFaceted(new T.BoxGeometry(0.074, 0.016, 0.086)), fSilver, 0, 0, -0.024, 0.118);
    toePlate.rotation.x = 0.28;
    const toeStar=addPart(foot, new T.OctahedronGeometry(0.018, 0), goldM, 0, 0, -0.014, 0.122);
    toeStar.scale.set(1.0, 0.35, 1.0); toeStar.rotation.x = 0.28;
    fLegs.push({hip,knee,foot,s});
  }

  // 4. Gapless Jacket Sleeves, Silver Forearm Stripes, Red Wristbands, Yellow Gauntlets & Red-and-Gold Shock Pistol!
  const cSleeveUpper=toFaceted(buildLoft([
    {y:-0.26, rx:0.048, rz:0.046},{y:-0.12, rx:0.056, rz:0.054},{y:0.02, rx:0.066, rz:0.062},{y:0.055, rx:0.032, rz:0.032}
  ], 10, true, true));
  const cSleeveFore=toFaceted(buildLoft([
    {y:-0.252, rx:0.048, rz:0.046},{y:-0.12, rx:0.052, rz:0.050},{y:0.036, rx:0.046, rz:0.044}
  ], 10, true, true));
  const cElbowCapGeo=toFaceted(new T.SphereGeometry(0.049, 8, 6));
  const fArms=[];
  let muzzlePt=null;
  for(const s of [-1,1]){
    const sh=G3(fBody, s*0.188, 0.45, 0);
    addPart(sh, cSleeveUpper, fJacket, 0.0055);
    const el=G3(sh, 0, -0.29, 0);
    addPart(el, cElbowCapGeo, fJacket, 0);
    addPart(el, cSleeveFore, fJacket, 0.005);
    // Silver ribbed stripe badge on outer forearm + bright red wristband!
    addPart(el, new T.BoxGeometry(0.020, 0.095, 0.046), fSilver, 0, s*0.046, -0.145, 0);
    for(let si=-1;si<=1;si++){
      addPart(el, new T.BoxGeometry(0.023, 0.010, 0.040), fSole, 0, s*0.047, -0.145 + si*0.026, 0);
    }
    addPart(el, toFaceted(buildLoft([{y:-0.265,rx:0.046,rz:0.044},{y:-0.228,rx:0.050,rz:0.048}],8,true,true)), fRedCuff, 0);

    const hand=G3(el, 0, -0.264, 0);
    // Flared yellow gauntlet glove cuff + yellow hand & thumb
    addPart(hand, toFaceted(buildLoft([{y:-0.028,rx:0.054,rz:0.048},{y:0.026,rx:0.068,rz:0.056}],8,true,true)), fCollarY, 0.004);
    addPart(hand, A.gloveGeo, fCollarY, 0.0045);
    const thumbG=addPart(hand, toFaceted(new T.BoxGeometry(0.026, 0.055, 0.024)), fCollarY, 0, -s*0.046, -0.045, 0.020);
    thumbG.rotation.z = s*0.42;

    if(s<0){
      // Authentic PS2 Cartoon Shock Pistol nestled cleanly inside Carmelita's right glove!
      const gunGrp=G3(hand, 0, -0.016, 0.022);
      const grip=new T.Mesh(new T.BoxGeometry(0.046, 0.118, 0.070), fGunDark);
      grip.position.set(0, -0.032, -0.008); grip.rotation.x = 0.20; gunGrp.add(grip);
      // Crimson flared cone housing (narrower at rear -Z, wide at front +Z)
      const gCone=new T.CylinderGeometry(0.118, 0.042, 0.34, 8);
      gCone.rotateX(Math.PI/2);
      gCone.scale(0.76, 1.08, 1.0);
      const gBody=new T.Mesh(toFaceted(gCone), fGunRed);
      gBody.position.set(0, 0.018, 0.17); addInkOutline(gBody, 0.006); gunGrp.add(gBody);
      // Huge flared bright-yellow octagonal muzzle bell!
      const mBell=new T.CylinderGeometry(0.156, 0.118, 0.105, 8);
      mBell.rotateX(Math.PI/2);
      mBell.scale(0.78, 1.08, 1.0);
      const mBellM=new T.Mesh(toFaceted(mBell), fGunGold);
      mBellM.position.set(0, 0.018, 0.385); addInkOutline(mBellM, 0.006); gunGrp.add(mBellM);
      // Recessed dark muzzle chamber + shock emitter tip inside!
      const mHole=new T.CylinderGeometry(0.105, 0.055, 0.09, 8);
      mHole.rotateX(Math.PI/2); mHole.scale(0.76, 1.06, 1.0);
      const mHoleM=new T.Mesh(mHole, fGunDark);
      mHoleM.position.set(0, 0.018, 0.405); gunGrp.add(mHoleM);
      // Yellow side vents & rear diamond fin
      for(const gs of [-1,1]){
        for(let vi=0;vi<3;vi++){
          const vent=new T.Mesh(new T.BoxGeometry(0.022, 0.075 - vi*0.015, 0.026), fGunGold);
          vent.position.set(gs*0.074, -0.005 + vi*0.006, 0.27 - vi*0.055);
          vent.rotation.x = 0.22;
          gunGrp.add(vent);
        }
      }
      const rearStem=new T.Mesh(new T.CylinderGeometry(0.018, 0.024, 0.10, 6), fGunGold);
      rearStem.rotation.x = Math.PI/2; rearStem.position.set(0, 0.018, -0.035); gunGrp.add(rearStem);
      const rearDia=new T.Mesh(new T.OctahedronGeometry(0.052, 0), fGunGold);
      rearDia.scale.set(0.55, 0.95, 1.0); rearDia.position.set(0, 0.018, -0.095); gunGrp.add(rearDia);

      const tip=new T.Mesh(new T.SphereGeometry(0.050, 8, 6), fGlowM); tip.position.set(0, 0.018, 0.40); gunGrp.add(tip);
      muzzlePt=G3(gunGrp, 0, 0.018, 0.45);
      muzzlePt.userData.tip = tip;
      const fFlash=new T.Sprite(new T.SpriteMaterial({map:sparkleTex,color:0x76f8ff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));
      fFlash.scale.setScalar(0.1); muzzlePt.add(fFlash); muzzlePt.userData.flash = fFlash;
    }
    fArms.push({sh,el,hand,s});
  }

  // 5. Large Leaf-Shaped Two-Tone Fox Tail (Vibrant Orange Top + Warm Tan/Cream Underside!)
  const fTail=G3(fBody, 0, -0.03, -0.125);
  const leafTailProf=[
    {y:0.00, rx:0.065, rz:0.048},
    {y:0.28, rx:0.215, rz:0.092, oz:0.02},
    {y:0.56, rx:0.295, rz:0.108, oz:0.03},
    {y:0.86, rx:0.220, rz:0.082, oz:0.01},
    {y:1.18, rx:0.075, rz:0.034},
    {y:1.34, rx:0.006, rz:0.006}
  ];
  const topTailGeo=toFaceted(buildLoft(leafTailProf.map(r=>({...r, mod:(a,rx,rz,y)=>[rx, Math.sin(a)>=0 ? rz : rz*0.04, y]})), 12, true, true));
  topTailGeo.rotateX(-Math.PI*0.44);
  addPart(fTail, topTailGeo, fOrange, 0.006);
  const botTailGeo=toFaceted(buildLoft(leafTailProf.map(r=>({...r, mod:(a,rx,rz,y)=>[rx*0.98, Math.sin(a)<=0 ? rz : rz*0.04, y]})), 12, true, true));
  botTailGeo.rotateX(-Math.PI*0.44);
  addPart(fTail, botTailGeo, fUnderTail, 0);

  const laserGeo=new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0,0,1)]);
  const laserLine=new T.Line(laserGeo, new T.LineBasicMaterial({color:0xff2030,transparent:true,opacity:0.85,blending:T.AdditiveBlending,depthWrite:false}));
  laserLine.visible=false; laserLine.frustumCulled=false; scene.add(laserLine);

  const auraRing=new T.Mesh(new T.RingGeometry(0.55,0.72,24), new T.MeshBasicMaterial({color:0xff4488,transparent:true,opacity:0.42,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
  auraRing.rotation.x=-Math.PI/2; auraRing.position.y=0.06; g.add(auraRing);

  return {
    g, body:fBody, head:fHead, ponytail, ponytailTip, legL:fLegs[1], legR:fLegs[0], armL:fArms[1], armR:fArms[0], tail:fTail,
    muzzlePt, muzzleTip:muzzlePt.userData.tip, flashSp:muzzlePt.userData.flash, flashT:0, laserLine, laserGeo, auraRing,
    pos, perchIdx:0, face:0, hp:20, maxHp:20, regenIdleT:0, regenTickT:0, defeated:false, engaged:false,
    phase:1, state:'patrol', stateT:0, shotCd:1.4, leapCd:3.5, stunT:0, hitsTakenBurst:0,
    leapFrom:new T.Vector3(), leapTo:new T.Vector3(), leapT:0, leapDur:1.0,
    aimPt:new T.Vector3(), walkPh:0, muzzleW:new T.Vector3()
  };
})();

function resetInspector(toHeistPursuit=false){
  const F=inspector;
  F.hp = F.maxHp; F.regenIdleT = 0; F.regenTickT = 0; F.phase = 1; F.defeated = false; F.stunT = 0; F.hitsTakenBurst = 0;
  for(let i=blimpMines.length-1;i>=0;i--){scene.remove(blimpMines[i].m); scene.remove(blimpMines[i].ring); blimpMines.splice(i,1);}
  F.state = 'patrol'; F.stateT = 0; F.shotCd = 1.6; F.leapCd = 3.2;
  F.perchIdx = toHeistPursuit ? 7 : 0; // Roof 4 (intercepting escape) or Goal Roof
  const pr = FOX_PERCHES[F.perchIdx];
  F.pos.set(pr.x, pr.y, pr.z);
  F.g.position.copy(F.pos); F.g.visible = true; F.laserLine.visible = false;
  F.engaged = toHeistPursuit; F.flashT = 0; if(F.flashSp) F.flashSp.material.opacity = 0;
  for(let i=foxBolts.length-1;i>=0;i--){foxBolts[i].m.material.dispose(); scene.remove(foxBolts[i].m); foxBolts.splice(i,1);}
}

function startFoxLeap(targetIdx){
  const F=inspector;
  const dest = FOX_PERCHES[targetIdx];
  F.perchIdx = targetIdx;
  F.leapFrom.copy(F.pos);
  F.leapTo.set(dest.x + (Math.random()-.5)*1.8, dest.y, dest.z + (Math.random()-.5)*1.8);
  const d = F.leapFrom.distanceTo(F.leapTo);
  F.leapDur = Math.max(0.75, Math.min(1.45, 0.55 + d*0.022));
  F.leapT = F.leapDur;
  F.state = 'leap';
  F.laserLine.visible = false;
  F.face = Math.atan2(F.leapTo.x - F.leapFrom.x, F.leapTo.z - F.leapFrom.z);
  G.triggerDust(F.pos.x, F.pos.y, F.pos.z, 1.25);
  SFX.foxLeap();
}

function damageInspector(dmg, fromParry=false){
  const F=inspector;
  if(F.defeated) return;
  F.hp = Math.max(0, F.hp - dmg);
  F.regenIdleT = 0; F.regenTickT = 0;
  F.engaged = true;
  F.laserLine.visible = false;
  F.hitsTakenBurst += dmg;
  F.hitRecoilT = 0.28;
  G.triggerCombatImpact(
    F.pos.x, F.pos.y + 1.2, F.pos.z,
    fromParry ? 0x62f0ff : 0xff62a8,
    fromParry ? 14 : 10, fromParry ? 8.4 : 6.8,
    fromParry ? 0.062 : 0.044, fromParry ? 0.28 : 0.18,
    fromParry ? 0.30 : 0.20, fromParry ? -3.0 : -1.8,
    fromParry ? 1.42 : 1.18
  );
  G.spawnPopup(G._tmpV1.set(F.pos.x, F.pos.y + 2.2, F.pos.z), fromParry ? ('PARRY -'+dmg+'!') : ('FOXX -'+dmg), fromParry ? 'cy' : 'rd');
  G.addStyle(fromParry ? 3 : 2);
  if(F.hp <= 0){
    F.defeated = true; F.engaged = false; F.g.visible = false; F.laserLine.visible = false;
    G.P.bossKOs++;
    G.P.gold += 75; G.saveProgress();
    G.spawnLootCoins(F.pos.x, F.pos.y, F.pos.z, 12);
    snapBurst.position.set(F.pos.x, F.pos.y+1.1, F.pos.z);
    snapBurst.material.color.setHex(0xff58a8);
    G.P.nav.burstT = 0.28;
    G.triggerDust(F.pos.x, F.pos.y, F.pos.z, 2.0);
    SFX.foxRetreat();
    G.showToast('INSPECTOR FOXX OUTMANEUVERED! +75 GOLD', 'em', 2.8);

  } else {
    if(F.phase === 1 && F.hp <= 10){
      F.phase = 2;
      F.leapCd = 0.2;
      blimp.mineCd = 1.6;
      SFX.blimpAlarm();
      G.P.camShake = Math.max(G.P.camShake, 0.28);
      G.showToast('PHASE 2 · INTERPOL BLIMP AIR SUPPORT!', 'rd', 2.6);
    }
    F.stunT = fromParry ? 1.65 : 0.42;
    F.state = 'stun';
    if(F.hitsTakenBurst >= 3 && !fromParry){
      // Agile rival counter-reposition after taking a combo!
      F.hitsTakenBurst = 0;
      F.leapCd = 0.25;
    }
  }
}

function updateInspector(dt, t){
  const F=inspector;
  // Always update live Shock-Blaster Bolts (even if Foxx just retreated!)
  const fxS = Math.sin(G.P.face), fzS = Math.cos(G.P.face);
  const swingParryActive = (G.P.atk > 0 && !G.caneOnBack && (G.P.atkSpin || ((1 - G.P.atk/G.P.atkDur) >= 0.08 && (1 - G.P.atk/G.P.atkDur) <= 0.76)));
  for(let i=foxBolts.length-1;i>=0;i--){
    const b=foxBolts[i];
    b.age += dt;
    b.m.position.x += b.vx*dt; b.m.position.y += b.vy*dt; b.m.position.z += b.vz*dt;
    b.m.rotation.z += dt*12;
    if(b.age > 3.2){b.m.material.dispose(); scene.remove(b.m); foxBolts.splice(i,1); continue;}

    if(b.reflected){
      // Homing reflected bolt back toward Inspector Foxx!
      if(!F.defeated){
        const tx=F.pos.x, ty=F.pos.y+1.15, tz=F.pos.z;
        const dx=tx-b.m.position.x, dy=ty-b.m.position.y, dz=tz-b.m.position.z;
        const d=Math.hypot(dx,dy,dz)||1;
        b.vx=(dx/d)*38; b.vy=(dy/d)*38; b.vz=(dz/d)*38;
        if(d < 1.15){
          b.m.material.dispose(); scene.remove(b.m); foxBolts.splice(i,1);
          damageInspector(G.P.upg.shock ? 4 : 3, true);
          SFX.hit();
          continue;
        }
      }
    } else {
      const dx=b.m.position.x - G.P.pos.x, dy=b.m.position.y - (G.P.pos.y+1.0), dz=b.m.position.z - G.P.pos.z;
      const d = Math.hypot(dx, dy, dz);
      // CANE PARRY CHECK! Swing at an incoming Shock Bolt to bat it right back at Inspector Foxx!
      if(swingParryActive && d < 3.15){
        b.reflected = true; b.age = 0;
        b.m.material.color.setHex(0xffdf48);
        b.m.scale.setScalar(1.45);
        SFX.parry();
        if(G.P.upg.shock) SFX.shockWave();
        hitSpark.position.copy(b.m.position);
        slamRing.position.set(G.P.pos.x, G.P.pos.y+0.95, G.P.pos.z); slamRing.scale.setScalar(0.45);
        slamRing.material.color.setHex(G.P.upg.shock ? 0x62f4ff : 0xffe466); G.P.slamFx = 0.22;
        G.P.hitSparkT = 0.20; G.P.hitStop = 0.048; G.P.camShake = Math.max(G.P.camShake, 0.18);
        G.showToast('CANE PARRY!', 'cy', 1.25);
        G.spawnPopup(G._tmpV1.set(b.m.position.x, b.m.position.y+0.6, b.m.position.z), 'PARRY!', 'cy');
        continue;
      }
      // Player hit check (Dodge/Shadow Roll i-frames or Smoke Stealth safely slip right through!)
      if(d < 0.88 && G.P.invulnT<=0 && G.P.hurtCd<=0 && !G.P.bino){
        b.m.material.dispose(); scene.remove(b.m); foxBolts.splice(i,1);
        const hL = Math.hypot(b.vx, b.vz) || 1;
        G.hurtPlayer(1, (b.vx/hL)*9.2, 6.2, (b.vz/hL)*9.2, 'SHOCKED BY INSPECTOR FOXX!');
        continue;
      }
    }
  }

  if(F.defeated) return;
  const distP = Math.hypot(G.P.pos.x - F.pos.x, G.P.pos.z - F.pos.z);
  const dyP   = Math.abs(G.P.pos.y - F.pos.y);
  const heistChase = G.P.heist.active && G.P.heist.stage === 3;
  if(heistChase || (distP < 36 && dyP < 18)) F.engaged = true;
  else if(distP > 64) F.engaged = false;

  if(F.shotCd > 0) F.shotCd -= dt;
  if(F.leapCd > 0) F.leapCd -= dt;
  F.auraRing.rotation.z = t*2.4;
  F.auraRing.visible = F.engaged;

  if(F.state === 'leap'){
    F.leapT -= dt;
    const u = 1 - Math.max(0, F.leapT)/F.leapDur;
    F.pos.lerpVectors(F.leapFrom, F.leapTo, u);
    const arcH = Math.max(4.5, Math.abs(F.leapTo.y - F.leapFrom.y)*0.45 + 5.2);
    F.pos.y += Math.sin(u * Math.PI) * arcH;
    F.body.rotation.set(0.35 + u*Math.PI*2, 0, 0);
    F.legL.hip.rotation.x = -1.2; F.legL.knee.rotation.x = 1.9;
    F.legR.hip.rotation.x = -0.9; F.legR.knee.rotation.x = 1.6;
    F.armL.sh.rotation.set(-1.8, 0, 0.5); F.armR.sh.rotation.set(-1.6, 0, -0.5);
    F.ponytail.rotation.x = 0.75;
    if(F.leapT <= 0){
      F.pos.copy(F.leapTo); F.state = 'patrol'; F.shotCd = Math.max(F.shotCd, 0.85); F.leapCd = 4.6;
      F.body.rotation.set(0,0,0);
      G.triggerDust(F.pos.x, F.pos.y, F.pos.z, 1.2);
    }
  } else if(F.stunT > 0){
    F.stunT -= dt;
    if(F.hitRecoilT > 0) F.hitRecoilT = Math.max(0, F.hitRecoilT - dt);
    const fRec = F.hitRecoilT > 0 ? Math.sin((F.hitRecoilT/0.28)*Math.PI) : 0;
    F.g.scale.set(1 + fRec*0.14, 1 - fRec*0.12, 1 + fRec*0.14);
    F.body.rotation.set(-0.26 * Math.min(1, F.stunT*2) - fRec*0.22, Math.sin(t*22)*0.12, 0);
    F.armL.sh.rotation.set(-0.6 - fRec*0.35, 0, 0.55); F.armR.sh.rotation.set(-0.5 - fRec*0.35, 0, -0.55);
    if(F.stunT <= 0){F.state = 'patrol'; F.body.rotation.set(0,0,0); F.g.scale.set(1,1,1);}
  } else if(F.state === 'aim'){
    F.stateT -= dt;
    const dx=G.P.pos.x - F.pos.x, dz=G.P.pos.z - F.pos.z;
    F.face += G.wrap(Math.atan2(dx, dz) - F.face)*(1 - Math.exp(-10*dt));
    // Track Sly during first 70% of telegraph, then lock final aim so dodging & jumping feels fair & crisp!
    if(F.stateT > 0.18) F.aimPt.set(G.P.pos.x, G.P.pos.y + 1.0, G.P.pos.z);
    F.body.position.y = 0.90; F.body.rotation.set(0.14, -0.32, 0);
    F.armR.sh.rotation.set(-1.52, 0, -0.08); F.armR.el.rotation.x = -0.06;
    F.armL.sh.rotation.set(-1.32, 0,  0.34); F.armL.el.rotation.x = -0.35;
    F.legL.hip.rotation.x = -0.38; F.legL.knee.rotation.x = 0.56;
    F.legR.hip.rotation.x =  0.22; F.legR.knee.rotation.x = 0.34;
    F.g.position.copy(F.pos); F.g.rotation.set(0, F.face, 0);
    F.g.updateMatrixWorld(true);
    F.muzzlePt.getWorldPosition(F.muzzleW);
    F.laserLine.visible = true;
    const lp = F.laserGeo.attributes.position.array;
    lp[0]=F.muzzleW.x; lp[1]=F.muzzleW.y; lp[2]=F.muzzleW.z;
    lp[3]=F.aimPt.x;   lp[4]=F.aimPt.y;   lp[5]=F.aimPt.z;
    F.laserGeo.attributes.position.needsUpdate = true;
    F.laserLine.material.color.setHex(F.stateT < 0.22 ? 0xff1020 : 0xff2838);
    if(F.stateT <= 0){
      // Fire glowing Shock-Blaster Bolt!
      F.laserLine.visible = false;
      F.state = 'patrol';
      F.shotCd = heistChase ? 2.1 : 2.6;
      const dxB=F.aimPt.x - F.muzzleW.x, dyB=F.aimPt.y - F.muzzleW.y, dzB=F.aimPt.z - F.muzzleW.z;
      const dB=Math.hypot(dxB, dyB, dzB) || 1;
      const bMat = new T.MeshBasicMaterial({color:0x48f2ff});
      const bm = new T.Mesh(boltGeo, bMat);
      bm.position.copy(F.muzzleW);
      scene.add(bm);
      foxBolts.push({m:bm, vx:(dxB/dB)*23.5, vy:(dyB/dB)*23.5, vz:(dzB/dB)*23.5, age:0, reflected:false});
      F.flashT = 0.14; SFX.foxShot();
    }
  } else {
    // Active Rooftop Patrol & Tactical Repositioning
    F.laserLine.visible = false;
    const pr = FOX_PERCHES[F.perchIdx];
    const orbitX = pr.x + Math.cos(t*0.75)*2.0, orbitZ = pr.z + Math.sin(t*0.75)*2.0;
    const dxW = orbitX - F.pos.x, dzW = orbitZ - F.pos.z, dW = Math.hypot(dxW, dzW);
    if(F.engaged){
      // Face Sly dynamically when dueling!
      F.face += G.wrap(Math.atan2(G.P.pos.x - F.pos.x, G.P.pos.z - F.pos.z) - F.face)*(1 - Math.exp(-8*dt));
      // Strafe briskly on current roof
      if(dW > 0.4){
        F.pos.x += (dxW/dW)*3.6*dt; F.pos.z += (dzW/dW)*3.6*dt;
        F.walkPh += dt*9.5;
      }
      // Leap to a closer rooftop if Sly moves far away or during Heist Escape!
      if(F.leapCd <= 0 && (distP > 22 || dyP > 6.5 || (distP < 3.2 && F.hitsTakenBurst >= 2))){
        let bestIdx = F.perchIdx, bestD = 1e9;
        for(let pi=0;pi<FOX_PERCHES.length;pi++){
          if(pi === F.perchIdx) continue;
          const pc = FOX_PERCHES[pi];
          const dp = Math.hypot(pc.x - G.P.pos.x, pc.z - G.P.pos.z) + Math.abs(pc.y - G.P.pos.y)*1.2;
          // Prefer a vantage perch ~8..22m from Sly so duels feel cinematic & playable!
          const score = Math.abs(dp - 13) + dp*0.35;
          if(score < bestD){bestD = score; bestIdx = pi;}
        }
        if(bestIdx !== F.perchIdx){startFoxLeap(bestIdx); return;}
      }
      // Telegraph & fire Shock-Blaster when in clear range and Sly isn't cloaked in smoke!
      if(F.shotCd <= 0 && distP > 4.2 && distP < 36 && !G.P.stealthed && !G.P.bino){
        F.state = 'aim';
        F.stateT = 0.64;
        F.aimPt.set(G.P.pos.x, G.P.pos.y + 1.0, G.P.pos.z);
        SFX.foxCharge();
      }
    } else {
      // Casual high-skyline patrol across northern landmarks (Goal Roof, Tour d'Or, Sky-Bridges)
      if(dW > 0.4){
        F.face += G.wrap(Math.atan2(dxW, dzW) - F.face)*(1 - Math.exp(-6*dt));
        F.pos.x += (dxW/dW)*2.4*dt; F.pos.z += (dzW/dW)*2.4*dt;
        F.walkPh += dt*6.5;
      }
      if(F.leapCd <= 0){
        const nextIdx = (F.perchIdx + 1) % 4; // patrols rooftops 0..3 until engaged!
        startFoxLeap(nextIdx);
        return;
      }
    }
    const sw = Math.sin(F.walkPh)*0.55;
    F.body.position.y = 0.94 + Math.abs(Math.sin(F.walkPh))*0.04;
    F.body.rotation.set(0.18, 0, 0);
    F.legL.hip.rotation.x = -sw - 0.16; F.legL.knee.rotation.x = Math.max(0, Math.cos(F.walkPh))*0.75 + 0.20;
    F.legR.hip.rotation.x =  sw - 0.16; F.legR.knee.rotation.x = Math.max(0,-Math.cos(F.walkPh))*0.75 + 0.20;
    F.armL.sh.rotation.set( sw*0.7, 0, 0.24); F.armL.el.rotation.x = -0.45;
    F.armR.sh.rotation.set(-0.92 - sw*0.2, 0, -0.18); F.armR.el.rotation.x = -0.35;
    F.ponytail.rotation.x = 0.25 + Math.sin(t*4.5)*0.12;
  }
  if(F.flashT > 0){
    F.flashT = Math.max(0, F.flashT - dt);
    const fu = F.flashT / 0.14;
    F.flashSp.material.opacity = fu * 0.95; F.flashSp.scale.setScalar(0.45 + (1-fu)*1.25);
  } else if(F.state === 'aim'){
    const cu = 1 - Math.max(0, F.stateT)/0.64;
    F.flashSp.material.opacity = 0.25 + cu*0.55; F.flashSp.scale.setScalar(0.24 + cu*0.42);
    if(F.muzzleTip) F.muzzleTip.scale.setScalar(1.0 + cu*0.65);
  } else {
    F.flashSp.material.opacity = 0;
    if(F.muzzleTip) F.muzzleTip.scale.setScalar(1.0);
  }
  // Carmelita 10-second delayed health regeneration (1 HP every 1.25s if untouched for 10s!)
  const isCarmRegen = (!F.defeated && F.hp < F.maxHp && F.stunT <= 0 && F.regenIdleT >= 10.0);
  F.auraRing.material.color.setHex(isCarmRegen ? 0x42ffaa : 0xff4488);
  if(isCarmRegen) F.auraRing.visible = true;
  if(!F.defeated && F.hp < F.maxHp && F.stunT <= 0){
    F.regenIdleT += dt;
    if(F.regenIdleT >= 10.0){
      F.regenTickT += dt;
      if(F.regenTickT >= 1.25){
        F.regenTickT = 0;
        F.hp = Math.min(F.maxHp, F.hp + 1);
        SFX.healCharm();
        if(F.engaged) G.spawnPopup(G._tmpV1.set(F.pos.x, F.pos.y + 2.35, F.pos.z), 'CARMELITA +1 HP', 'em');
      }
    }
  } else if(F.hp >= F.maxHp){
    F.regenIdleT = 0; F.regenTickT = 0;
  }
  if(F.ponytailTip) F.ponytailTip.rotation.x = 0.16 + Math.sin(t*5.4 - 0.8)*0.18;
  F.tail.rotation.y = Math.sin(t*3.6)*0.28;
  F.tail.rotation.x = Math.cos(t*2.4)*0.08;
  F.g.position.copy(F.pos);
  F.g.rotation.set(0, F.face, 0);
}

// ---------- NEW ENEMY ARCHETYPE: 5 ROOFTOP CROW SNIPERS (Laser Sights, Lock-On Telegraph & Parryable Bolts!) ----------
const snipers=[], sniperBolts=[];
const sniperBoltGeo=new T.CylinderGeometry(0.065, 0.065, 0.95, 8); sniperBoltGeo.rotateX(Math.PI/2);

const crowAssets=(()=>{
  const cFeather = FM(0x1e2036, .74, .06);
  const cCoat    = FM(0x2a2448, .72, .05);
  const cBeret   = FM(0xb82238, .68, .04);
  const cBeak    = FM(0xe8b228, .42, .22);
  const cIron    = FM(0x22283a, .40, .62);
  const cLens    = new T.MeshBasicMaterial({color:0xff2434});
  const bodyG = toFaceted(buildLoft([
    {y:0.00,rx:0.12,rz:0.11},{y:0.22,rx:0.17,rz:0.14},{y:0.46,rx:0.15,rz:0.13},{y:0.56,rx:0.09,rz:0.09}
  ],10,true,true));
  const headG = toFaceted(new T.SphereGeometry(0.145, 10, 8));
  const beakG = toFaceted(new T.ConeGeometry(0.055, 0.24, 6)); beakG.rotateX(Math.PI/2); beakG.translate(0, -0.02, 0.21);
  const wingG = toFaceted(buildLoft([
    {y:-0.42,rx:0.04,rz:0.16},{y:-0.12,rx:0.06,rz:0.22},{y:0.08,rx:0.05,rz:0.14}
  ],6,true,true));
  const rifleG = new T.CylinderGeometry(0.028, 0.036, 1.38, 8); rifleG.rotateX(Math.PI/2); rifleG.translate(0, 0, 0.56);
  const scopeG = new T.CylinderGeometry(0.032, 0.032, 0.34, 8); scopeG.rotateX(Math.PI/2); scopeG.translate(0, 0.065, 0.36);
  return {cFeather,cCoat,cBeret,cBeak,cIron,cLens,bodyG,headG,beakG,wingG,rifleG,scopeG};
})();

function addCrowSniper(x, y, z, baseYaw, sweepAmp, name){
  const C=crowAssets;
  const g=new T.Group();
  const pos=new T.Vector3(x, y, z);
  g.position.copy(pos);
  world.add(g);

  // Perch legs & hunched sniper torso
  for(const s of [-1,1]){
    const leg=addPart(g, new T.CylinderGeometry(0.034,0.026,0.58,6), C.cBeak, 0.004, s*0.09, 0.30, 0);
    addPart(g, new T.BoxGeometry(0.09,0.04,0.22), C.cBeak, 0.003, s*0.09, 0.02, 0.05);
  }
  const cBody=G3(g, 0, 0.56, 0);
  addPart(cBody, C.bodyG, C.cCoat, 0.007);
  const wingL=addPart(cBody, C.wingG, C.cFeather, 0.006,  0.16, 0.36, -0.04); wingL.rotation.z = -0.22;
  const wingR=addPart(cBody, C.wingG, C.cFeather, 0.006, -0.16, 0.36, -0.04); wingR.rotation.z =  0.22;
  // Sculpted Feathered Crow Tail Fan!
  const tailFan=G3(cBody, 0, 0.08, -0.12);
  for(let ti=-1;ti<=1;ti++){
    const fth=addPart(tailFan, toFaceted(new T.BoxGeometry(0.085, 0.024, 0.34)), C.cFeather, 0.004, ti*0.055, -0.02, -0.14);
    fth.rotation.set(-0.28, ti*0.26, 0);
  }

  const cHead=G3(cBody, 0, 0.66, 0.02);
  addPart(cHead, C.headG, C.cFeather, 0.007);
  addPart(cHead, C.beakG, C.cBeak, 0.005);
  // Crimson sniper beret + glowing cyan optical scope eye!
  const beret=addPart(cHead, toFaceted(new T.CylinderGeometry(0.15,0.13,0.08,10)), C.cBeret, 0.005, 0, 0.13, -0.01);
  beret.rotation.z = 0.14;
  const eyeL=new T.Mesh(new T.SphereGeometry(0.036,8,6), C.cLens); eyeL.position.set( 0.072, 0.03, 0.115); cHead.add(eyeL);
  const eyeR=new T.Mesh(new T.SphereGeometry(0.032,8,6), new T.MeshBasicMaterial({color:0xff4458})); eyeR.position.set(-0.072, 0.03, 0.115); cHead.add(eyeR);

  // Sniper Rifle Pivot
  const gunG=G3(cBody, -0.14, 0.44, 0.10);
  addPart(gunG, C.rifleG, C.cIron, 0.0055);
  addPart(gunG, C.scopeG, C.cBeak, 0.004);
  const lensM=new T.MeshBasicMaterial({color:0xff2434});
  const lens=new T.Mesh(new T.SphereGeometry(0.045,8,6), lensM); lens.position.set(0, 0.02, 1.24); gunG.add(lens);
  const muzzlePt=G3(gunG, 0, 0.02, 1.28);
  const sFlash=new T.Sprite(new T.SpriteMaterial({map:sparkleTex,color:0xff7a58,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));
  sFlash.scale.setScalar(0.1); muzzlePt.add(sFlash);

  // Sweeping / Lock-On Red Laser Sight Line
  const laserGeo=new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0,0,1)]);
  const laserMat=new T.LineBasicMaterial({color:0xff2030,transparent:true,opacity:0.65,blending:T.AdditiveBlending,depthWrite:false});
  const laserLine=new T.Line(laserGeo, laserMat);
  laserLine.frustumCulled=false; scene.add(laserLine);

  // Overhead HP pips (3 HP)
  const hpGroup=G3(g, 0, 1.85, 0); hpGroup.visible=false;
  const hpPips=[];
  for(let i=0;i<3;i++){
    const pip=new T.Mesh(guardAssets.hpPipGeo, new T.MeshBasicMaterial({color:0xff4868}));
    pip.position.x = (i-1)*0.14; hpGroup.add(pip); hpPips.push(pip);
  }

  snipers.push({
    name, g, body:cBody, head:cHead, wingL, wingR, tailFan, gunG, muzzlePt, flashSp:sFlash, flashT:0, lensM, laserLine, laserGeo, laserMat, hpGroup, hpPips,
    pos, baseYaw, sweepAmp, face:baseYaw, ph:snipers.length*1.35,
    hp:3, maxHp:3, dead:false, koT:0, stunT:0, state:'sweep', lockT:0, shotCd:1.2,
    aimPt:new T.Vector3(), muzzleW:new T.Vector3(), vx:0, vy:0, vz:0, spinA:0
  });
}

// Spawn 5 Crow Snipers perched cleanly on tall Parisian vantage towers (all climbable via pipes!)
[
  [-19.6,  9.6,   -1.6,  0.55, 0.85, 'Start Courtyard Crow'],
  [-40.3, 20.8,  -74.6,  0.95, 0.90, 'Clocktower Crow'],
  [ 43.8, 24.2,  -99.6, -1.55, 0.90, 'East Loft Crow'],
  [-68.0, 25.0,  -54.0,  1.25, 0.85, 'Montmartre Crow'],
  [ -6.8, 30.8, -149.2,  0.20, 0.95, 'Citadel Lookout Crow']
].forEach(cfg=>addCrowSniper(...cfg));

function koCrowSniper(sn, fx_, fz_, fromParry=false, fromTakedown=false){
  if(sn.dead) return;
  sn.hp = 0; sn.dead = true; sn.koT = 0.50;
  sn.laserLine.visible = false; sn.hpGroup.visible = false;
  sn.vx = fx_*6.5; sn.vy = 8.2; sn.vz = fz_*6.5;
  G.P.gold += 20; G.saveProgress();
  G.spawnLootCoins(sn.pos.x, sn.pos.y+0.3, sn.pos.z, 6);
  G.triggerDust(sn.pos.x, sn.pos.y, sn.pos.z, 1.3);
  G.addStyle(fromTakedown ? 3 : 2);
  G.showToast(fromParry ? 'SNIPER PARRY K.O.! +20G' : (fromTakedown ? 'SILENT SNIPER TAKEDOWN! +20G' : 'CROW SNIPER K.O.! +20G'), 'em', 1.8);
  G.spawnPopup(G._tmpV1.set(sn.pos.x, sn.pos.y + 1.9, sn.pos.z), fromParry?'PARRY K.O. +20G':'SNIPER K.O. +20G', 'em');
  SFX.guardKO();
}

function updateSnipers(dt, t, activeVault){
  const swingParry = (G.P.atk > 0 && !G.caneOnBack && (G.P.atkSpin || ((1 - G.P.atk/G.P.atkDur) >= 0.08 && (1 - G.P.atk/G.P.atkDur) <= 0.78)));
  for(let i=sniperBolts.length-1;i>=0;i--){
    const b=sniperBolts[i];
    b.age += dt;
    b.m.position.x += b.vx*dt; b.m.position.y += b.vy*dt; b.m.position.z += b.vz*dt;
    if(b.age > 2.6){b.m.material.dispose(); scene.remove(b.m); sniperBolts.splice(i,1); continue;}
    if(b.reflected){
      const sn=b.owner;
      if(sn && !sn.dead){
        const dx=sn.pos.x-b.m.position.x, dy=(sn.pos.y+1.0)-b.m.position.y, dz=sn.pos.z-b.m.position.z;
        const d=Math.hypot(dx,dy,dz)||1;
        b.vx=(dx/d)*46; b.vy=(dy/d)*46; b.vz=(dz/d)*46;
        b.m.lookAt(sn.pos.x, sn.pos.y+1.0, sn.pos.z);
        if(d < 1.25){
          b.m.material.dispose(); scene.remove(b.m); sniperBolts.splice(i,1);
          koCrowSniper(sn, dx/d, dz/d, true, false);
          continue;
        }
      }
    } else {
      const dx=b.m.position.x - G.P.pos.x, dy=b.m.position.y - (G.P.pos.y+0.95), dz=b.m.position.z - G.P.pos.z;
      const d=Math.hypot(dx,dy,dz);
      if(swingParry && d < 3.2){
        b.reflected = true; b.age = 0;
        b.m.material.color.setHex(0xffdf48); b.m.scale.setScalar(1.4);
        SFX.parry();
        hitSpark.position.copy(b.m.position);
        G.P.hitSparkT = 0.20; G.P.hitStop = 0.048; G.P.camShake = Math.max(G.P.camShake, 0.18);
        G.showToast('SNIPER BOLT PARRIED!', 'cy', 1.3);
        G.spawnPopup(G._tmpV1.set(b.m.position.x, b.m.position.y+0.6, b.m.position.z), 'PARRY!', 'cy');
        continue;
      }
      if(d < 0.82 && G.P.invulnT<=0 && G.P.hurtCd<=0 && !G.P.bino){
        b.m.material.dispose(); scene.remove(b.m); sniperBolts.splice(i,1);
        const hL=Math.hypot(b.vx,b.vz)||1;
        G.hurtPlayer(1, (b.vx/hL)*9.5, 6.2, (b.vz/hL)*9.5, 'SNIPED! PARRY OR USE SMOKE COVER!');
        continue;
      }
    }
  }

  for(const sn of snipers){
    if(sn.dead){
      if(sn.koT > 0){
        sn.koT -= dt; sn.vy -= 22*dt;
        sn.g.position.x += sn.vx*dt; sn.g.position.y += sn.vy*dt; sn.g.position.z += sn.vz*dt;
        sn.spinA += dt*13;
        sn.g.rotation.set(sn.spinA*0.5, sn.face+sn.spinA, sn.spinA*0.35);
        sn.g.scale.setScalar(Math.max(0.05, sn.koT/0.50));
        if(sn.koT <= 0) sn.g.visible = false;
      }
      continue;
    }
    if(sn.shotCd > 0) sn.shotCd -= dt;
    if(sn.stunT > 0){
      sn.stunT -= dt; sn.state = 'sweep'; sn.laserLine.visible = false;
      if(sn.hitRecoilT > 0) sn.hitRecoilT = Math.max(0, sn.hitRecoilT - dt);
      const sRec = sn.hitRecoilT > 0 ? Math.sin((sn.hitRecoilT/0.28)*Math.PI) : 0;
      sn.g.scale.set(1 + sRec*0.16, 1 - sRec*0.14, 1 + sRec*0.16);
      sn.body.rotation.x = -0.32*Math.min(1, sn.stunT*2) - sRec*0.24;
      sn.body.rotation.z = Math.sin(t*24)*0.12;
      if(sn.stunT <= 0) sn.g.scale.set(1,1,1);
      continue;
    }
    sn.body.rotation.x = 0.08;
    const dxP=G.P.pos.x - sn.pos.x, dyP=(G.P.pos.y+1.0) - (sn.pos.y+1.1), dzP=G.P.pos.z - sn.pos.z;
    const distP=Math.hypot(dxP, dyP, dzP);
    const hDistP=Math.hypot(dxP, dzP);
    const canSee = !G.P.stealthed && !G.P.bino && !activeVault && distP > 3.2 && distP < 42 && !G.solidBlocksBetween(sn.pos.x, sn.pos.y+1.2, sn.pos.z, G.P.pos.x, G.P.pos.y+1.0, G.P.pos.z);

    if(sn.state === 'lock'){
      sn.lockT -= dt;
      if(!canSee && sn.lockT > 0.25){sn.state = 'sweep'; sn.shotCd = 0.9; continue;}
      const wantF = Math.atan2(dxP, dzP);
      sn.face += G.wrap(wantF - sn.face)*(1 - Math.exp(-9*dt));
      if(sn.lockT > 0.22) sn.aimPt.set(G.P.pos.x, G.P.pos.y+0.98, G.P.pos.z);
      const pitchTo = Math.atan2(sn.aimPt.y - (sn.pos.y+1.05), Math.max(0.5, Math.hypot(sn.aimPt.x-sn.pos.x, sn.aimPt.z-sn.pos.z)));
      sn.gunG.rotation.x = -Math.max(-0.75, Math.min(0.45, pitchTo));
      sn.g.rotation.set(0, sn.face, 0);
      sn.g.updateMatrixWorld(true);
      sn.muzzlePt.getWorldPosition(sn.muzzleW);
      sn.laserLine.visible = true;
      const lp = sn.laserGeo.attributes.position.array;
      lp[0]=sn.muzzleW.x; lp[1]=sn.muzzleW.y; lp[2]=sn.muzzleW.z;
      lp[3]=sn.aimPt.x;   lp[4]=sn.aimPt.y;   lp[5]=sn.aimPt.z;
      sn.laserGeo.attributes.position.needsUpdate = true;
      const urgent = sn.lockT < 0.32;
      sn.laserMat.color.setHex(urgent ? 0xff1020 : 0xff2838);
      sn.laserMat.opacity = urgent ? (0.68 + 0.32*Math.sin(t*42)) : 0.85;
      sn.lensM.color.setHex(urgent ? 0xff1424 : 0xff3040);
      if(sn.lockT <= 0){
        sn.state = 'sweep'; sn.shotCd = 3.1;
        const bx=sn.aimPt.x-sn.muzzleW.x, by=sn.aimPt.y-sn.muzzleW.y, bz=sn.aimPt.z-sn.muzzleW.z;
        const bl=Math.hypot(bx,by,bz)||1;
        const bm=new T.Mesh(sniperBoltGeo, new T.MeshBasicMaterial({color:0xff445c}));
        bm.position.copy(sn.muzzleW); bm.lookAt(sn.aimPt);
        scene.add(bm);
        sniperBolts.push({m:bm, owner:sn, vx:(bx/bl)*32, vy:(by/bl)*32, vz:(bz/bl)*32, age:0, reflected:false});
        sn.flashT = 0.14; SFX.sniperShot();
      }
    } else {
      // Slow sweeping red laser sight scanning rooftop lanes
      const sweepYaw = sn.baseYaw + Math.sin(t*0.58 + sn.ph)*sn.sweepAmp;
      sn.face += G.wrap(sweepYaw - sn.face)*(1 - Math.exp(-5*dt));
      sn.gunG.rotation.x = 0.26;
      sn.g.rotation.set(0, sn.face, 0);
      sn.g.updateMatrixWorld(true);
      sn.muzzlePt.getWorldPosition(sn.muzzleW);
      const swDist = 26;
      const sx = sn.muzzleW.x + Math.sin(sn.face)*Math.cos(0.26)*swDist;
      const sy = sn.muzzleW.y - Math.sin(0.26)*swDist;
      const sz = sn.muzzleW.z + Math.cos(sn.face)*Math.cos(0.26)*swDist;
      sn.laserLine.visible = (hDistP < 75);
      if(sn.laserLine.visible){
        const lp = sn.laserGeo.attributes.position.array;
        lp[0]=sn.muzzleW.x; lp[1]=sn.muzzleW.y; lp[2]=sn.muzzleW.z;
        lp[3]=sx;           lp[4]=sy;           lp[5]=sz;
        sn.laserGeo.attributes.position.needsUpdate = true;
        sn.laserMat.color.setHex(0xff2030); sn.laserMat.opacity = 0.45;
        sn.lensM.color.setHex(0xff2838);
      }
      if(canSee && sn.shotCd <= 0){
        const fDot = hDistP > 0.1 ? (dxP*Math.sin(sn.face) + dzP*Math.cos(sn.face))/hDistP : 1;
        if(fDot > 0.72){
          sn.state = 'lock'; sn.lockT = 1.15;
          sn.aimPt.set(G.P.pos.x, G.P.pos.y+0.98, G.P.pos.z);
          SFX.sniperLock();
          G.showToast('CROW SNIPER LOCK-ON! ROLL OR PARRY!', 'rd', 1.3);
        }
      }
    }
    // Idle wing-twitch, tail-fan balance & crisp muzzle flash flare!
    const tw = Math.pow(Math.max(0, Math.sin(t*2.4 + sn.ph)), 12) * 0.24;
    const lockFlare = sn.state==='lock' ? 0.14 : 0;
    sn.wingL.rotation.z = -0.22 - tw - lockFlare;
    sn.wingR.rotation.z =  0.22 + tw + lockFlare;
    sn.tailFan.rotation.x = Math.sin(t*1.9 + sn.ph)*0.08;
    if(sn.flashT > 0){
      sn.flashT = Math.max(0, sn.flashT - dt);
      const su = sn.flashT / 0.14;
      sn.flashSp.material.opacity = su * 0.96; sn.flashSp.scale.setScalar(0.50 + (1-su)*1.35);
    } else sn.flashSp.material.opacity = 0;
    sn.hpGroup.visible = (!sn.dead && sn.hp < sn.maxHp);
    if(sn.hpGroup.visible){
      for(let hi=0;hi<3;hi++) sn.hpPips[hi].material.color.setHex(hi < sn.hp ? 0xff4868 : 0x3b232b);
      sn.hpGroup.lookAt(camera.position);
    }
  }
}


const _qGuardObs=[];
function clampGuardObstacles(g){
  const nearS = G.querySolidsBox ? G.querySolidsBox(g.pos.x - 1.2, g.pos.x + 1.2, g.pos.z - 1.2, g.pos.z + 1.2, _qGuardObs) : solids;
  for(const so of nearS){
    if(so.disabled || so.street) continue;
    if(so.roof && Math.abs(so.top - g.baseY) < 0.25) continue;
    if(so.top <= g.baseY + 0.15 || so.bottom >= g.baseY + 1.8) continue;
    const rad = g.heavy ? 0.56 : 0.42;
    const cx = Math.max(so.x - so.hw, Math.min(so.x + so.hw, g.pos.x));
    const cz = Math.max(so.z - so.hd, Math.min(so.z + so.hd, g.pos.z));
    const vx = g.pos.x - cx, vz = g.pos.z - cz;
    const d2 = vx*vx + vz*vz;
    if(d2 < rad*rad && d2 > 1e-8){
      const d = Math.sqrt(d2), push = (rad - d) + 0.005;
      g.pos.x += (vx/d)*push; g.pos.z += (vz/d)*push;
    }
  }
}

  function updateBlimp(dt, t) {
 // Animate Interpol Police Airship (high scenic patrol normally -> descends for Phase 2 Air Support during Foxx duel!)
 {
   const p2Active = (!inspector.defeated && inspector.engaged && inspector.phase === 2);
   const ba = t * (p2Active ? 0.24 : 0.055);
   const tgtX = p2Active ? (G.P.pos.x + Math.cos(ba)*22) : (-6 + Math.cos(ba)*92);
   const tgtZ = p2Active ? (G.P.pos.z + Math.sin(ba)*22) : (-84 + Math.sin(ba)*86);
   const tgtY = p2Active ? (G.P.pos.y + 24 + Math.sin(t*1.1)*1.4) : (78 + Math.sin(t*0.4)*2.2);
   const bLerp = 1 - Math.exp(-(p2Active ? 2.8 : 1.2)*dt);
   blimp.x += (tgtX - blimp.x)*bLerp;
   blimp.y += (tgtY - blimp.y)*bLerp;
   blimp.z += (tgtZ - blimp.z)*bLerp;
   blimp.g.position.set(blimp.x, blimp.y, blimp.z);
   blimp.g.rotation.y = p2Active ? Math.atan2(G.P.pos.x - blimp.x, G.P.pos.z - blimp.z) : Math.atan2(-Math.sin(ba)*92, Math.cos(ba)*86);
   blimp.beam.rotation.z = Math.sin(t*(p2Active ? 1.4 : 0.65))*(p2Active ? 0.16 : 0.24);
   blimp.beamMat.color.setHex(p2Active ? 0xff4c66 : 0xffe28a);
   blimp.beamMat.opacity = p2Active ? 0.11 : 0.055;
   if(p2Active){
     blimp.poolX = G.P.pos.x + Math.sin(t*1.35)*5.5;
     blimp.poolZ = G.P.pos.z + Math.cos(t*1.15)*5.5;
     const gsB = G.groundAt(blimp.poolX, blimp.poolZ, G.P.pos.y + 4.0);
     blimp.poolY = gsB ? gsB._hitY + 0.08 : G.P.pos.y + 0.08;
     blimp.pool.position.set(blimp.poolX, blimp.poolY, blimp.poolZ);
     blimp.pool.material.opacity = 0.22 + 0.08*Math.sin(t*8);
     blimp.mineCd -= dt;
     if(blimp.mineCd <= 0 && blimpMines.length < 3 && !G.P.bino){
       blimp.mineCd = 3.8;
       const mx = G.P.pos.x + (Math.random()-.5)*6.5, mz = G.P.pos.z + (Math.random()-.5)*6.5;
       const gsM = G.groundAt(mx, mz, G.P.pos.y + 4.0);
       const myT = gsM ? gsM._hitY : G.P.pos.y;
       const mm = new T.Mesh(mineGeo, mineMatHot);
       mm.position.set(mx, myT + 14.5, mz); scene.add(mm);
       const mr = new T.Mesh(mineRingGeo, mineRingMatShared);
       mr.position.set(mx, myT + 0.09, mz); scene.add(mr);
       blimpMines.push({m:mm, ring:mr, x:mx, y:myT+14.5, z:mz, targetY:myT+0.35, vy:-7.5, vx:0, vz:0, fuse:1.45, landed:false, reflected:false});
     }
   } else {
     blimp.pool.material.opacity = 0;
   }
   const mineParry = (G.P.atk > 0 && !G.caneOnBack && (G.P.atkSpin || ((1 - G.P.atk/G.P.atkDur) >= 0.08 && (1 - G.P.atk/G.P.atkDur) <= 0.80)));
   for(let i=blimpMines.length-1;i>=0;i--){
     const bm=blimpMines[i];
     bm.m.rotation.y += dt*6; bm.m.rotation.x += dt*4;
     if(bm.reflected){
       if(inspector.defeated){scene.remove(bm.m); scene.remove(bm.ring); blimpMines.splice(i,1); continue;}
       const dx=inspector.pos.x - bm.x, dy=(inspector.pos.y+1.1) - bm.y, dz=inspector.pos.z - bm.z;
       const d=Math.hypot(dx,dy,dz)||1;
       bm.x += (dx/d)*36*dt; bm.y += (dy/d)*36*dt; bm.z += (dz/d)*36*dt;
       bm.m.position.set(bm.x, bm.y, bm.z);
       if(d < 1.35){
         scene.remove(bm.m); scene.remove(bm.ring); blimpMines.splice(i,1);
         damageInspector(3, true);
         SFX.diveImpact();
         continue;
       }
     } else if(!bm.landed){
       bm.vy -= 14*dt; bm.y += bm.vy*dt;
       bm.m.position.set(bm.x, bm.y, bm.z);
       const prog = Math.max(0.15, Math.min(1, 1 - (bm.y - bm.targetY)/14.5));
       bm.ring.scale.setScalar(prog);
       if(bm.y <= bm.targetY){bm.y = bm.targetY; bm.landed = true; bm.m.position.y = bm.y; SFX.ledge();}
     } else {
       bm.fuse -= dt;
       bm.m.scale.setScalar(1 + 0.22*Math.sin(t*28));
       bm.ring.material.opacity = 0.35 + 0.45*Math.abs(Math.sin(t*24));
       const dP = Math.hypot(G.P.pos.x - bm.x, G.P.pos.z - bm.z);
       if(mineParry && dP < 3.4 && Math.abs(G.P.pos.y - (bm.targetY-0.35)) < 2.2){
         bm.reflected = true; bm.ring.visible = false;
         bm.m.material = mineMatRefl; bm.m.scale.setScalar(1.35);
         SFX.parry();
         G.P.hitStop = 0.045; G.P.camShake = Math.max(G.P.camShake, 0.20);
         G.showToast('MINE PARRY BACK AT FOXX!', 'cy', 1.35);
         G.spawnPopup(G._tmpV1.set(bm.x, bm.y+0.8, bm.z), 'MINE PARRY!', 'cy');
         continue;
       }
       if(bm.fuse <= 0){
         slamRing.position.set(bm.x, bm.targetY-0.25, bm.z); slamRing.scale.setScalar(0.8); slamRing.material.color.setHex(0xff4472); G.P.slamFx = 0.28;
         G.triggerDust(bm.x, bm.targetY-0.35, bm.z, 1.6);
         SFX.slam();
         if(dP < 2.55 && Math.abs(G.P.pos.y - (bm.targetY-0.35)) < 1.8){
           const awX = dP>0.01?(G.P.pos.x-bm.x)/dP:1, awZ = dP>0.01?(G.P.pos.z-bm.z)/dP:0;
           G.hurtPlayer(1, awX*9.0, 6.2, awZ*9.0, 'BLIMP SHOCK-MINE!');
         }
         scene.remove(bm.m); scene.remove(bm.ring); blimpMines.splice(i,1);
       }
     }
   }
 }
  }

  function updateGuards(dt, t) {
    const p = G.P.pos;
    const nav = G.P.nav;
    const cullR = G.isLowGfx() ? 52 : 95, cullR2 = cullR * cullR;
 // --- UPDATE ALL 20 PATROLLING GUARDS (14 Standard 5-HP Crimson + 6 Heavy 9-HP Armored Brutes!) ---
 let anyGuardAlert = false;
 for(const g of guards){
   if(g.dead){
     if(g.koT > 0){
       g.koT -= dt;
       g.vy -= (g.spiked && !g.spikeHitFloor ? 38 : 22)*dt;
       g.pos.x += g.vx*dt; g.pos.y += g.vy*dt; g.pos.z += g.vz*dt;
       if(g.spiked && !g.spikeHitFloor && g.pos.y <= g.baseY){
         g.pos.y = g.baseY; g.spikeHitFloor = true;
         g.vx *= 0.25; g.vz *= 0.25; g.vy = 4.2;
         slamRing.position.set(g.pos.x, g.baseY + 0.08, g.pos.z);
         slamRing.scale.setScalar(0.85); slamRing.material.color.setHex(0xffc848); G.P.slamFx = 0.34;
         G.triggerDust(g.pos.x, g.baseY, g.pos.z, g.heavy ? 2.1 : 1.65);
         G.P.camShake = Math.max(G.P.camShake, 0.22);
         SFX.slam();
       }
       g.spinA += dt*(g.spiked ? 18 : 14);
       g.g.position.copy(g.pos);
       g.g.rotation.set(g.spinA*0.5, g.face + g.spinA, g.spinA*0.35);
       const sFrac = g.spiked ? Math.max(0.05, Math.min(1, g.koT / 0.36)) : Math.max(0.05, g.koT / 0.48);
       g.g.scale.set(g.sx*sFrac, g.sy*(g.spikeHitFloor ? sFrac*0.55 : sFrac), g.sz*sFrac);
       if(g.koT <= 0){
         g.g.visible = false;
         snapBurst.position.set(g.pos.x, g.pos.y+0.8, g.pos.z);
         snapBurst.material.color.setHex(0xffcc55);
         G.P.nav.burstT = 0.24;
       }
     }
     continue;
   }

   const gdxP = g.pos.x - p.x, gdzP = g.pos.z - p.z, gdP2 = gdxP*gdxP + gdzP*gdzP;
   const gVis = G.P.bino || gdP2 < cullR2;
   if(g.g.visible !== gVis) g.g.visible = gVis;
   if(!gVis && g.alertT<=0 && !g.airborne && g.hp>=g.maxHp){ continue; }
   const [minX, maxX, minZ, maxZ] = g.bounds;
   if(g.radioProp && (g.radioT <= 0 || g.stunT > 0 || g.airborne)) g.radioProp.visible = false;
   if(g.armorBrokenT > 0) g.armorBrokenT = Math.max(0, g.armorBrokenT - dt);
   if(g.atkCd > 0) g.atkCd = Math.max(0, g.atkCd - dt);
   if(g.radioCd > 0) g.radioCd = Math.max(0, g.radioCd - dt);
   if(g.radioAlertT > 0){
     g.radioAlertT = Math.max(0, g.radioAlertT - dt);
     if(G.P.stealthed || Math.hypot(G.P.pos.x - g.pos.x, G.P.pos.z - g.pos.z) > 34){g.radioAlertT = 0; g.radioTarget = null;}
   }
   let moving = 0;

   if(g.launchedT > 0) g.launchedT = Math.max(0, g.launchedT - dt);
   if(g.airborne){
     // Floaty Sly 2 Air-Juggle Physics (hangs cleanly ~1.4s after an Up-Hit so Up-Hit -> Swing Slam Spike connects effortlessly!)
     g.vy -= (g.launchedT > 0 ? 15.2 : 18.5) * dt;
     g.pos.x += g.vx * dt; g.pos.y += g.vy * dt; g.pos.z += g.vz * dt;
     g.vx *= Math.exp(-2.2*dt); g.vz *= Math.exp(-2.2*dt);
     if(Math.hypot(g.vx, g.vz) > 3.2){
       for(const g2 of guards){
         if(g2 === g || g2.dead || g2.airborne) continue;
         if(Math.abs(g2.pos.y - g.pos.y) < 1.8 && Math.hypot(g2.pos.x - g.pos.x, g2.pos.z - g.pos.z) < 1.45){
           g2.airborne = true; g2.launchedT = 0.9; g2.stunT = 1.6; g2.hp = Math.max(0, g2.hp - 2);
           g2.vx = g.vx * 0.95; g2.vy = 9.2; g2.vz = g.vz * 0.95;
           if(g2.hp <= 0){g2.dead = true; g2.koT = 0.55; G.P.koCount++;}
           G.P.gold += 10; G.saveProgress(); G.addStyle(3);
           SFX.ballBowl();
           G.showToast('GUARD BOWLING STRIKE! +10G', 'em', 1.5);
           G.spawnPopup(G._tmpV1.set(g2.pos.x, g2.pos.y+2.0, g2.pos.z), 'STRIKE! +10G', 'gd');
         }
       }
     }
     g.spinA += dt * 7.5;
     if(g.teleRing) g.teleRing.visible = false;
     const onHomeRoof = (g.pos.x >= minX-0.9 && g.pos.x <= maxX+0.9 && g.pos.z >= minZ-0.9 && g.pos.z <= maxZ+0.9);
     if(onHomeRoof && g.vy <= 0 && g.pos.y <= g.baseY){
       g.pos.y = g.baseY; g.vy = 0; g.vx *= 0.3; g.vz *= 0.3;
       g.airborne = false; g.launchedT = 0; g.launchedFromStealth = false; g.spinA = 0; g.stunT = Math.max(g.stunT, 0.38);
       G.triggerDust(g.pos.x, g.baseY, g.pos.z, g.heavy ? 1.25 : 0.85);
     } else if(g.pos.y < g.baseY - 12){
       // Knocked completely off the rooftop -> ring-out KO!
       g.dead = true; g.koT = 0; g.g.visible = false; G.P.koCount++;
       G.showToast('RING OUT!', '', 1.45);
       SFX.guardKO();
       continue;
     }
     // Flailing mid-air launch pose!
     g.body.rotation.set(Math.sin(g.spinA)*0.45, 0, Math.cos(g.spinA)*0.32);
     g.armL.sh.rotation.set(-2.4 + Math.sin(t*18)*0.5, 0, 0.7);
     g.armR.sh.rotation.set(-2.4 - Math.sin(t*18)*0.5, 0,-0.7);
     g.legL.hip.rotation.x = -0.7 + Math.sin(t*18)*0.6; g.legL.knee.rotation.x = 1.1;
     g.legR.hip.rotation.x = -0.7 - Math.sin(t*18)*0.6; g.legR.knee.rotation.x = 1.1;
     g.coneMesh.visible = false; g.discMesh.visible = false;
   } else {
     g.coneMesh.visible = (g.atkState === 'none');
     g.discMesh.visible = (g.atkState === 'none');
     g.body.rotation.set(0, 0, 0);

     if(g.hitRecoilT > 0) g.hitRecoilT = Math.max(0, g.hitRecoilT - dt);
     const recoilW = g.hitRecoilT > 0 ? Math.sin((g.hitRecoilT/0.30)*Math.PI) : 0;
     g.g.scale.set(g.sx * (1 + recoilW*0.15), g.sy * (1 - recoilW*0.13), g.sz * (1 + recoilW*0.15));
     if(g.stunT > 0){
       g.stunT -= dt;
       g.atkState = 'none';
       if(g.teleRing) g.teleRing.visible = false;
       g.pos.x = Math.max(minX, Math.min(maxX, g.pos.x + g.vx*dt));
       g.pos.z = Math.max(minZ, Math.min(maxZ, g.pos.z + g.vz*dt));
       clampGuardObstacles(g);
       g.vx *= Math.exp(-9*dt); g.vz *= Math.exp(-9*dt);
       const hDir = g.hitDir || 1;
       g.body.rotation.x = -0.34 * Math.min(1, g.stunT*2.5) - recoilW*0.28;
       g.body.rotation.y = hDir * recoilW * 0.42;
       g.body.rotation.z = Math.sin(t*24)*0.10*Math.min(1, g.stunT*2) - hDir*recoilW*0.16;
       g.head.rotation.x = -0.34*recoilW;
       g.armL.sh.rotation.set(-0.68 - recoilW*0.58, 0, 0.56); g.armR.sh.rotation.set(-0.58 - recoilW*0.58, 0, -0.56);
     } else if(!g.heavy && g.atkState !== 'none'){
       // Readable Standard Weasel Guard Flashlight-Baton Strike (0.34s windup -> 0.18s lunge swing -> 0.36s recover!)
       g.atkT -= dt;
       g.alertT = Math.max(g.alertT, 2.5);
       g.alertIcon.visible = true;
       g.alertIcon.position.y = 2.38 + Math.sin(t*18)*0.07;
       if(g.atkState === 'windup'){
         const u = 1 - Math.max(0, g.atkT)/0.34;
         const dxP = G.P.pos.x - g.pos.x, dzP = G.P.pos.z - g.pos.z;
         if(u < 0.65) g.face += G.wrap(Math.atan2(dxP, dzP) - g.face)*(1 - Math.exp(-10*dt));
         g.coneMat.color.setHex(u > 0.45 ? 0xff4c38 : 0xff9838);
         g.discMat.color.setHex(u > 0.45 ? 0xff4c38 : 0xff9838);
         g.body.position.y = 0.94 + u*0.04;
         g.body.rotation.set(-0.20*u, -0.35*u, 0);
         g.armR.sh.rotation.set(-2.55*u - 0.6*(1-u), 0, -0.28); g.armR.el.rotation.x = -0.55;
         g.armL.sh.rotation.set(-0.35, 0, 0.45); g.armL.el.rotation.x = -0.55;
         if(g.atkT <= 0){
           g.atkState = 'swing'; g.atkT = 0.18; g.swungHit = false;
           SFX.batonSwing();
         }
       } else if(g.atkState === 'swing'){
         const u = 1 - Math.max(0, g.atkT)/0.18;
         g.body.position.y = 0.90;
         g.body.rotation.set(0.32*u, 0.42*u, 0);
         g.armR.sh.rotation.set(-2.55 + u*2.65, 0, -0.14); g.armR.el.rotation.x = -0.15;
         g.armL.sh.rotation.set(0.45*u, 0, 0.38);
         const hitX = g.pos.x + Math.sin(g.face)*0.85, hitZ = g.pos.z + Math.cos(g.face)*0.85;
         const dH = Math.hypot(G.P.pos.x - hitX, G.P.pos.z - hitZ);
         if(!g.swungHit && u > 0.25 && dH < 1.38 && Math.abs(G.P.pos.y - g.pos.y) < 1.6 && G.P.hurtCd<=0 && G.P.invulnT<=0 && G.P.nav.mode==='none'){
           g.swungHit = true;
           const caneClash = (G.P.atk > 0 && !G.caneOnBack && (G.P.atkSpin || ((1 - G.P.atk/G.P.atkDur) >= 0.08 && (1 - G.P.atk/G.P.atkDur) <= 0.72)));
           if(caneClash){
             g.atkState = 'none'; g.atkCd = 1.45; g.stunT = 1.45; g.hitRecoilT = 0.30;
             g.vx = -Math.sin(g.face)*5.2; g.vz = -Math.cos(g.face)*5.2;
             G.triggerCombatImpact((G.P.pos.x+g.pos.x)*0.5, G.P.pos.y+1.1, (G.P.pos.z+g.pos.z)*0.5, 0x62f0ff, 12, 8.0, 0.056, 0.22, 0.26, -2.5, 1.35);
             SFX.parry(); G.addStyle(2);
             G.showToast('CLASH PARRY!', 'cy', 1.2);
             G.spawnPopup(G._tmpV1.set(g.pos.x, g.pos.y+2.0, g.pos.z), 'PARRY!', 'cy');
           } else {
             const awayD = Math.max(0.01, Math.hypot(G.P.pos.x - g.pos.x, G.P.pos.z - g.pos.z));
             const awayX = (G.P.pos.x - g.pos.x)/awayD, awayZ = (G.P.pos.z - g.pos.z)/awayD;
             G.hurtPlayer(1, awayX*8.4, 5.8, awayZ*8.4);
           }
         }
         if(g.atkT <= 0){g.atkState = 'recover'; g.atkT = 0.36; g.atkCd = 1.05;}
       } else {
         const r = Math.max(0, g.atkT)/0.36;
         g.body.position.y = 0.92;
         g.body.rotation.set(0.24*r, 0.28*r, 0);
         g.armR.sh.rotation.set(-0.20, 0, -0.18); g.armR.el.rotation.x = -0.35;
         if(g.atkT <= 0) g.atkState = 'none';
       }
     } else if(g.heavy && g.atkState !== 'none'){
       // Heavy Armored Brute Telegraphed Overhead Halberd Smash (0.55s windup -> ground shockwave -> 0.68s punish window!)
       g.atkT -= dt;
       g.alertT = Math.max(g.alertT, 3.0);
       g.alertIcon.visible = true;
       g.alertIcon.position.y = 2.54 + Math.sin(t*18)*0.08;
       if(g.atkState === 'windup'){
         const u = 1 - Math.max(0, g.atkT)/0.55;
         const dxP = G.P.pos.x - g.pos.x, dzP = G.P.pos.z - g.pos.z;
         if(u < 0.55) g.face += G.wrap(Math.atan2(dxP, dzP) - g.face)*(1 - Math.exp(-8*dt));
         if(g.teleRing){
           g.teleRing.visible = true;
           g.teleFill.scale.setScalar(0.16 + u*0.84);
           g.teleFill.material.opacity = 0.24 + u*0.36 + (u > 0.72 ? Math.sin(t*44)*0.12 : 0);
         }
         g.body.position.y = 0.92 + u*0.06;
         g.body.rotation.x = -0.22*u;
         g.armR.sh.rotation.set(-2.95*u - 0.5*(1-u), 0, -0.25); g.armR.el.rotation.x = -0.22;
         g.armL.sh.rotation.set(-2.15*u, 0, 0.35); g.armL.el.rotation.x = -0.45;
         g.legL.hip.rotation.x = -0.28; g.legL.knee.rotation.x = 0.42;
         g.legR.hip.rotation.x =  0.14; g.legR.knee.rotation.x = 0.26;
         if(g.atkT <= 0){
           // Execute Brute Shockwave Smash!
           g.atkState = 'recover'; g.atkT = 0.68; g.atkCd = 1.75;
           if(g.teleRing) g.teleRing.visible = false;
           const smX = g.pos.x + Math.sin(g.face)*0.70, smZ = g.pos.z + Math.cos(g.face)*0.70;
           slamRing.position.set(smX, g.baseY + 0.07, smZ);
           slamRing.scale.setScalar(0.85); G.P.slamFx = 0.30;
           G.triggerDust(smX, g.baseY, smZ, 1.8);
           SFX.slam();
           const dSm = Math.hypot(G.P.pos.x - smX, G.P.pos.z - smZ);
           if(dSm < 2.45 && (G.P.pos.y - g.pos.y) < 1.25 && (G.P.pos.y - g.pos.y) > -0.9 && G.P.hurtCd<=0 && G.P.invulnT<=0 && G.P.nav.mode==='none'){
             const awX = dSm>0.01 ? (G.P.pos.x - smX)/dSm : Math.sin(g.face);
             const awZ = dSm>0.01 ? (G.P.pos.z - smZ)/dSm : Math.cos(g.face);
             G.hurtPlayer(2, awX*9.4, 6.4, awZ*9.4, 'BULLDOG HALBERD SMASH! (-2 HP)');
           }
         }
       } else {
         // Recovery window: halberd planted forward on rooftop — wide open to counter-combo!
         const r = Math.max(0, g.atkT)/0.68;
         g.body.position.y = 0.86;
         g.body.rotation.x = 0.44 * Math.min(1, r*1.6);
         g.armR.sh.rotation.set(-0.24, 0, -0.15); g.armR.el.rotation.x = -0.30;
         g.armL.sh.rotation.set( 0.40, 0,  0.32); g.armL.el.rotation.x = -0.50;
         if(g.atkT <= 0) g.atkState = 'none';
       }
     } else {
       if(g.teleRing) g.teleRing.visible = false;
       // Vision Cone Detection Check (only spots Sly on roughly the same roof level!)
       const dxP = G.P.pos.x - g.pos.x, dzP = G.P.pos.z - g.pos.z, distP = Math.hypot(dxP, dzP);
       const sameLvl = Math.abs(G.P.pos.y - g.pos.y) < 2.2;
       const movingInBarrel = (G.P.nav.mode==='barrel' && G.P.barrelMoving);
       const canSpot = sameLvl && !G.P.stealthed && !G.P.bino && (G.P.nav.mode==='none' || G.P.nav.mode==='spire' || movingInBarrel);
       const sightScale = (G.P.upg.boots ? 0.72 : 1.0) * (G.P.shadowCover ? 0.78 : 1.0) * (G.P.sneaking ? 0.74 : 1.0);
       const sightDist = (g.heavy ? 8.8 : 7.6) * sightScale;
       if(canSpot && distP < sightDist){
         const fwdX = Math.sin(g.face), fwdZ = Math.cos(g.face);
         const dot = distP > 0.01 ? (dxP*fwdX + dzP*fwdZ)/distP : 1;
         const inCone = (dot > (g.heavy ? 0.80 : 0.84) || (!movingInBarrel && distP < (1.35*sightScale)));
         if(inCone && !G.solidBlocksBetween(g.pos.x, g.pos.y+1.25, g.pos.z, G.P.pos.x, G.P.pos.y+0.95, G.P.pos.z)){
           if(movingInBarrel){
             // Moving barrel caught in flashlight -> pops Sly out of disguise!
             G.detachNav(0.32); G.P.grounded = true;
             G.showToast('CAUGHT MOVING IN BARREL!', 'rd', 1.45);
           }
           if(g.alertT <= 0){
             SFX.alert();
             if(!g.heavy && g.radioCd <= 0){
               g.radioT = 0.72; g.radioCd = 11.0;
               radioRing.position.set(g.pos.x, g.pos.y+1.95, g.pos.z);
               radioRing.scale.setScalar(0.5); G.radioRingT = 0.72;
               SFX.radioChirp();
               G.spawnPopup(G._tmpV1.set(g.pos.x, g.pos.y+2.3, g.pos.z), 'RADIO CALL!', 'rd');
             }
           }
           g.alertT = 4.6;
         }
       }

       if(g.alertT > 0){
         anyGuardAlert = true;
         g.alertT -= dt;
         g.lureT = 0; g.confIcon.visible = false;
         g.coneMat.color.setHex(0xff3b22); g.discMat.color.setHex(0xff3b22);
         g.alertIcon.visible = true;
         g.alertIcon.position.y = (g.heavy ? 2.54 : 2.38) + Math.sin(t*14)*0.06;
         if(g.radioProp) g.radioProp.visible = (g.radioT > 0);
         if(g.radioT > 0){
           // Visible Walkie-Talkie Radio Call animation (interruptible if Sly smacks them first!)
           g.radioT -= dt;
           if(g.radioLed) g.radioLed.visible = (Math.floor(t*16)%2 === 0);
           g.face += G.wrap(Math.atan2(dxP, dzP) - g.face)*(1 - Math.exp(-8*dt));
           g.armL.sh.rotation.set(-2.25, 0, -0.32); g.armL.el.rotation.x = -1.45;
           g.armR.sh.rotation.set(-0.95, 0, -0.18); g.armR.el.rotation.x = -0.35;
           if(g.radioT <= 0 && !G.P.stealthed && distP < 26){
             let called = 0;
             for(const o of guards){
               if(o===g || o.dead || o.airborne) continue;
               const od = Math.hypot(o.pos.x - g.pos.x, o.pos.z - g.pos.z);
               if(od < 32 && Math.abs(o.pos.y - g.pos.y) < 10.5){
                 o.alertT = Math.max(o.alertT, 5.2);
                 o.radioAlertT = 6.5;
                 o._radioV.copy(G.P.pos); o.radioTarget = o._radioV;
                 called++;
               }
             }
             if(called > 0){
               SFX.radioChirp();
               G.showToast('SQUAD RADIO ALERT! '+called+' GUARD'+(called>1?'S':'')+' CONVERGING!', 'rd', 1.8);
             }
           }
         } else if(g.heavy && sameLvl && distP < 2.55 && g.atkCd <= 0 && G.P.nav.mode==='none'){
           g.atkState = 'windup';
           g.atkT = 0.55;
           SFX.bruteWindup();
         } else {
           // Chase Sly while staying strictly clamped on home roof & skirting obstacles!
           const stopDist = g.heavy ? 1.55 : 0.78;
           const chaseSpd = g.heavy ? 4.35 : 5.4;
           const tgtX = (sameLvl || !g.radioTarget) ? G.P.pos.x : g.radioTarget.x;
           const tgtZ = (sameLvl || !g.radioTarget) ? G.P.pos.z : g.radioTarget.z;
           const rDx = tgtX - g.pos.x, rDz = tgtZ - g.pos.z, rDist = Math.hypot(rDx, rDz);
           if(rDist > stopDist && (sameLvl || g.radioAlertT > 0)){
             const wantF = Math.atan2(rDx, rDz);
             g.face += G.wrap(wantF - g.face)*(1 - Math.exp(-(g.heavy?7.5:10)*dt));
             const nx = g.pos.x + Math.sin(g.face)*chaseSpd*dt;
             const nz = g.pos.z + Math.cos(g.face)*chaseSpd*dt;
             const prevX = g.pos.x, prevZ = g.pos.z;
             g.pos.x = Math.max(minX, Math.min(maxX, nx));
             g.pos.z = Math.max(minZ, Math.min(maxZ, nz));
             clampGuardObstacles(g);
             if(Math.hypot(g.pos.x-prevX, g.pos.z-prevZ) > 0.004) moving = 1.0;
           }
           // Fair Readable Standard Weasel Baton Strike Windup!
           if(!g.heavy && sameLvl && distP < 1.95 && g.atkCd <= 0 && G.P.nav.mode==='none'){
             g.atkState = 'windup';
             g.atkT = 0.34;
             SFX.batonWindup();
           }
         }
       } else if(g.lureT > 0 && g.lurePos){
         // Investigating Coin Lure or Smoke Cloud with '?' Icon!
         g.lureT -= dt;
         g.coneMat.color.setHex(0xffe848); g.discMat.color.setHex(0xffe848);
         g.alertIcon.visible = false;
         g.confIcon.visible = true;
         g.confIcon.position.y = (g.heavy ? 2.54 : 2.38) + Math.sin(t*9)*0.05;
         const dxL = g.lurePos.x - g.pos.x, dzL = g.lurePos.z - g.pos.z, dL = Math.hypot(dxL, dzL);
         if(dL > 0.75){
           const wantF = Math.atan2(dxL, dzL);
           g.face += G.wrap(wantF - g.face)*(1 - Math.exp(-8*dt));
           const nx = g.pos.x + (dxL/dL)*2.4*dt, nz = g.pos.z + (dzL/dL)*2.4*dt;
           const prevX=g.pos.x, prevZ=g.pos.z;
           g.pos.x = Math.max(minX, Math.min(maxX, nx));
           g.pos.z = Math.max(minZ, Math.min(maxZ, nz));
           clampGuardObstacles(g);
           if(Math.hypot(g.pos.x-prevX, g.pos.z-prevZ) > 0.004) moving = 0.6;
         } else {
           g.head.rotation.y = Math.sin(t*4.2)*0.55;
         }
         if(g.lureT <= 0){g.lurePos = null; g.confIcon.visible = false;}
       } else {
         g.coneMat.color.setHex(g.baseConeCol); g.discMat.color.setHex(g.baseConeCol);
         g.alertIcon.visible = false;
         g.confIcon.visible = false;
         // Smooth Waypoint Patrol + Flashlight Sweep at Waypoints!
         if(g.waitT > 0){
           g.waitT -= dt;
           g.head.rotation.y = Math.sin((1.1 - g.waitT)*3.4)*0.48;
         } else {
           g.head.rotation.y *= Math.exp(-8*dt);
           const wp = g.wps[g.wpIdx];
           const dxW = wp[0] - g.pos.x, dzW = wp[1] - g.pos.z, dW = Math.hypot(dxW, dzW);
           if(dW < 0.38){
             g.wpIdx = (g.wpIdx + 1) % g.wps.length;
             g.waitT = g.heavy ? 1.35 : 1.15;
           } else {
             const wantF = Math.atan2(dxW, dzW);
             g.face += G.wrap(wantF - g.face)*(1 - Math.exp(-7*dt));
             const patrolSpd = g.heavy ? 1.95 : 2.35;
             g.pos.x += (dxW/dW)*patrolSpd*dt;
             g.pos.z += (dzW/dW)*patrolSpd*dt;
             clampGuardObstacles(g);
             moving = 0.55;
           }
         }
       }
     }

     // Species-Distinct Grounded Guard Animations (Bulldog Heavy Swagger vs Weasel Slinky Prowl + Flashlight Sweep & Ear Perk!)
     if(g.atkState === 'none' && g.radioT <= 0 && g.stunT <= 0){
       const isChasing = moving > 0.8;
       g.walkPh += dt * (isChasing ? (g.heavy ? 8.8 : 11.8) : (moving > 0.1 ? (g.heavy ? 4.8 : 6.4) : 0));
       const mv = moving > 0 ? 1 : 0;
       const sw = Math.sin(g.walkPh) * (isChasing ? (g.heavy ? 0.68 : 0.84) : (g.heavy ? 0.38 : 0.48)) * mv;
       const idleBreathe = Math.sin(t*(g.heavy ? 2.6 : 3.4) + g.spawnPos.x)*0.014*(1-mv);
       g.body.position.y = (g.heavy ? 0.88 : 0.94) + Math.abs(Math.sin(g.walkPh))*(g.heavy ? 0.036 : 0.052)*mv + idleBreathe;
       g.body.rotation.x = (g.heavy ? 0.18 : 0.12) + moving*(g.heavy ? 0.18 : 0.24) - recoilW*0.20;
       g.body.rotation.z = g.heavy ? (Math.sin(g.walkPh)*0.11*mv) : (Math.sin(g.walkPh)*0.04*mv);
       g.body.rotation.y = g.heavy ? (Math.sin(g.walkPh)*0.14*mv) : (Math.sin(g.walkPh)*0.08*mv);
       g.legL.hip.rotation.x = -sw - (g.heavy ? 0.14 : 0.20); g.legL.knee.rotation.x = Math.max(0, Math.cos(g.walkPh))*(g.heavy ? 0.65 : 0.82)*mv + 0.24;
       g.legR.hip.rotation.x =  sw - (g.heavy ? 0.14 : 0.20); g.legR.knee.rotation.x = Math.max(0,-Math.cos(g.walkPh))*(g.heavy ? 0.65 : 0.82)*mv + 0.24;
       g.armL.sh.rotation.set( sw*(g.heavy ? 0.65 : 0.88), 0, g.heavy ? 0.34 : 0.20); g.armL.el.rotation.x = g.heavy ? -0.52 : -0.45;
       const flashSweep = (!g.heavy && g.alertT <= 0) ? Math.sin(t*2.1 + g.spawnPos.z)*0.22 : 0;
       g.armR.sh.rotation.set(-0.82 - sw*0.24, flashSweep, g.heavy ? -0.26 : -0.16); g.armR.el.rotation.x = -0.38;
       g.head.rotation.z = (g.lureT > 0 || g.waitT > 0) ? Math.sin(t*2.8)*0.14 : 0;
       g.head.rotation.x = -recoilW*0.24;
       g.tail.rotation.y = Math.sin(t*(g.heavy ? 4.2 : 3.2) + g.walkPh*0.5)*(g.heavy ? 0.18 : 0.34);
     }
     if(g.ears){
       const earReact = g.stunT > 0 ? 0.42 : (g.alertT > 0 ? -0.22 : (g.lureT > 0 ? -0.14 : Math.sin(t*3.6 + g.spawnPos.x)*0.05));
       for(const er of g.ears) er.m.rotation.z = er.baseZ - er.s * earReact;
     }
   }

   // After 5 seconds without taking a hit, guard regains 1 HP every 1.1s up to maxHp!
   if(g.hp < g.maxHp && !g.airborne && g.stunT <= 0){
     g.regenIdleT += dt;
     if(g.regenIdleT >= 5.0){
       g.regenTickT += dt;
       if(g.regenTickT >= 1.1){
         g.regenTickT = 0;
         g.hp = Math.min(g.maxHp, g.hp + 1);
       }
     }
   }
   g.hpGroup.visible = (!g.dead && (g.hp < g.maxHp || g.armorBrokenT > 0));
   if(g.hpGroup.visible){
     const recovering = g.regenIdleT >= 5.0;
     for(let hi=0;hi<g.hpPips.length;hi++){
       g.hpPips[hi].material.color.setHex(hi < g.hp ? (recovering ? 0x66ff9e : (g.heavy ? 0xff9a34 : 0xff4b4b)) : 0x3b232b);
     }
     if(g.armorPip){
       g.armorPip.material.color.setHex(g.armorBrokenT > 0 ? 0x4a3444 : 0xffd84a);
       g.armorPip.rotation.y = t*3.2;
     }
     g.hpGroup.lookAt(camera.position);
   }
   if(g.hasLoot && g.pouchGlint){
     g.pouchGlint.material.opacity = 0.25 + 0.45*Math.abs(Math.sin(t*3.8 + g.walkPh));
   }
   g.g.position.copy(g.pos);
   g.g.rotation.set(0, g.face, 0);
 }

    return anyGuardAlert;
  }

  function updateBossAndSnipers(dt, t, activeVault) {
 // Update Rival Boss Inspector Foxx, 5 Rooftop Crow Snipers & Squad Radio Wave!
 updateInspector(dt, t);
 updateSnipers(dt, t, activeVault);
 if(G.radioRingT > 0){
   G.radioRingT = Math.max(0, G.radioRingT - dt);
   const ru = 1 - G.radioRingT/0.72;
   radioRing.scale.setScalar(0.6 + ru*9.5);
   radioRing.material.opacity = (1 - ru)*0.75;
 } else radioRing.material.opacity = 0;

  }

  Object.assign(G, {
    blimp, targets, guards,
    foxBolts, blimpMines, inspector,
    resetInspector, startFoxLeap, damageInspector, updateInspector,
    snipers, sniperBolts, koCrowSniper, updateSnipers,
    clampGuardObstacles,
    updateBlimp, updateGuards, updateBossAndSnipers,
  });
}
