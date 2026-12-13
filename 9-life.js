/* ===== توك توك زعبولا — حياة الشارع: عربيات + تكاتك + مشاة ===== */
(function (TK) {
  'use strict';

  function stdMat(scene, name, hex, spec) {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(hex);
    m.specularColor = new BABYLON.Color3(spec || 0.08, spec || 0.08, spec || 0.08);
    return m;
  }

  /* عربية قديمة بسيطة: بودي + كابينة + ٤ عجل */
  function makeCar(scene, mats, sg) {
    const root = new BABYLON.TransformNode('car', scene);
    const body = BABYLON.MeshBuilder.CreateBox('cb', { width: 1.7, height: 0.62, depth: 3.9 }, scene);
    body.position.y = 0.62; body.parent = root; body.material = mats.body;
    const cabin = BABYLON.MeshBuilder.CreateBox('cc', { width: 1.55, height: 0.58, depth: 1.9 }, scene);
    cabin.position.set(0, 1.2, -0.15); cabin.parent = root; cabin.material = mats.glass;
    const roof = BABYLON.MeshBuilder.CreateBox('cr', { width: 1.6, height: 0.1, depth: 1.95 }, scene);
    roof.position.set(0, 1.53, -0.15); roof.parent = root; roof.material = mats.body;
    const wheels = [];
    for (const sx of [-0.82, 0.82]) for (const sz of [1.25, -1.25]) {
      const w = BABYLON.MeshBuilder.CreateCylinder('cw', { diameter: 0.66, height: 0.22, tessellation: 10 }, scene);
      w.rotation.z = Math.PI / 2; w.position.set(sx, 0.33, sz); w.parent = root; w.material = mats.tyre;
      wheels.push(w);
    }
    [body, cabin, roof].forEach(function (m) { m.isPickable = false; if (sg) sg.addShadowCaster(m); });
    return { root: root, wheels: wheels };
  }

  /* توك توك بسيط للـAI (لو موديل GLB مش محمّل) */
  function makeTuk(scene, mats, sg) {
    const root = new BABYLON.TransformNode('tukai', scene);
    const body = BABYLON.MeshBuilder.CreateBox('tb', { width: 1.3, height: 0.75, depth: 2.3 }, scene);
    body.position.y = 0.78; body.parent = root; body.material = mats.body;
    const cab = BABYLON.MeshBuilder.CreateBox('tc', { width: 1.35, height: 0.85, depth: 1.15 }, scene);
    cab.position.set(0, 1.55, -0.35); cab.parent = root; cab.material = mats.body;
    const canopy = BABYLON.MeshBuilder.CreateBox('tp', { width: 1.4, height: 0.09, depth: 1.9 }, scene);
    canopy.position.set(0, 2.0, -0.2); canopy.parent = root; canopy.material = mats.roof;
    const nose = BABYLON.MeshBuilder.CreateBox('tn', { width: 0.55, height: 0.5, depth: 0.5 }, scene);
    nose.position.set(0, 0.72, 1.28); nose.parent = root; nose.material = mats.roof;
    const wheels = [];
    for (const sx of [-0.62, 0.62]) for (const sz of [1.0, -0.95]) {
      const w = BABYLON.MeshBuilder.CreateCylinder('tw', { diameter: 0.56, height: 0.18, tessellation: 8 }, scene);
      w.rotation.z = Math.PI / 2; w.position.set(sx, 0.28, sz); w.parent = root; w.material = mats.tyre;
      wheels.push(w);
    }
    [body, cab, canopy, nose].forEach(function (m) { m.isPickable = false; if (sg) sg.addShadowCaster(m); });
    return { root: root, wheels: wheels };
  }

  TK.buildLife = function (scene, opts) {
    const o = opts || {};
    const gz = o.gridZ || [-480, -240, 0, 240, 480];
    const gx = o.gridX || [-480, -240, 0, 240, 480];
    const mainW = o.mainW || 18, crossW = o.crossW || 12;
    const traffic = o.traffic || null;
    const sg = o.sg || null;
    const HALF = o.half || 600;
    const rnd = o.rnd || Math.random;
    const carsN = o.cars === undefined ? 10 : o.cars;
    const tuksN = o.tuks === undefined ? 3 : o.tuks;
    const pedsN = o.peds === undefined ? 18 : o.peds;

    const tyre = stdMat(scene, 'lifeTyre', '#181818', 0.02);
    const glass = stdMat(scene, 'lifeGlass', '#20303a', 0.35);
    const CAR_COLORS = ['#b8352c', '#2f5f8a', '#d9d2c4', '#3d6b45', '#7a6a52', '#2b2b2f', '#c68a2e'];
    const TUK_COLORS = ['#1f8a4c', '#c93b2b', '#2f6fb5', '#d8a520', '#4a4a4a'];

    const cars = [];
    const peds = [];

    function laneOffset(axis, dir) {
      return (axis === 'x') ? -dir * 3.4 : dir * 3.4;
    }

    function spawnVehicle(kind, i) {
      let axis = rnd() < 0.5 ? 'x' : 'z';
      let lines = (axis === 'x') ? gz : gx;
      const near = lines.filter(function (v) { return Math.abs(v) <= 240; });
      const line = near[Math.floor(rnd() * near.length)];
      const dir = rnd() < 0.5 ? 1 : -1;
      const color = kind === 'car' ? CAR_COLORS[i % CAR_COLORS.length] : TUK_COLORS[i % TUK_COLORS.length];
      const mats = { body: stdMat(scene, kind + 'Body' + i, color, 0.15), roof: stdMat(scene, kind + 'Roof' + i, kind === 'car' ? color : '#f0efe6', 0.1), glass: glass, tyre: tyre };
      const v = (kind === 'car') ? makeCar(scene, mats, sg) : makeTuk(scene, mats, sg);
      const off = laneOffset(axis, dir);
      const along = -150 + rnd() * 300;
      v.kind = kind; v.axis = axis; v.line = line; v.dir = dir; v.off = off;
      v.along = along;
      v.speed = (kind === 'car') ? 7 + rnd() * 5 : 6 + rnd() * 4;
      v.cur = v.speed;
      v.pos = function () {
        return (v.axis === 'x') ? new BABYLON.Vector3(v.along, 0, v.line + v.off)
                               : new BABYLON.Vector3(v.line + v.off, 0, v.along);
      };
      v.root.rotation.y = (v.axis === 'x') ? (v.dir > 0 ? Math.PI / 2 : -Math.PI / 2)
                                           : (v.dir > 0 ? 0 : Math.PI);
      const p = v.pos(); v.root.position.set(p.x, 0, p.z);
      cars.push(v);
      return v;
    }

    for (let i = 0; i < carsN; i++) spawnVehicle('car', i);
    for (let i = 0; i < tuksN; i++) spawnVehicle('tuk', i + 40);

    /* المشاة */
    const SKIN = ['#c99b6d', '#a9764c', '#e0b489', '#8d5a38'];
    const CLOTH = ['#2f4f6f', '#7a2f2f', '#e8e2d2', '#3f6b4a', '#5a4a6b', '#b8862f', '#2b2b2b', '#9c9c9c'];
    function person(x, z, dir, axis) {
      const root = new BABYLON.TransformNode('ped', scene);
      const cloth = stdMat(scene, 'pc' + Math.floor(rnd() * 1e6), CLOTH[Math.floor(rnd() * CLOTH.length)], 0.05);
      const skin = stdMat(scene, 'ps' + Math.floor(rnd() * 1e6), SKIN[Math.floor(rnd() * SKIN.length)], 0.05);
      const body = BABYLON.MeshBuilder.CreateCylinder('pb', { diameterTop: 0.34, diameterBottom: 0.40, height: 0.95, tessellation: 8 }, scene);
      body.position.y = 1.05; body.material = cloth; body.parent = root;
      const legs = BABYLON.MeshBuilder.CreateCylinder('pl', { diameter: 0.32, height: 0.62, tessellation: 8 }, scene);
      legs.position.y = 0.32; legs.material = cloth; legs.parent = root;
      const head = BABYLON.MeshBuilder.CreateSphere('ph', { diameter: 0.24, segments: 6 }, scene);
      head.position.y = 1.66; head.material = skin; head.parent = root;
      const arm = BABYLON.MeshBuilder.CreateBox('pa', { width: 0.42, height: 0.11, depth: 0.14 }, scene);
      arm.position.y = 1.28; arm.material = cloth; arm.parent = root;
      [body, legs, head, arm].forEach(function (m) { m.isPickable = false; if (sg) sg.addShadowCaster(m); });
      root.position.set(x, 0, z);
      peds.push({ root: root, dir: dir, axis: axis || 'x', speed: 0.8 + rnd() * 0.8, phase: rnd() * 6.28, arm: arm });
    }
    /* رصيف الشوارع الطولية */
    for (let i = 0; i < pedsN; i++) {
      const side = (i % 2 === 0) ? 1 : -1;
      const x = -55 + rnd() * 110;
      const z = side * (mainW / 2 + 1.8 + rnd() * 1.2);
      person(x, z, rnd() < 0.5 ? 1 : -1, 'x');
    }
    /* رصيف الشوارع العرضية */
    for (let i = 0; i < Math.round(pedsN * 0.5); i++) {
      const side = (i % 2 === 0) ? 1 : -1;
      const z = -55 + rnd() * 110;
      const x = side * (crossW / 2 + 1.6 + rnd() * 1.1);
      person(x, z, rnd() < 0.5 ? 1 : -1, 'z');
    }

    const PED_RANGE = 130;

    function nextStop(axis, line, along, dir) {
      const lines = (axis === 'x') ? gx : gz;
      const half = (axis === 'x') ? crossW / 2 : mainW / 2;
      let best = null;
      for (const c of lines) {
        const d = (c - along) * dir;
        if (d > 2 && d < 26 && (best === null || d < best.d)) best = { d: d, c: c, half: half };
      }
      return best;
    }

    function update(dt) {
      for (const v of cars) {
        let target = v.speed;
        if (traffic) {
          const st = traffic.stateFor(v.axis);
          const stop = nextStop(v.axis, v.line, v.along, v.dir);
          if (st === 'red' && stop && stop.d < 9 + v.speed * 0.6) target = 0;
          else if (st === 'yellow' && stop && stop.d < 8) target = 0;
        }
        v.cur += (target - v.cur) * Math.min(1, dt * 3.2);
        v.along += v.dir * v.cur * dt;
        if (v.along > HALF) { v.along = -HALF; }
        if (v.along < -HALF) { v.along = HALF; }
        const p = v.pos();
        v.root.position.set(p.x, 0, p.z);
        for (const w of v.wheels) w.rotation.x += v.cur * dt * 2.6;
      }
      for (const pd of peds) {
        pd.root.position[pd.axis] += pd.dir * pd.speed * dt;
        if (pd.root.position[pd.axis] > PED_RANGE) pd.root.position[pd.axis] = -PED_RANGE;
        if (pd.root.position[pd.axis] < -PED_RANGE) pd.root.position[pd.axis] = PED_RANGE;
        pd.phase += dt * pd.speed * 4.2;
        pd.root.position.y = Math.abs(Math.sin(pd.phase)) * 0.045;
        pd.arm.rotation.z = Math.sin(pd.phase) * 0.55;
      }
    }

    return { update: update, cars: cars, peds: peds };
  };
})(window.TK || (window.TK = {}));
