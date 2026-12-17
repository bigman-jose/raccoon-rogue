// Sloppy Sly — Procedural Web Audio SFX Synthesizer & YouTube BGM Controller
export const $ = id => document.getElementById(id);
export function say(t) { const el = $('msg'); if (el) el.textContent = t; }

// ---------- Procedural Web Audio SFX + YouTube Background Music (Sly 2 Main Theme) ----------
const SFX=(()=>{
  const SFX_KEY='rr_sfx_vol';
  let sfxVol=100;
  try{
    const saved=Number(localStorage.getItem(SFX_KEY));
    if(Number.isFinite(saved)) sfxVol=Math.max(0,Math.min(100,Math.round(saved)));
  }catch(_){}
  let ctx=null, masterGain=null, noiseBuf=null, windGain=null, windFilter=null, zipGain=null, zipFilter=null, ambGain=null, rainGain=null, rainWant=false, pulseT=0, unlocked=false;
  function init(){
    if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return;}
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    try{
      ctx=new AC();
      masterGain=ctx.createGain();
      masterGain.gain.value=sfxVol/100;
      masterGain.connect(ctx.destination);
      // Pre-build 1.5s white-noise buffer for swooshes, footsteps & glider wind
      const len=Math.floor(ctx.sampleRate*1.5);
      noiseBuf=ctx.createBuffer(1,len,ctx.sampleRate);
      const d=noiseBuf.getChannelData(0);
      for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
      // Continuous soft paraglider wind bed (gain = 0 until gliding)
      const wSrc=ctx.createBufferSource();wSrc.buffer=noiseBuf;wSrc.loop=true;
      windFilter=ctx.createBiquadFilter();windFilter.type='bandpass';windFilter.frequency.value=520;windFilter.Q.value=1.4;
      windGain=ctx.createGain();windGain.gain.value=0;
      wSrc.connect(windFilter);windFilter.connect(windGain);windGain.connect(masterGain);
      wSrc.start();
      // Continuous metallic cane-hook zipline slide bed (gain = 0 until sliding on angled wire)
      const zSrc=ctx.createBufferSource();zSrc.buffer=noiseBuf;zSrc.loop=true;
      zipFilter=ctx.createBiquadFilter();zipFilter.type='bandpass';zipFilter.frequency.value=1850;zipFilter.Q.value=4.5;
      zipGain=ctx.createGain();zipGain.gain.value=0;
      zSrc.connect(zipFilter);zipFilter.connect(zipGain);zipGain.connect(masterGain);
      zSrc.start();
      // Gentle nocturnal Parisian rooftop breeze bed
      const aSrc=ctx.createBufferSource();aSrc.buffer=noiseBuf;aSrc.loop=true;
      const aFil=ctx.createBiquadFilter();aFil.type='lowpass';aFil.frequency.value=260;
      ambGain=ctx.createGain();ambGain.gain.value=0.012;
      aSrc.connect(aFil);aFil.connect(ambGain);ambGain.connect(masterGain);
      aSrc.start();
      // Soft Parisian nocturnal rain drizzle bed (gain = 0 until Midnight Rain enabled)
      const rSrc=ctx.createBufferSource();rSrc.buffer=noiseBuf;rSrc.loop=true;
      const rFil=ctx.createBiquadFilter();rFil.type='bandpass';rFil.frequency.value=1650;rFil.Q.value=0.7;
      rainGain=ctx.createGain();rainGain.gain.value=rainWant?0.028:0;
      rSrc.connect(rFil);rFil.connect(rainGain);rainGain.connect(masterGain);
      rSrc.start();
      unlocked=true;
    }catch(_){}
  }
  function setVolume(pct, persist=true){
    const n=Math.max(0,Math.min(100,Math.round(Number(pct)||0)));
    sfxVol=n;
    if(masterGain && ctx){
      masterGain.gain.setTargetAtTime(sfxVol/100, ctx.currentTime, 0.025);
    }
    if(persist){
      try{localStorage.setItem(SFX_KEY, String(sfxVol));}catch(_){}
    }
  }
  function tone(f0,f1,dur,type='sine',vol=0.14,delay=0){
    if(!ctx||!masterGain||ctx.state!=='running')return;
    const t0=ctx.currentTime+delay, o=ctx.createOscillator(), g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t0+dur);
    g.gain.setValueAtTime(0.0001,t0);g.gain.linearRampToValueAtTime(vol,t0+Math.min(0.015,dur*0.25));
    g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
    o.connect(g);g.connect(masterGain);o.start(t0);o.stop(t0+dur+0.02);
  }
  const jit=(a=0.06)=>1 + (Math.random()*2 - 1)*a;
  function noise(dur,f0,f1,q=1.8,vol=0.14,delay=0){
    if(!ctx||!masterGain||ctx.state!=='running'||!noiseBuf)return;
    const t0=ctx.currentTime+delay, s=ctx.createBufferSource(), f=ctx.createBiquadFilter(), g=ctx.createGain();
    s.buffer=noiseBuf;f.type='bandpass';f.Q.value=q;
    f.frequency.setValueAtTime(f0,t0);f.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t0+dur);
    g.gain.setValueAtTime(0.0001,t0);g.gain.linearRampToValueAtTime(vol,t0+dur*0.18);
    g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
    s.connect(f);f.connect(g);g.connect(masterGain);s.start(t0,Math.random()*0.6,dur+0.02);
  }
  return {
    unlock:init,
    getContext:()=>{init();return ctx;},
    setVolume,
    getVolume:()=>sfxVol,
    jump(){init();tone(210,430,0.13,'triangle',0.12);noise(0.09,600,1400,1.5,0.05);},
    flip(){init();tone(300,660,0.15,'sine',0.11);noise(0.16,900,2200,2.2,0.08);},
    swing(step,air){
      init(); const j=jit(0.055);
      if(air){
        noise(0.18,(step?1460:1240)*j,380*j,1.55,0.17);
        tone((step?410:340)*j,135*j,0.14,'triangle',0.10);
        tone((step?720:610)*j,290*j,0.08,'sine',0.045,0.015);
      } else if(step===2){
        // Heavy 3rd-hit overhead slam whip: deeper wind tear + golden cane whistle
        noise(0.24,1480*j,240*j,1.3,0.21);
        tone(460*j,102*j,0.21,'triangle',0.13);
        tone(760*j,240*j,0.13,'sine',0.075,0.018);
      } else {
        // Crisp escalating forehand (0) -> backhand (1) cane whip
        noise(0.145,(step?1260:980)*j,(step?490:380)*j,2.0,step?0.16:0.145);
        tone((step?510:415)*j,(step?195:170)*j,0.11,'triangle',step?0.078:0.068);
        if(step===1) tone(840*j,420*j,0.07,'sine',0.04,0.012);
      }
    },
    hit(step=0){
      init();
      const j=jit(0.045), rise=1 + Math.min(3, step)*0.085;
      // Layered impact: woody cane thwack + crisp brass-hook ping + tight sub punch
      tone(205*rise*j, 62*j, step>=2 ? 0.17 : 0.135, 'triangle', step>=2 ? 0.26 : 0.23);
      tone(118*j, 46*j, 0.12, 'sine', step>=2 ? 0.20 : 0.13, 0.005);
      tone(860*rise*j, 440*j, 0.085, 'sine', 0.105, 0.006);
      noise(0.085, 1750*rise*j, 440*j, 1.15, step>=2 ? 0.20 : 0.17);
      if(step>=2) tone(1320*j, 680*j, 0.10, 'triangle', 0.08, 0.014);
    },
    slam(){
      init(); const j=jit(0.04);
      tone(145*j,40*j,0.26,'sine',0.28);
      tone(220*j,74*j,0.16,'triangle',0.15,0.008);
      noise(0.24,720*j,160*j,1.05,0.21);
      tone(1040*j,1560*j,0.14,'sine',0.07,0.018);
    },
    snap(){
      // Signature Sly Cooper crystalline blue-sparkle chime!
      init();
      tone(880,1046,0.11,'sine',0.10,0);
      tone(1318,1568,0.15,'sine',0.09,0.045);
      tone(1975,2093,0.18,'triangle',0.06,0.085);
    },
    glideOpen(){init();noise(0.24,380,1180,1.1,0.18);tone(160,360,0.18,'triangle',0.09);},
    glideClose(){init();noise(0.14,900,320,1.4,0.10);},
    setWind(v){
      if(!ctx||!windGain)return;
      const now=ctx.currentTime;
      windGain.gain.setTargetAtTime(Math.max(0,Math.min(0.09,v*0.08)),now,0.08);
      if(windFilter)windFilter.frequency.setTargetAtTime(420+v*460,now,0.1);
    },
    setZip(v){
      if(!ctx||!zipGain)return;
      const now=ctx.currentTime;
      zipGain.gain.setTargetAtTime(Math.max(0,Math.min(0.085,v*0.075)),now,0.05);
      if(zipFilter)zipFilter.frequency.setTargetAtTime(1450+v*1150,now,0.06);
    },
    ledge(){init();tone(165,92,0.09,'triangle',0.14);noise(0.07,750,350,1.5,0.08);},
    mantle(){init();tone(220,380,0.11,'triangle',0.09);noise(0.10,500,1100,1.6,0.06);},
    step(surf,quiet=false,wet=false){
      init();
      const sc=quiet?0.34:1, j=jit(0.10);
      if(surf===true||surf==='rail'){
        tone(540*j,320*j,0.045,'triangle',0.045*sc);
      } else if(surf==='vault'){
        tone(310*j,185*j,0.042,'sine',0.036*sc);
        noise(0.038,720*j,340*j,2.2,0.034*sc);
      } else if(surf==='street'){
        tone(175*j,96*j,0.048,'triangle',0.038*sc);
        noise(0.046,480*j,210*j,1.9,0.044*sc);
      } else {
        noise(0.045,380*j,190*j,1.8,0.045*sc);
      }
      if(wet && surf!=='vault') noise(0.055,2100*j,950*j,1.4,0.028*sc,0.008);
    },
    land(impact=0.5,surf='roof',wet=false){
      init();
      const imp = Math.max(0.25, Math.min(1.0, impact)), j = jit(0.08);
      if(surf==='vault'){
        tone(165*j, 68*j, 0.11, 'sine', 0.11*imp);
        noise(0.085, 860*j, 280*j, 1.8, 0.09*imp);
      } else if(surf==='street'){
        tone(128*j, 52*j, 0.12, 'triangle', 0.12*imp);
        noise(0.095, 520*j, 175*j, 1.5, 0.11*imp);
      } else {
        tone(142*j, 58*j, 0.11, 'triangle', 0.11*imp);
        noise(0.09, 460*j, 165*j, 1.4, 0.10*imp);
      }
      if(wet && surf!=='vault') noise(0.11, 2200*j, 780*j, 1.2, 0.06*imp, 0.01);
    },
    pipeGrab(up=true){
      init();
      const j = jit(0.07);
      tone((up?410:330)*j, (up?245:195)*j, 0.055, 'triangle', 0.055);
      noise(0.045, 1380*j, 640*j, 2.6, 0.042);
    },
    hookWhoosh(spd=0.7){
      init();
      const s = Math.max(0.3, Math.min(1.0, spd)), j = jit(0.08);
      noise(0.18, (460+s*420)*j, (220+s*180)*j, 1.5, 0.085*s);
    },
    barrelStep(){init();const j=jit(0.08);tone(135*j,74*j,0.06,'triangle',0.095);noise(0.05,520*j,220*j,1.5,0.055);},
    setRain(on){rainWant=!!on;if(!ctx||!rainGain)return;rainGain.gain.setTargetAtTime(rainWant?0.028:0,ctx.currentTime,0.22);},
    setPaused(p){
      if(!ctx)return;
      const now=ctx.currentTime;
      if(p){
        if(windGain)windGain.gain.setTargetAtTime(0,now,0.06);
        if(zipGain)zipGain.gain.setTargetAtTime(0,now,0.06);
        if(rainGain)rainGain.gain.setTargetAtTime(0,now,0.08);
        if(ambGain)ambGain.gain.setTargetAtTime(0.002,now,0.08);
      } else {
        if(rainGain)rainGain.gain.setTargetAtTime(rainWant?0.028:0,now,0.18);
        if(ambGain)ambGain.gain.setTargetAtTime(0.012,now,0.18);
      }
    },
    pickpocket(){
      init();
      // Crisp Sly cane-snag & sparkling pouch-yoink arpeggio!
      noise(0.11,1100,2600,2.2,0.11,0);
      tone(784,1174,0.09,'triangle',0.11,0.02);
      tone(1318,1760,0.11,'sine',0.11,0.065);
      tone(1976,2637,0.16,'triangle',0.09,0.115);
    },
    roll(shadow=false){
      init();
      noise(0.16,shadow?1300:760,shadow?380:220,1.4,0.15,0);
      tone(shadow?340:210,shadow?140:95,0.14,'triangle',0.10,0);
      if(shadow) tone(680,1040,0.11,'sine',0.06,0.02);
    },
    buy(){
      init();
      [523,659,784,1046,1568].forEach((f,i)=>tone(f,f*1.01,0.20,'triangle',0.11,i*0.055));
    },
    parry(){
      init();
      // Iconic golden-electric cane parry ring + punchy deflection crack!
      tone(1174,2349,0.14,'triangle',0.16,0);
      tone(1760,3136,0.18,'sine',0.13,0.02);
      tone(240,86,0.16,'sawtooth',0.12,0);
      noise(0.12,2600,720,1.4,0.18,0);
    },
    foxCharge(){
      init();
      tone(420,1180,0.44,'sawtooth',0.065,0);
      tone(840,1760,0.40,'sine',0.045,0.04);
    },
    foxShot(){
      init();
      tone(1480,320,0.16,'sawtooth',0.13,0);
      tone(2200,640,0.12,'triangle',0.09,0.01);
      noise(0.11,2400,600,1.6,0.13,0);
    },
    foxLeap(){
      init();
      tone(240,620,0.18,'triangle',0.10,0);
      noise(0.16,700,1900,1.6,0.09,0);
    },
    foxRetreat(){
      init();
      noise(0.36,1600,320,1.1,0.18,0);
      [587,740,880,1174,1480].forEach((f,i)=>tone(f,f*1.015,0.24,'triangle',0.11,0.05+i*0.065));
    },
    spring(){
      init();
      tone(180,580,0.20,'sine',0.18,0);
      tone(320,960,0.22,'triangle',0.12,0.04);
      noise(0.12,500,1600,1.4,0.08,0);
    },
    shockWave(){
      init();
      noise(0.24,3400,480,1.2,0.20,0);
      tone(1120,240,0.22,'sawtooth',0.12,0);
      tone(2240,980,0.14,'triangle',0.08,0.02);
    },
    thunder(){
      if(!ctx||ctx.state!=='running')return;
      noise(1.15,175,52,0.75,0.12,0);
      tone(68,34,0.95,'sine',0.075,0.05);
    },
    bottleBreak(){
      init();
      // Authentic Sly 2 glass bottle shatter: sharp broadband glass crack + clustered inharmonic shard pings + tumbling glass tinkles!
      noise(0.065,5400,2400,0.85,0.25,0);
      noise(0.14,3400,1400,1.4,0.15,0.025);
      tone(4780,3100,0.055,'triangle',0.11,0);
      tone(3890,2640,0.065,'sine',0.10,0.012);
      tone(5420,3980,0.050,'sine',0.08,0.028);
      tone(3120,2180,0.075,'triangle',0.09,0.042);
      // Tumbling glass shards bouncing on slate rooftop
      tone(4260,3980,0.045,'sine',0.055,0.095);
      tone(3520,3310,0.050,'sine',0.048,0.145);
      tone(4880,4620,0.045,'sine',0.036,0.200);
      // Iconic Sly 2 rising clue-collected musical sparkle chime!
      tone(784,810,0.13,'triangle',0.11,0.06);
      tone(1046,1080,0.15,'sine',0.11,0.125);
      tone(1568,1620,0.22,'sine',0.10,0.19);
    },
    upHit(){init();noise(0.18,580,1950,1.7,0.16);tone(240,620,0.16,'triangle',0.11);},
    launch(){init();tone(220,760,0.19,'triangle',0.18);tone(540,1080,0.14,'sine',0.10,0.02);noise(0.11,900,2200,1.4,0.14);},
    guardKO(){init();tone(190,62,0.18,'triangle',0.24);tone(580,1180,0.18,'sine',0.11,0.04);noise(0.16,1800,420,1.1,0.18);},
    alert(){init();tone(540,860,0.09,'sawtooth',0.08,0);tone(860,1140,0.13,'triangle',0.10,0.07);},
    hurt(){init();tone(170,58,0.20,'sawtooth',0.14);noise(0.12,720,220,1.2,0.16);},
    vaultDoor(){
      init();
      tone(78, 52, 0.55, 'sawtooth', 0.085, 0);
      tone(118, 86, 0.48, 'triangle', 0.075, 0.04);
      noise(0.52, 220, 95, 1.1, 0.12, 0);
    },
    allClues(){
      init();
      // Heavy Cooper Vault stone-and-iron door rumble + triumphant emerald-gold fanfare!
      tone(98,64,0.42,'sawtooth',0.09,0);
      noise(0.38,260,120,1.2,0.13,0);
      [523,659,784,1046,1318,1568,2093].forEach((f,i)=>tone(f,f*1.015,0.30,'triangle',0.12,0.14+i*0.07));
    },
    tripleJump(){
      init();
      tone(440,880,0.15,'triangle',0.13,0);
      tone(659,1318,0.18,'sine',0.11,0.025);
      tone(988,1975,0.22,'sine',0.09,0.055);
      noise(0.18,1100,3200,1.8,0.10,0);
    },
    bottleClink(vol=0.05){
      // Iconic Sly 2 proximity glass clink-clink rhythm when near an unbroken clue bottle!
      if(!ctx||ctx.state!=='running')return;
      const j=jit(0.045);
      tone(2460*j,2420*j,0.055,'sine',vol,0);
      tone(3120*j,3080*j,0.065,'sine',vol*0.75,0.085);
    },
    grindStart(){init();tone(360,620,0.09,'triangle',0.10);noise(0.11,1100,2400,2.5,0.11);},
    caneHook(){
      init();
      // Crisp metallic golden-cane latch clink + upward zip-reel swoosh
      tone(1280,1740,0.08,'triangle',0.12,0);
      tone(2120,1640,0.09,'sine',0.08,0.015);
      noise(0.14,680,1950,1.8,0.10,0.02);
    },
    armorBreak(){
      init();
      // Heavy iron plate crack + golden stun ring!
      tone(150,52,0.22,'sawtooth',0.18,0);
      tone(1040,520,0.16,'triangle',0.14,0.01);
      tone(1560,2180,0.18,'sine',0.09,0.04);
      noise(0.18,2200,480,1.2,0.19,0);
    },
    sneakHit(){
      init();
      // Crisp Sly stealth back-strike chime + heavy thwack!
      tone(220,76,0.16,'triangle',0.22,0);
      tone(988,1480,0.13,'sine',0.11,0.01);
      tone(1480,1976,0.16,'triangle',0.09,0.055);
      noise(0.10,1700,520,1.3,0.15,0);
    },
    bruteWindup(){
      init();
      // Deep warning rumble + rising halberd charge cue
      tone(110,240,0.26,'sawtooth',0.09,0);
      tone(320,560,0.22,'triangle',0.08,0.04);
    },
    thermal(){
      init();
      noise(0.32,420,1520,1.3,0.14,0);
      tone(330,660,0.24,'sine',0.08,0.02);
    },
    sonar(){
      init();
      // Classic Sly 2 Binocucom emerald radar ping
      tone(1174,1190,0.14,'sine',0.11,0);
      tone(1760,1780,0.20,'sine',0.09,0.075);
      tone(2349,2370,0.26,'triangle',0.06,0.14);
    },
    smokeBomb(){
      init();
      noise(0.42,1400,260,0.9,0.24,0);
      tone(220,58,0.22,'sine',0.20,0);
      tone(660,1180,0.18,'triangle',0.08,0.06);
    },
    coinToss(){init();tone(1980,2760,0.09,'sine',0.09,0);tone(2640,3120,0.08,'triangle',0.07,0.03);},
    coinClink(){init();tone(2880,2720,0.07,'sine',0.12,0);tone(3520,3340,0.09,'triangle',0.10,0.065);tone(2960,2850,0.06,'sine',0.07,0.13);},
    coinCollect(n=0){
      init();
      const mult=Math.pow(1.06, Math.min(8, n))*jit(0.025);
      tone(988*mult,1318*mult,0.09,'sine',0.09,0);
      tone(1480*mult,1976*mult,0.11,'triangle',0.07,0.035);
    },
    crateBreak(isChest=false){
      init();
      const j=jit(0.085);
      // Hollow wooden plank snap + resonant timber crack + tumbling wood splinters!
      noise(0.14,760*j,210*j,1.35,0.24,0);
      noise(0.18,1320*j,360*j,1.75,0.15,0.035);
      tone(195*j,74*j,0.13,'triangle',0.22,0);
      tone(132*j,54*j,0.16,'sine',0.16,0.02);
      tone(285*j,108*j,0.11,'sawtooth',0.075,0.012);
      if(isChest){
        [659,880,1174,1568].forEach((f,i)=>tone(f,f*1.02,0.22,'triangle',0.10,0.04+i*0.055));
      }
    },
    safeHit(prog=0){
      init();
      // Crisp metallic safe clink-clink-clink that rises in pitch as the lock nears cracking!
      const j=jit(0.04) * (1 + Math.max(0, Math.min(1, prog))*0.24);
      [0, 0.068, 0.136].forEach((dl, idx)=>{
        const p = (1 + idx*0.08) * j;
        tone(1620*p, 1480*p, 0.055, 'triangle', 0.14, dl);
        tone(2540*p, 2320*p, 0.045, 'sine', 0.095, dl+0.008);
        noise(0.035, 3200*p, 1650*p, 2.6, 0.075, dl);
      });
    },
    relayShort(){
      init();
      noise(0.28,3600,620,1.6,0.20,0);
      tone(880,140,0.34,'sawtooth',0.11,0);
      tone(1760,980,0.16,'triangle',0.09,0.04);
      tone(523,1046,0.22,'sine',0.10,0.16);
    },
    wallKick(){init();noise(0.08,520,1280,1.5,0.12,0);tone(190,480,0.12,'triangle',0.14,0);},
    diveStart(){init();noise(0.24,1480,320,1.5,0.15,0);tone(480,150,0.22,'triangle',0.12,0);},
    diveImpact(){init();tone(110,36,0.32,'sine',0.28,0);noise(0.28,740,160,1.0,0.24,0);tone(880,1568,0.16,'triangle',0.08,0.02);},
    scopeToggle(on){init();tone(on?620:980,on?1180:520,0.09,'triangle',0.09,0);noise(0.05,1600,900,2.2,0.06,0);},
    scopeTag(){init();tone(1046,1568,0.10,'sine',0.10,0);tone(1568,2093,0.14,'triangle',0.09,0.055);},
    heistStage(){init();[440,554,659,880].forEach((f,i)=>tone(f,f*1.01,0.22,'triangle',0.11,i*0.075));},
    heistWin(){init();[523,659,784,1046,1318,1568].forEach((f,i)=>tone(f,f*1.015,0.28,'triangle',0.12,i*0.07));},
    tickTension(dt, intensity){
      if(!ctx||ctx.state!=='running'||intensity<=0){pulseT=0;return;}
      pulseT -= dt;
      if(pulseT <= 0){
        tone(82,66,0.18,'triangle',0.065*intensity,0);
        tone(123,98,0.12,'sine',0.04*intensity,0.16);
        pulseT = intensity > 0.8 ? 0.56 : 0.78;
      }
    },
    win(){init();[523,659,784,1046].forEach((f,i)=>tone(f,f*1.01,0.24,'triangle',0.12,i*0.09));},
    skid(){init();noise(0.14,920,340,1.4,0.12,0);tone(160,92,0.10,'triangle',0.06,0);},
    shimmy(){init();noise(0.055,620,280,1.9,0.05,0);tone(240,180,0.04,'triangle',0.035,0);},
    belfryBell(){
      init();
      tone(220,218,2.20,'sine',0.22,0);
      tone(440,437,1.75,'triangle',0.13,0);
      tone(528,524,1.35,'sine',0.10,0.01);
      tone(659,654,1.05,'sine',0.08,0.015);
      tone(880,872,0.72,'triangle',0.06,0.02);
      noise(0.14,2200,740,1.5,0.14,0);
    },
    alarmTick(){init();tone(1680,1520,0.035,'square',0.045,0);tone(2240,2060,0.03,'sine',0.035,0.025);},
    alarmRing(){
      init();
      for(let i=0;i<6;i++){
        tone(i%2?2480:2120, i%2?2440:2080, 0.055, 'triangle', 0.09, i*0.055);
      }
      noise(0.18,3200,1800,2.2,0.06,0);
    },
    takedown(){
      init();
      tone(280,72,0.20,'triangle',0.24,0);
      noise(0.14,1800,380,1.2,0.18,0);
      tone(880,1318,0.14,'sine',0.11,0.04);
      tone(1318,1976,0.18,'triangle',0.10,0.09);
    },
    sniperLock(){init();tone(980,1760,0.14,'sine',0.075,0);tone(1480,2240,0.14,'triangle',0.055,0.06);},
    sniperShot(){init();noise(0.14,3400,620,1.1,0.20,0);tone(1680,220,0.16,'sawtooth',0.14,0);},
    radioChirp(){
      init();
      noise(0.07,2800,1400,2.4,0.085,0);
      tone(1320,1760,0.065,'square',0.055,0.02);
      tone(1760,1180,0.08,'square',0.05,0.095);
      noise(0.06,2400,1200,2.2,0.06,0.18);
    },
    glassBreak(){
      init();
      noise(0.10,5800,2200,0.8,0.28,0);
      noise(0.24,3200,980,1.2,0.20,0.03);
      tone(4620,2480,0.09,'triangle',0.11,0);
      tone(3480,1920,0.11,'sine',0.10,0.02);
      tone(145,52,0.22,'sine',0.18,0);
    },
    safeBreak(){
      init();
      tone(120,46,0.28,'sawtooth',0.16,0);
      noise(0.22,1400,260,1.0,0.22,0);
      [523,659,784,1046,1318,1568].forEach((f,i)=>tone(f,f*1.02,0.24,'triangle',0.12,0.06+i*0.055));
    },
    batonWindup(){
      init();
      const j=jit(0.06);
      tone(320*j,540*j,0.12,'triangle',0.08,0);
      noise(0.08,1600*j,900*j,2.2,0.06,0.01);
    },
    batonSwing(){
      init();
      const j=jit(0.07);
      noise(0.14,1250*j,340*j,1.7,0.13,0);
      tone(380*j,135*j,0.11,'triangle',0.08,0);
    },
    pigeonScatter(){
      init();
      for(let i=0;i<5;i++){
        const dl=i*0.055 + Math.random()*0.02;
        noise(0.065,1400+i*120,620,1.6,0.075,dl);
        if(i<2) tone(720+i*140, 560+i*90, 0.08, 'sine', 0.035, dl);
      }
    },
    barrelIn(){init();tone(145,78,0.11,'triangle',0.18,0);tone(210,115,0.09,'sine',0.12,0.045);noise(0.07,620,260,1.4,0.11,0);},
    barrelOut(){init();tone(130,280,0.12,'triangle',0.16,0);noise(0.09,520,1150,1.5,0.10,0);},
    healCharm(){init();[659,880,1174,1568].forEach((f,i)=>tone(f,f*1.02,0.16,'sine',0.10,i*0.045));},
    ringPass(n=0){init();const m=Math.pow(1.06,Math.min(10,n));tone(587*m,880*m,0.12,'triangle',0.12,0);tone(880*m,1318*m,0.16,'sine',0.10,0.04);},
    chainChime(n=1){
      init();
      const mult=Math.pow(1.075, Math.min(8, Math.max(0, n-1)));
      tone(784*mult, 1046*mult, 0.10, 'sine', 0.085, 0);
      tone(1174*mult, 1568*mult, 0.14, 'triangle', 0.075, 0.038);
    },
    barSpin(){init();noise(0.14,980,2100,2.2,0.09,0);tone(460,720,0.12,'triangle',0.075,0);},
    spinCharge(){init();tone(360,840,0.22,'triangle',0.075,0);tone(720,1280,0.20,'sine',0.055,0.03);},
    spinAttack(){
      init();
      noise(0.28,1650,380,1.2,0.22,0);
      tone(520,170,0.24,'triangle',0.15,0);
      tone(1046,1568,0.16,'sine',0.10,0.02);
      tone(1568,2093,0.18,'triangle',0.08,0.08);
    },
    treasure(){
      init();
      [880,1174,1480,1760].forEach((f,i)=>tone(f,f*1.02,0.14,'sine',0.09,i*0.036));
    },
    blimpAlarm(){
      init();
      tone(440,620,0.26,'sawtooth',0.085,0);
      tone(620,440,0.28,'sawtooth',0.085,0.28);
      tone(440,660,0.32,'sawtooth',0.085,0.58);
    },
    ballBounce(){init();tone(190,340,0.12,'sine',0.16,0);noise(0.08,900,320,1.6,0.11,0);},
    ballBowl(){init();tone(160,64,0.16,'triangle',0.24,0);tone(620,1240,0.14,'sine',0.10,0.02);noise(0.14,1400,380,1.2,0.18,0);},
    pounce(){init();noise(0.22,1900,520,1.4,0.19,0);tone(360,920,0.16,'triangle',0.15,0);tone(880,1480,0.14,'sine',0.10,0.05);},
    obliterate(){init();noise(0.26,2800,480,1.1,0.18,0);tone(784,1568,0.16,'sine',0.11,0);tone(1174,2349,0.20,'triangle',0.09,0.06);},
    wallAttach(){init();noise(0.06,680,260,1.8,0.075,0);tone(210,145,0.06,'triangle',0.065,0);},
    boostRing(){
      init();
      [587, 880, 1174, 1760].forEach((f,i)=>tone(f, f*1.04, 0.16, 'triangle', 0.11, i*0.032));
      noise(0.22, 950, 2800, 1.4, 0.14, 0);
    },
    discoDrop(){
      init();
      tone(160, 48, 0.34, 'sawtooth', 0.15, 0);
      [330, 392, 494, 587, 659].forEach((f,i)=>tone(f, f*1.01, 0.14, 'triangle', 0.10, 0.04+i*0.055));
      noise(0.18, 1600, 420, 1.3, 0.12, 0.02);
    },
    windmillBoost(){
      init();
      tone(140, 320, 0.42, 'sawtooth', 0.09, 0);
      noise(0.55, 360, 1680, 1.2, 0.18, 0.02);
      tone(440, 880, 0.28, 'sine', 0.09, 0.08);
    },
    cannonBoom(){
      init();
      tone(145, 34, 0.36, 'sine', 0.28, 0);
      tone(220, 68, 0.26, 'sawtooth', 0.14, 0);
      noise(0.32, 920, 180, 0.9, 0.24, 0);
      tone(660, 1320, 0.16, 'triangle', 0.08, 0.05);
    },
    fireworkLaunch(){
      init();
      const j = jit(0.08);
      tone(620*j, 2480*j, 0.52, 'sine', 0.075, 0);
      noise(0.45, 2200*j, 4800*j, 2.2, 0.08, 0);
    },
    fireworkBoom(){
      init();
      const j = jit(0.09);
      tone(115*j, 36*j, 0.32, 'sine', 0.22, 0);
      noise(0.36, 1800*j, 380*j, 0.9, 0.22, 0);
      for(let i=0;i<5;i++) tone((1800+i*420)*j, (1400+i*320)*j, 0.09, 'sine', 0.055, 0.06+i*0.045);
    }
  };
})();

// Easy-to-edit music playlist: paste any YouTube share URL/ID or local audio path to add more songs!
const RAW_TRACKS=[
  {title:'Main',            url:'https://youtu.be/ULUv-eHvEyU?is=94CpXz85JzmFa84C', tailTrimSec:6, loops:2},
  {title:'Dimitri',         url:'https://youtu.be/G4UpK9IbZSE?is=M8dUHPZsFUXHZC1s'},
  {title:'Museum',          url:'https://youtu.be/mXtLwNMDx0U?is=nHaiTHIKVgNGoGDu'},
  {title:'Thieves in Time', url:'https://youtu.be/fQe2EIDTD_Q?is=SN_mEf5q3jC3wGcr', loops:2},
  {title:'Sly Rap',         url:'/assets/aistudio/ten_floors_off_the_ground_b4255d25.mp3', fallbackUrl:'./public/assets/aistudio/ten_floors_off_the_ground_b4255d25.mp3'},
];

function extractYouTubeId(input){
  if(!input)return null;
  const s=String(input).trim();
  if(/^[A-Za-z0-9_-]{11}$/.test(s))return s;
  const m=s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/|v\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

const TRACKS=RAW_TRACKS.map((t,i)=>{
  const ytId=extractYouTubeId(t.url);
  const loops=Math.max(1, Math.round(Number(t.loops)||1));
  const cutoffSec=Number(t.cutoffSec)||0;
  const tailTrimSec=Number(t.tailTrimSec)||0;
  return ytId
    ? {id:i, title:t.title, type:'yt', videoId:ytId, loops, cutoffSec, tailTrimSec}
    : {id:i, title:t.title, type:'audio', src:t.url, fallbackUrl:t.fallbackUrl||'', loops, cutoffSec, tailTrimSec};
});

// Unified Background Music Controller (YouTube IFrame API + Local Audio + Mix/Repeat + Volume Slider)
const BGM=(()=>{
  const VOL_KEY='rr_music_vol', MODE_KEY='rr_music_mode', IDX_KEY='rr_music_idx';
  let trackIdx=0, playMode='mix', musicVol=40, loopPass=1;
  try{
    const sv=Number(localStorage.getItem(VOL_KEY));
    if(Number.isFinite(sv)) musicVol=Math.max(0,Math.min(100,Math.round(sv)));
    const sm=localStorage.getItem(MODE_KEY);
    if(sm==='mix'||sm==='repeat') playMode=sm;
    const si=Number(localStorage.getItem(IDX_KEY));
    if(Number.isInteger(si)&&si>=0&&si<TRACKS.length) trackIdx=si;
  }catch(_){}

  let player=null, ytReady=false, ytLoadedVid=null, apiLoaded=false;
  let activeEngine=null, pendingPlay=false, guardUntil=0, cutoffTimer=null;
  let audioEl=null, loadedAudioSrc='', triedFallback=false, mediaGain=null, mediaWired=false;

  const nameEl=$('bgmName'), modeEl=$('bgmMode'), prevEl=$('bgmPrev'), nextEl=$('bgmNext');
  const volEl=$('bgmVol'), volTxtEl=$('bgmVolTxt');
  const sfxEl=$('sfxVol'), sfxTxtEl=$('sfxVolTxt');
  const menuBtn=$('menuBtn');

  const current=()=>TRACKS[trackIdx]||TRACKS[0];

  function ensureAudioEl(){
    if(audioEl)return audioEl;
    audioEl=new Audio();
    audioEl.preload='auto';
    audioEl.playsInline=true;
    audioEl.addEventListener('ended',()=>{
      if(activeEngine!=='audio'||musicVol<=0||performance.now()<guardUntil)return;
      handleTrackFinish();
    });
    audioEl.addEventListener('error',()=>{
      const t=current();
      if(t.type==='audio'&&t.fallbackUrl&&!triedFallback){
        triedFallback=true;
        loadedAudioSrc=t.fallbackUrl;
        audioEl.src=t.fallbackUrl;
        if(musicVol>0&&activeEngine==='audio') audioEl.play().catch(()=>{});
      }
    });
    return audioEl;
  }

  function wireAudioGain(){
    if(mediaWired||!audioEl)return;
    const c=SFX.getContext();
    if(!c)return;
    try{
      const src=c.createMediaElementSource(audioEl);
      mediaGain=c.createGain();
      mediaGain.gain.value=musicVol/100;
      src.connect(mediaGain);
      mediaGain.connect(c.destination);
      audioEl.volume=1;
      mediaWired=true;
    }catch(_){}
  }

  function syncAudioVolume(){
    const v=musicVol/100;
    if(audioEl){
      audioEl.muted=(musicVol<=0);
      if(mediaWired&&mediaGain){
        const c=SFX.getContext();
        if(c) mediaGain.gain.setTargetAtTime(v, c.currentTime, 0.025);
      } else {
        audioEl.volume=v;
      }
    }
    if(ytReady&&player){
      try{
        if(musicVol<=0){player.mute();}
        else{player.unMute(); player.setVolume(musicVol);}
      }catch(_){}
    }
  }

  function syncUI(){
    const t=current();
    if(nameEl) nameEl.textContent=t.title;
    if(modeEl){
      modeEl.textContent=playMode==='mix'?'Mix':'Repeat';
      modeEl.classList.toggle('rep', playMode==='repeat');
    }
    if(volEl) volEl.value=String(musicVol);
    if(volTxtEl) volTxtEl.textContent=musicVol<=0?'Off':(musicVol+'%');
    const sv=SFX.getVolume();
    if(sfxEl) sfxEl.value=String(sv);
    if(sfxTxtEl) sfxTxtEl.textContent=sv<=0?'Off':(sv+'%');
    if(menuBtn) menuBtn.classList.toggle('muted', musicVol<=0);
  }

  function saveState(){
    try{
      localStorage.setItem(VOL_KEY, String(musicVol));
      localStorage.setItem(MODE_KEY, playMode);
      localStorage.setItem(IDX_KEY, String(trackIdx));
    }catch(_){}
  }

  function replayCurrentFromStart(){
    guardUntil=performance.now()+1200;
    const t=current();
    if(t.type==='audio'&&audioEl){
      try{audioEl.currentTime=0; audioEl.play().catch(()=>{});}catch(_){}
    } else if(t.type==='yt'&&ytReady&&player){
      try{player.seekTo(0,true); player.playVideo();}catch(_){}
    }
  }

  function handleTrackFinish(){
    const t=current();
    if(playMode==='repeat'){
      loopPass=1;
      replayCurrentFromStart();
    } else if(loopPass < t.loops){
      loopPass++;
      replayCurrentFromStart();
    } else {
      step(1, true);
    }
  }

  function startCutoffWatch(){
    if(cutoffTimer)return;
    cutoffTimer=setInterval(()=>{
      if(musicVol<=0||performance.now()<guardUntil)return;
      const t=current();
      if(!t||(!t.cutoffSec&&!t.tailTrimSec))return;
      if(activeEngine==='yt'&&ytReady&&player){
        try{
          if(player.getPlayerState()!==YT.PlayerState.PLAYING)return;
          const dur=player.getDuration();
          const endAt=t.cutoffSec>0 ? t.cutoffSec : (Number.isFinite(dur)&&dur>t.tailTrimSec+10 ? dur-t.tailTrimSec : 0);
          if(endAt>0 && player.getCurrentTime()>=endAt){
            handleTrackFinish();
          }
        }catch(_){}
      } else if(activeEngine==='audio'&&audioEl&&!audioEl.paused){
        const dur=audioEl.duration;
        const endAt=t.cutoffSec>0 ? t.cutoffSec : (Number.isFinite(dur)&&dur>t.tailTrimSec+10 ? dur-t.tailTrimSec : 0);
        if(endAt>0 && audioEl.currentTime>=endAt){
          handleTrackFinish();
        }
      }
    },350);
  }

  function loadAPI(){
    if(apiLoaded)return; apiLoaded=true;
    const initialYt=TRACKS.find(t=>t.type==='yt');
    if(!initialYt)return;
    const startId=(current().type==='yt')?current().videoId:initialYt.videoId;
    window.onYouTubeIframeAPIReady=()=>{
      try{
        player=new YT.Player('yt-player',{
          height:'1',width:'1',videoId:startId,
          playerVars:{autoplay:0,controls:0,loop:0,playsinline:1,modestbranding:1,rel:0},
          events:{
            onReady:()=>{
              ytReady=true;
              ytLoadedVid=startId;
              syncAudioVolume();
              startCutoffWatch();
              if(pendingPlay && musicVol>0 && current().type==='yt'){
                pendingPlay=false;
                playTrack(current(), true);
              }
            },
            onStateChange:(e)=>{
              if(performance.now()<guardUntil)return;
              if(activeEngine!=='yt'||musicVol<=0)return;
              if(e.data===YT.PlayerState.ENDED){
                handleTrackFinish();
              }
            },
            onError:()=>{
              if(activeEngine==='yt'&&musicVol>0&&playMode==='mix') step(1, true);
            }
          }
        });
      }catch(_){}
    };
    const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s);
  }

  function pauseAll(){
    activeEngine=null;
    pendingPlay=false;
    guardUntil=performance.now()+400;
    if(audioEl){try{audioEl.pause();}catch(_){}}
    if(ytReady&&player){try{player.pauseVideo();}catch(_){}}
  }

  function playTrack(t, restart=false){
    syncUI();
    if(musicVol<=0){pauseAll();return;}
    loadAPI();
    guardUntil=performance.now()+450;
    if(t.type==='audio'){
      activeEngine='audio';
      pendingPlay=false;
      if(ytReady&&player){try{player.pauseVideo();}catch(_){}}
      const a=ensureAudioEl();
      wireAudioGain();
      if(loadedAudioSrc!==t.src&&loadedAudioSrc!==t.fallbackUrl){
        triedFallback=false;
        loadedAudioSrc=t.src;
        a.src=t.src;
      } else if(restart){
        try{a.currentTime=0;}catch(_){}
      }
      syncAudioVolume();
      a.play().catch(()=>{});
    } else {
      activeEngine='yt';
      if(audioEl){try{audioEl.pause();}catch(_){}}
      if(ytReady&&player){
        pendingPlay=false;
        syncAudioVolume();
        try{
          if(ytLoadedVid!==t.videoId || restart){
            ytLoadedVid=t.videoId;
            player.loadVideoById(t.videoId);
          } else {
            player.playVideo();
          }
        }catch(_){}
      } else {
        pendingPlay=true;
      }
    }
  }

  function step(dir, fromAuto=false){
    SFX.unlock();
    trackIdx=(trackIdx + dir + TRACKS.length) % TRACKS.length;
    loopPass=1;
    saveState();
    if(musicVol>0 || !fromAuto){
      if(musicVol>0) playTrack(current(), true);
      else syncUI();
    } else {
      syncUI();
    }
  }

  function toggleMode(){
    SFX.unlock();
    playMode=(playMode==='mix')?'repeat':'mix';
    saveState();
    syncUI();
  }

  function setMusicVolume(pct, persist=true){
    SFX.unlock();
    const prev=musicVol;
    musicVol=Math.max(0,Math.min(100,Math.round(Number(pct)||0)));
    if(persist) saveState();
    syncAudioVolume();
    syncUI();
    if(musicVol<=0){
      pauseAll();
    } else if(prev<=0 || activeEngine===null){
      playTrack(current(), false);
    }
  }

  function startAuto(){
    syncUI();
    loadAPI();
    if(musicVol>0 && activeEngine===null){
      playTrack(current(), false);
    }
  }

  if(prevEl) prevEl.addEventListener('click',()=>step(-1));
  if(nextEl) nextEl.addEventListener('click',()=>step(1));
  if(modeEl) modeEl.addEventListener('click',toggleMode);
  if(volEl){
    volEl.addEventListener('input',e=>setMusicVolume(e.target.value, false));
    volEl.addEventListener('change',e=>setMusicVolume(e.target.value, true));
  }
  if(sfxEl){
    const onSfx=(e,save)=>{
      SFX.unlock();
      SFX.setVolume(e.target.value, save);
      syncUI();
    };
    sfxEl.addEventListener('input',e=>onSfx(e,false));
    sfxEl.addEventListener('change',e=>onSfx(e,true));
  }

  syncUI();
  loadAPI();
  return {startAuto, next:()=>step(1), prev:()=>step(-1), toggleMode, setVolume:setMusicVolume, syncUI};
})();
function onFirstGesture(){SFX.unlock();BGM.startAuto();}
addEventListener('pointerdown',onFirstGesture,{once:true});
addEventListener('keydown',onFirstGesture,{once:true});

export { SFX, BGM };
