/* ===== مولّد واجهة مصرية (قوسات) — نسخة قابلة للتكرار ===== */
(function (TK) {
  'use strict';

  const CACHE = new WeakMap();

  function mats(scene) {
    if (CACHE.has(scene)) return CACHE.get(scene);
    function dyn(w, h, draw) {
      const t = new BABYLON.DynamicTexture('t', { width: w, height: h }, scene, false);
      draw(t.getContext(), w, h); t.update(false);
      return t;
    }
    const plaster = new BABYLON.StandardMaterial('plaster', scene);
    plaster.diffuseTexture = dyn(256, 256, function (c, w, h) {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        const v = 226 + Math.floor(Math.random() * 29);
        c.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.55)';
        c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 2 + Math.random() * 4);
      }
      // بقع رطوبة/شروخ خفيفة
      for (let i = 0; i < 12; i++) {
        const v = 200 + Math.floor(Math.random() * 26);
        c.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.30)';
        c.beginPath();
        c.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 26, 8 + Math.random() * 20, Math.random() * 3, 0, 7);
        c.fill();
      }
    });
    plaster.specularColor = new BABYLON.Color3(0.03, 0.03, 0.03);

    const M = {};
    function m(name, hex, em) {
      const mm = new BABYLON.StandardMaterial(name, scene);
      mm.diffuseColor = BABYLON.Color3.FromHexString(hex);
      mm.specularColor = new BABYLON.Color3(0.06, 0.06, 0.06);
      if (em) mm.emissiveColor = BABYLON.Color3.FromHexString(hex).scale(em);
      M[name] = mm;
    }
    m('trim', '#efe8d8');
    m('glass', '#0e161b');
    M.glass.specularColor = new BABYLON.Color3(0.5, 0.55, 0.6);
    m('shutter', '#3d5a3f');
    m('shutterB', '#5a4632');
    m('iron', '#242422');
    m('shopDark', '#4a3524');
    m('shopGlow', '#ffd9a0', 0.30);
    m('curbY', '#d9b02c');
    m('curbB', '#26261f');
    m('tank', '#a8adb2');
    m('pole', '#2f2f2d');
    m('lamp', '#ffe9c4', 0.30);
    M.awn = ['#b23b3b', '#2f6b4f', '#3b5f8a'].map(function (hex, i) { m('awn' + i, hex); return M['awn' + i]; });
    const out = { plaster: plaster, M: M };
    CACHE.set(scene, out);
    return out;
  }

  const SIGN_TEXTS = ['كشري التحرير', 'فول وطعمية', 'قهوة بلدي', 'بقالة', 'صيدلية', 'حلاق', 'عطارة', 'فكهاني', 'فرن', 'مشويات'];
  let SIGN_MATS = null, CLOTH_MATS = null, BACK_MAT = null;
  function sharedMats(scene) {
    if (SIGN_MATS) return;
    {
      const t = new BABYLON.DynamicTexture('bckt', { width: 256, height: 256 }, scene, false);
      const c = t.getContext();
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 256);
      c.fillStyle = 'rgba(30,34,40,0.72)';
      for (let y = 14; y < 246; y += 46) for (let x = 12; x < 246; x += 44) c.fillRect(x, y, 22, 30);
      t.update(false);
      const bm = new BABYLON.StandardMaterial('bckm', scene);
      bm.diffuseTexture = t;
      bm.diffuseColor = new BABYLON.Color3(0.92, 0.88, 0.80);
      bm.specularColor = new BABYLON.Color3(0.04, 0.04, 0.04);
      BACK_MAT = bm;
    }
    SIGN_MATS = SIGN_TEXTS.map(function (txt, i) {
      const t = new BABYLON.DynamicTexture('sg' + i, { width: 512, height: 128 }, scene, false);
      const c = t.getContext();
      const bg = ['#c0392b', '#1f4e79', '#2f6b4f'][i % 3];
      c.fillStyle = bg; c.fillRect(0, 0, 512, 128);
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 6; c.strokeRect(5, 5, 502, 118);
      c.fillStyle = '#fff'; c.font = 'bold 58px Cairo, Tahoma, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(txt, 256, 68);
      t.update(false);
      const m = new BABYLON.StandardMaterial('sgm' + i, scene);
      m.diffuseTexture = t; m.emissiveTexture = t;
      m.emissiveColor = new BABYLON.Color3(0.34, 0.32, 0.30);
      return m;
    });
    CLOTH_MATS = ['#c0392b', '#2980b9', '#e8c33a', '#27ae60', '#ecf0f1'].map(function (hex, i) {
      const m = new BABYLON.StandardMaterial('clm' + i, scene);
      m.diffuseColor = BABYLON.Color3.FromHexString(hex);
      m.backFaceCulling = false;
      return m;
    });
  }

  TK.buildFacade = function (scene, opts) {
    const o = opts || {};
    const rnd = o.rnd || Math.random;
    const { plaster, M } = mats(scene);
    const W = o.w || 10, D = o.d || 12, FLOORS = o.floors || 5;
    const FH = o.floorH || 3.2;
    const rot = o.rot || 0;
    const cx = o.x || 0, cz = o.z || 0;
    const tint = BABYLON.Color3.FromHexString(o.tint || '#efe6d2');
    const H = FLOORS * FH;

    const root = new BABYLON.TransformNode('bld', scene);
    root.position.set(cx, 0, cz);
    root.rotation.y = rot;

    const groups = new Map();
    function put(mat, mesh) {
      const k = mat.name;
      let g = groups.get(k);
      if (!g) { g = { mat: mat, list: [] }; groups.set(k, g); }
      g.list.push(mesh);
    }
    function box(mat, w, h, d, x, y, z, rz, rx) {
      const b = BABYLON.MeshBuilder.CreateBox('b', { width: w, height: h, depth: d }, scene);
      b.position.set(x, y, z);
      if (rz) b.rotation.z = rz;
      if (rx) b.rotation.x = rx;
      b.parent = root;
      put(mat, b);
      return b;
    }
    const zFront = D / 2;   // الواجهة على +z محليًا

    // بدن
    {
      const m = BABYLON.MeshBuilder.CreateBox('body', { width: W, height: H - FH, depth: D }, scene);
      m.position.set(0, FH + (H - FH) / 2, 0);
      m.parent = root;
      const pm = new BABYLON.StandardMaterial('pm' + Math.round(cx) + '_' + Math.round(cz), scene);
      pm.diffuseColor = tint;
      pm.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
      pm.ambientColor = new BABYLON.Color3(0, 0, 0);
      const u = W / 3, v = (H - FH) / 3, dd = D / 3;
      m.faceUV = [new BABYLON.Vector4(0, 0, dd, v), new BABYLON.Vector4(0, 0, dd, v),
        new BABYLON.Vector4(0, 0, u, v), new BABYLON.Vector4(0, 0, u, v),
        new BABYLON.Vector4(0, 0, u, dd), new BABYLON.Vector4(0, 0, u, dd)];
      m.material = pm;
      m.receiveShadows = true;
      m.isPickable = false;
      if (o.shadowGen) o.shadowGen.addShadowCaster(m);
    }

    // ضهر العمارة: شبابيك بدل حيطة فاضية
    {
      sharedMats(scene);
      const bh = H - FH;
      const bp = BABYLON.MeshBuilder.CreatePlane('bck', { width: W, height: bh }, scene);
      bp.position.set(0, FH + bh / 2, -zFront - 0.03);
      bp.rotation.y = Math.PI;
      bp.parent = root;
      const t2 = BACK_MAT.diffuseTexture;
      bp.material = BACK_MAT;
      bp.uvs = null;
      bp.isPickable = false;
    }

    // الدور الأرضي: قوسات + محلات
    const BAYS = Math.max(2, Math.round(W / 3.4));
    const bayW = W / BAYS, openW = bayW - 1.0;
    for (let i = 0; i < BAYS; i++) {
      const lx = -W / 2 + bayW * (i + 0.5);
      box(M.trim, 0.55, FH, 1.0, lx - bayW / 2 + 0.28, FH / 2, zFront - 0.5);
      box(M.trim, openW + 0.9, 0.2, 1.0, lx, FH - 0.1, zFront - 0.5);
      const r = openW / 2 + 0.18, segs = 10;
      for (let a = 0; a < segs; a++) {
        const ang = Math.PI * (a + 0.5) / segs;
        const segLen = (Math.PI * r) / segs + 0.06;
        box(M.trim, segLen, 0.3, 0.95, lx + Math.cos(ang) * r, FH - 1.05 + Math.sin(ang) * r, zFront - 0.5, ang + Math.PI / 2);
      }
      box(M.shopDark, openW + 0.2, FH - 0.9, 0.1, lx, (FH - 0.9) / 2, zFront - 2.4);
      box(M.shopGlow, openW - 0.4, 0.14, 0.12, lx, FH - 1.0, zFront - 2.3);
      box(M.shopGlow, openW - 0.5, 0.1, 0.1, lx, 0.55, zFront - 2.3);
      const awn = M.awn[Math.floor(rnd() * 3)];
      box(awn, openW + 0.6, 0.05, 1.20, lx, FH - 1.55, zFront + 0.56, 0, -0.31);   // مظلة مايلة ١٨° بعمق ١.٢م وسُمك ٥سم
      box(awn, openW + 0.6, 0.30, 0.05, lx, FH - 1.78, zFront + 1.14);             // كسوة المظلة
      box(M.trim, 0.06, FH - 1.62, 0.06, lx - openW / 2 - 0.22, (FH - 1.62) / 2, zFront + 1.12);  // عمود رفيع شمال
      box(M.trim, 0.06, FH - 1.62, 0.06, lx + openW / 2 + 0.22, (FH - 1.62) / 2, zFront + 1.12);  // عمود رفيع يمين
      // يافطة
      if (rnd() < 0.85) {
        sharedMats(scene);
        const sm = SIGN_MATS[Math.floor(rnd() * SIGN_MATS.length)];
        const pl = BABYLON.MeshBuilder.CreatePlane('sign', { width: openW + 0.4, height: 0.85 }, scene);
        pl.position.set(lx, FH + 0.55, zFront + 0.30);
        pl.parent = root;
        pl.material = sm;
        pl.isPickable = false;
      }
    }

    // الأدوار العليا
    const nWin = Math.max(3, Math.round(W / 2.6));
    const shutter = (rnd() < 0.5) ? M.shutter : M.shutterB;
    const balconyFloor = 1 + Math.floor(rnd() * 2); // كل كام دور بلكونة
    for (let f = 1; f < FLOORS; f++) {
      const y0 = f * FH;
      box(M.trim, W + 0.4, 0.2, 0.34, 0, y0 + 0.02, zFront + 0.08);
      for (let i = 0; i < nWin; i++) {
        const wx = -W / 2 + (W / nWin) * (i + 0.5);
        const wy = y0 + 1.75;
        box(M.glass, 1.0, 1.5, 0.1, wx, wy, zFront - 0.12);
        box(M.trim, 1.16, 0.1, 0.16, wx, wy + 0.8, zFront - 0.06);
        box(M.trim, 1.16, 0.1, 0.16, wx, wy - 0.8, zFront - 0.06);
        box(M.trim, 0.1, 1.6, 0.16, wx - 0.53, wy, zFront - 0.06);
        box(M.trim, 0.1, 1.6, 0.16, wx + 0.53, wy, zFront - 0.06);
        box(M.trim, 1.3, 0.12, 0.24, wx, wy - 0.87, zFront + 0.06);
        if (rnd() < 0.6) {
          box(shutter, 0.26, 1.55, 0.07, wx - 0.62, wy, zFront + 0.03);
          box(shutter, 0.26, 1.55, 0.07, wx + 0.62, wy, zFront + 0.03);
        }
      }
      if (f % balconyFloor === 0) {
        const bw = Math.min(W * 0.55, 4.6);
        box(M.trim, bw, 0.16, 0.95, 0, y0 + 0.78, zFront + 0.48);
        box(M.iron, bw, 0.07, 0.07, 0, y0 + 1.62, zFront + 0.92);
        for (let b = 0; b <= 12; b++) {
          box(M.iron, 0.04, 0.85, 0.04, -bw / 2 + (b / 12) * bw, y0 + 1.2, zFront + 0.92);
        }
        box(M.iron, 0.07, 0.07, 0.9, -bw / 2, y0 + 1.62, zFront + 0.48);
        box(M.iron, 0.07, 0.07, 0.9, bw / 2, y0 + 1.62, zFront + 0.48);
        sharedMats(scene);
        for (let cl = 0; cl < 5; cl++) {
          const cm = CLOTH_MATS[(cl + f) % 5];
          const p = BABYLON.MeshBuilder.CreatePlane('cloth', { width: 0.45, height: 0.7, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
          p.position.set(-bw / 2 + 0.5 + cl * ((bw - 1) / 4), y0 + 1.25, zFront + 0.95);
          p.parent = root;
          p.material = cm;
          p.isPickable = false;
        }
      }
      if (f % 2 === 0) box(M.trim, 0.85, 0.55, 0.4, -W / 2 + 1.2, y0 + 2.55, zFront + 0.22);
    }

    // سطح
    box(M.trim, W, 0.22, D, 0, H + 0.11, 0);          // بلاطة السطح
    box(M.trim, W + 0.3, 0.8, 0.3, 0, H + 0.4, zFront - 0.15);
    box(M.trim, 0.3, 0.8, D, -W / 2 + 0.15, H + 0.4, 0);
    box(M.trim, 0.3, 0.8, D, W / 2 - 0.15, H + 0.4, 0);
    const nTank = 1 + Math.floor(rnd() * 3);
    for (let t = 0; t < nTank; t++) {
      const tk = BABYLON.MeshBuilder.CreateCylinder('tank', { diameter: 1.2, height: 1.3, tessellation: 10 }, scene);
      tk.position.set(-W / 2 + 1.5 + t * 2.6, H + 1.05, (t % 2 ? 1.5 : -1.5));
      tk.parent = root;
      put(M.tank, tk);
    }

    // دمج داخل المبنى
    groups.forEach(function (g) {
      if (g.list.length < 2) { g.list[0].material = g.mat; g.list[0].isPickable = false; if (o.shadowGen) o.shadowGen.addShadowCaster(g.list[0]); return; }
      const merged = BABYLON.Mesh.MergeMeshes(g.list, true, true, undefined, false, false);
      if (!merged) return;
      merged.material = g.mat;
      merged.isPickable = false;
      merged.receiveShadows = true;
      if (o.shadowGen) o.shadowGen.addShadowCaster(merged);
    });

    return root;
  };
})(window.TK);
