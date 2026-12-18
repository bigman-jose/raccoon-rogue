// Sloppy Sly — Lofted Sly Cooper Rig, Cooper Cane, Paraglider, Live Tail & Combat Trails
export function buildSly(G) {
  const {
    T, scene, celGrad4, applyMoonRim, M, outlineMat, addInkOutline, sparkleTex, buildBarrelMesh,
  } = G;

// ---------- Sly Cooper Model: Unified Sly Blue, Trim Collar, Side-Angled Ears, All-Blue Cap & True Cane Grip ----------
// Accurate sRGB->Linear helper so solid colors & CanvasTextures render at the EXACT SAME shade under sRGBEncoding!
const sCol=hex=>new T.Color(hex).convertSRGBToLinear();
const FM=(c,r=.76,m=0)=>applyMoonRim(new T.MeshToonMaterial({color:sCol(c),gradientMap:celGrad4,flatShading:true}), 0.42);

function buildLoft(rings, segs=14, capBottom=true, capTop=true){
  const positions=[], uvs=[], indices=[];
  const nR=rings.length;
  for(let r=0;r<nR;r++){
    const ring=rings[r];
    const v=r/(nR-1);
    for(let s=0;s<=segs;s++){
      const u=s/segs;
      const a=u*Math.PI*2;
      const ca=Math.cos(a), sa=Math.sin(a);
      let rx=ring.rx, rz=ring.rz, y=ring.y;
      if(ring.mod){
        const res=ring.mod(a,rx,rz,y);
        rx=res[0];rz=res[1];y=res[2];
      }
      positions.push((ring.ox||0)+ca*rx, y, (ring.oz||0)+sa*rz);
      uvs.push(u, v);
    }
  }
  const stride=segs+1;
  for(let r=0;r<nR-1;r++){
    for(let s=0;s<segs;s++){
      const i0=r*stride+s, i1=i0+1, i2=(r+1)*stride+s, i3=i2+1;
      indices.push(i0,i2,i1, i1,i2,i3);
    }
  }
  if(capBottom){
    const cIdx=positions.length/3, rb=rings[0];
    positions.push(rb.ox||0, rb.y, rb.oz||0); uvs.push(0.5, 0);
    for(let s=0;s<segs;s++) indices.push(cIdx, s, s+1);
  }
  if(capTop){
    const cIdx=positions.length/3, rt=rings[nR-1], base=(nR-1)*stride;
    positions.push(rt.ox||0, rt.y, rt.oz||0); uvs.push(0.5, 1);
    for(let s=0;s<segs;s++) indices.push(cIdx, base+s+1, base+s);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function toFaceted(geo){
  const g=geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  return g;
}

// ---------- Calibrated Sly 2 / Sly 3 Palette (True sRGB->Linear: ONE cohesive Sly blue across shirt, sleeves, cap, gloves & boots!) ----------
const blue       = FM(0x365cc4, .74, .03); // Exact Sly cobalt-periwinkle blue (matched across torso, sleeves, flaps, cap & boots!)
const blueD      = FM(0x234096, .78, .03); // Deeper shadow blue (sole & subtle cap band shadow)
const torsoMat   = blue;                   // ONE exact shade of blue for shirt & sleeves!
const gloveBlueM = FM(0x365cc4, .68, .03); // Matching royal-blue gloves

// Golden Cooper Raccoon-Mask Belt Buckle with Blue Slanted Eyes (matched to reference!)
const buckleMat=(()=>{
  const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#e2b426';g.fillRect(0,0,128,128);
  // Crisp inner dark outline frame
  g.strokeStyle='#22202c';g.lineWidth=6;
  g.strokeRect(8,8,112,112);
  // Slanted Sly-blue Cooper emblem eyes
  g.fillStyle='#2c52ba';
  g.beginPath();g.moveTo(18,46);g.lineTo(58,64);g.lineTo(28,82);g.closePath();g.fill();
  g.beginPath();g.moveTo(110,46);g.lineTo(70,64);g.lineTo(100,82);g.closePath();g.fill();
  // Crisp gold highlight bridge
  g.fillStyle='#f4cf4a';
  g.beginPath();g.moveTo(56,64);g.lineTo(64,52);g.lineTo(72,64);g.lineTo(64,86);g.closePath();g.fill();
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;
  return applyMoonRim(new T.MeshToonMaterial({map:t,gradientMap:celGrad4,flatShading:true}), 0.42);
})();

// Expressive Warm-Brown Almond Eyes
function makeEyeMat(side){
  const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#f0ede6';g.fillRect(0,0,128,128);
  const cx=64 - side*10, cy=76;
  const ir=g.createRadialGradient(cx,cy+2,5,cx,cy,41);
  ir.addColorStop(0.00,'#9c6434');
  ir.addColorStop(0.58,'#603618');
  ir.addColorStop(0.88,'#2b170a');
  ir.addColorStop(1.00,'#131014');
  g.fillStyle=ir;g.beginPath();g.arc(cx,cy,40,0,Math.PI*2);g.fill();
  g.fillStyle='#0d0b12';g.beginPath();g.arc(cx,cy,19,0,Math.PI*2);g.fill();
  g.fillStyle='#ffffff';
  g.beginPath();g.arc(cx - 10, cy - 10, 8.5, 0, Math.PI*2);g.fill();
  g.beginPath();g.arc(cx + 12, cy + 10, 3.6, 0, Math.PI*2);g.fill();
  const lidIn=62, lidOut=42;
  const yL = side > 0 ? lidIn : lidOut;
  const yR = side > 0 ? lidOut : lidIn;
  g.fillStyle='#181720';
  g.beginPath();
  g.moveTo(0,0);g.lineTo(128,0);g.lineTo(128,yR);
  g.quadraticCurveTo(64,(yL+yR)*0.5 - 5, 0,yL);
  g.closePath();g.fill();
  const sh=g.createLinearGradient(0,Math.min(yL,yR),0,Math.max(yL,yR)+16);
  sh.addColorStop(0,'rgba(14,12,22,0.34)');sh.addColorStop(1,'rgba(14,12,22,0)');
  g.fillStyle=sh;g.fillRect(0,Math.min(yL,yR),128,18);
  g.fillStyle='#181720';g.fillRect(0,114,128,14);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;
  return new T.MeshStandardMaterial({map:t,roughness:.24,metalness:.02});
}
const eyeMatL=makeEyeMat(1), eyeMatR=makeEyeMat(-1);

const pantsMat=(()=>{
  const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,0,128);
  gr.addColorStop(0,'#8d8a94');gr.addColorStop(.48,'#9d9aa4');gr.addColorStop(1,'#7a7782');
  g.fillStyle=gr;g.fillRect(0,0,128,128);
  for(let i=0;i<6;i++){
    g.fillStyle='rgba(40,38,52,0.16)';
    g.fillRect(i*22+6,0,5,128);
  }
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;
  return applyMoonRim(new T.MeshToonMaterial({map:t,gradientMap:celGrad4,flatShading:true}), 0.36);
})();

const tailMat=(()=>{
  const c=document.createElement('canvas');c.width=128;c.height=512;const g=c.getContext('2d');
  g.fillStyle='#8c8892';g.fillRect(0,0,128,512);
  const bands=[[0.13,0.26],[0.39,0.54],[0.66,0.79],[0.87,1.02]];
  for(const [v0,v1] of bands){
    const y0=v0*512, y1=v1*512;
    const gr=g.createLinearGradient(0,y0-6,0,y1+6);
    gr.addColorStop(0,'rgba(36,34,44,0)');
    gr.addColorStop(0.10,'#2a2733');
    gr.addColorStop(0.90,'#201e28');
    gr.addColorStop(1,'rgba(36,34,44,0)');
    g.fillStyle=gr;g.fillRect(0,y0-6,128,(y1-y0)+12);
  }
  const t=new T.CanvasTexture(c);t.flipY=false;t.wrapS=T.RepeatWrapping;t.encoding=T.sRGBEncoding;
  return applyMoonRim(new T.MeshToonMaterial({map:t,gradientMap:celGrad4,flatShading:true}), 0.40);
})();

const woodM=(()=>{
  const c=document.createElement('canvas');c.width=32;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#522812';g.fillRect(0,0,32,128);
  for(let i=0;i<18;i++){g.fillStyle=i%2?'#3d1c0a':'#66341a';g.fillRect(i*2,0,1.5,128)}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;
  return applyMoonRim(new T.MeshToonMaterial({map:t,color:0x783e20,gradientMap:celGrad4}), 0.30);
})();

// True sRGB-calibrated Sly 2/3 Material Palette (rich medium-cool grey fur, deep charcoal mask, rich gold!)
const furUpperM  = FM(0x7c7a86, .88); // Medium cool-grey cranium, ears & forearm fur
const furLightM  = FM(0xa4a1ac, .86); // Clean lighter grey muzzle, cheeks & chin (never chalky white!)
const maskBlackM = FM(0x1f1e28, .56); // Crisp charcoal-black domino mask
const fur        = FM(0x74727e, .90);
const furD       = FM(0x3c3a44, .92);
const furL       = furLightM;
const blk        = FM(0x1b1a24, .50);
const red        = FM(0x8e3824, .76); // Warm leather-crimson thigh pouch
const white      = FM(0xe8e4dc, .38);
const goldM      = applyMoonRim(new T.MeshToonMaterial({color:sCol(0xe8b626),gradientMap:celGrad4,emissive:sCol(0x422800),emissiveIntensity:.18,flatShading:true}), 0.45);
const goldEdgeM  = applyMoonRim(new T.MeshToonMaterial({color:sCol(0xc49014),gradientMap:celGrad4,emissive:sCol(0x261600),emissiveIntensity:.14,flatShading:true}), 0.40);
const earDarkM   = FM(0x3c3a44, .88);

const G3=(p,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
function addPart(parent,geo,mat,ol=0.008,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat);
  m.position.set(x,y,z);m.castShadow=true;
  parent.add(m);
  if(ol>0)addInkOutline(m,ol);
  return m;
}
const S=(p,m,x,y,z,sx,sy,sz,ol=0.008)=>{
  const g=new T.SphereGeometry(1,14,10);g.scale(sx,sy,sz);
  return addPart(p,g,m,ol,x,y,z);
};
const B=(p,m,x,y,z,w,h,d,ol=0.007)=>addPart(p,new T.BoxGeometry(w,h,d),m,ol,x,y,z);

const player=new T.Group();scene.add(player);
const rig=G3(player,0,0,0),body=G3(rig,0,.98,0);
const slyBarrel=buildBarrelMesh(true); slyBarrel.visible=false; player.add(slyBarrel);
const ballAura = new T.Group(); ballAura.position.y = 0.56; ballAura.visible = false; rig.add(ballAura);
{
  const bShell = new T.Mesh(new T.IcosahedronGeometry(0.60, 1), new T.MeshBasicMaterial({color:0x3c9aff,transparent:true,opacity:0.24,wireframe:false,blending:T.AdditiveBlending,depthWrite:false}));
  const bRing1 = new T.Mesh(new T.TorusGeometry(0.62, 0.036, 6, 20), new T.MeshBasicMaterial({color:0xffe262,transparent:true,opacity:0.65,blending:T.AdditiveBlending,depthWrite:false}));
  const bRing2 = new T.Mesh(new T.TorusGeometry(0.62, 0.032, 6, 20), new T.MeshBasicMaterial({color:0x66e8ff,transparent:true,opacity:0.65,blending:T.AdditiveBlending,depthWrite:false}));
  bRing2.rotation.y = Math.PI/2;
  ballAura.add(bShell, bRing1, bRing2);
}

// ---------- 1. Hierarchical Articulated Torso: Pelvis (`body`) -> Waist Spine (`upperTorso`) -> Upper Chest (`chest`) ----------
const upperTorso=G3(body,0,0,0);
const chest=G3(upperTorso,0,0.26,0);
const chestVisuals=G3(chest,0,-0.26,0);
{
  // Solid single-piece blue lower tunic/pelvis stays anchored at the hip on `body` (so legs stay aligned!)
  const pelvisGeo=toFaceted(buildLoft([
    {y:-0.100, rx:0.148, rz:0.116},
    {y:-0.025, rx:0.158, rz:0.124},
    {y: 0.042, rx:0.126, rz:0.100}
  ], 14, true, true));
  addPart(body,pelvisGeo,blue,0.0075);

  // Lower/Mid Waist Spine segment (overlaps cleanly into upper chest for smooth S-curve stealth hunch & swing twist!)
  const lowerSpineGeo=toFaceted(buildLoft([
    {y:0.02, rx:0.108, rz:0.088},
    {y:0.07, rx:0.104, rz:0.084},
    {y:0.18, rx:0.138, rz:0.100},
    {y:0.28, rx:0.168, rz:0.111, oz:0.004}
  ], 14, true, true));
  addPart(upperTorso,lowerSpineGeo,torsoMat,0.008);

  // Articulated Upper Chest & Ribcage segment (mounted to `chest` pivot at y=0.26 for expressive hunch, twist & tightrope roll!)
  const upperChestGeo=toFaceted(buildLoft([
    {y:0.21, rx:0.146, rz:0.103, oz:0.003},
    {y:0.31, rx:0.182, rz:0.116, oz:0.005},
    {y:0.44, rx:0.208, rz:0.118, oz:0.004},
    {y:0.51, rx:0.172, rz:0.102},
    {y:0.56, rx:0.084, rz:0.078}
  ], 14, true, true));
  addPart(chestVisuals,upperChestGeo,torsoMat,0.008);

  // Snug golden waist belt + Golden Cooper Raccoon-Mask Buckle with Blue Eyes!
  const beltGeo=toFaceted(buildLoft([
    {y:0.024, rx:0.130, rz:0.105},
    {y:0.056, rx:0.134, rz:0.109},
    {y:0.088, rx:0.126, rz:0.103}
  ], 14, true, true));
  addPart(upperTorso,beltGeo,goldM,0.0065);
  {
    const bs=new T.Shape();
    bs.moveTo(-0.046,  0.034);
    bs.lineTo(-0.016,  0.020);
    bs.lineTo( 0.016,  0.020);
    bs.lineTo( 0.046,  0.034);
    bs.lineTo( 0.054, -0.002);
    bs.lineTo( 0.000, -0.042);
    bs.lineTo(-0.054, -0.002);
    bs.closePath();
    const bg=new T.ExtrudeGeometry(bs,{depth:0.014,bevelEnabled:true,bevelSegments:1,bevelSize:0.004,bevelThickness:0.004});
    const bp=bg.attributes.position, buv=bg.attributes.uv;
    for(let i=0;i<bp.count;i++){
      buv.setXY(i, (bp.getX(i)+0.058)/0.116, (bp.getY(i)+0.046)/0.084);
    }
    buv.needsUpdate=true;
    bg.translate(0,0,-0.007);
    addPart(upperTorso,toFaceted(bg),buckleMat,0.005,0,0.058,0.114);
  }

  // SLEEK, TRIM, NON-GOOFY Yellow Folded Collar (follows `chest` cleanly!)
  const scarfGeo=toFaceted(buildLoft([
    {y:0.530, rx:0.108, rz:0.096, oz:0.005},
    {y:0.558, rx:0.100, rz:0.090, oz:0.004},
    {y:0.582, rx:0.082, rz:0.076, oz:0.002}
  ], 12, true, true));
  addPart(chestVisuals,scarfGeo,goldM,0.0055);
  const bibShape=new T.Shape();
  bibShape.moveTo(-0.088, 0.544);
  bibShape.quadraticCurveTo(0, 0.534, 0.088, 0.544);
  bibShape.lineTo(0.000, 0.436); // crisp Sly triangular front ascot V-point sitting cleanly ON TOP of chest!
  bibShape.closePath();
  const bibGeo=toFaceted(new T.ExtrudeGeometry(bibShape,{depth:0.014,bevelEnabled:true,bevelSegments:1,bevelSize:0.004,bevelThickness:0.004}));
  bibGeo.translate(0,0,-0.007);
  const bibMesh=addPart(chestVisuals,bibGeo,goldM,0.0045,0,0,0.124);
  bibMesh.rotation.x=-0.18;

  // Slim medium-grey fur neck
  addPart(chestVisuals,toFaceted(buildLoft([
    {y:0.57, rx:0.054, rz:0.054},
    {y:0.70, rx:0.048, rz:0.050}
  ],10,false,true)),furUpperM,0.0055);
}

// ---------- 2. Hand-Authored Low-Poly Sly Cooper Head + Side-Facing Ears + All-Blue Non-Clipping Cap ----------
const head=G3(chestVisuals,0,.77,0);
const faceFur=furUpperM;
const earInnerFur=FM(0x9895a0, .88);
const eyeMeshes=[], brows=[], ears=[], maskTies=[];
{
  const hGrid={
    1:[
      [0.000, 0.118, 0.118],[0.044, 0.118, 0.114],[0.090, 0.116, 0.092],[0.126, 0.112, 0.052],
      [0.142, 0.108,-0.004],[0.128, 0.110,-0.068],[0.078, 0.114,-0.118],[0.000, 0.116,-0.136]
    ],
    2:[
      [0.000, 0.052, 0.166],[0.042, 0.080, 0.162],[0.094, 0.086, 0.136],[0.140, 0.068, 0.086],
      [0.164, 0.052, 0.012],[0.148, 0.050,-0.066],[0.090, 0.052,-0.130],[0.000, 0.052,-0.150]
    ],
    3:[
      [0.000, 0.022, 0.186],[0.036, 0.026, 0.154],[0.086, 0.028, 0.134],[0.136, 0.026, 0.090],
      [0.170, 0.022, 0.012],[0.154, 0.020,-0.068],[0.094, 0.020,-0.134],[0.000, 0.020,-0.154]
    ],
    4:[
      [0.000,-0.002, 0.228],[0.044,-0.012, 0.194],[0.095,-0.018, 0.160],[0.152,-0.008, 0.104],
      [0.184,-0.006, 0.016],[0.154,-0.008,-0.066],[0.092,-0.008,-0.130],[0.000,-0.008,-0.148]
    ],
    5:[
      [0.000,-0.022, 0.278],[0.050,-0.038, 0.228],[0.112,-0.045, 0.172],[0.188,-0.041, 0.104],
      [0.254,-0.036, 0.022],[0.168,-0.044,-0.048],[0.096,-0.046,-0.114],[0.000,-0.046,-0.134]
    ],
    6:[
      [0.000,-0.076, 0.232],[0.054,-0.078, 0.204],[0.104,-0.070, 0.158],[0.160,-0.076, 0.092],
      [0.208,-0.084, 0.020],[0.142,-0.082,-0.044],[0.082,-0.082,-0.100],[0.000,-0.082,-0.118]
    ],
    7:[
      [0.000,-0.130, 0.172],[0.044,-0.126, 0.152],[0.086,-0.116, 0.116],[0.120,-0.108, 0.062],
      [0.124,-0.106, 0.004],[0.102,-0.108,-0.050],[0.060,-0.110,-0.086],[0.000,-0.110,-0.100]
    ]
  };
  const topPole=[0.000, 0.152,-0.008], botPole=[0.000,-0.146, 0.042];

  const buckets=[[],[],[]];
  const pushTri=(a,b,c,m)=>{buckets[m].push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2]);};
  const ptL=(r,c)=>hGrid[r][c];
  const ptR=(r,c)=>{const p=hGrid[r][c];return (c===0||c===7)?p:[-p[0],p[1],p[2]];};
  const matOf=(r,c)=>{
    if(r===2) return c<3 ? 2 : 0;
    if(r===3) return 2;
    if(r>=4)  return c<5 ? 1 : 0;
    return 0;
  };

  for(let c=0;c<7;c++){
    pushTri(topPole, ptL(1,c), ptL(1,c+1), 0);
    pushTri(topPole, ptR(1,c+1), ptR(1,c), 0);
  }
  for(let r=1;r<7;r++){
    for(let c=0;c<7;c++){
      const m=matOf(r,c);
      const aL=ptL(r,c), bL=ptL(r,c+1), cL=ptL(r+1,c), dL=ptL(r+1,c+1);
      pushTri(aL,cL,bL,m); pushTri(bL,cL,dL,m);
      const aR=ptR(r,c), bR=ptR(r,c+1), cR=ptR(r+1,c), dR=ptR(r+1,c+1);
      pushTri(aR,bR,cR,m); pushTri(bR,dR,cR,m);
    }
  }
  for(let c=0;c<7;c++){
    const m=c<4 ? 1 : 0;
    pushTri(botPole, ptL(7,c+1), ptL(7,c), m);
    pushTri(botPole, ptR(7,c), ptR(7,c+1), m);
  }

  const allPos=[];
  const headGeo=new T.BufferGeometry();
  let offset=0;
  for(let m=0;m<3;m++){
    const arr=buckets[m];
    const vCount=arr.length/3;
    for(let i=0;i<arr.length;i++) allPos.push(arr[i]);
    headGeo.addGroup(offset, vCount, m);
    offset+=vCount;
  }
  headGeo.setAttribute('position',new T.Float32BufferAttribute(allPos,3));
  headGeo.computeVertexNormals();
  const headMesh=new T.Mesh(headGeo,[furUpperM, furLightM, maskBlackM]);
  headMesh.castShadow=true;
  head.add(headMesh);
  addInkOutline(headMesh, 0.0075);

  // Conforming 3D Asymmetrical Open-Tooth Smirk
  {
    const surfPt=(rf,cf,sd)=>{
      const r0=Math.floor(rf), r1=Math.min(7,r0+1), tr=rf-r0;
      const c0=Math.floor(cf), c1=Math.min(7,c0+1), tc=cf-c0;
      const gp=(r,c)=>{const v=hGrid[r][c];return new T.Vector3(v[0]*sd, v[1], v[2]);};
      const p00=gp(r0,c0), p01=gp(r0,c1), p10=gp(r1,c0), p11=gp(r1,c1);
      const p=new T.Vector3()
        .addScaledVector(p00,(1-tr)*(1-tc)).addScaledVector(p01,(1-tr)*tc)
        .addScaledVector(p10,tr*(1-tc)).addScaledVector(p11,tr*tc);
      const tx=p01.clone().sub(p00).multiplyScalar(1-tr).add(p11.clone().sub(p10).multiplyScalar(tr)).multiplyScalar(sd);
      const ty=p00.clone().sub(p10).multiplyScalar(1-tc).add(p01.clone().sub(p11).multiplyScalar(tc));
      const n=tx.cross(ty).normalize();
      return p.addScaledVector(n, 0.0040);
    };
    const upLip=[
      surfPt(6.02,1.82,-1), surfPt(6.04,0.92,-1), surfPt(6.06,0.00,1),
      surfPt(5.96,0.95, 1), surfPt(5.60,1.98, 1)
    ];
    const loLip=[
      surfPt(6.05,1.76,-1), surfPt(6.24,0.88,-1), surfPt(6.28,0.00,1),
      surfPt(6.18,0.96, 1), surfPt(5.66,1.94, 1)
    ];
    const upCurve=new T.CatmullRomCurve3(upLip);
    const loCurve=new T.CatmullRomCurve3(loLip);
    const TS=14, tPos=[], tIdx=[];
    for(let i=0;i<=TS;i++){
      const u=i/TS;
      const a=upCurve.getPoint(u), b=loCurve.getPoint(u);
      tPos.push(a.x,a.y,a.z, b.x,b.y,b.z);
    }
    for(let i=0;i<TS;i++){
      const k=i*2;
      tIdx.push(k,k+1,k+2, k+1,k+3,k+2);
    }
    const teethGeo=new T.BufferGeometry();
    teethGeo.setAttribute('position',new T.Float32BufferAttribute(tPos,3));
    teethGeo.setIndex(tIdx);
    teethGeo.computeVertexNormals();
    head.add(new T.Mesh(teethGeo,new T.MeshBasicMaterial({color:0xebe7de,side:T.DoubleSide})));
    head.add(new T.Mesh(new T.TubeGeometry(upCurve,18,0.0048,6,false),blk));
    head.add(new T.Mesh(new T.TubeGeometry(loCurve,16,0.0036,6,false),blk));
    const dimpleStart=surfPt(5.48,2.02,1), dimpleEnd=surfPt(5.74,2.08,1);
    head.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(dimpleStart,dimpleEnd),4,0.0034,5,false),blk));
    const chinCr=new T.CatmullRomCurve3([surfPt(6.52,0.72,-1), surfPt(6.58,0.0,1), surfPt(6.48,0.78,1)]);
    head.add(new T.Mesh(new T.TubeGeometry(chinCr,10,0.0026,5,false),blk));
  }

  // Faceted triangular charcoal-black raccoon nose
  const noseGeo=toFaceted(buildLoft([
    {y:-0.015, rx:0.012, rz:0.012},
    {y: 0.000, rx:0.030, rz:0.022},
    {y: 0.012, rx:0.025, rz:0.016}
  ], 6, true, true));
  const nose=addPart(head, noseGeo, blk, 0.003, 0, -0.021, 0.274);
  nose.rotation.x=0.20;
  S(head,FM(0x4a4a5e,.25),0.007,-0.012,0.289,0.007,0.0035,0.0035,0);

  // Mask knot & sleek backward-flowing twin black mask ribbons (matched to side/top reference!)
  S(head,blk,0.000,0.024,-0.156,0.022,0.018,0.018,0.003);
  const tie1=addPart(head,toFaceted(buildLoft([{y:0,rx:.014,rz:.006},{y:-.14,rx:.026,rz:.005},{y:-.22,rx:.016,rz:.004}],6,true,true)),blk,0.003,0.014,0.024,-0.162);
  tie1.rotation.set(1.18, 0.14, 0.16);
  const tie2=addPart(head,toFaceted(buildLoft([{y:0,rx:.012,rz:.006},{y:-.12,rx:.022,rz:.005},{y:-.18,rx:.012,rz:.004}],6,true,true)),blk,0.003,-0.014,0.022,-0.162);
  tie2.rotation.set(1.25,-0.16,-0.14);
  maskTies.push(tie1, tie2);

  // Expressive warm-brown almond eyes + SIDE-FACING UPRIGHT RACCOON EARS (rotated ~48 deg outward toward the sides like reference!)
  for(const s of[-1,1]){
    const eyeGeo=new T.SphereGeometry(1,16,12, Math.PI*0.16, Math.PI*0.68, Math.PI*0.16, Math.PI*0.68);
    eyeGeo.scale(0.058, 0.046, 0.025);
    const eyeMesh=new T.Mesh(eyeGeo, s>0 ? eyeMatL : eyeMatR);
    eyeMesh.position.set(s*0.086, 0.030, 0.138);
    eyeMesh.rotation.set(-0.14, s*0.46, -s*0.06);
    head.add(eyeMesh);
    eyeMeshes.push(eyeMesh);
    const browG = toFaceted(buildLoft([
      {y:-0.010, rx:0.056, rz:0.014},
      {y: 0.000, rx:0.060, rz:0.016},
      {y: 0.011, rx:0.046, rz:0.012}
    ], 6, true, true));
    const brow = addPart(head, browG, maskBlackM, 0.0025, s*0.086, 0.074, 0.154);
    brow.rotation.set(-0.18, s*0.44, -s*0.14);
    brows.push({m:brow, s, baseY:0.074, baseZ:-s*0.14});

    // Seamlessly attached side-facing Sly raccoon ears: lower stem curves INWARD deep into his temple,
    // while upper ear sweeps smoothly OUTWARD alongside the blue cap (ZERO floating gap, ZERO cap clipping!)
    const earGeo=toFaceted(buildLoft([
      {y:-0.032, rx:0.052, rz:0.030, oz:-0.040}, // rooted deep inside side of skull
      {y: 0.006, rx:0.054, rz:0.026, oz:-0.014}, // emerges flush from temple right below cap band
      {y: 0.048, rx:0.050, rz:0.022, oz: 0.016}, // curves smoothly clear of the cap rim
      {y: 0.105, rx:0.040, rz:0.018, oz: 0.022, mod:(a,rx,rz,y)=>{
        const notch=Math.max(0, Math.cos(a)*s);
        return [rx*(1-0.15*notch), rz, y];
      }},
      {y: 0.162, rx:0.022, rz:0.012, oz: 0.018},
      {y: 0.210, rx:0.005, rz:0.005, oz: 0.012}
    ], 8, true, true));
    const ear=addPart(head,earGeo,furUpperM,0.006,s*0.148,0.064,-0.016);
    ear.rotation.set(-0.04, s*1.18, -s*0.26);
    ears.push({m:ear, s});
    const innerRimGeo=toFaceted(buildLoft([
      {y:0.024, rx:0.034, rz:0.009, oz:0.004},
      {y:0.056, rx:0.032, rz:0.009, oz:0.018},
      {y:0.112, rx:0.022, rz:0.008, oz:0.023},
      {y:0.172, rx:0.005, rz:0.004, oz:0.018}
    ], 6, true, true));
    const innerRim=new T.Mesh(innerRimGeo,earDarkM);
    innerRim.position.set(0,0,0.014);
    ear.add(innerRim);
    const innerGeo=toFaceted(buildLoft([
      {y:0.030, rx:0.025, rz:0.008, oz:0.006},
      {y:0.060, rx:0.024, rz:0.008, oz:0.018},
      {y:0.108, rx:0.015, rz:0.007, oz:0.023},
      {y:0.158, rx:0.004, rz:0.004, oz:0.018}
    ], 6, true, true));
    const inner=new T.Mesh(innerGeo,earInnerFur);
    inner.position.set(0,0,0.018);
    ear.add(inner);
  }

  // ALL-BLUE SLY THIEF CAP (NO yellow! Snug clearance over forehead & crown -> ZERO clipping!)
  const capGroup=G3(head,0,0.002,0.003);
  capGroup.rotation.set(-0.03, 0, -0.02);
  G.capRef=capGroup;
  // Slightly peaked Sly 2/3 cap crown (all blue, clears entire upper cranium & brow cleanly!)
  const capGeo=toFaceted(buildLoft([
    {y:0.094, rx:0.158, rz:0.166, oz: 0.002}, // sleek side clearance so ears sit cleanly outside!
    {y:0.128, rx:0.166, rz:0.174, oz: 0.000, mod:(a,rx,rz,y)=>{
      const fwd=Math.max(0, Math.sin(a));
      return [rx, rz*(1+0.05*fwd), y + 0.010*fwd];
    }},
    {y:0.168, rx:0.148, rz:0.156, oz:-0.004, mod:(a,rx,rz,y)=>{
      const fwd=Math.max(0, Math.sin(a));
      return [rx, rz, y + 0.014*fwd];
    }},
    {y:0.198, rx:0.098, rz:0.104, oz:-0.006},
    {y:0.208, rx:0.028, rz:0.028, oz:-0.006}
  ], 12, true, true));
  addPart(capGroup,capGeo,blue,0.0075);
  // Subtle all-blue cap band rim (NO yellow!)
  addPart(capGroup,toFaceted(buildLoft([
    {y:0.088, rx:0.161, rz:0.169, oz: 0.002},
    {y:0.108, rx:0.164, rz:0.172, oz: 0.002}
  ],12,false,false)),blueD,0.0045);
  // Crisp all-blue curved visor bill sitting cleanly ABOVE the domino brow (zero head clipping!)
  {
    const vs=new T.Shape();
    vs.moveTo(-0.146, 0.048);
    vs.quadraticCurveTo( 0.000, 0.120, 0.146, 0.048);
    vs.quadraticCurveTo( 0.150, 0.174, 0.000, 0.244);
    vs.quadraticCurveTo(-0.150, 0.174,-0.146, 0.048);
    vs.closePath();
    const vg=new T.ExtrudeGeometry(vs,{depth:0.016,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:0.005,bevelThickness:0.005,curveSegments:10});
    vg.rotateX(Math.PI*0.5);
    const vp=vg.attributes.position;
    for(let i=0;i<vp.count;i++){
      const vx=vp.getX(i), vz=vp.getZ(i);
      vp.setY(i, vp.getY(i) - (vx*vx)*0.72 - Math.max(0,vz-0.09)*0.16);
    }
    vp.needsUpdate=true;
    const flatVisor=toFaceted(vg);
    addPart(capGroup, flatVisor, blue, 0.006, 0, 0.106, 0.048);
    const vu=flatVisor.clone();
    vu.scale(0.94, 0.50, 0.94);
    const vuMesh=new T.Mesh(vu, blueD);
    vuMesh.position.set(0, 0.096, 0.046);
    capGroup.add(vuMesh);
  }
}

// ---------- 3. Faceted Baggy Knickerbockers, Classic Crimson Left-Thigh Pouch & Sleek Blue Boots ----------
const legs=[];
for(const s of[-1,1]){
  const hip=G3(body,s*0.104,-0.035,0);
  const thighGeo=toFaceted(buildLoft([
    {y:-0.44, rx:0.102, rz:0.100},
    {y:-0.29, rx:0.136, rz:0.130},
    {y:-0.14, rx:0.146, rz:0.136},
    {y:-0.05, rx:0.118, rz:0.112},
    {y: 0.01, rx:0.068, rz:0.068} // tucks cleanly into the blue hip socket with zero clipping!
  ], 12, true, true));
  addPart(hip,thighGeo,pantsMat,0.008);

  // Classic Sly crimson utility pouch + strap on his LEFT leg (s > 0 = +X)
  if(s>0){
    addPart(hip,toFaceted(buildLoft([
      {y:-0.255, rx:0.144, rz:0.138},
      {y:-0.205, rx:0.148, rz:0.141}
    ],12,false,false)),red,0.006);
    const pouch=G3(hip,0.128,-0.175,0.068);
    pouch.rotation.set(0.16, 0.52, -0.22);
    addPart(pouch,toFaceted(buildLoft([
      {y:-0.102, rx:0.036, rz:0.058},
      {y: 0.000, rx:0.046, rz:0.068},
      {y: 0.082, rx:0.042, rz:0.064}
    ],8,true,true)),red,0.007);
    B(pouch,blk,0,0.038,0,0.094,0.012,0.136,0.003);
    S(pouch,goldM,0.047,0.014,0.0,0.010,0.010,0.010,0);
  }

  const knee=G3(hip,0,-0.44,0);
  const cuffGeo=toFaceted(buildLoft([
    {y:-0.152, rx:0.106, rz:0.102, mod:(a,rx,rz,y)=>{
      const tooth=Math.abs(((a/(Math.PI/2.5))%2)-1);
      return [rx*(0.92+0.16*tooth), rz*(0.92+0.16*tooth), y + 0.082*tooth];
    }},
    {y:-0.058, rx:0.114, rz:0.110},
    {y: 0.020, rx:0.102, rz:0.098}
  ], 14, false, true));
  addPart(knee,cuffGeo,pantsMat,0.008);

  const calfGeo=toFaceted(buildLoft([
    {y:-0.45, rx:0.030, rz:0.034},
    {y:-0.26, rx:0.042, rz:0.046},
    {y:-0.04, rx:0.056, rz:0.056}
  ], 10, true, true));
  addPart(knee,calfGeo,blue,0.007);

  const foot=G3(knee,0,-0.45,0);
  const bootProfile=new T.Shape();
  bootProfile.moveTo(-0.070, -0.072);
  bootProfile.lineTo( 0.255, -0.072);
  bootProfile.lineTo( 0.242, -0.046);
  bootProfile.quadraticCurveTo(0.115, -0.022, 0.042, 0.008);
  bootProfile.lineTo(-0.042, 0.008);
  bootProfile.quadraticCurveTo(-0.068, -0.025, -0.070, -0.072);
  bootProfile.closePath();
  const footW=0.074;
  const footGeo=new T.ExtrudeGeometry(bootProfile,{
    depth:footW, bevelEnabled:true, bevelSegments:1, steps:1, bevelSize:0.014, bevelThickness:0.014
  });
  footGeo.translate(0,0,-footW*0.5);
  footGeo.rotateY(-Math.PI*0.5);
  {
    const fp=footGeo.attributes.position;
    for(let i=0;i<fp.count;i++){
      const z=fp.getZ(i);
      const taper=z>0.04 ? Math.max(0.28, 1 - (z-0.04)*2.8) : 0.88;
      fp.setX(i, fp.getX(i)*taper);
    }
    fp.needsUpdate=true;
  }
  addPart(foot,toFaceted(footGeo),blue,0.007);
  S(foot,blueD,0,-0.076,0.088,0.044,0.008,0.160,0.003);
  legs.push({hip,knee,foot,s});
}

// ---------- 4. Faceted Arms (Single-Shade 3/4 Blue Sleeves, Compact Yellow Cuffs & Seamless Blue 5-Finger Gloves) ----------
const arms=[];
for(const s of[-1,1]){
  const sh=G3(chestVisuals,s*0.202,0.442,0);
  // Rounded, connected single-shade Sly blue shoulder & sleek tapered 3/4 sleeve (no boxy shoulder pads!)
  const sleeveGeo=toFaceted(buildLoft([
    {y:-0.264, rx:0.053, rz:0.051}, // snug elbow sleeve hem
    {y:-0.242, rx:0.050, rz:0.048},
    {y:-0.120, rx:0.058, rz:0.056},
    {y:-0.010, rx:0.068, rz:0.066},
    {y: 0.032, rx:0.062, rz:0.060},
    {y: 0.058, rx:0.034, rz:0.034}  // softly domed shoulder cap blending smoothly into torso
  ], 12, true, true));
  addPart(sh,sleeveGeo,blue,0.0065);
  addPart(sh,toFaceted(buildLoft([
    {y:-0.305, rx:0.046, rz:0.046},
    {y:-0.246, rx:0.049, rz:0.049}
  ],10,true,true)),furUpperM,0.005);

  const el=G3(sh,0,-0.30,0);
  // Smooth continuous grey fur forearm tapering cleanly from elbow to wrist cuff (no skinny step!)
  addPart(el,toFaceted(buildLoft([
    {y:-0.252, rx:0.040, rz:0.040},
    {y:-0.125, rx:0.046, rz:0.046},
    {y: 0.014, rx:0.048, rz:0.048}
  ],10,true,true)),furUpperM,0.005);

  // Compact, trim yellow/gold wrist cuff
  const cuffArmGeo=toFaceted(buildLoft([
    {y:-0.268, rx:0.044, rz:0.041},
    {y:-0.238, rx:0.051, rz:0.047},
    {y:-0.210, rx:0.056, rz:0.051}
  ], 10, true, true));
  addPart(el,cuffArmGeo,goldM,0.0055);

  // ANATOMICALLY CORRECT SEAMLESS BLUE 5-FINGER GLOVES (Palm = -Z, Thumb = -s*X, NO finger joint outlines!)
  const hand=G3(el,0,-0.268,0);

  const palmGeo=toFaceted(buildLoft([
    {y:-0.088, rx:0.054, rz:0.022, oz:-0.004},
    {y:-0.048, rx:0.056, rz:0.030, oz:-0.003},
    {y:-0.014, rx:0.044, rz:0.028, oz:-0.001},
    {y: 0.006, rx:0.040, rz:0.027, oz: 0.000}
  ], 8, true, true));
  addPart(hand, palmGeo, gloveBlueM, 0.005);

  const thenarGeo=toFaceted(buildLoft([
    {y:-0.068, rx:0.020, rz:0.016},
    {y:-0.038, rx:0.028, rz:0.020},
    {y:-0.012, rx:0.018, rz:0.014}
  ], 7, true, true));
  addPart(hand, thenarGeo, gloveBlueM, 0, -s*0.028, 0, -0.018);

  function makeDigit(px,py,pz, len1,len2, rad, splayZ, yawY=0){
    const j1=G3(hand, px, py, pz);
    j1.rotation.set(0, yawY, splayZ);
    const knBase=new T.Mesh(new T.SphereGeometry(rad*1.02,8,6), gloveBlueM);
    j1.add(knBase);
    const seg1=toFaceted(buildLoft([
      {y:-len1, rx:rad*0.86, rz:rad*0.84},
      {y: 0.00, rx:rad,       rz:rad*0.95}
    ], 7, true, true));
    addPart(j1, seg1, gloveBlueM, 0);

    const j2=G3(j1, 0, -len1*0.94, 0);
    const midBall=new T.Mesh(new T.SphereGeometry(rad*0.86,8,6), gloveBlueM);
    j2.add(midBall);
    const seg2=toFaceted(buildLoft([
      {y:-len2,      rx:rad*0.44, rz:rad*0.42},
      {y:-len2*0.42, rx:rad*0.76, rz:rad*0.74},
      {y: 0.00,      rx:rad*0.85, rz:rad*0.83}
    ], 7, true, true));
    addPart(j2, seg2, gloveBlueM, 0);
    return {j1, j2, baseSplay:splayZ};
  }

  const thumb=makeDigit(-s*0.048, -0.038, -0.018, 0.036, 0.029, 0.0150, -s*0.64, -s*0.35);
  const fSpecs=[
    {fx:-s*0.040, fy:-0.086, fz:-0.012, l1:0.038, l2:0.030, r:0.0128, sz:-s*0.14},
    {fx:-s*0.014, fy:-0.089, fz:-0.013, l1:0.043, l2:0.033, r:0.0136, sz:-s*0.03},
    {fx: s*0.014, fy:-0.087, fz:-0.012, l1:0.039, l2:0.030, r:0.0128, sz: s*0.07},
    {fx: s*0.038, fy:-0.081, fz:-0.010, l1:0.030, l2:0.024, r:0.0112, sz: s*0.18}
  ];
  const fingers=fSpecs.map(fd=>makeDigit(fd.fx, fd.fy, fd.fz, fd.l1, fd.l2, fd.r, fd.sz));

  arms.push({sh,el,hand,thumb,fingers,s});
  if(s<0)G.caneHand=hand;
}
const legL=legs.find(l=>l.s>0), legR=legs.find(l=>l.s<0), armL=arms.find(a=>a.s>0), armR=arms.find(a=>a.s<0);

// ---------- 5. Exact Cooper Cane: Bold Head + 100% Inline Wood Shaft + Forward Orientation! ----------
const cane=G3(G.caneHand,0,-0.066,-0.044);
// Inner sliding grip pivot: slides along the wooden shaft (+Y) during swings so the FULL cane whips out in front
// with zero arm/body clipping, and parks neatly on his back while climbing pipes!
const caneInner=G3(cane,0,0,0);
const caneBackSlot=G3(chestVisuals,0.02,0.34,-0.155);
caneBackSlot.rotation.set(0.08, 0.0, -0.52);
{
  const shaftTopY = 0.25;
  const shaftBotY = -0.74;
  const shaftLen = shaftTopY - shaftBotY;

  // 1. Straight dark-brown wooden handle strictly inline along X=0, Z=0
  const shaftGeo=new T.CylinderGeometry(0.0235, 0.0185, shaftLen, 16);
  addPart(caneInner, shaftGeo, woodM, 0.0055, 0, (shaftTopY + shaftBotY)*0.5, 0);

  // 2. Small gold metal end cap inline at bottom tip of wooden shaft
  const capH = 0.072;
  addPart(caneInner, new T.CylinderGeometry(0.0195, 0.0175, capH, 16), goldM, 0.0055, 0, shaftBotY - capH*0.5 + 0.002, 0);
  addPart(caneInner, new T.CylinderGeometry(0.021, 0.021, 0.014, 16), goldEdgeM, 0, 0, shaftBotY, 0);

  // 3. Exact Cooper golden hook profile (inline ferrule, sharp shoulder step, broad sickle curve, forward spear tip)
  const hs = new T.Shape();
  hs.moveTo( 0.024, 0.248);
  hs.lineTo( 0.012, 0.366);
  hs.lineTo(-0.176, 0.412);
  hs.bezierCurveTo(-0.200, 0.552, -0.118, 0.732, 0.055, 0.838);
  hs.quadraticCurveTo( 0.105, 0.725, 0.174, 0.595);
  hs.quadraticCurveTo( 0.194, 0.775, 0.166, 0.962);
  hs.bezierCurveTo(-0.125, 0.845, -0.285, 0.598, -0.268, 0.304);
  hs.lineTo(-0.044, 0.288);
  hs.lineTo(-0.024, 0.248);
  hs.closePath();

  const extrudeDepth = 0.036;
  const bevelSize = 0.008;
  const bevelThick = 0.008;
  const hookGeo = new T.ExtrudeGeometry(hs, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevelSize,
    bevelThickness: bevelThick,
    curveSegments: 26
  });
  hookGeo.translate(0, 0, -extrudeDepth * 0.5);
  hookGeo.rotateY(-Math.PI * 0.5);
  hookGeo.computeVertexNormals();

  const flatHookGeo = toFaceted(hookGeo);
  const hookMesh = new T.Mesh(flatHookGeo, [goldM, goldEdgeM]);
  hookMesh.castShadow = true;
  caneInner.add(hookMesh);
  addInkOutline(hookMesh, 0.0075);

  addPart(caneInner, new T.CylinderGeometry(0.027, 0.026, 0.022, 16), goldEdgeM, 0, 0, 0.250, 0);
  caneInner.scale.setScalar(0.76);
}

// Invisible cane-hook anchor points for the ribbon slash trail & exact 0-error wire-hang hook welding!
const trailInnerPt=G3(caneInner, 0, 0.28, 0.02);
const trailOuterPt=G3(caneInner, 0, 0.96, 0.16);
const hookSaddlePt=G3(caneInner, 0, 0.76, 0.02);

// ---------- Sculpted Sly 2 / Sly 3 Cooper Paraglider Wing (mounted to `body`) ----------
const gliderGroup=G3(chestVisuals, 0, 0, 0);
gliderGroup.visible=false;
const gliderCanopyMesh=(()=>{
  // Authentic blue-and-white Sly Cooper Paraglider with raccoon emblem forming the front nose!
  // Note: v=0 (canvas bottom y=512) is the front leading edge (+Z); v=1 (canvas top y=0) is the trailing edge (-Z).
  const c=document.createElement('canvas'); c.width=1024; c.height=512; const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,512,0,0);
  gr.addColorStop(0,'#f8fbff'); gr.addColorStop(0.62,'#ecf2fb'); gr.addColorStop(1,'#dbe5f4');
  g.fillStyle=gr; g.fillRect(0,0,1024,512);

  // Clean royal-blue leading-edge border + solid royal-blue nose fairing seamlessly housing the raccoon emblem
  g.fillStyle='#1338b8';
  g.beginPath();
  g.moveTo(0, 512); g.lineTo(1024, 512);
  g.lineTo(1024, 444); g.lineTo(660, 460);
  g.quadraticCurveTo(512, 345, 364, 460);
  g.lineTo(0, 444);
  g.closePath(); g.fill();
  g.fillStyle='#0d2682';
  g.fillRect(0, 498, 1024, 14);

  // Sleek royal-blue outer wing chevron stripes (stop cleanly clear of the nose emblem)
  g.fillStyle='#1a44c6';
  g.beginPath();
  g.moveTo(0, 402); g.lineTo(355, 424); g.lineTo(355, 386); g.lineTo(0, 360);
  g.closePath(); g.fill();
  g.beginPath();
  g.moveTo(1024, 402); g.lineTo(669, 424); g.lineTo(669, 386); g.lineTo(1024, 360);
  g.closePath(); g.fill();

  // Crisp thin blue trailing border
  g.fillStyle='#1338b8';
  g.fillRect(0, 0, 1024, 14);

  // Sly Cooper Raccoon Emblem positioned squarely AS the front nose of the paraglider (aspect-corrected for 2.72m x 1.07m canopy!)
  g.save();
  g.translate(512, 424);
  g.scale(1.32, -1.68);
  g.translate(-100, -48);
  g.lineJoin='miter'; g.lineWidth=13; g.strokeStyle='#0d1122'; g.fillStyle='#ffffff';
  g.beginPath();
  g.moveTo(0,0.3); g.lineTo(43,14.2); g.quadraticCurveTo(100,-8.3,157,14.2); g.lineTo(200,0.3);
  g.lineTo(186.6,28.4); g.lineTo(199.7,38.6); g.quadraticCurveTo(163.5,81,100,95.7);
  g.quadraticCurveTo(36.5,81,0.3,38.6); g.lineTo(13.4,28.4); g.closePath();
  g.stroke(); g.fill();
  g.fillStyle='#1338b8';
  g.beginPath();
  g.moveTo(0,0.3); g.lineTo(43,14.2); g.quadraticCurveTo(100,-8.3,157,14.2); g.lineTo(200,0.3);
  g.lineTo(186.6,28.4); g.lineTo(199.7,38.6); g.quadraticCurveTo(165,69.5,121.5,76.4);
  g.lineTo(100,67.6); g.lineTo(78.5,76.4); g.quadraticCurveTo(35,69.5,0.3,38.6); g.lineTo(13.4,28.4); g.closePath();
  g.fill();
  g.fillStyle='#ffffff';
  g.beginPath(); g.moveTo(16.1,43.2); g.lineTo(39.5,37.0); g.lineTo(77.2,68.1); g.quadraticCurveTo(44.6,61.3,16.1,43.2); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(183.9,43.2); g.lineTo(160.5,37.0); g.lineTo(122.8,68.1); g.quadraticCurveTo(155.4,61.3,183.9,43.2); g.closePath(); g.fill();
  g.fillStyle='#1338b8';
  g.beginPath(); g.moveTo(90.6,79.8); g.quadraticCurveTo(100,77.2,109.4,79.8); g.quadraticCurveTo(104.5,86.2,100,88.2); g.quadraticCurveTo(95.5,86.2,90.6,79.8); g.closePath(); g.fill();
  g.restore();

  const tex=new T.CanvasTexture(c); tex.encoding=T.sRGBEncoding; tex.anisotropy=4;
  const mat=applyMoonRim(new T.MeshToonMaterial({map:tex,gradientMap:celGrad4,side:T.DoubleSide}), 0.34);

  // Smooth taut arched delta hang-glider wing (span X = +-1.36m, clean swept nose + smooth tail taper, zero wavy sine bumps!)
  const nx=24, nz=10;
  const pos=[], uv=[], idx=[];
  for(let iz=0;iz<=nz;iz++){
    const v=iz/nz; // 0 = front leading edge (+Z), 1 = back trailing edge (-Z)
    for(let ix=0;ix<=nx;ix++){
      const u=ix/nx; // 0..1 left to right
      const s=(u-0.5)*2; // -1..+1
      const a=Math.abs(s);
      const x=s*1.36;
      const leadZ = 0.65 - Math.pow(a, 1.12)*0.37;
      const trailZ = -0.50 - a*0.24 + Math.exp(-a*a*7.0)*0.08;
      const z = leadZ*(1-v) + trailZ*v;
      const archY = 1.62 - (s*s)*0.34 + Math.sin(v*Math.PI)*0.08 - v*0.07;
      pos.push(x, archY, z);
      uv.push(u, v);
    }
  }
  const stride=nx+1;
  for(let iz=0;iz<nz;iz++){
    for(let ix=0;ix<nx;ix++){
      const i0=iz*stride+ix, i1=i0+1, i2=(iz+1)*stride+ix, i3=i2+1;
      idx.push(i0,i1,i2, i1,i3,i2);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const canopy=new T.Mesh(geo,mat);
  canopy.castShadow=true;
  gliderGroup.add(canopy);

  // Sleek royal-blue A-frame harness struts + horizontal grip crossbar landing RIGHT in Sly's raised hands (y=0.995, z=0.196)!
  const rodMat=M(0x1a3ea8,.40,.45);
  function addRod(ax,ay,az,bx,by,bz,r=0.017){
    const a=new T.Vector3(ax,ay,az), b=new T.Vector3(bx,by,bz);
    const d=b.clone().sub(a), len=d.length();
    const m=new T.Mesh(new T.CylinderGeometry(r,r,len,8),rodMat);
    m.position.copy(a).add(b).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0), d.normalize());
    gliderGroup.add(m);
  }
  addRod(-0.46, 0.995, 0.196,  0.46, 0.995, 0.196, 0.020);
  for(const s of [-1,1]){
    const grMesh=new T.Mesh(new T.CylinderGeometry(0.025,0.025,0.14,10),blueD);
    grMesh.rotation.z=Math.PI/2;grMesh.position.set(s*0.39,0.995,0.196);gliderGroup.add(grMesh);
    addRod(s*0.42, 0.995, 0.196, s*0.04, 1.61, 0.16, 0.015);
    addRod(s*0.42, 0.995, 0.196, s*0.86, 1.43, 0.05, 0.013);
    // Tucked slightly beneath canopy leading edge so zero rod pokes past fabric
    addRod(0, 1.59, 0.60, s*1.34, 1.245, 0.27, 0.013);
  }
  addRod(0, 1.60, 0.60, 0, 1.52, -0.42, 0.015);
  return canopy;
})();
const wingTipL=G3(gliderGroup,  1.34, 1.26, 0.22);
const wingTipR=G3(gliderGroup, -1.34, 1.26, 0.22);

// ---------- 6. ONE CONTINUOUS, SMOOTH, LIVE-DEFORMED PLUSH STRIPED RACCOON TAIL ----------
const NT=10;
// Sweeps BACKWARD & slightly LEFT-OUTWARD at hip height in Sly 2/3's signature plush raccoon plume!
const restPitch=[-0.24, -0.06,  0.04, 0.10, 0.12, 0.10, 0.06, 0.02, 0.00, 0.00];
const restYaw  =[-0.22, -0.12, -0.06,-0.02, 0.00, 0.03, 0.04, 0.03, 0.01, 0.00];
const tailNodes=[];
for(let i=0;i<NT;i++)tailNodes.push({u:0,w:0});

const TAIL_RINGS=28, TAIL_SEGS=16, TAIL_LEN=1.26;
function tailRadiusAt(t){
  if(t<=0.02) return 0.066;
  const swell=Math.sin(Math.pow(t,0.72)*Math.PI);
  return Math.max(0.005, 0.052*(1-t) + 0.192*swell);
}
const tailGeo=(()=>{
  const pos=new Float32Array((TAIL_RINGS+1)*(TAIL_SEGS+1)*3);
  const uv=new Float32Array((TAIL_RINGS+1)*(TAIL_SEGS+1)*2);
  const idx=[];
  const stride=TAIL_SEGS+1;
  for(let r=0;r<=TAIL_RINGS;r++){
    const v=r/TAIL_RINGS;
    for(let s=0;s<=TAIL_SEGS;s++){
      const o=(r*stride+s)*2;
      uv[o]=s/TAIL_SEGS; uv[o+1]=v;
    }
  }
  for(let r=0;r<TAIL_RINGS;r++){
    for(let s=0;s<TAIL_SEGS;s++){
      const i0=r*stride+s, i1=i0+1, i2=(r+1)*stride+s, i3=i2+1;
      idx.push(i0,i2,i1, i1,i2,i3);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(idx);
  return g;
})();
const tailOutGeo=tailGeo.clone();
const tailMesh=new T.Mesh(tailGeo,tailMat);
tailMesh.position.set(0,-0.03,-0.105);
tailMesh.castShadow=true;
tailMesh.frustumCulled=false;
body.add(tailMesh);
const tailOutMesh=new T.Mesh(tailOutGeo,outlineMat);
tailOutMesh.frustumCulled=false;
tailMesh.add(tailOutMesh);

const _spPts=[], _spRight=[], _spUp=[];
for(let i=0;i<=NT;i++){_spPts.push(new T.Vector3());_spRight.push(new T.Vector3());_spUp.push(new T.Vector3());}
const _qStep=new T.Quaternion(), _qAcc=new T.Quaternion(), _eul=new T.Euler(0,0,0,'YXZ');
const _vDir=new T.Vector3(), _vR=new T.Vector3(), _vU=new T.Vector3(), _vP=new T.Vector3();
const _qRig=new T.Quaternion(), _qHandW=new T.Quaternion(), _qElW=new T.Quaternion(), _qCaneWant=new T.Quaternion(), _qBladeSpin=new T.Quaternion(), _qPend=new T.Quaternion(), _qFace=new T.Quaternion(), _eulCane=new T.Euler(0,0,0,'YXZ'), _yAxis=new T.Vector3(0,1,0), _vDownY=new T.Vector3(0,-1,0), _mGrip=new T.Matrix4(), _vGx=new T.Vector3(), _vGy=new T.Vector3(), _vGz=new T.Vector3(), _vFaUp=new T.Vector3(), _vWirePt=new T.Vector3(), _vSaddle=new T.Vector3(), _vWireAxis=new T.Vector3();

function updateTailMesh(k, rootPitchComp=0){
  _qAcc.identity();
  _spPts[0].set(0,0,0);
  _spRight[0].set(1,0,0);
  _spUp[0].set(0,1,0);
  const segLen=TAIL_LEN/NT;
  for(let i=0;i<NT;i++){
    const N=tailNodes[i];
    const pitch=restPitch[i]*(1-0.48*k) + N.w*0.26 + (i===0 ? rootPitchComp : 0);
    const yaw  =restYaw[i]*(1-0.65*k)   + N.u*0.32;
    _eul.set(pitch, yaw, 0, 'YXZ');
    _qStep.setFromEuler(_eul);
    _qAcc.multiply(_qStep);
    _vDir.set(0,0,-1).applyQuaternion(_qAcc);
    _spPts[i+1].copy(_spPts[i]).addScaledVector(_vDir, segLen);
    _spRight[i+1].set(1,0,0).applyQuaternion(_qAcc);
    _spUp[i+1].set(0,1,0).applyQuaternion(_qAcc);
  }
  const pos=tailGeo.attributes.position.array;
  const out=tailOutGeo.attributes.position.array;
  const stride=TAIL_SEGS+1;
  const inkT=0.0105;
  for(let r=0;r<=TAIL_RINGS;r++){
    const t=r/TAIL_RINGS;
    const f=t*NT;
    const i0=Math.min(NT-1, Math.floor(f));
    const i1=i0+1, a=f-i0;
    _vP.lerpVectors(_spPts[i0], _spPts[i1], a);
    _vR.lerpVectors(_spRight[i0], _spRight[i1], a).normalize();
    _vU.lerpVectors(_spUp[i0], _spUp[i1], a).normalize();
    const rad=tailRadiusAt(t);
    const radOut=rad+inkT;
    for(let s=0;s<=TAIL_SEGS;s++){
      const ang=(s/TAIL_SEGS)*Math.PI*2;
      const ca=Math.cos(ang), sa=Math.sin(ang);
      const nx=_vR.x*ca + _vU.x*sa;
      const ny=_vR.y*ca + _vU.y*sa;
      const nz=_vR.z*ca + _vU.z*sa;
      const idx=(r*stride+s)*3;
      pos[idx]  =_vP.x + nx*rad;
      pos[idx+1]=_vP.y + ny*rad*0.95;
      pos[idx+2]=_vP.z + nz*rad;
      out[idx]  =_vP.x + nx*radOut;
      out[idx+1]=_vP.y + ny*radOut*0.95;
      out[idx+2]=_vP.z + nz*radOut;
    }
  }
  tailGeo.attributes.position.needsUpdate=true;
  tailGeo.computeVertexNormals();
  tailOutGeo.attributes.position.needsUpdate=true;
}
updateTailMesh(0);

// Dynamic Real-Time Sweeping Cane-Tip Ribbon Slash Trail (hugs the exact 3D arc of the golden hook!)
const TRAIL_MAX=26;
const trailBuf=[];
const trailPool=[];
for(let i=0;i<TRAIL_MAX+4;i++) trailPool.push({i:new T.Vector3(),o:new T.Vector3(),age:0});
function allocTrailNode(){return trailPool.length?trailPool.pop():{i:new T.Vector3(),o:new T.Vector3(),age:0};}
const trailTex=(()=>{
  const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');
  // U (x): 0 = leading cane hook edge (bright white-gold), 1 = trailing tail (smooth fade to 0)
  // V (y): 0 = inner hook base (soft), 1 = outer hook razor tip (bright crisp edge)
  const gx=g.createLinearGradient(0,0,128,0);
  gx.addColorStop(0.0,'rgba(255,252,220,0.95)');
  gx.addColorStop(0.25,'rgba(255,222,95,0.82)');
  gx.addColorStop(0.70,'rgba(255,176,36,0.32)');
  gx.addColorStop(1.0,'rgba(255,150,20,0.0)');
  g.fillStyle=gx;g.fillRect(0,0,128,64);
  // Soft inner edge feather so ribbon looks like a genuine Sly 2/3 luminous swipe
  g.globalCompositeOperation='destination-in';
  const gy=g.createLinearGradient(0,0,0,64);
  gy.addColorStop(0.0,'rgba(255,255,255,0.12)');
  gy.addColorStop(0.35,'rgba(255,255,255,0.78)');
  gy.addColorStop(0.90,'rgba(255,255,255,1.0)');
  gy.addColorStop(1.0,'rgba(255,255,255,0.45)');
  g.fillStyle=gy;g.fillRect(0,0,128,64);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
})();
const trailGeo=(()=>{
  const pos=new Float32Array(TRAIL_MAX*2*3);
  const uv=new Float32Array(TRAIL_MAX*2*2);
  const idx=[];
  for(let i=0;i<TRAIL_MAX-1;i++){
    const a=i*2, b=a+1, c=(i+1)*2, d=c+1;
    idx.push(a,b,c, b,d,c);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(idx);
  g.setDrawRange(0,0);
  return g;
})();
const trailMesh=new T.Mesh(trailGeo,new T.MeshBasicMaterial({map:trailTex,transparent:true,opacity:0.92,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}));
trailMesh.frustumCulled=false;
scene.add(trailMesh);
const _tIn=new T.Vector3(), _tOut=new T.Vector3();

function clearTrail(){while(trailBuf.length)trailPool.push(trailBuf.pop());trailGeo.setDrawRange(0,0);}
function updateTrail(dt, emitting){
  // Age out old trail samples smoothly (0.14s lifetime)
  for(let i=trailBuf.length-1;i>=0;i--){
    trailBuf[i].age+=dt;
    if(trailBuf[i].age>0.15){trailPool.push(trailBuf[i]); trailBuf.splice(i,1);}
  }
  if(emitting){
    caneInner.updateMatrixWorld(true);
    trailInnerPt.getWorldPosition(_tIn);
    trailOuterPt.getWorldPosition(_tOut);
    // Midpoint interpolation on large angular steps keeps the ribbon silky curved at any framerate!
    if(trailBuf.length>0){
      const prev=trailBuf[0];
      if(prev.o.distanceToSquared(_tOut) > 0.08){
        const mid=allocTrailNode();
        mid.i.copy(prev.i).lerp(_tIn,0.5);
        mid.o.copy(prev.o).lerp(_tOut,0.5);
        mid.age=dt*0.5;
        trailBuf.unshift(mid);
      }
    }
    const hd=allocTrailNode();
    hd.i.copy(_tIn); hd.o.copy(_tOut); hd.age=0;
    trailBuf.unshift(hd);
    while(trailBuf.length>TRAIL_MAX) trailPool.push(trailBuf.pop());
  }
  const n=trailBuf.length;
  if(n<2){trailGeo.setDrawRange(0,0);return;}
  const pos=trailGeo.attributes.position.array;
  const uv=trailGeo.attributes.uv.array;
  for(let k=0;k<n;k++){
    const s=trailBuf[k];
    const u=Math.min(1, Math.max(k/(n-1), s.age/0.15));
    const pIdx=k*6, uIdx=k*4;
    pos[pIdx]  =s.i.x; pos[pIdx+1]=s.i.y; pos[pIdx+2]=s.i.z;
    pos[pIdx+3]=s.o.x; pos[pIdx+4]=s.o.y; pos[pIdx+5]=s.o.z;
    uv[uIdx]   =u;     uv[uIdx+1] =0;
    uv[uIdx+2] =u;     uv[uIdx+3] =1;
  }
  trailGeo.attributes.position.needsUpdate=true;
  trailGeo.attributes.uv.needsUpdate=true;
  trailGeo.setDrawRange(0,(n-1)*6);
}

// Golden rooftop impact shockwave ring when landing a downward jump chop
const slamRing=new T.Mesh(
  new T.RingGeometry(.35,.72,32),
  new T.MeshBasicMaterial({color:0xffdc5c,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false})
);
slamRing.rotation.x=-Math.PI/2;
scene.add(slamRing);

// Procedural 1-2 Frame Comic Combat Smear Arc (crisp speed-streak flash on finishers, uppercuts, dive-slams & fast swings!)
const smearMesh=(()=>{
  const c=document.createElement('canvas'); c.width=256; c.height=128; const g=c.getContext('2d');
  const gx=g.createLinearGradient(0,0,256,0);
  gx.addColorStop(0.00,'rgba(255,215,75,0.0)');
  gx.addColorStop(0.32,'rgba(255,210,70,0.48)');
  gx.addColorStop(0.76,'rgba(255,248,196,0.92)');
  gx.addColorStop(0.95,'rgba(255,255,255,0.98)');
  gx.addColorStop(1.00,'rgba(255,255,255,0.0)');
  g.fillStyle=gx; g.fillRect(0,0,256,128);
  g.fillStyle='rgba(255,255,255,0.55)';
  g.fillRect(48, 12, 186, 10);
  g.fillRect(72, 34, 168, 7);
  g.fillRect(92, 62, 140, 5);
  g.globalCompositeOperation='destination-in';
  const gy=g.createLinearGradient(0,0,0,128);
  gy.addColorStop(0.0,'rgba(255,255,255,0.15)');
  gy.addColorStop(0.28,'rgba(255,255,255,1.0)');
  gy.addColorStop(0.78,'rgba(255,255,255,0.65)');
  gy.addColorStop(1.0,'rgba(255,255,255,0.0)');
  g.fillStyle=gy; g.fillRect(0,0,256,128);
  const tex=new T.CanvasTexture(c); tex.encoding=T.sRGBEncoding;
  const SEGS=16, pos=[], uv=[], idx=[];
  for(let i=0;i<=SEGS;i++){
    const u=i/SEGS;
    const ang=-1.28 + u*2.56;
    const ca=Math.cos(ang), sa=Math.sin(ang);
    const rIn=0.58 + (1-u)*0.22, rOut=1.88 - Math.pow(1-u,2)*0.32;
    pos.push(sa*rIn, 0, ca*rIn,  sa*rOut, 0, ca*rOut);
    uv.push(u, 1,  u, 0);
  }
  for(let i=0;i<SEGS;i++){const k=i*2; idx.push(k,k+1,k+2, k+1,k+3,k+2);}
  const geo=new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  const mat=new T.MeshBasicMaterial({map:tex,color:0xffdf68,transparent:true,opacity:0,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false});
  const m=new T.Mesh(geo,mat);
  m.visible=false; rig.add(m);
  return m;
})();
function triggerSmear(kind){
  G.smearKind=kind;
  G.smearDur = (kind==='fin'||kind==='dive') ? 0.102 : (kind==='back' ? 0.078 : 0.072);
  G.smearT = G.smearDur;
  smearMesh.visible = true;
  const col = G.P.upg.shock ? 0x76ecff
    : (kind==='up' ? 0xffb848
    : (kind==='fin'||kind==='dive' ? 0xfff099
    : (kind==='back' ? 0xffcf48 : 0xffe478)));
  smearMesh.material.color.setHex(col);
  smearMesh.scale.set(1,1,1);
  if(kind==='fin'){
    smearMesh.position.set(0.06, 1.28, 0.38);
    smearMesh.rotation.set(0.18, 0, Math.PI*0.5);
    smearMesh.scale.set(1.34, 1.34, 1.34);
  } else if(kind==='up'){
    smearMesh.position.set(0.08, 1.12, 0.42);
    smearMesh.rotation.set(-0.22, Math.PI, -Math.PI*0.5);
    smearMesh.scale.set(1.18, 1.18, 1.18);
  } else if(kind==='dive'){
    smearMesh.position.set(0, 0.36, 0.15);
    smearMesh.rotation.set(0, 0, 0);
    smearMesh.scale.set(1.56, 1.56, 1.56);
  } else if(kind==='back'){
    smearMesh.position.set(0, 1.06, 0.28);
    smearMesh.rotation.set(0.14, 0.44, 0.24);
    smearMesh.scale.set(-1.18, 1.18, 1.18);
  } else {
    smearMesh.position.set(0, 1.05, 0.26);
    smearMesh.rotation.set(0.14, -0.44, -0.22);
    smearMesh.scale.set(1.12, 1.12, 1.12);
  }
  G.smearBaseY = smearMesh.rotation.y;
}

// Comic golden impact starburst on cane target hits!
const hitStarTex=(()=>{
  const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');
  g.translate(64,64);
  g.fillStyle='#fff6c8';g.strokeStyle='#ff9a1a';g.lineWidth=4;
  g.beginPath();
  for(let i=0;i<16;i++){
    const r=i%2===0?56:20, a=(i/16)*Math.PI*2;
    if(i===0)g.moveTo(Math.cos(a)*r,Math.sin(a)*r);else g.lineTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  g.closePath();g.fill();g.stroke();
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
})();
const hitSpark=new T.Sprite(new T.SpriteMaterial({map:hitStarTex,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));
hitSpark.scale.setScalar(0.1);
scene.add(hitSpark);

// Pre-allocated zero-GC 3D radial impact spark pool (28 lightweight wedges for crisp cane hit bursts at 60 FPS!)
const IMPACT_SPARK_N = 28;
const impactSparkGeo = new T.OctahedronGeometry(0.085, 0);
const impactSparks = [];
let impactSparkCursor = 0;
for(let i=0;i<IMPACT_SPARK_N;i++){
  const m = new T.Mesh(impactSparkGeo, new T.MeshBasicMaterial({
    color:0xffe478, transparent:true, opacity:0, blending:T.AdditiveBlending, depthWrite:false
  }));
  m.visible = false;
  m.frustumCulled = false;
  scene.add(m);
  impactSparks.push({m, vx:0, vy:0, vz:0, age:0, dur:0, s0:1});
}
function spawnImpactSparks(x, y, z, hexCol=0xffe478, count=8, spd=6.2, s0=1.0){
  const n = G.isLowGfx && G.isLowGfx() ? Math.max(4, Math.ceil(count * 0.55)) : count;
  for(let i=0;i<n;i++){
    const sp = impactSparks[impactSparkCursor];
    impactSparkCursor = (impactSparkCursor + 1) % IMPACT_SPARK_N;
    const az = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
    const el = -0.18 + Math.random() * 1.15;
    const v = spd * (0.58 + Math.random() * 0.72);
    const ch = Math.cos(el);
    sp.vx = Math.cos(az) * ch * v;
    sp.vy = Math.sin(el) * v + 1.6;
    sp.vz = Math.sin(az) * ch * v;
    sp.age = 0;
    sp.dur = 0.22 + Math.random() * 0.14;
    sp.s0 = s0 * (0.75 + Math.random() * 0.55);
    sp.m.position.set(x, y, z);
    sp.m.material.color.setHex(hexCol);
    sp.m.material.opacity = 1.0;
    sp.m.scale.set(sp.s0 * 0.7, sp.s0 * 0.7, sp.s0 * 2.2);
    sp.m.rotation.set(Math.random()*6.28, az, Math.random()*6.28);
    sp.m.visible = true;
  }
}
function updateImpactSparks(dt){
  for(let i=0;i<IMPACT_SPARK_N;i++){
    const sp = impactSparks[i];
    if(!sp.m.visible) continue;
    sp.age += dt;
    if(sp.age >= sp.dur){
      sp.m.visible = false;
      sp.m.material.opacity = 0;
      continue;
    }
    const u = sp.age / sp.dur;
    sp.vy -= 18.5 * dt;
    const drag = Math.exp(-3.4 * dt);
    sp.vx *= drag; sp.vz *= drag;
    sp.m.position.x += sp.vx * dt;
    sp.m.position.y += sp.vy * dt;
    sp.m.position.z += sp.vz * dt;
    sp.m.rotation.x += dt * 11;
    sp.m.rotation.y += dt * 9;
    const k = (1 - u) * sp.s0;
    sp.m.scale.set(k * 0.65, k * 0.65, k * (2.3 - u * 1.2));
    sp.m.material.opacity = (1 - u * u) * 0.96;
  }
}
function clearImpactSparks(){
  for(let i=0;i<IMPACT_SPARK_N;i++){
    impactSparks[i].m.visible = false;
    impactSparks[i].m.material.opacity = 0;
  }
}

// Soft landing & braking dust puff ring
const dustRing=new T.Mesh(
  new T.RingGeometry(.18,.48,20),
  new T.MeshBasicMaterial({color:0xe8e0f0,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false})
);
dustRing.rotation.x=-Math.PI/2;
scene.add(dustRing);

// Airborne Ground-Drop Shadow Reticle (soft shadow disc + cyan catch ring for crystal-clear depth perception!)
const dropShadow=(()=>{
  const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');
  const rg=g.createRadialGradient(32,32,4,32,32,30);
  rg.addColorStop(0,'rgba(10,8,24,0.72)');rg.addColorStop(0.65,'rgba(14,10,32,0.34)');rg.addColorStop(1,'rgba(14,10,32,0)');
  g.fillStyle=rg;g.fillRect(0,0,64,64);
  const m=new T.Mesh(new T.PlaneGeometry(1.15,1.15), new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:0,depthWrite:false}));
  m.rotation.x=-Math.PI/2; m.visible=false; scene.add(m); return m;
})();
const dropRing=new T.Mesh(
  new T.RingGeometry(0.28,0.42,24),
  new T.MeshBasicMaterial({color:0x64dcff,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
);
dropRing.rotation.x=-Math.PI/2; dropRing.visible=false; scene.add(dropRing);

// Wingtip needle lines hidden so paraglider silhouette stays clean & authentic
function makeWingTrail(){
  const g=new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(6),3));
  g.setDrawRange(0,0);
  const m=new T.Line(g, new T.LineBasicMaterial({color:0x9ee8ff,transparent:true,opacity:0}));
  m.visible=false; m.frustumCulled=false;
  return {mesh:m, geo:g, pts:[]};
}
const wingTrailL=makeWingTrail(), wingTrailR=makeWingTrail();
function updateWingTrail(){}

// Binocucom Clue-Bottle Sonar Visuals (expanding emerald pulse ring + distant bottle sky-beacon!)
const sonarRing=new T.Mesh(
  new T.RingGeometry(0.45,0.85,32),
  new T.MeshBasicMaterial({color:0x58ff9c,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
);
sonarRing.rotation.x=-Math.PI/2; scene.add(sonarRing);
const sonarBeacon=new T.Mesh(
  new T.CylinderGeometry(0.28,0.44,34,12,1,true),
  new T.MeshBasicMaterial({color:0x52ff98,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,fog:false})
);
sonarBeacon.visible=false; scene.add(sonarBeacon);

// Golden Cane Surge Aura Sprite attached to cane hook tip!
const surgeAura=new T.Sprite(new T.SpriteMaterial({map:sparkleTex,color:0xffd844,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));
surgeAura.scale.setScalar(0.95);
trailOuterPt.add(surgeAura);

// Smoke Bomb Clouds, Lure Coins, Confusion '?' Icon & Binocucom Holographic Target Tags!
const smokeClouds=[], lureCoins=[], tagMarkers=[];
const smokePuffTex=(()=>{
  const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');
  const rg=g.createRadialGradient(32,32,4,32,32,30);
  rg.addColorStop(0,'rgba(176,120,255,0.82)');rg.addColorStop(0.5,'rgba(92,42,156,0.52)');rg.addColorStop(1,'rgba(36,16,74,0)');
  g.fillStyle=rg;g.fillRect(0,0,64,64);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
})();
const smokeRing=new T.Mesh(
  new T.RingGeometry(0.4,0.85,28),
  new T.MeshBasicMaterial({color:0xb876ff,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
);
smokeRing.rotation.x=-Math.PI/2; scene.add(smokeRing);
const radioRing=new T.Mesh(
  new T.RingGeometry(0.32, 0.62, 24),
  new T.MeshBasicMaterial({color:0xff4438,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
);
radioRing.rotation.x=-Math.PI/2; scene.add(radioRing);
const lureRing=new T.Mesh(
  new T.RingGeometry(0.35,0.68,28),
  new T.MeshBasicMaterial({color:0xffdc58,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
);
lureRing.rotation.x=-Math.PI/2; scene.add(lureRing);
const confuseTex=(()=>{
  const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');
  g.fillStyle='#ffe048';g.strokeStyle='#14101e';g.lineWidth=6;g.font='bold 48px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
  g.strokeText('?',32,34); g.fillText('?',32,34);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
})();
const confuseMat=new T.SpriteMaterial({map:confuseTex,transparent:true,depthTest:false});
const tagDiaGeo=new T.OctahedronGeometry(0.34, 0);
const tagDiaMat=new T.MeshBasicMaterial({color:0x64ffa8,wireframe:false,transparent:true,opacity:0.88,depthTest:false});

rig.traverse(o=>{if(o.isMesh)o.receiveShadow=false});


  Object.assign(G, {
    sCol, FM, buildLoft, toFaceted,
    blue, blueD, torsoMat, gloveBlueM, woodM,
    furUpperM, furLightM, maskBlackM, fur, furD, furL, blk, red, white, goldM, goldEdgeM, earDarkM,
    G3, addPart, S, B,
    player, rig, body, slyBarrel, ballAura,
    upperTorso, chest, chestVisuals,
    head, eyeMatL, eyeMatR, eyeMeshes, brows, ears, maskTies,
    legs, legL, legR, arms, armL, armR,
    cane, caneInner, caneBackSlot, trailInnerPt, trailOuterPt, hookSaddlePt,
    gliderGroup, gliderCanopyMesh, wingTipL, wingTipR,
    NT, restPitch, restYaw, tailNodes, updateTailMesh,
    trailGeo, trailBuf, trailMesh, clearTrail, updateTrail,
    slamRing, smearMesh, triggerSmear,
    hitSpark, spawnImpactSparks, updateImpactSparks, clearImpactSparks, dustRing, dropShadow, dropRing, sonarBeacon, smokePuffTex, confuseMat,
    wingTrailL, wingTrailR, updateWingTrail,
    sonarRing, smokeRing, lureRing, surgeAura,
    smokeClouds, lureCoins, tagMarkers, tagDiaGeo, tagDiaMat,
    radioRing,
    _vDir, _vR, _vU, _vP, _qRig, _qHandW, _qElW, _qCaneWant, _qBladeSpin, _qPend, _qFace, _eulCane, _yAxis, _vDownY, _mGrip, _vGx, _vGy, _vGz, _vFaUp, _vWirePt, _vSaddle, _vWireAxis,
  });
}
