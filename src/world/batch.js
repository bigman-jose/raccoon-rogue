// Sloppy Sly — Static World Geometry Batcher (cuts ~2,200+ static draw calls down to ~40 merged calls!)
export function batchStaticWorld(G) {
  const { T, world } = G;
  if (!world) return;

  world.updateMatrixWorld(true);

  const dynSet = new Set();
  const dynMats = new Set();
  const markObj = (o) => { if (o) dynSet.add(o); };
  const markMat = (m) => { if (m) dynMats.add(m); };

  // Dynamic actors & entities inside `world`
  if (G.blimp) { markObj(G.blimp.g); markObj(G.blimp.pool); }
  if (G.guards) for (const gd of G.guards) markObj(gd.g);
  if (G.snipers) for (const sn of G.snipers) markObj(sn.g);
  if (G.inspector) markObj(G.inspector.g);

  // Animated city & landmark subtrees / materials
  markObj(G.embers);
  markObj(G.goal);
  markObj(G.beam);
  markObj(G.vanBeacon);
  markObj(G.belfryBell);
  markObj(G.moulinBlades);
  markObj(G.sparklePoints);
  markObj(G.vaultDoorL);
  markObj(G.vaultDoorR);
  markObj(G.vaultRelic);
  if (window._windmillToy) markObj(window._windmillToy.arm);
  if (window._djToy) markObj(window._djToy.orb);
  markMat(G.neonTrimMat);

  if (G.thermals) for (const th of G.thermals) markObj(th.grp);
  if (G.pigeons) for (const pg of G.pigeons) markObj(pg.g);
  if (G.clockHands) for (const ch of G.clockHands) { markObj(ch.h); markObj(ch.m); }

  // Dynamic / interactive props
  if (G.crates) for (const cr of G.crates) markObj(cr.g);
  if (G.barrels) for (const br of G.barrels) markObj(br.g);
  if (G.bottles) for (const bt of G.bottles) markObj(bt.g);
  if (G.fireworkCrates) for (const fw of G.fireworkCrates) markObj(fw.g);
  if (G.searchlights) {
    for (const sl of G.searchlights) {
      markObj(sl.sg);
      markObj(sl.rg);
      markObj(sl.pool);
      markMat(sl.cableMat);
    }
  }

  // Dynamic traversal rig groups (note static gondola pylons/cables are outside mv.g and batch safely)
  if (G.movers) for (const mv of G.movers) markObj(mv.g);
  if (G.cannons) for (const cn of G.cannons) markObj(cn.g);
  if (G.springs) for (const sp of G.springs) markObj(sp.g);
  if (G.flagpoles) for (const fp of G.flagpoles) markObj(fp.g);
  if (G.hooks) for (const hk of G.hooks) markObj(hk.g);

  // Dynamic vault & museum interior elements
  if (G.vaults) {
    for (const v of G.vaults) {
      markObj(v.glassMesh);
      markObj(v.shaftBeam);
      markObj(v.chandelier);
      markObj(v.safeG);
      if (v.exitInds) for (const ind of v.exitInds) markObj(ind.m);
      if (v.lasers) for (const ls of v.lasers) { markObj(ls.hub); markObj(ls.mesh); }
    }
  }
  if (G.exteriorLasers) for (const el of G.exteriorLasers) markObj(el.mesh);
  if (G.museumArtifacts) for (const art of G.museumArtifacts) { markObj(art.artG); markObj(art.caseM); }
  if (G.museumOverride) markMat(G.museumOverride.ledM);
  if (G.vaultGlowMeshes) for (const vm of G.vaultGlowMeshes) markMat(vm);

  // Collect static meshes while halting recursion cleanly at any dynSet root
  const buckets = new Map();
  function walk(obj) {
    if (dynSet.has(obj) || !obj.visible) return;
    if (obj.isMesh && !Array.isArray(obj.material) && obj.material && !dynMats.has(obj.material)) {
      const geo = obj.geometry;
      if (geo && geo.attributes && geo.attributes.position && geo.attributes.normal) {
        const hasUv = !!geo.attributes.uv ? 1 : 0;
        const key = obj.material.id + '_' + (obj.castShadow ? 1 : 0) + '_' + (obj.receiveShadow ? 1 : 0) + '_' + hasUv;
        let arr = buckets.get(key);
        if (!arr) { arr = []; buckets.set(key, arr); }
        arr.push(obj);
      }
      // Static mesh children (if any non-dynamic children exist) still get walked
    }
    const ch = obj.children;
    for (let i = 0; i < ch.length; i++) walk(ch[i]);
  }
  walk(world);

  const staticGroup = new T.Group();
  staticGroup.name = 'StaticWorldBatch';
  staticGroup.matrixAutoUpdate = false;

  const candidateOrigGeos = new Set();
  for (const meshes of buckets.values()) {
    if (meshes.length < 2) continue;

    // Pre-pass: normalize each mesh geometry in world space and count total floats
    const parts = [];
    let totalVerts = 0;
    const ref0 = meshes[0];
    const hasUv = !!ref0.geometry.attributes.uv;

    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      const orig = m.geometry;
      candidateOrigGeos.add(orig);
      const g = orig.index ? orig.toNonIndexed() : orig.clone();
      g.applyMatrix4(m.matrixWorld);
      const posAttr = g.attributes.position;
      if (!posAttr || posAttr.count === 0) { g.dispose(); continue; }
      if (!g.attributes.normal) g.computeVertexNormals();
      parts.push(g);
      totalVerts += posAttr.count;
    }

    if (parts.length < 2 || totalVerts === 0) {
      for (const g of parts) g.dispose();
      continue;
    }

    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = hasUv ? new Float32Array(totalVerts * 2) : null;

    let vOff = 0;
    for (let i = 0; i < parts.length; i++) {
      const g = parts[i];
      const p = g.attributes.position.array;
      const n = g.attributes.normal.array;
      const cnt = g.attributes.position.count;
      posArr.set(p, vOff * 3);
      normArr.set(n, vOff * 3);
      if (uvArr && g.attributes.uv) uvArr.set(g.attributes.uv.array, vOff * 2);
      vOff += cnt;
      g.dispose();
    }

    const mergedGeo = new T.BufferGeometry();
    mergedGeo.setAttribute('position', new T.BufferAttribute(posArr, 3));
    mergedGeo.setAttribute('normal', new T.BufferAttribute(normArr, 3));
    if (uvArr) mergedGeo.setAttribute('uv', new T.BufferAttribute(uvArr, 2));
    mergedGeo.computeBoundingSphere();

    const mergedMesh = new T.Mesh(mergedGeo, ref0.material);
    mergedMesh.castShadow = !!ref0.castShadow;
    mergedMesh.receiveShadow = !!ref0.receiveShadow;
    mergedMesh.matrixAutoUpdate = false;
    mergedMesh.updateMatrix();
    staticGroup.add(mergedMesh);

    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      if (m.parent) m.parent.remove(m);
    }
  }

  world.add(staticGroup);

  // Safely dispose only unshared geometries no longer referenced anywhere in `scene`
  const usedGeos = new Set();
  if (G.scene) G.scene.traverse(o => { if (o.geometry) usedGeos.add(o.geometry); });
  for (const g of candidateOrigGeos) {
    if (!usedGeos.has(g)) g.dispose();
  }
}
