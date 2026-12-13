/* ===== توك توك زعبولا — core utilities ===== */
window.TK = window.TK || {};
(function (TK) {
  'use strict';

  TK.mulberry32 = function (a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  TK.PAL = {
    asphalt: '#3b3b3d', asphalt2: '#454546', sidewalk: '#a89c8c', curb: '#c6b9a4',
    bld1: '#c9a06a', bld2: '#b9744f', bld3: '#8fa08a', bld4: '#cdb892',
    bld5: '#a8836f', bld6: '#d8c3a1', bld7: '#9c8f7a', bld8: '#bfa58a',
    dark: '#241f1c', win: '#26333c', metal: '#8a8f94', wood: '#7a5230',
    awn1: '#b23b3b', awn2: '#2f6b4f', awn3: '#d9a13b', awn4: '#3b5f8a',
    cl1: '#efe7d6', cl2: '#c94f4f', cl3: '#4f7ec9', cl4: '#e0c14f', cl5: '#4fae7a',
    cl6: '#d98ab0', cl7: '#ffffff',
    skin: '#b0805a', sh1: '#3f5f8f', sh2: '#8f3f4f', sh3: '#3f7f5f',
    sh4: '#d9c8a8', pants: '#2c2f36', hair: '#1b1614',
    white: '#e8e8e0', yellow: '#e8c33a', red: '#c93a3a', green: '#2f7f4f',
    black: '#171717', sand: '#cbb894', blue: '#2f4f7f'
  };

  TK.mat = function (scene, color, opts) {
    opts = opts || {};
    if (!scene.__tkMats) scene.__tkMats = new Map();
    const matCache = scene.__tkMats;
    const key = color + '|' + (opts.emissive || 0) + '|' + (opts.alpha === undefined ? 1 : opts.alpha) + '|' + (opts.backFace ? 1 : 0);
    let m = matCache.get(key);
    if (m) return m;
    m = new BABYLON.StandardMaterial('m' + key.replace(/[^a-z0-9]/gi, ''), scene);
    const c = BABYLON.Color3.FromHexString(color);
    m.diffuseColor = c;
    m.specularColor = new BABYLON.Color3(0.14, 0.14, 0.14);
    m.specularPower = 48;
    m.ambientColor = c.scale(0.55);
    if (opts.emissive) m.emissiveColor = c.scale(opts.emissive);
    if (opts.alpha !== undefined && opts.alpha < 1) { m.alpha = opts.alpha; m.needAlphaBlending = function () { return true; }; }
    if (opts.backFace) m.backFaceCulling = false;
    if (opts.freeze !== false) m.freeze();
    matCache.set(key, m);
    return m;
  };

  /* Collects primitives and merges them per material to keep draw calls low. */
  TK.Builder = class {
    constructor(scene) { this.scene = scene; this.groups = new Map(); }
    add(mesh, material) {
      const k = material.name;
      let g = this.groups.get(k);
      if (!g) { g = { mat: material, list: [] }; this.groups.set(k, g); }
      g.list.push(mesh);
      return mesh;
    }
    box(mat, w, h, d, x, y, z, ry, rx, rz) {
      const m = BABYLON.MeshBuilder.CreateBox('b', { width: w, height: h, depth: d }, this.scene);
      m.position.set(x || 0, y || 0, z || 0);
      if (ry) m.rotation.y = ry;
      if (rx) m.rotation.x = rx;
      if (rz) m.rotation.z = rz;
      return this.add(m, mat);
    }
    tbox(mat, wb, wt, h, db, dt, x, y, z, ry) {
      const m = TK.tboxMesh(this.scene, wb, wt, h, db, dt, 'tb');
      m.position.set(x || 0, y || 0, z || 0);
      if (ry) m.rotation.y = ry;
      return this.add(m, mat);
    }
    cyl(mat, dia, h, x, y, z, tess, ry, rx) {
      const m = BABYLON.MeshBuilder.CreateCylinder('c', { diameter: dia, height: h, tessellation: tess || 8 }, this.scene);
      m.position.set(x || 0, y || 0, z || 0);
      if (ry) m.rotation.y = ry;
      if (rx) m.rotation.x = rx;
      return this.add(m, mat);
    }
    plane(mat, w, h, x, y, z, ry, rx) {
      const m = BABYLON.MeshBuilder.CreatePlane('p', { width: w, height: h, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, this.scene);
      m.position.set(x || 0, y || 0, z || 0);
      if (ry) m.rotation.y = ry;
      if (rx) m.rotation.x = rx;
      return this.add(m, mat);
    }
    sphere(mat, dia, x, y, z, seg) {
      const m = BABYLON.MeshBuilder.CreateSphere('s', { diameter: dia, segments: seg || 6 }, this.scene);
      m.position.set(x || 0, y || 0, z || 0);
      return this.add(m, mat);
    }
    finish(freeze) {
      const out = [];
      for (const g of this.groups.values()) {
        let mesh;
        if (g.list.length === 1) {
          mesh = g.list[0];
          mesh.material = g.mat;
        } else {
          mesh = BABYLON.Mesh.MergeMeshes(g.list, true, true, undefined, false, false);
          if (!mesh) continue;
          mesh.material = g.mat;
        }
        mesh.isPickable = false;
        mesh.alwaysSelectAsActiveMesh = false;
        mesh.cullingStrategy = BABYLON.AbstractMesh.CULLINGSTRATEGY_BOUNDINGSPHERE_ONLY;
        if (freeze !== false) {
          mesh.computeWorldMatrix(true);
          mesh.freezeWorldMatrix();
        }
        out.push(mesh);
      }
      this.groups.clear();
      return out;
    }
  };

  /* صندوق بحواف مشطوفة (قاعدة أعرض من السقف) — بيكسر شكل المكعب */
  TK.tboxMesh = function (scene, wb, wt, h, db, dt, name) {
    const x0 = wb / 2, z0 = db / 2, x1 = wt / 2, z1 = dt / 2, y0 = -h / 2, y1 = h / 2;
    const positions = [
      -x0, y0, -z0, x0, y0, -z0, x0, y0, z0, -x0, y0, z0,
      -x1, y1, -z1, x1, y1, -z1, x1, y1, z1, -x1, y1, z1
    ];
    const indices = [
      0, 1, 2, 0, 2, 3,      // قاع
      4, 6, 5, 4, 7, 6,      // سقف
      0, 5, 1, 0, 4, 5,      // -z
      1, 6, 2, 1, 5, 6,      // +x
      2, 7, 3, 2, 6, 7,      // +z
      3, 4, 0, 3, 7, 4       // -x
    ];
    const normals = [];
    BABYLON.VertexData.ComputeNormals(positions, indices, normals);
    const uvs = [];
    for (let i = 0; i < positions.length; i += 3) {
      uvs.push((positions[i] / (wb || 1)) + 0.5, (positions[i + 2] / (db || 1)) + 0.5);
    }
    const vd = new BABYLON.VertexData();
    vd.positions = positions; vd.indices = indices; vd.normals = normals; vd.uvs = uvs;
    const m = new BABYLON.Mesh(name || 'tbox', scene);
    vd.applyToMesh(m);
    return m;
  };

  TK.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  TK.lerp = function (a, b, t) { return a + (b - a) * t; };
  TK.damp = function (a, b, lambda, dt) { return TK.lerp(a, b, 1 - Math.exp(-lambda * dt)); };
  TK.smoothstep = function (t) { t = TK.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  TK.vec = function (x, y, z) { return new BABYLON.Vector3(x, y, z); };

  TK.makeSky = function (scene, top, bottom) {
    const tex = new BABYLON.DynamicTexture('sky', { width: 8, height: 128 }, scene, false);
    const ctx = tex.getContext();
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#4d7fbf');
    g.addColorStop(0.35, '#8fb0d8');
    g.addColorStop(0.55, '#e0c9a8');
    g.addColorStop(0.66, '#f0d3a4');
    g.addColorStop(0.75, '#c9a583');
    g.addColorStop(1, '#9c7f66');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 128);
    tex.update(false);
    const m = new BABYLON.StandardMaterial('skym', scene);
    m.diffuseTexture = tex;
    m.emissiveTexture = tex;
    m.disableLighting = true;
    m.backFaceCulling = false;
    m.fogEnabled = false;
    m.freeze();
    const sky = BABYLON.MeshBuilder.CreateSphere('sky', { diameter: 400, segments: 6, sideOrientation: BABYLON.Mesh.BACKSIDE }, scene);
    sky.material = m;
    sky.isPickable = false;
    sky.infiniteDistance = true;
    sky.freezeWorldMatrix();
    return sky;
  };
})(window.TK);
