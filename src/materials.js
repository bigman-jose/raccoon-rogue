// Raccoon Rogue — Cel-Shaded Materials, Moon-Rim Shader & Cached Procedural Textures
export function initMaterials(G) {
  const { T } = G;

// 4-Step Comic-Book Cel Shading Gradient Map (capped at 222 so lit slate rooftops stay rich & readable, never chalky white!)
const celGrad4=(()=>{
  const data=new Uint8Array([64,66,80,255, 118,120,136,255, 172,174,188,255, 222,224,232,255]);
  const t=new T.DataTexture(data, 4, 1, T.RGBAFormat);
  t.minFilter=T.NearestFilter; t.magFilter=T.NearestFilter; t.generateMipmaps=false; t.needsUpdate=true;
  return t;
})();
function applyMoonRim(mat, strength=0.34){
  mat.customProgramCacheKey=()=>'toonRim_'+Math.round(strength*100);
  mat.onBeforeCompile=(sh)=>{
    sh.fragmentShader=sh.fragmentShader.replace(
      'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
      `float _rimN = 1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0);
       float _rimB = smoothstep(0.56, 0.74, _rimN);
       outgoingLight += vec3(0.20, 0.38, 0.85) * _rimB * ${strength.toFixed(2)};
       gl_FragColor = vec4( outgoingLight, diffuseColor.a );`
    );
  };
  return mat;
}
const M=(c,r=.7,m=0)=>applyMoonRim(new T.MeshToonMaterial({color:c,gradientMap:celGrad4}), 0.12);
const outlineMat=new T.MeshBasicMaterial({color:0x14121e,side:T.BackSide});
function addInkOutline(meshObj, thickness=0.0085){
  const g=meshObj.geometry.clone();
  g.computeVertexNormals();
  const pos=g.attributes.position, norm=g.attributes.normal;
  const map=new Map();
  for(let i=0;i<pos.count;i++){
    const key=Math.round(pos.getX(i)*2000)+','+Math.round(pos.getY(i)*2000)+','+Math.round(pos.getZ(i)*2000);
    let acc=map.get(key);
    if(!acc){acc=[0,0,0];map.set(key,acc);}
    acc[0]+=norm.getX(i);acc[1]+=norm.getY(i);acc[2]+=norm.getZ(i);
  }
  for(let i=0;i<pos.count;i++){
    const key=Math.round(pos.getX(i)*2000)+','+Math.round(pos.getY(i)*2000)+','+Math.round(pos.getZ(i)*2000);
    const acc=map.get(key);
    const l=Math.hypot(acc[0],acc[1],acc[2])||1;
    pos.setXYZ(i, pos.getX(i)+(acc[0]/l)*thickness, pos.getY(i)+(acc[1]/l)*thickness, pos.getZ(i)+(acc[2]/l)*thickness);
  }
  pos.needsUpdate=true;
  const out=new T.Mesh(g,outlineMat);
  out.castShadow=false;out.receiveShadow=false;
  meshObj.add(out);
  return out;
}
// Moody Nocturnal Parisian Slate-Tile Rooftop (3 cached GPU materials instead of 50 duplicate textures!)
const slateCanvas=(()=>{
  const c=document.createElement('canvas'); c.width=128; c.height=128; const g=c.getContext('2d');
  g.fillStyle='#2b3248'; g.fillRect(0,0,128,128);
  const tones=['#303850','#282f44','#353e58','#252b3f'];
  for(let r=0;r<4;r++){
    const off=(r%2)*16;
    for(let k=-1;k<5;k++){
      g.fillStyle=tones[(r*3+k+4)%4];
      g.fillRect(k*32+off+1, r*32+1, 30, 30);
    }
  }
  g.strokeStyle='rgba(12,11,24,0.52)'; g.lineWidth=2;
  for(let r=0;r<=4;r++){g.beginPath();g.moveTo(0,r*32);g.lineTo(128,r*32);g.stroke();}
  for(let r=0;r<4;r++){
    const off=(r%2)*16;
    for(let k=0;k<5;k++){g.beginPath();g.moveTo(k*32+off,r*32);g.lineTo(k*32+off,(r+1)*32);g.stroke();}
  }
  return c;
})();
const _slateMatCache={};
function makeSlateDeckMat(w, d){
  const rx = Math.max(1, Math.min(8, Math.round(w/6)));
  const ry = Math.max(1, Math.min(8, Math.round(d/6)));
  const key = rx+'x'+ry;
  if(_slateMatCache[key]) return _slateMatCache[key];
  const t=new T.CanvasTexture(slateCanvas); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(rx, ry); t.encoding=T.sRGBEncoding; t.anisotropy=2;
  const mat = applyMoonRim(new T.MeshToonMaterial({map:t,gradientMap:celGrad4}), 0.08);
  _slateMatCache[key]=mat;
  return mat;
}
function makeVaultFloorMat(baseHex, accentHex, w, d){
  const c=document.createElement('canvas'); c.width=128; c.height=128; const g=c.getContext('2d');
  g.fillStyle=baseHex; g.fillRect(0,0,128,128);
  g.fillStyle='rgba(255,255,255,0.06)'; g.fillRect(0,0,64,64); g.fillRect(64,64,64,64);
  g.strokeStyle=accentHex; g.globalAlpha=0.22; g.lineWidth=3; g.strokeRect(2,2,124,124);
  g.beginPath(); g.moveTo(64,0); g.lineTo(64,128); g.moveTo(0,64); g.lineTo(128,64); g.stroke();
  const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(Math.max(2,Math.round(w/2.2)), Math.max(2,Math.round(d/2.2))); t.encoding=T.sRGBEncoding;
  return applyMoonRim(new T.MeshToonMaterial({map:t,gradientMap:celGrad4}), 0.14);
}

// Crisp moonlit limestone parapets framing darker slate roofs so every walkable ledge reads instantly!
const parapetCopingM = M(0x6b7699, .78), corniceTrimM = M(0x363b54, .82), finialStoneM = M(0x7d88ab, .74);
const tunnelWallM = M(0x2b2944, .88), tunnelRibM = M(0x474566, .80), tunnelArchM = M(0x5e5c7c, .76);

// Moody Sly 2 Parisian Haussmann Facades (Cached per color+tile -> 90% fewer GPU textures + subtle ~22% warm amber windows!)
const _facadeCanvasCache={}, _facadeMatCache={};
function getFacadeCanvas(col, isSkyline=false){
  const k = col + (isSkyline ? '_sky' : '');
  if(_facadeCanvasCache[k]) return _facadeCanvasCache[k];
  const c=document.createElement('canvas'); c.width=256; c.height=256; const g=c.getContext('2d');
  g.fillStyle=col; g.fillRect(0,0,256,256);
  // Subtle stone courses (quiet architectural texture that never fights gameplay!)
  g.fillStyle='rgba(255,240,210,0.035)';
  for(let r=0;r<8;r++) if(r%2===0) g.fillRect(0, r*32, 256, 32);
  g.strokeStyle='rgba(12,10,24,0.24)'; g.lineWidth=2;
  for(let r=0;r<8;r++){g.beginPath(); g.moveTo(0,r*32); g.lineTo(256,r*32); g.stroke();}
  // Deterministic sparse warm amber windows (~22% playable, ~9% distant skyline -> zero neon-yellow checkerboard slop!)
  let seed = 0; for(let i=0;i<k.length;i++) seed = (seed*31 + k.charCodeAt(i))|0;
  const rnd=()=>{seed=(seed*1664525 + 1013904223)|0; return ((seed>>>0)%1000)/1000;};
  const litProb = isSkyline ? 0.09 : 0.22;
  for(let i=0;i<4;i++){
    for(let j=0;j<4;j++){
      const wx=16+i*64, wy=14+j*64, ww=32, wh=38;
      if(!isSkyline){
        g.fillStyle='rgba(14,12,26,0.42)'; g.fillRect(wx-5, wy+6, 5, wh-6); g.fillRect(wx+ww, wy+6, 5, wh-6);
      }
      if(rnd() < litProb){
        const wg=g.createLinearGradient(wx, wy, wx, wy+wh);
        wg.addColorStop(0, isSkyline ? '#c89248' : '#dfaa56');
        wg.addColorStop(1, isSkyline ? '#6a4224' : '#8a522c');
        g.fillStyle=wg;
      } else {
        g.fillStyle=isSkyline ? '#14132a' : '#1b1a36';
      }
      g.beginPath();
      g.arc(wx+ww/2, wy+11, ww/2, Math.PI, 0);
      g.lineTo(wx+ww, wy+wh); g.lineTo(wx, wy+wh); g.closePath(); g.fill();
      g.strokeStyle='#141226'; g.lineWidth=2; g.stroke();
      if(!isSkyline){
        g.fillStyle='#1d1b30'; g.fillRect(wx-3, wy+wh-6, ww+6, 3);
      }
    }
  }
  _facadeCanvasCache[k]=c;
  return c;
}
function facade(col,w,h,isSkyline=false){
  const rx = isSkyline ? Math.max(1, Math.min(3, Math.round(w/14))) : Math.max(1, Math.min(5, Math.round(w/12)));
  const ry = isSkyline ? Math.max(2, Math.min(6, Math.round(h/16))) : Math.max(1, Math.min(5, Math.round(h/13)));
  const key = col+'_'+rx+'x'+ry+(isSkyline?'_s':'');
  if(_facadeMatCache[key]) return _facadeMatCache[key];
  const t=new T.CanvasTexture(getFacadeCanvas(col, isSkyline));
  t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(rx, ry); t.encoding=T.sRGBEncoding; t.anisotropy=2;
  const mat = isSkyline
    ? new T.MeshLambertMaterial({map:t})
    : applyMoonRim(new T.MeshToonMaterial({map:t,gradientMap:celGrad4}), 0.08);
  _facadeMatCache[key]=mat;
  return mat;
}

function makeCooperCrestTex(bgHex='#e8b828'){
  const c=document.createElement('canvas'); c.width=256; c.height=160; const g2=c.getContext('2d');
  g2.fillStyle=bgHex; g2.beginPath(); g2.ellipse(128,80,118,68,0,0,Math.PI*2); g2.fill();
  g2.lineWidth=8; g2.strokeStyle='#141224'; g2.stroke();
  g2.save(); g2.translate(48, 42); g2.scale(0.80, 0.80);
  g2.fillStyle='#ffffff';
  g2.beginPath(); g2.moveTo(0.3,38.6); g2.lineTo(199.7,38.6); g2.quadraticCurveTo(163.5,81,100,95.7); g2.quadraticCurveTo(36.5,81,0.3,38.6); g2.closePath(); g2.fill();
  g2.fillStyle='#0208b4';
  g2.beginPath(); g2.moveTo(0,0.3); g2.lineTo(43,14.2); g2.quadraticCurveTo(100,-8.3,157,14.2); g2.lineTo(200,0.3); g2.lineTo(186.6,28.4); g2.lineTo(199.7,38.6); g2.quadraticCurveTo(165,69.5,121.5,76.4); g2.lineTo(100,67.6); g2.lineTo(78.5,76.4); g2.quadraticCurveTo(35,69.5,0.3,38.6); g2.lineTo(13.4,28.4); g2.closePath(); g2.fill();
  g2.fillStyle='#ffffff';
  g2.beginPath(); g2.moveTo(16.1,43.2); g2.lineTo(39.5,37.0); g2.lineTo(77.2,68.1); g2.quadraticCurveTo(44.6,61.3,16.1,43.2); g2.closePath(); g2.fill();
  g2.beginPath(); g2.moveTo(183.9,43.2); g2.lineTo(160.5,37.0); g2.lineTo(122.8,68.1); g2.quadraticCurveTo(155.4,61.3,183.9,43.2); g2.closePath(); g2.fill();
  g2.fillStyle='#0208b4';
  g2.beginPath(); g2.moveTo(90.6,79.8); g2.quadraticCurveTo(100,77.2,109.4,79.8); g2.quadraticCurveTo(104.5,86.2,100,88.2); g2.quadraticCurveTo(95.5,86.2,90.6,79.8); g2.closePath(); g2.fill();
  g2.restore();
  const tx=new T.CanvasTexture(c); tx.encoding=T.sRGBEncoding;
  return tx;
}

const sparkleTex=(()=>{
  const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');
  const rg=g.createRadialGradient(64,64,1,64,64,58);
  rg.addColorStop(0.00,'rgba(245,253,255,1.00)');
  rg.addColorStop(0.20,'rgba(130,214,255,0.78)');
  rg.addColorStop(0.55,'rgba(42,140,255,0.26)');
  rg.addColorStop(1.00,'rgba(16,96,255,0.00)');
  g.fillStyle=rg;g.fillRect(0,0,128,128);
  // Subtle diagonal secondary rays
  g.save();g.translate(64,64);g.rotate(Math.PI/4);
  g.fillStyle='rgba(210,245,255,0.42)';
  g.beginPath();
  g.moveTo(0,-30);g.quadraticCurveTo(2.5,-3,30,0);g.quadraticCurveTo(2.5,3,0,30);
  g.quadraticCurveTo(-2.5,3,-30,0);g.quadraticCurveTo(-2.5,-3,0,-30);g.closePath();
  g.fill();
  g.restore();
  // Crisp 4-point Cooper star core
  g.fillStyle='#f4fcff';
  g.beginPath();
  g.moveTo(64,10);g.quadraticCurveTo(67.5,60.5,118,64);g.quadraticCurveTo(67.5,67.5,64,118);
  g.quadraticCurveTo(60.5,67.5,10,64);g.quadraticCurveTo(60.5,60.5,64,10);g.closePath();
  g.fill();
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;return t;
})();

function makePaintingTex(kind){
  const c = document.createElement('canvas'); c.width = 160; c.height = 200; const g = c.getContext('2d');
  if(kind === 0){
    // "La Mona Raccoon" — nocturnal Renaissance portrait!
    const bg = g.createLinearGradient(0,0,0,200); bg.addColorStop(0,'#2e4648'); bg.addColorStop(1,'#182628');
    g.fillStyle = bg; g.fillRect(0,0,160,200);
    g.fillStyle = '#203c94'; g.beginPath(); g.ellipse(80,175,54,48,0,0,Math.PI*2); g.fill();
    g.fillStyle = '#8e8c98'; g.beginPath(); g.ellipse(80,96,36,42,0,0,Math.PI*2); g.fill();
    g.fillStyle = '#1d1c28'; g.fillRect(46,78,68,20);
    g.fillStyle = '#f0ece4'; g.beginPath(); g.arc(64,88,7,0,Math.PI*2); g.arc(96,88,7,0,Math.PI*2); g.fill();
    g.fillStyle = '#3858c8'; g.beginPath(); g.arc(80,58,34,Math.PI,0); g.fill();
    g.fillStyle = '#e8b628'; g.beginPath(); g.moveTo(64,134); g.lineTo(96,134); g.lineTo(80,154); g.closePath(); g.fill();
  } else if(kind === 1){
    // "Starry Paris Night" — swirling indigo sky & golden harvest moon!
    g.fillStyle = '#121844'; g.fillRect(0,0,160,200);
    g.strokeStyle = '#4aa8ff'; g.lineWidth = 5;
    for(let i=0;i<4;i++){g.beginPath(); g.arc(46+i*24, 60+(i%2)*28, 22, 0, Math.PI*1.5); g.stroke();}
    g.fillStyle = '#ffe278'; g.beginPath(); g.arc(122,42,20,0,Math.PI*2); g.fill();
    g.fillStyle = '#0c0d1f'; g.fillRect(0,136,160,64);
    g.beginPath(); g.moveTo(64,136); g.lineTo(80,72); g.lineTo(96,136); g.closePath(); g.fill();
  } else if(kind === 2){
    // "The Golden Cooper Cane" — royal velvet still-life!
    g.fillStyle = '#4c1428'; g.fillRect(0,0,160,200);
    g.strokeStyle = '#f0c030'; g.lineWidth = 10; g.lineCap = 'round';
    g.beginPath(); g.moveTo(56,170); g.lineTo(98,58); g.arc(80,54,20,-0.2,Math.PI*1.25,true); g.stroke();
    g.fillStyle = '#62f0ff'; g.beginPath(); g.arc(80,44,8,0,Math.PI*2); g.fill();
  } else {
    // "Inspector Foxx" — vivid cobalt & orange Interpol portrait!
    g.fillStyle = '#1f2848'; g.fillRect(0,0,160,200);
    g.fillStyle = '#d8a848'; g.beginPath(); g.ellipse(80,178,52,44,0,0,Math.PI*2); g.fill();
    g.fillStyle = '#1f3eb8'; g.beginPath(); g.ellipse(80,82,42,46,0,0,Math.PI*2); g.fill();
    g.fillStyle = '#e46b24'; g.beginPath(); g.ellipse(80,96,30,34,0,0,Math.PI*2); g.fill();
    g.fillStyle = '#f9e7cc'; g.beginPath(); g.ellipse(80,114,22,16,0,0,Math.PI*2); g.fill();
    g.fillStyle = '#42f4ff'; g.fillRect(42,152,76,8);
  }
  g.strokeStyle = '#e6b82e'; g.lineWidth = 10; g.strokeRect(5,5,150,190);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
  return new T.MeshBasicMaterial({map:t});
}

// 2. Striped Parisian Café Awnings tucked along upper building facades (10 awnings!)
function makeAwningMat(c1,c2){
  const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');
  for(let i=0;i<8;i++){g.fillStyle=i%2?c1:c2;g.fillRect(i*16,0,16,64);}
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;
  return applyMoonRim(new T.MeshToonMaterial({map:t,gradientMap:celGrad4,side:T.DoubleSide}), 0.20);
}
const awnRedM=makeAwningMat('#a83244','#efe6cf'), awnTealM=makeAwningMat('#2c7a7e','#efe6cf'), awnPurpM=makeAwningMat('#7d248a','#f0d6ff');

const ironM=M(0x232838,.55,.45), ironLightM=M(0x46506e,.5,.4);
const spireGoldM=M(0xe6b832,.35,.65);

  Object.assign(G, {
    celGrad4, applyMoonRim, M, outlineMat, addInkOutline,
    slateCanvas, makeSlateDeckMat, makeVaultFloorMat,
    parapetCopingM, corniceTrimM, finialStoneM,
    tunnelWallM, tunnelRibM, tunnelArchM,
    getFacadeCanvas, facade, makeCooperCrestTex,
    sparkleTex, makePaintingTex,
    makeAwningMat, awnRedM, awnTealM, awnPurpM,
    ironM, ironLightM, spireGoldM,
  });
}
