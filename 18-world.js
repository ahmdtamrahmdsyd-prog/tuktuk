/* ===== توك توك زعبولا — شبكة شوارع مصرية + مباني قوسات (ستايل تاكسي إسكندرية) ===== */
(function (TK) {
  'use strict';

  function dynTex(scene, w, h, draw, name) {
    const t = new BABYLON.DynamicTexture(name || 'dt', { width: w, height: h }, scene, false);
    draw(t.getContext(), w, h);
    t.update(false);
    t.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
    t.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
    return t;
  }

  function signTexture(scene, text, bg, fg) {
    return dynTex(scene, 256, 64, function (c, w, h) {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4);
      c.fillStyle = fg;
      c.font = 'bold 34px "Cairo", Tahoma, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, w / 2, h / 2 + 2);
    }, 'sign' + text);
  }

  TK.buildWorld = function (scene) {
    const rnd = TK.mulberry32(90210);
    const SIZE = 1200;                 // مساحة اللعب
    const MAIN = 18, MAIN_WALK = 3;    // رئيسي
    const SEC = 12, SEC_WALK = 2;      // فرعي
    const ALLEY = 6, ALLEY_WALK = 0.8; // حارة
    const colliders = [];
    const gasPads = [];
    const GAS_SITES = [
      { x: 62, z: -18.4, rot: 0, file: 'grab-light.glb', scale: 1.0 },
      { x: -150, z: 18.4, rot: Math.PI, file: 'roadside-gas-station.glb', scale: 8.0 },
      { x: 230, z: 18.4, rot: Math.PI, file: 'grab-light.glb', scale: 1.0 },
      { x: -330, z: -18.4, rot: 0, file: 'roadside-gas-station.glb', scale: 8.0 }
    ];
    const missionSpots = [];
    const blocks = [];

    /* ---------- خامات ---------- */
    const roadMat = new BABYLON.StandardMaterial('roadMat', scene);
    roadMat.diffuseTexture = dynTex(scene, 128, 128, function (c, w, h) {
      c.fillStyle = '#232326'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 4200; i++) {
        const v = 26 + Math.floor(Math.random() * 34);
        c.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 2) + ')';
        c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
      }
    }, 'asphalt');
    roadMat.diffuseTexture.uScale = 240; roadMat.diffuseTexture.vScale = 240;
    roadMat.specularColor = new BABYLON.Color3(0.06, 0.06, 0.07);

    const walkMat = new BABYLON.StandardMaterial('walkMat', scene);
    walkMat.diffuseTexture = dynTex(scene, 64, 64, function (c, w, h) {
      c.fillStyle = '#b6b2aa'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#9a968e'; c.lineWidth = 2;
      c.strokeRect(1, 1, w - 2, h - 2);
    }, 'tiles');
    walkMat.diffuseTexture.uScale = 1; walkMat.diffuseTexture.vScale = 1;

    const M = {
      frame: TK.mat(scene, '#e8e4d8'),
      glass: TK.mat(scene, '#20303a', { emissive: 0.1 }),
      shutter: TK.mat(scene, '#3f5540'),
      iron: TK.mat(scene, '#2f2e2b'),
      sill: TK.mat(scene, '#d8d2c4'),
      cornice: TK.mat(scene, '#e2dccd'),
      curbY: TK.mat(scene, '#d8b22e'),
      curbB: TK.mat(scene, '#26261f'),
      shopIn: TK.mat(scene, '#f2d6a4', { emissive: 0.8 }),
      tank: TK.mat(scene, '#9aa0a6'),
      rebar: TK.mat(scene, '#6b5a4a'),
      white: TK.mat(scene, '#e8e4da'),
      black: TK.mat(scene, '#1e1e1c'),
      lamp: TK.mat(scene, '#ffd79a', { emissive: 1.0 }),
      pole: TK.mat(scene, '#3a3a38')
    };
    const awningMats = [TK.mat(scene, '#b23b3b'), TK.mat(scene, '#2f6b4f'), TK.mat(scene, '#3b5f8a'), TK.mat(scene, '#d9a13b')];
    const FLOOR_H = 3.1;

    // محارة بألوان مصرية فاتحة + بقع خفيفة
    const plasterTex = new BABYLON.Texture('concrete.jpg', scene);
    plasterTex.uScale = 0.22; plasterTex.vScale = 0.22;
    const wallMats = ['#efe3cc', '#e8dcc4', '#dfd8cc', '#e9d9b4', '#d8dee2', '#f2ece0'].map(function (hex, i) {
      const m = new BABYLON.StandardMaterial('w' + i, scene);
      m.diffuseTexture = plasterTex;
      m.diffuseColor = BABYLON.Color3.FromHexString(hex);
      m.specularColor = new BABYLON.Color3(0.04, 0.04, 0.04);
      m.ambientColor = BABYLON.Color3.FromHexString(hex).scale(0.55);
      return m;
    });

    const signs = ['كشري التحرير', 'فول وطعمية', 'قهوة بلدي', 'بقالة الأمانة', 'صيدلية النور',
      'حلاق الأسطى', 'عطارة', 'ميكانيكي', 'فكهاني', 'فرن العيش', 'مشويات', 'سوبر ماركت'];
    const signMats = signs.map(function (t, i) {
      const m = new BABYLON.StandardMaterial('sg' + i, scene);
      m.diffuseTexture = signTexture(scene, t, ['#c0392b', '#1f4e79', '#2f6b4f', '#e8c33a', '#7a2b8a'][i % 5], '#ffffff');
      m.emissiveTexture = m.diffuseTexture;
      m.emissiveColor = new BABYLON.Color3(0.75, 0.72, 0.66);
      return m;
    });

    /* ---------- تجميع ---------- */
    const byMat = new Map();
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
    function wallBox(mat, w, h, d, x, y, z) {
      const m = BABYLON.MeshBuilder.CreateBox('w', { width: w, height: h, depth: d }, scene);
      m.position.set(x, y, z);
      const T = 1.0;
      const uW = w / T, uD = d / T, vH = h / T;
      m.faceUV = [
        new BABYLON.Vector4(0, 0, uD, vH), new BABYLON.Vector4(0, 0, uD, vH),
        new BABYLON.Vector4(0, 0, uW, vH), new BABYLON.Vector4(0, 0, uW, vH),
        new BABYLON.Vector4(0, 0, uW, uD), new BABYLON.Vector4(0, 0, uW, uD)
      ];
      add(m, mat);
      return m;
    }

    /* ---------- مبنى مصري بقوسات ---------- */
    // الواجهة على +Z، المركز (cx,cz) عند منتصف العمق
    function egyptBuilding(cx, cz, w, d, floors, mat, rotY) {
      for (let gi = 0; gi < GAS_SITES.length; gi++) {
        const gs = GAS_SITES[gi];
        if (Math.abs(cx - gs.x) < 14 && Math.abs(cz - gs.z) < 13) return;
      }
      const H = floors * FLOOR_H;
      const gz = cz + d / 2;                    // خط الواجهة
      const rot = rotY || 0;
      const sin = Math.sin(rot), cos = Math.cos(rot);
      // تحويل إحداثي محلي (lx,lz) للعالم
      function P(lx, lz) { return [cx + lx * cos + lz * sin, cz - lx * sin + lz * cos]; }
      function B(mat2, w2, h2, d2, lx, y, lz, ry) {
        const p = P(lx, lz);
        return box(mat2, w2, h2, d2, p[0], y, p[1], rot + (ry || 0));
      }
      const halfD = d / 2;

      // البدن (من فوق الدور الأرضي)
      const bodyH = H - FLOOR_H;
      {
        const p = P(0, 0);
        wallBox(mat, w, bodyH, d, p[0], FLOOR_H + bodyH / 2, p[1]);
        // لف البدن لو فيه دوران
        if (rot) {
          const last = byMat.get(mat.name).list[byMat.get(mat.name).list.length - 1];
          last.rotation.y = rot;
        }
      }

      // الدور الأرضي: دعامات + قوسات + محلات جوّه
      const nBay = Math.max(2, Math.round(w / 3.2));
      const bayW = w / nBay;
      const openW = bayW - 0.7;
      for (let i = 0; i < nBay; i++) {
        const lx = -w / 2 + bayW * (i + 0.5);
        // دعامة
        B(mat, 0.55, FLOOR_H, 0.75, lx - bayW / 2 + 0.28, FLOOR_H / 2, halfD - 0.38);
        // عتب + قوس
        B(mat, openW + 0.5, 0.45, 0.7, lx, FLOOR_H - 0.22, halfD - 0.35);
        const arch = BABYLON.MeshBuilder.CreateCylinder('arch', {
          diameter: openW, height: 0.5, tessellation: 16, slice: 0.5
        }, scene);
        const ap = P(lx, halfD - 0.35);
        arch.position.set(ap[0], FLOOR_H - 0.42, ap[1]);
        arch.rotation.z = Math.PI / 2;
        arch.rotation.y = rot;
        add(arch, mat);
        // محل جوّه: حيطة بنور + أرضية + رفوف
        const sp = P(lx, halfD - 2.0);
        B(M.shopIn, openW, FLOOR_H - 0.5, 0.08, lx, (FLOOR_H - 0.5) / 2, halfD - 2.0);
        B(M.black, openW, 0.05, 1.9, lx, 0.03, halfD - 1.0);
        // مظلة
        const awn = awningMats[Math.floor(rnd() * awningMats.length)];
        B(awn, openW + 0.5, 0.08, 1.1, lx, FLOOR_H - 0.05, halfD + 0.5);
        // يافطة مضيئة
        if (rnd() < 0.85) {
          const sm = signMats[Math.floor(rnd() * signMats.length)];
          const plane = BABYLON.MeshBuilder.CreatePlane('sign', { width: Math.min(openW + 0.6, 3.2), height: 0.72 }, scene);
          const sp2 = P(lx, halfD + 0.06);
          plane.position.set(sp2[0], FLOOR_H + 0.45, sp2[1]);
          plane.rotation.y = rot;
          plane.isPickable = false;
          add(plane, sm);
        }
      }

      // الأدوار العليا: إفريز + شبابيك + بلكونات
      for (let f = 1; f < floors; f++) {
        const y0 = f * FLOOR_H;
        // إفريز بين الأدوار
        B(M.cornice, w + 0.28, 0.18, 0.24, 0, y0 + 0.02, halfD + 0.06);
        // شبابيك
        const nWin = Math.max(2, Math.round(w / 2.9));
        for (let i = 0; i < nWin; i++) {
          const lx = -w / 2 + (w / nWin) * (i + 0.5);
          const wy = y0 + 1.55;
          B(M.glass, 0.95, 1.4, 0.08, lx, wy, halfD - 0.10);
          B(M.frame, 1.08, 0.08, 0.12, lx, wy + 0.74, halfD - 0.06);
          B(M.frame, 1.08, 0.08, 0.12, lx, wy - 0.74, halfD - 0.06);
          B(M.frame, 0.08, 1.48, 0.12, lx - 0.5, wy, halfD - 0.06);
          B(M.frame, 0.08, 1.48, 0.12, lx + 0.5, wy, halfD - 0.06);
          B(M.sill, 1.2, 0.1, 0.2, lx, wy - 0.8, halfD + 0.03);
          // بصاج أخضر لبعض الشبابيك
          if (rnd() < 0.5) {
            B(M.shutter, 0.22, 1.4, 0.06, lx - 0.56, wy, halfD + 0.02);
            B(M.shutter, 0.22, 1.4, 0.06, lx + 0.56, wy, halfD + 0.02);
          }
        }
        // بلكونة
        if (rnd() < 0.55 && w > 5) {
          const bw = Math.min(w * 0.5, 3.4);
          const blx = (rnd() < 0.5 ? -1 : 1) * (w / 2 - bw / 2 - 0.6);
          B(M.sill, bw, 0.14, 0.85, blx, y0 + 0.72, halfD + 0.42);
          B(M.iron, bw, 0.06, 0.06, blx, y0 + 1.5, halfD + 0.8);
          for (let b = 0; b <= 9; b++) {
            B(M.iron, 0.035, 0.78, 0.035, blx - bw / 2 + (b / 9) * bw, y0 + 1.11, halfD + 0.8);
          }
          B(M.iron, 0.06, 0.06, 0.8, blx - bw / 2, y0 + 1.5, halfD + 0.4);
          B(M.iron, 0.06, 0.06, 0.8, blx + bw / 2, y0 + 1.5, halfD + 0.4);
          // غسيل ملوّن
          if (rnd() < 0.75) {
            const cm = [TK.mat(scene, '#c0392b'), TK.mat(scene, '#2980b9'), TK.mat(scene, '#e8c33a'),
              TK.mat(scene, '#27ae60'), TK.mat(scene, '#ecf0f1')][Math.floor(rnd() * 5)];
            for (let cl = 0; cl < 3; cl++) {
              const pl = BABYLON.MeshBuilder.CreatePlane('cl', { width: 0.4, height: 0.6, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
              const cp = P(blx - 0.6 + cl * 0.6, halfD + 0.82);
              pl.position.set(cp[0], y0 + 1.22, cp[1]);
              pl.rotation.y = rot;
              add(pl, cm);
            }
          }
        }
        // تكييف / دش
        if (rnd() < 0.4) B(M.white, 0.75, 0.5, 0.35, (rnd() - 0.5) * (w - 1.5), y0 + 2.3, halfD + 0.2);
        if (rnd() < 0.3) {
          const dish = BABYLON.MeshBuilder.CreateCylinder('dish', { diameter: 0.75, height: 0.06, tessellation: 10 }, scene);
          const dp = P((rnd() - 0.5) * (w - 1.5), halfD + 0.4);
          dish.position.set(dp[0], y0 + 2.5, dp[1]);
          dish.rotation.x = 1.0;
          dish.rotation.y = rot;
          add(dish, M.white);
        }
      }

      // سطح: سور + خزانات
      B(mat, w, 0.7, 0.22, 0, H + 0.35, halfD - 0.12);
      B(mat, 0.22, 0.7, d, -w / 2 + 0.11, H + 0.35, 0);
      B(mat, 0.22, 0.7, d, w / 2 - 0.11, H + 0.35, 0);
      const nTank = 1 + Math.floor(rnd() * 2);
      for (let t = 0; t < nTank; t++) {
        const tk = BABYLON.MeshBuilder.CreateCylinder('tank', { diameter: 1.0, height: 1.1, tessellation: 8 }, scene);
        const tp = P((rnd() - 0.5) * (w - 2), (rnd() - 0.5) * (d - 2));
        tk.position.set(tp[0], H + 0.85, tp[1]);
        add(tk, M.tank);
      }

      colliders.push({ x: cx, z: cz, w: w + 0.4, d: d + 0.4, h: H });
    }

    /* ---------- شبكة الشوارع ---------- */
    const lines = [];
    function addLine(pos, axis, asphalt, walk) {
      lines.push({ pos: pos, axis: axis, a: asphalt, w: walk });
    }
    for (let i = -2; i <= 2; i++) { addLine(i * 240, 'x', MAIN, MAIN_WALK); addLine(i * 240, 'z', MAIN, MAIN_WALK); }
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      addLine(i * 120, 'x', SEC, SEC_WALK); addLine(i * 120, 'z', SEC, SEC_WALK);
    }
    for (let i = -9; i <= 9; i++) {
      if (i % 2 === 0) continue;
      addLine(i * 60, 'x', ALLEY, ALLEY_WALK); addLine(i * 60, 'z', ALLEY, ALLEY_WALK);
    }

    // الأرض
    const ground = BABYLON.MeshBuilder.CreateBox('ground', { width: SIZE + 120, height: 1, depth: SIZE + 120 }, scene);
    ground.position.y = -0.5;
    ground.material = roadMat;
    ground.isPickable = false;
    ground.receiveShadows = true;
    ground.freezeWorldMatrix();

    // أرصفة + بردورة + خطوط
    const xLines = lines.filter(function (l) { return l.axis === 'x'; }).sort(function (a, b) { return a.pos - b.pos; });
    const zLines = lines.filter(function (l) { return l.axis === 'z'; }).sort(function (a, b) { return a.pos - b.pos; });

    function pavement(line) {
      const halfA = line.a / 2;
      const len = SIZE + 60;
      const along = (line.axis === 'x') ? 'z' : 'x';
      for (const s of [-1, 1]) {
        const off = line.pos + s * (halfA + line.w / 2);
        if (line.axis === 'x') {
          paveBox(line.w, len, off, 0);
          // بردورة أصفر/أسود
          const edge = line.pos + s * (halfA + 0.13);
          const segs = Math.floor(len / 1.2);
          for (let q = 0; q < segs; q++) {
            const zz = -len / 2 + 1.2 * (q + 0.5);
            box((q % 2 === 0) ? M.curbY : M.curbB, 0.26, 0.2, 1.2, edge, 0.1, zz);
          }
        } else {
          paveBox(len, line.w, 0, off);
          const edge = line.pos + s * (halfA + 0.13);
          const segs = Math.floor(len / 1.2);
          for (let q = 0; q < segs; q++) {
            const xx = -len / 2 + 1.2 * (q + 0.5);
            box((q % 2 === 0) ? M.curbY : M.curbB, 1.2, 0.2, 0.26, xx, 0.1, edge);
          }
        }
      }
      // خطوط بيضا متقطعة في النص
      if (line.a >= 12) {
        const dashL = 3, gapL = 5, step = dashL + gapL;
        const n = Math.floor((SIZE) / step);
        for (let q = -n / 2; q < n / 2; q++) {
          const t = q * step;
          if (line.axis === 'x') box(M.white, 0.15, 0.02, dashL, line.pos, 0.012, t);
          else box(M.white, dashL, 0.02, 0.15, t, 0.012, line.pos);
        }
      }
    }
    function walkMatBox() { return walkMat; }
    function paveBox(w, d, x, z) {
      const m = BABYLON.MeshBuilder.CreateBox('sw', { width: w, height: 0.15, depth: d }, scene);
      m.position.set(x, 0.075, z);
      const u = w / 0.6, v = d / 0.6;
      m.faceUV = [
        new BABYLON.Vector4(0, 0, u, v), new BABYLON.Vector4(0, 0, u, v),
        new BABYLON.Vector4(0, 0, u, v), new BABYLON.Vector4(0, 0, u, v),
        new BABYLON.Vector4(0, 0, u, v), new BABYLON.Vector4(0, 0, u, v)
      ];
      add(m, walkMat);
      return m;
    }
    xLines.forEach(pavement); zLines.forEach(pavement);

    /* ---------- المباني في الفراغات بين الشوارع ---------- */
    // حدود كل ممر (شارع + أرصفته)
    function corridors(list) {
      return list.map(function (l) { return { start: l.pos - l.a / 2 - l.w, end: l.pos + l.a / 2 + l.w, line: l }; });
    }
    function buildAlong(corridorList, axis) {
      // الفراغات بين الممرات
      const gaps = [];
      for (let i = 0; i < corridorList.length - 1; i++) {
        const a = corridorList[i].end, b = corridorList[i + 1].start;
        if (b - a > 9) gaps.push({ from: a, to: b });
      }
      gaps.forEach(function (gap) {
        const gw = gap.to - gap.from;
        const depth = Math.min(gw / 2 - 0.5, 11);
        if (depth < 6) return;
        // صف مباني على كل جانب من الفراغ
        for (const side of [0, 1]) {
          let cursor = gap.from + 0.5;
          const limit = gap.to - 0.5;
          while (cursor < limit - 4) {
            let w = 6 + rnd() * 3;
            if (cursor + w > limit) w = limit - cursor;
            if (w < 4.5) break;
            const floors = 4 + Math.floor(rnd() * 3);
            const mat = wallMats[Math.floor(rnd() * wallMats.length)];
            const front = (side === 0) ? cursor + w / 2 : cursor + w / 2;
            if (axis === 'x') {
              // الصف بيمتد في اتجاه z، والواجهة على +x أو -x
              const cx = (side === 0) ? gap.from + depth / 2 : gap.to - depth / 2;
              const rot = (side === 0) ? -Math.PI / 2 : Math.PI / 2;
              egyptBuilding(cx, cursor + w / 2, w, depth, floors, mat, rot);
            } else {
              const cz = (side === 0) ? gap.from + depth / 2 : gap.to - depth / 2;
              const rot = (side === 0) ? Math.PI : 0;
              egyptBuilding(cursor + w / 2, cz, w, depth, floors, mat, rot);
            }
            cursor += w + 0.4 + rnd() * 1.2;
          }
        }
        blocks.push({ x: (gap.from + gap.to) / 2, z: 0, size: gw });
      });
    }
    buildAlong(corridors(xLines), 'x');
    buildAlong(corridors(zLines), 'z');

    /* ---------- أعمدة نور ---------- */
    function lampPost(x, z, ry) {
      const pole = BABYLON.MeshBuilder.CreateCylinder('pole', { diameter: 0.18, height: 7, tessellation: 6 }, scene);
      pole.position.set(x, 3.5, z);
      add(pole, M.pole);
      const arm = BABYLON.MeshBuilder.CreateBox('arm', { width: 1.4, height: 0.12, depth: 0.12 }, scene);
      arm.position.set(x, 7, z);
      arm.rotation.y = ry;
      add(arm, M.pole);
      const head = BABYLON.MeshBuilder.CreateBox('head', { width: 0.7, height: 0.22, depth: 0.4 }, scene);
      head.position.set(x + Math.sin(ry) * 0.7, 6.9, z + Math.cos(ry) * 0.7);
      head.rotation.y = ry;
      add(head, M.lamp);
    }
    xLines.forEach(function (l) {
      for (let z = -SIZE / 2; z <= SIZE / 2; z += 55) {
        lampPost(l.pos + l.a / 2 + 0.8, z, Math.PI / 2);
        lampPost(l.pos - l.a / 2 - 0.8, z, -Math.PI / 2);
      }
    });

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

    // نقاط المهمات: على الشوارع الرئيسية
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        missionSpots.push(new BABYLON.Vector3(i * 240, 0, j * 240));
      }
    }

    /* ---------- بنزينات (موديلات CC0) + بلاطة تزويد ---------- */
    (function gasStations() {
      const padM = TK.mat(scene, '#2f6b42', { emissive: 0.05 });
      GAS_SITES.forEach(function (g) {
        const side = (g.z > 0) ? 1 : -1;
        const pad = BABYLON.MeshBuilder.CreateGround('fuelpad', { width: 6, height: 6 }, scene);
        pad.position.set(g.x, 0.035, side * 6.2);
        pad.material = padM; pad.isPickable = false;
        gasPads.push({ x: g.x, z: side * 6.2, r: 3.4 });

        BABYLON.SceneLoader.ImportMeshAsync('', '', g.file, scene).then(function (res) {
          const root = res.meshes[0];
          const bb = root.getHierarchyBoundingVectors(true);
          const k = g.scale;
          root.scaling.set(k, k, k);
          root.position.set(g.x - (bb.min.x + bb.max.x) / 2 * k, -bb.min.y * k,
            g.z - (bb.min.z + bb.max.z) / 2 * k);
          root.rotation.y = g.rot;
          root.getChildMeshes().forEach(function (m) {
            m.isPickable = false; m.receiveShadows = true;
            if (m.material) m.material.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
          });
        }).catch(function (e) { console.warn('gas model', g.file, e); });
      });
    })();

    return {
      spawnSpot: new BABYLON.Vector3(0, 0, 0),
      gasPads: gasPads,   // نص الشارع الرئيسي
      ground: ground, bumps: null, meshes: meshes, colliders: colliders,
      missionSpots: missionSpots, blocks: blocks, half: SIZE / 2, cell: 60,
      road: MAIN
    };
  };
})(window.TK);
