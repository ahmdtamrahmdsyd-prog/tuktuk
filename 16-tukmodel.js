/* ===== توك توك زعبولا — تحميل موديل التوك توك (GLB) وتقسيم العجل ===== */
(function (TK) {
  'use strict';

  /* بيقسّم الميش لأجزاء منفصلة (connected components) وبيطلّع العجل منهم */
  function splitWheels(mesh) {
    const pos = mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    const idx = mesh.getIndices();
    const vCount = pos.length / 3;
    const parent = new Int32Array(vCount);
    for (let i = 0; i < vCount; i++) parent[i] = i;
    function find(a) { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; }
    function union(a, b) { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; }
    for (let i = 0; i < idx.length; i += 3) { union(idx[i], idx[i + 1]); union(idx[i + 1], idx[i + 2]); }

    const comps = new Map();
    for (let v = 0; v < vCount; v++) {
      const r = find(v);
      let c = comps.get(r);
      if (!c) { c = { minx: 1e9, miny: 1e9, minz: 1e9, maxx: -1e9, maxy: -1e9, maxz: -1e9, n: 0 }; comps.set(r, c); }
      const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
      if (x < c.minx) c.minx = x; if (x > c.maxx) c.maxx = x;
      if (y < c.miny) c.miny = y; if (y > c.maxy) c.maxy = y;
      if (z < c.minz) c.minz = z; if (z > c.maxz) c.maxz = z;
      c.n++;
    }
    const list = [];
    comps.forEach(function (c, root) {
      list.push({ root: root, c: c, n: c.n, sx: c.maxx - c.minx, sy: c.maxy - c.miny, sz: c.maxz - c.minz,
        cx: (c.minx + c.maxx) / 2, cy: (c.miny + c.maxy) / 2, cz: (c.minz + c.maxz) / 2 });
    });
    list.sort((a, b) => b.n - a.n);

    let miny = 1e9, maxy = -1e9, minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
    for (let v = 0; v < vCount; v++) {
      const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
      if (x < minx) minx = x; if (x > maxx) maxx = x;
      if (y < miny) miny = y; if (y > maxy) maxy = y;
      if (z < minz) minz = z; if (z > maxz) maxz = z;
    }
    const maxDim = Math.max(maxx - minx, maxz - minz);
    const height = maxy - miny;

    const wheelComps = list.filter(function (it) {
      const d = Math.max(it.sx, it.sy, it.sz);
      return d < maxDim * 0.38 && it.cy < miny + height * 0.45 && it.n > 30;
    }).slice(0, 3);

    // مجموعة كل فيرتكس = جذر المكوّن بتاعه
    const vGroup = new Int32Array(vCount);
    const rootToWheel = new Map();
    wheelComps.forEach(function (w, i) { rootToWheel.set(w.root, i + 1); });
    for (let v = 0; v < vCount; v++) {
      const r = find(v);
      vGroup[v] = rootToWheel.get(r) || 0;
    }

    const groups = [[], [], [], []];
    for (let t = 0; t < idx.length / 3; t++) {
      let g = 0;
      for (let k = 0; k < 3; k++) { const gg = vGroup[idx[t * 3 + k]]; if (gg) { g = gg; break; } }
      groups[g].push(t);
    }
    const wheels = wheelComps.map(function (w) { return { x: w.cx, y: w.cy, z: w.cz, r: Math.max(w.sx, w.sy, w.sz) * 0.6 }; });
    return {
      groups: groups, wheels: wheels, triCount: idx.length / 3,
      comps: list.slice(0, 6).map(c => ({ n: c.n, sx: +c.sx.toFixed(2), sy: +c.sy.toFixed(2), sz: +c.sz.toFixed(2), cy: +c.cy.toFixed(2) })),
      totalComps: list.length
    };
  }

  function buildMeshFromTris(src, tris, name, scene) {
    const pos = src.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    const nor = src.getVerticesData(BABYLON.VertexBuffer.NormalKind);
    const uvs = src.getVerticesData(BABYLON.VertexBuffer.UVKind);
    const idx = src.getIndices();
    const map = new Map();
    const np = [], nn = [], nu = [], ni = [];
    for (let i = 0; i < tris.length; i++) {
      const t = tris[i];
      for (let k = 0; k < 3; k++) {
        const old = idx[t * 3 + k];
        let nv = map.get(old);
        if (nv === undefined) {
          nv = np.length / 3;
          map.set(old, nv);
          np.push(pos[old * 3], pos[old * 3 + 1], pos[old * 3 + 2]);
          if (nor) nn.push(nor[old * 3], nor[old * 3 + 1], nor[old * 3 + 2]);
          if (uvs) nu.push(uvs[old * 2], uvs[old * 2 + 1]);
        }
        ni.push(nv);
      }
    }
    if (!np.length) return null;
    const vd = new BABYLON.VertexData();
    vd.positions = np; vd.indices = ni;
    if (nn.length) vd.normals = nn; else { const n2 = []; BABYLON.VertexData.ComputeNormals(np, ni, n2); vd.normals = n2; }
    if (nu.length) vd.uvs = nu;
    const m = new BABYLON.Mesh(name, scene);
    vd.applyToMesh(m);
    m.material = src.material;
    return m;
  }

  /* بيرجّع {root, bodyRoot, wheels:{front,rl,rr}, size} — الموديل على الأرض ومتظبط المقاس */
  TK.loadTukModel = async function (scene, opts) {
    opts = opts || {};
    const url = opts.url || 'rickshaw.glb';
    const res = await BABYLON.SceneLoader.ImportMeshAsync(null, '', url, scene);
    const src = res.meshes.filter(m => m.getTotalVertices() > 0)[0];
    if (!src) throw new Error('empty glb');

    const split = splitWheels(src);
    const parts = [];
    for (let g = 0; g < split.groups.length; g++) {
      const name = g === 0 ? 'body' : ('wheel' + g);
      const mesh = buildMeshFromTris(src, split.groups[g], name, scene);
      if (mesh) parts.push({ mesh: mesh, g: g });
    }
    src.dispose();

    // الأبعاد والمقاس
    let min = new BABYLON.Vector3(1e9, 1e9, 1e9), max = new BABYLON.Vector3(-1e9, -1e9, -1e9);
    parts.forEach(p => {
      const bb = p.mesh.getBoundingInfo().boundingBox;
      min = BABYLON.Vector3.Minimize(min, bb.minimum);
      max = BABYLON.Vector3.Maximize(max, bb.maximum);
    });
    const size = max.subtract(min);
    const targetLen = opts.length || 2.635;
    const scale = targetLen / Math.max(size.x, size.z);

    const root = new BABYLON.TransformNode('tukRoot', scene);
    const bodyRoot = new BABYLON.TransformNode('tukBody', scene);
    bodyRoot.parent = root;
    root.scaling.setAll(scale);

    // توسيط على المحورين + على الأرض
    const cx = (min.x + max.x) / 2, cz = (min.z + max.z) / 2;
    parts.forEach(p => {
      p.mesh.parent = bodyRoot;
      p.mesh.position.set(-cx, -min.y, -cz);
    });

    // محاور العجل (بعد التوسيط، في إحداثيات الموديل)
    const wheels = { front: null, rl: null, rr: null };
    const rawCenters = split.wheels.map(w => new BABYLON.Vector3(w.x, w.y, w.z));
    const centers = split.wheels.map(w => new BABYLON.Vector3(w.x - cx, w.y - min.y, w.z - cz));
    // العجلة الأمامية = اللي في نص العربية (أصغر |x|)
    const byX = centers.map((c, i) => ({ i: i, d: Math.abs(c.x) })).sort((a, b) => a.d - b.d);
    const frontIdx = byX.length ? byX[0].i : -1;
    const backIdx = byX.slice(1).map(o => o.i);
    const nodeFor = function (gi, center, name) {
      const part = parts.find(p => p.g === gi);
      if (!part) return null;
      const node = new BABYLON.TransformNode(name, scene);
      node.parent = bodyRoot;
      node.position.copyFrom(center);
      part.mesh.parent = node;
      const rc = rawCenters[gi - 1] || new BABYLON.Vector3(0, 0, 0);
      part.mesh.position.set(-rc.x, -rc.y, -rc.z);
      return node;
    };
    if (frontIdx >= 0) wheels.front = nodeFor(frontIdx + 1, centers[frontIdx], 'wheelFront');
    if (backIdx.length > 0) wheels.rl = nodeFor(backIdx[0] + 1, centers[backIdx[0]], 'wheelRL');
    if (backIdx.length > 1) wheels.rr = nodeFor(backIdx[1] + 1, centers[backIdx[1]], 'wheelRR');

    return {
      root: root, bodyRoot: bodyRoot, wheels: wheels, parts: parts,
      size: { x: size.x * scale, y: size.y * scale, z: size.z * scale },
      tris: split.triCount,
      wheelCenters: centers, frontIdx: frontIdx, splitInfo: split.wheels, groups: split.groups.map(g => g.length), comps: split.comps, totalComps: split.totalComps
    };
  };
  /* نسخة جديدة من الموديل */
  TK.cloneTuk = function (tmpl, scene) {
    const root = tmpl.root.clone('tukRoot_' + Math.random().toString(36).slice(2, 7), null, false);
    root.setEnabled(true);
    const all = root.getChildTransformNodes ? root.getChildTransformNodes(false) : [];
    let bodyRoot = null, front = null, rl = null, rr = null;
    for (let i = 0; i < all.length; i++) {
      const n = all[i];
      if (n.name.indexOf('tukBody') === 0 && !bodyRoot) bodyRoot = n;
      if (n.name === 'wheelFront') front = n;
      if (n.name === 'wheelRL') rl = n;
      if (n.name === 'wheelRR') rr = n;
    }
    return { root: root, bodyRoot: bodyRoot || root, wheels: { front: front, rl: rl, rr: rr }, size: tmpl.size, wheelCenters: tmpl.wheelCenters };
  };
})(window.TK);
