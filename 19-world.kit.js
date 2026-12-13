/* ===== توك توك زعبولا — الحارة (بلوك واحد مظبوط + تكرار) ===== */
(function (TK) {
  'use strict';

  function dynTex(scene, w, h, draw, name) {
    const t = new BABYLON.DynamicTexture(name || 'dt', { width: w, height: h }, scene, false);
    const c = t.getContext();
    draw(c, w, h);
    t.update(false);
    t.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
    t.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
    t.anisotropicFilteringLevel = 1;
    return t;
  }

  /* يفط المحلات بخط عربي */
  function signTexture(scene, text, bg, fg) {
    return dynTex(scene, 256, 64, function (c, w, h) {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4);
      c.fillStyle = fg;
      c.font = 'bold 34px "Cairo", Tahoma, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, w / 2, h / 2 + 2);
    }, 'sign' + text);
  }

  TK.buildWorld = function (scene, kit) {
    const rnd = TK.mulberry32(424242);
    const ROAD = 13.5;        // الشارع الرئيسي
    const WALK = 2.4;         // الرصيف
    const BLOCK = 20;         // عمق البلوك
    const N = 3;              // عدد البلوكات في كل اتجاه
    const PITCH = ROAD + BLOCK + WALK * 2;
    const HALF = (N * PITCH) / 2;

    const colliders = [];
    const missionSpots = [];
    const blocks = [];

    /* ---------- خامات حقيقية بمقاس صح ---------- */
    const TILE = 1.0; // التكستشر بيغطي متر واحد
    const matPlaster = function (tint, name) {
      const m = new BABYLON.StandardMaterial(name, scene);
      const t = new BABYLON.Texture('concrete.jpg', scene);
      t.uScale = 0.34; t.vScale = 0.34;
      m.diffuseTexture = t;
      m.diffuseColor = BABYLON.Color3.FromHexString(tint);
      m.ambientColor = BABYLON.Color3.FromHexString(tint).scale(0.6);
      m.specularColor = new BABYLON.Color3(0.04, 0.04, 0.04);
      m.freeze();
      return m;
    };
    const matBrick = function (tint, name) {
      const m = new BABYLON.StandardMaterial(name, scene);
      const t = new BABYLON.Texture('brick.jpg', scene);
      t.uScale = 0.9; t.vScale = 0.9;
      m.diffuseTexture = t;
      m.diffuseColor = BABYLON.Color3.FromHexString(tint);
      m.specularColor = new BABYLON.Color3(0.04, 0.04, 0.04);
      m.freeze();
      return m;
    };
    const walls = [
      matPlaster('#f0e2c8', 'w1'), matPlaster('#e8dcc4', 'w2'), matPlaster('#dfe4e8', 'w3'),
      matBrick('#e8c4a8', 'w4'), matPlaster('#f2e6c0', 'w5'), matPlaster('#d8cfc0', 'w6')
    ];

    const roadMat = new BABYLON.StandardMaterial('roadMat', scene);
    const rt = dynTex(scene, 128, 128, function (c, w, h) {
      c.fillStyle = '#4a4a48'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) {
        const v = 40 + Math.floor(Math.random() * 60);
        c.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 2) + ')';
        c.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4);
      }
    }, 'asphalt');
    rt.uScale = 26; rt.vScale = 26;
    roadMat.diffuseTexture = rt;
    roadMat.specularColor = new BABYLON.Color3(0.05, 0.05, 0.06);
    roadMat.freeze();

    const walkMat = new BABYLON.StandardMaterial('walkMat', scene);
    const wt = new BABYLON.Texture('paving.jpg', scene);
    wt.uScale = 16; wt.vScale = 16;
    walkMat.diffuseTexture = wt;
    walkMat.diffuseColor = new BABYLON.Color3(0.72, 0.72, 0.70);
    walkMat.specularColor = new BABYLON.Color3(0.04, 0.04, 0.04);
    walkMat.freeze();

    const M = {
      frame: TK.mat(scene, '#e6e2d6'),
      glass: TK.mat(scene, '#2b3d4a', { emissive: 0.18 }),
      iron: TK.mat(scene, '#3b3a36'),
      sill: TK.mat(scene, '#d6d0c2'),
      door: TK.mat(scene, '#6b4a2f'),
      awning: [TK.mat(scene, '#b23b3b'), TK.mat(scene, '#2f6b4f'), TK.mat(scene, '#3b5f8a'), TK.mat(scene, '#d9a13b')],
      inner: TK.mat(scene, '#e8c88a', { emissive: 0.85 }),
      tank: TK.mat(scene, '#9aa0a6'),
      rebar: TK.mat(scene, '#6b5a4a'),
      white: TK.mat(scene, '#e8e4da', { emissive: 0.1 }),
      black: TK.mat(scene, '#20201e'),
      curbY: TK.mat(scene, '#d8b22e'),
      curbB: TK.mat(scene, '#26261f'),
      shopIn: TK.mat(scene, '#f0d3a0', { emissive: 0.75 }),
      shutter: TK.mat(scene, '#5b6b52')
    };

    /* ---------- أدوات بناء ---------- */
    const byMat = new Map();
    const kitGroups = new Map();
    function add(mesh, mat) {
      let g = byMat.get(mat.name);
      if (!g) { g = { mat: mat, list: [] }; byMat.set(mat.name, g); }
      g.list.push(mesh);
    }
    function box(mat, w, h, d, x, y, z, ry) {
      const m = BABYLON.MeshBuilder.CreateBox('b', { width: w, height: h, depth: d }, scene);
      m.position.set(x, y, z);
      if (ry) m.rotation.y = ry;
      add(m, mat);
      return m;
    }
    // حيطة بواجهة متكررة صح
    function wallBox(mat, w, h, d, x, y, z) {
      const m = BABYLON.MeshBuilder.CreateBox('wall', { width: w, height: h, depth: d }, scene);
      m.position.set(x, y, z);
      const uW = w / TILE, uD = d / TILE, vH = h / TILE;
      m.faceUV = [
        new BABYLON.Vector4(0, 0, uD, vH),
        new BABYLON.Vector4(0, 0, uD, vH),
        new BABYLON.Vector4(0, 0, uW, vH),
        new BABYLON.Vector4(0, 0, uW, vH),
        new BABYLON.Vector4(0, 0, uW, uD),
        new BABYLON.Vector4(0, 0, uW, uD)
      ];
      add(m, mat);
      return m;
    }

    /* ---------- عمارة كاملة على الشارع ---------- */
    // (x,z) مركز الحيطة الأمامية، بتتفرع على محور Z (الواجهة +Z)
    function building(x, zFront, width, depth, floors, mat, opts) {
      opts = opts || {};
      const H = floors * 3.0;
      const cz = zFront - depth / 2;
      // البدن من فوق الدور الأرضي
      wallBox(mat, width, H - 3.2, depth, x, 3.2 + (H - 3.2) / 2, cz);
      const brickMat = matBrick('#e6bda0', 'gb' + Math.round(x) + '_' + Math.round(zFront));
      // الدور الأرضي: حيطة كاملة + واجهة محل غاطسة بسيطة
      wallBox(brickMat, width, 3.2, depth, x, 1.6, cz);
      const shopW = Math.min(width * 0.66, 3.4);
      // فتحة المحل: صندوق غاطس ٤٠ سم + نور جوّه
      box(M.black, shopW + 0.14, 2.62, 0.42, x, 1.31, zFront + 0.02);
      box(M.inner, shopW, 2.42, 0.05, x, 1.24, zFront - 0.18);
      box(M.door, shopW + 0.1, 0.1, 0.5, x, 2.66, zFront + 0.0);
      // مظلة فوق المحل
      const awn = M.awning[Math.floor(rnd() * M.awning.length)];
      box(awn, shopW + 0.5, 0.07, 0.9, x, 2.8, zFront + 0.44);
      // يافطة مسطحة على الحيطة
      if (opts.signMat) {
        const s = BABYLON.MeshBuilder.CreatePlane('sign', { width: shopW, height: 0.6 }, scene);
        s.position.set(x, 3.42, zFront + 0.03);
        s.material = opts.signMat;
        s.isPickable = false;
        byMat.set('__sign' + x + '_' + zFront, { mat: opts.signMat, list: [s] });
      }

      // شبابيك وبلكونات على الواجهة
      for (let f = 1; f < floors; f++) {
        const y = 3.2 + (f - 1) * 3.0;
        const n = Math.max(2, Math.floor(width / 2.4));
        for (let i = 0; i < n; i++) {
          const wx = x - width / 2 + (i + 0.5) * (width / n);
          // شباك غاطس ١٢ سم
          box(M.glass, 1.0, 1.35, 0.06, wx, y + 1.5, zFront - 0.10);
          box(M.frame, 1.12, 0.07, 0.1, wx, y + 2.18, zFront - 0.06);
          box(M.frame, 1.12, 0.07, 0.1, wx, y + 0.82, zFront - 0.06);
          box(M.frame, 0.07, 1.42, 0.1, wx - 0.53, y + 1.5, zFront - 0.06);
          box(M.frame, 0.07, 1.42, 0.1, wx + 0.53, y + 1.5, zFront - 0.06);
          box(M.sill, 1.24, 0.09, 0.18, wx, y + 0.76, zFront + 0.02);
        }
        // بلكونة على دور وبدون
        if (rnd() < 0.65) {
          const bw = width * 0.46;
          const bx = x + (rnd() < 0.5 ? -1 : 1) * (width * 0.22);
          box(M.sill, bw, 0.12, 0.85, bx, y + 0.72, zFront + 0.42);
          // درابزين حديد
          box(M.iron, bw, 0.05, 0.05, bx, y + 1.55, zFront + 0.82);
          for (let b = 0; b <= 8; b++) {
            box(M.iron, 0.035, 0.8, 0.035, bx - bw / 2 + (b / 8) * bw, y + 1.15, zFront + 0.82);
          }
          box(M.iron, 0.05, 0.05, 0.8, bx - bw / 2, y + 1.55, zFront + 0.42);
          box(M.iron, 0.05, 0.05, 0.8, bx + bw / 2, y + 1.55, zFront + 0.42);
          // غسيل معلّق
          if (rnd() < 0.7) {
            const cm = [TK.mat(scene, '#efe7d6'), TK.mat(scene, '#c94f4f'), TK.mat(scene, '#4f7ec9'), TK.mat(scene, '#e0c14f')][Math.floor(rnd() * 4)];
            for (let cl = 0; cl < 3; cl++) {
              const p = BABYLON.MeshBuilder.CreatePlane('cloth', { width: 0.34, height: 0.5, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
              p.position.set(bx - 0.5 + cl * 0.5, y + 1.28, zFront + 0.84);
              add(p, cm);
            }
            box(M.iron, bw * 0.9, 0.02, 0.02, bx, y + 1.55, zFront + 0.84);
          }
        }
      }
      // سطح: سور + خزان + حديد تسليح
      box(mat, width, 0.6, 0.2, x, H + 0.3, zFront - 0.1);
      box(mat, width, 0.6, 0.2, x, H + 0.3, zFront - depth + 0.1);
      box(mat, 0.2, 0.6, depth, x - width / 2 + 0.1, H + 0.3, cz);
      box(mat, 0.2, 0.6, depth, x + width / 2 - 0.1, H + 0.3, cz);
      if (rnd() < 0.7) {
        const tk = BABYLON.MeshBuilder.CreateCylinder('tank', { diameter: 1.0, height: 1.1, tessellation: 8 }, scene);
        tk.position.set(x + (rnd() - 0.5) * width * 0.4, H + 0.85, cz + (rnd() - 0.5) * depth * 0.4);
        add(tk, M.tank);
      }
      if (rnd() < 0.5) {
        for (let a = 0; a < 5; a++) {
          const rod = BABYLON.MeshBuilder.CreateCylinder('rod', { diameter: 0.06, height: 1.5, tessellation: 4 }, scene);
          rod.position.set(x - width * 0.3 + a * (width * 0.15), H + 0.85, cz + depth * 0.2);
          add(rod, M.rebar);
        }
      }
      // دش + تكييف على الواجهة
      if (rnd() < 0.6) {
        const dish = BABYLON.MeshBuilder.CreateCylinder('dish', { diameter: 0.7, height: 0.08, tessellation: 10 }, scene);
        dish.position.set(x + width * 0.3, H - 0.8, zFront + 0.35);
        dish.rotation.x = 0.9;
        add(dish, M.white);
      }
      if (rnd() < 0.5) {
        box(M.white, 0.7, 0.5, 0.3, x - width * 0.25, 3.9, zFront + 0.18);
      }
    }

    /* ---------- الأرضية والشوارع ---------- */
    const ground = BABYLON.MeshBuilder.CreateBox('ground', { width: N * PITCH + 60, height: 1, depth: N * PITCH + 60 }, scene);
    ground.position.y = -0.5;
    ground.material = roadMat;
    ground.isPickable = false;
    ground.metadata = { drivable: true };
    ground.computeWorldMatrix(true);
    ground.freezeWorldMatrix();

    const signs = ['كشري التحرير', 'فول وطعمية', 'قهوة بلدي', 'بقالة الأمانة', 'صيدلية النور', 'حلاق الأسطى', 'عطارة', 'ميكانيكي'];
    const signMats = signs.map(function (t, i) {
      const m = new BABYLON.StandardMaterial('sg' + i, scene);
      m.diffuseTexture = signTexture(scene, t, ['#e8c33a', '#2f6b4f', '#b23b3b', '#3b5f8a'][i % 4], '#1a1a1a');
      m.emissiveTexture = m.diffuseTexture;
      m.emissiveColor = new BABYLON.Color3(0.55, 0.5, 0.45);
      m.freeze();
      return m;
    });

    // شبكة: شوارع في اتجاه X و Z
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const bx = -HALF + i * PITCH + PITCH / 2;
        const bz = -HALF + j * PITCH + PITCH / 2;
        blocks.push({ x: bx, z: bz, size: BLOCK });
        colliders.push({ x: bx, z: bz, w: BLOCK, d: BLOCK, h: 20 });

        // رصيف حوالين البلوك
        const sw = BABYLON.MeshBuilder.CreateBox('sw', { width: BLOCK + WALK * 2, height: 0.15, depth: BLOCK + WALK * 2 }, scene);
        sw.position.set(bx, 0.075, bz);
        add(sw, walkMat);
        // بردورة
        // بردورة مصبوغة أصفر/أسود
        const CW = BLOCK + WALK * 2, CK = 0.26;
        const segL = 1.1;
        const nSeg = Math.round(CW / segL);
        for (let q = 0; q < nSeg; q++) {
          const cm = (q % 2 === 0) ? M.curbY : M.curbB;
          const off = -CW / 2 + segL * (q + 0.5);
          box(cm, segL, 0.2, CK, bx + off, 0.1, bz + CW / 2 - CK / 2);
          box(cm, segL, 0.2, CK, bx + off, 0.1, bz - CW / 2 + CK / 2);
          box(cm, CK, 0.2, segL, bx + CW / 2 - CK / 2, 0.1, bz + off);
          box(cm, CK, 0.2, segL, bx - CW / 2 + CK / 2, 0.1, bz + off);
        }

        // كيت Kenney: مباني على الأربع جوانب
        const slots = [
          { nx: 0, nz: 1, rot: 0 },
          { nx: 0, nz: -1, rot: Math.PI },
          { nx: 1, nz: 0, rot: Math.PI / 2 },
          { nx: -1, nz: 0, rot: -Math.PI / 2 }
        ];
        const kitB = (kit && kit.buildings.length) ? kit.buildings : null;
        const eg = kit && kit.egypt;
        const TINT = ['#c9a99a', '#d9cbb0', '#efe3cc', '#a9b0b8', '#dcc98f', '#9fb4c0', '#e8e8e3'];
        if (eg) {
          const slots2 = [
            { nx: 0, nz: 1, rot: 0 }, { nx: 0, nz: -1, rot: Math.PI },
            { nx: 1, nz: 0, rot: Math.PI / 2 }, { nx: -1, nz: 0, rot: -Math.PI / 2 }
          ];
          slots2.forEach(function (sl) {
            const sc = (BLOCK * 0.82) / Math.max(eg.w, eg.d);
            const c = eg.mesh.clone('eg');
            c.setEnabled(true);
            c.rotation.y = sl.rot + (rnd() < 0.3 ? Math.PI : 0);
            const hScale = 0.82 + rnd() * 0.45;
            c.scaling.set(sc, sc * hScale, sc);
            const setback = 2.5 + rnd() * 3.5;
            const off = BLOCK / 2 - setback - (eg.d * sc) / 2;
            const baseY = 0.15 - eg.minY * sc * hScale;
            c.position.set(bx + sl.nx * off, baseY, bz + sl.nz * off);
            // حزام أساس رفيع بس (مش يردم الدور الأرضي)
            const bmat = walls[Math.floor(rnd() * walls.length)];
            box(bmat, eg.w * sc + 0.3, 0.45, eg.d * sc + 0.3, bx + sl.nx * off, 0.2, bz + sl.nz * off);
            c.isPickable = false;
            if (c.material) {
              const m = c.material.clone('egm' + Math.round(bx) + Math.round(bz) + sl.rot);
              const tint = BABYLON.Color3.FromHexString(TINT[Math.floor(rnd() * TINT.length)]);
              if (m.albedoColor !== undefined) { m.albedoColor = tint; } // PBR من glTF
              if (m.diffuseColor !== undefined) m.diffuseColor = tint;
              if (m.albedoTexture) m.albedoTexture.level = 0.35;
              if (m.diffuseTexture) m.diffuseTexture.level = 0.35;
              c.material = m;
            }
            const g = kitGroups.get('eg' + Math.floor(rnd() * 3));
            if (g) g.list.push(c); else kitGroups.set('eg' + Math.floor(rnd() * 3), { mat: c.material, list: [c] });
          });
        }

        if (kitB && !eg) {
          slots.forEach(function (sl) {
            for (let k = 0; k < 2; k++) {
              const tpl = kitB[Math.floor(rnd() * kitB.length)];
              const slotW = BLOCK / 2;
              // مكان الفتحة على حرف البلوك
              const along = -BLOCK / 2 + slotW * (k + 0.5);
              const px = bx + sl.nx * (BLOCK / 2) + (sl.nx === 0 ? along : 0);
              const pz = bz + sl.nz * (BLOCK / 2) + (sl.nz === 0 ? along : 0);
              let sc = (slotW * 0.92) / Math.max(tpl.w, tpl.d);
              const maxH = 21;
              if (tpl.h * sc > maxH) sc = maxH / tpl.h;
              const c = tpl.mesh.clone('bd');
              c.setEnabled(true);
              c.rotation.y = sl.rot;
              c.scaling.setAll(sc);
              c.position.set(px - sl.nx * (tpl.d * sc * 0.5 - 0.3), 0.15 - tpl.minY * sc,
                             pz - sl.nz * (tpl.d * sc * 0.5 - 0.3));
              c.isPickable = false;
              const g = kitGroups.get(tpl.url);
              if (g) g.list.push(c); else kitGroups.set(tpl.url, { mat: c.material, list: [c] });
            }
            // محلات الدور الأرضي تحت العمارة (تملأ الفراغ وتدي إحساس الشارع)
            const fw = eg.w * sc, fd = eg.d * sc;
            const faceW = (sl.nx !== 0) ? fd : fw;   // العرض المواجه للشارع
            const faceOff = (sl.nx !== 0) ? fw : fd;
            const dirX = sl.nx, dirZ = sl.nz;
            const cx2 = bx + sl.nx * off, cz2 = bz + sl.nz * off;
            const shopDepth = 0.9;
            const nShops = Math.max(2, Math.round(faceW / 3.4));
            const sw = faceW / nShops;
            for (let si = 0; si < nShops; si++) {
              const along = -faceW / 2 + sw * (si + 0.5);
              const sx = cx2 + (dirZ !== 0 ? along : 0) + dirX * (faceOff / 2 - shopDepth / 2);
              const sz = cz2 + (dirX !== 0 ? along : 0) + dirZ * (faceOff / 2 - shopDepth / 2);
              // حيطة المحل جوّه + نور
              box(M.shopIn, (dirZ !== 0 ? sw * 0.92 : shopDepth), 2.5, (dirZ !== 0 ? shopDepth : sw * 0.92), sx, 1.35, sz);
              // مظلة
              const awn = M.awning[Math.floor(rnd() * M.awning.length)];
              box(awn, (dirZ !== 0 ? sw : 1.0), 0.08, (dirZ !== 0 ? 1.0 : sw),
                  cx2 + dirX * (faceOff / 2 + 0.45) + (dirZ !== 0 ? along : 0), 3.0,
                  cz2 + dirZ * (faceOff / 2 + 0.45) + (dirX !== 0 ? along : 0));
              // يافطة مضيئة
              if (rnd() < 0.8) {
                const sm2 = signMats[Math.floor(rnd() * signMats.length)];
                const plane = BABYLON.MeshBuilder.CreatePlane('sign', { width: sw * 0.8, height: 0.75 }, scene);
                plane.position.set(cx2 + dirX * (faceOff / 2 + 0.06) + (dirZ !== 0 ? along : 0), 3.6,
                                   cz2 + dirZ * (faceOff / 2 + 0.06) + (dirX !== 0 ? along : 0));
                plane.rotation.y = sl.rot;
                plane.isPickable = false;
                let gg = byMat.get(sm2.name);
                if (!gg) { gg = { mat: sm2, list: [] }; byMat.set(sm2.name, gg); }
                gg.list.push(plane);
              }
            }
            // يافطة عربية على بعض المحلات
            if (rnd() < 0.55) {
              const sm = signMats[Math.floor(rnd() * signMats.length)];
              const sw2 = Math.min(BLOCK * 0.42, 3.2);
              const plane = BABYLON.MeshBuilder.CreatePlane('sign', { width: sw2, height: 0.7 }, scene);
              const off = BLOCK / 2 + WALK - 0.06;
              plane.position.set(bx + sl.nx * off, 3.9, bz + sl.nz * off);
              plane.rotation.y = sl.rot;
              plane.isPickable = false;
              let gg = byMat.get(sm.name);
              if (!gg) { gg = { mat: sm, list: [] }; byMat.set(sm.name, gg); }
              gg.list.push(plane);
            }
          });
        }
        // نقطة مهمة في نص التقاطع
        missionSpots.push(new BABYLON.Vector3(bx + PITCH / 2, 0, bz + PITCH / 2));
        missionSpots.push(new BABYLON.Vector3(bx + PITCH / 2, 0, bz));
      }
    }

    /* ---------- خطوط الشارع + مطبات ---------- */
    const bumpMeshes = [];
    for (let i = 0; i <= N; i++) {
      const lx = -HALF + i * PITCH;
      for (let t = -HALF; t < HALF; t += 5) {
        const d1 = BABYLON.MeshBuilder.CreateBox('ln', { width: 0.16, height: 0.02, depth: 2.2 }, scene);
        d1.position.set(lx + ROAD / 2 + WALK, 0.015, t);
        add(d1, M.white);
        const d2 = BABYLON.MeshBuilder.CreateBox('ln', { width: 2.2, height: 0.02, depth: 0.16 }, scene);
        d2.position.set(t, 0.015, lx + ROAD / 2 + WALK);
        add(d2, M.white);
      }
    }

    /* ---------- دمج ---------- */
    const meshes = [];
    byMat.forEach(function (g) {
      let m;
      if (g.list.length === 1) { m = g.list[0]; m.material = g.mat; }
      else {
        m = BABYLON.Mesh.MergeMeshes(g.list, true, true, undefined, false, false);
        if (!m) return;
        m.material = g.mat;
      }
      m.isPickable = false;
      m.computeWorldMatrix(true);
      m.freezeWorldMatrix();
      meshes.push(m);
    });

    kitGroups.forEach(function (g) {
      let m;
      if (g.list.length === 1) m = g.list[0];
      else m = BABYLON.Mesh.MergeMeshes(g.list, true, true, undefined, false, false);
      if (!m) return;
      m.material = g.mat;
      m.isPickable = false;
      m.computeWorldMatrix(true);
      m.freezeWorldMatrix();
      meshes.push(m);
    });

    let bumps = null;
    return {
      spawnSpot: new BABYLON.Vector3(-HALF + PITCH, 0, -HALF + PITCH),
      ground: ground, bumps: bumps, meshes: meshes, colliders: colliders,
      missionSpots: missionSpots, blocks: blocks, half: HALF, cell: BLOCK, road: ROAD
    };
  };
})(window.TK);
