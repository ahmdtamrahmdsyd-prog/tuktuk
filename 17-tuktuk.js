/* ===== توك توك زعبولا — التوك توك: موديل + فيزياء ===== */
(function (TK) {
  'use strict';

  TK.VARIANTS = {
    shanab: {
      id: 'shanab', name: 'أبو شنب', tag: 'متوازن', price: 0, style: 'classic',
      desc: 'التوك توك اللي بيشتغل كل يوم من الصبح. ثابت، سريع شوية، وبيتهز على قد حاله.',
      body: '#1c1c1e', roof: '#e0b52a', accent: '#e0b52a', extra: '#b9bec4',
      mass: 400, engine: 1500, maxSpeed: 10.6, accel: 7.6, gripMax: 8.6, yawMax: 2.15,
      springK: 13000, springC: 1180, rollStiff: 3.0, leanH: 0.55, rollLimit: 0.26,
      track: 1.14, wheelR: 0.28, shake: 1.0, steer: 0.55, lean: 0.9,
      stats: { speed: 3, stable: 3, rattle: 2 }
    },
    goblin: {
      id: 'goblin', name: 'العفريت', tag: 'سريع وبيتهز', price: 120, style: 'open',
      desc: 'خفيف وبيطير في الحواري، وسقفه مفتوح. كل مطب بيخليه يرقص. حاسب من النقلة.',
      body: '#8a3a22', roof: '#2a2a2a', accent: '#e8dcc0', extra: '#8a8f94',
      mass: 340, engine: 1900, maxSpeed: 12.4, accel: 9.4, gripMax: 7.6, yawMax: 2.5,
      springK: 10200, springC: 830, rollStiff: 2.1, leanH: 0.72, rollLimit: 0.30,
      track: 1.12, wheelR: 0.32, shake: 1.65, steer: 0.58, lean: 1.25,
      stats: { speed: 4, stable: 2, rattle: 4 }
    },
    tank: {
      id: 'tank', name: 'الدبابة', tag: 'تقيل وثابت', price: 260, style: 'armor',
      desc: 'تقيل وبيبلع المطبات. مش أسرع واحد، بس عمره ما يخذلك في المنحنى.',
      body: '#1e3559', roof: '#151515', accent: '#c7ccd2', extra: '#4a4f55',
      mass: 540, engine: 1700, maxSpeed: 9.2, accel: 6.2, gripMax: 10.2, yawMax: 1.85,
      springK: 18500, springC: 1750, rollStiff: 4.6, leanH: 0.34, rollLimit: 0.18,
      track: 1.18, wheelR: 0.30, shake: 0.5, steer: 0.5, lean: 0.55,
      stats: { speed: 2, stable: 4, rattle: 1 }
    },
    rocket: {
      id: 'rocket', name: 'الصاروخ', tag: 'أسرع بس بيتقلب', price: 450, style: 'sport',
      desc: 'أسرع توك توك في الحي. بس في المنحنيات بيميل لدرجة إنه ممكن ينام على جنبه.',
      body: '#7d1f1f', roof: '#1b1b1b', accent: '#e8c33a', extra: '#d8d8d8',
      mass: 380, engine: 2300, maxSpeed: 15.0, accel: 11.2, gripMax: 8.0, yawMax: 2.65,
      springK: 12500, springC: 950, rollStiff: 1.55, leanH: 0.98, rollLimit: 0.62,
      track: 1.02, wheelR: 0.27, shake: 1.25, steer: 0.6, lean: 1.5,
      stats: { speed: 5, stable: 1, rattle: 3 }
    }
  };

  const P = {
    tire: '#141414', rim: '#c8c8c8', glass: '#3a5f74', chrome: '#b8bcc0',
    black: '#151515', white: '#e8e8e0', red: '#c93a3a', yellow: '#e8c33a', seat: '#8f2f2f'
  };

  /* ---------- الموديل: توك توك مصري (كله primitives) ---------- */
  TK.buildTukModel = function (scene, cfg) {
    const root = new BABYLON.TransformNode('tukRoot', scene);
    const bodyRoot = new BABYLON.TransformNode('tukBody', scene);
    bodyRoot.parent = root;

    const B = new TK.Builder(scene);
    const mBody = TK.mat(scene, cfg.body);
    const mRoof = TK.mat(scene, cfg.roof);
    const mAcc = TK.mat(scene, cfg.accent);
    const mExtra = TK.mat(scene, cfg.extra || P.chrome);
    const mBlack = TK.mat(scene, P.black);
    const mChrome = TK.mat(scene, P.chrome);
    const mGlass = TK.mat(scene, P.glass, { emissive: 0.12, alpha: 0.55 });
    const mSeat = TK.mat(scene, P.seat);
    const mYellow = TK.mat(scene, P.yellow, { emissive: 0.35 });
    const mRed = TK.mat(scene, P.red);
    const mWhite = TK.mat(scene, P.white);
    const style = cfg.style || 'classic';
    const R = cfg.wheelR || 0.28;

    /* أبعاد التوك توك المصري: قصير وعريض، مقدمة ضيقة وصالون واسع */
    const W = 1.42;
    const FLOOR = 0.36;

    /* ===== الشاسيه والأرضية ===== */
    B.box(mBlack, 0.28, 0.14, 2.10, 0, FLOOR - 0.12, -0.10);
    B.box(mBlack, 1.32, 0.09, 1.60, 0, FLOOR - 0.02, -0.52);
    B.box(mBlack, 0.96, 0.09, 0.72, 0, FLOOR - 0.02, 0.58);

    /* ===== البدن السفلي ===== */
    B.tbox(mBody, W, W - 0.07, 0.56, 1.58, 1.54, 0, 0.62, -0.50);
    B.box(mBody, 1.16, 0.54, 0.30, 0, 0.61, 0.24);
    B.tbox(mBody, 1.00, 0.92, 0.50, 0.62, 0.58, 0, 0.60, 0.62);
    B.tbox(mBody, 0.84, 0.72, 0.40, 0.34, 0.30, 0, 0.66, 1.00);
    B.box(mBody, 0.72, 0.26, 0.16, 0, 0.78, 1.14);
    B.box(mAcc, W + 0.02, 0.07, 0.90, 0, 0.70, -0.55);
    B.box(mAcc, 1.02, 0.06, 0.60, 0, 0.68, 0.62);
    B.box(mAcc, 0.86, 0.06, 0.05, 0, 0.66, 1.17);
    B.box(mChrome, 0.05, 0.045, 1.60, -W / 2, 0.895, -0.50);
    B.box(mChrome, 0.05, 0.045, 1.60, W / 2, 0.895, -0.50);
    B.box(mChrome, 0.05, 0.045, 0.64, -0.50, 0.885, 0.62);
    B.box(mChrome, 0.05, 0.045, 0.64, 0.50, 0.885, 0.62);

    /* ===== قوايم + سقف ===== */
    B.cyl(mExtra, 0.045, 0.74, -0.69, 1.27, -1.24, 6);
    B.cyl(mExtra, 0.045, 0.74, 0.69, 1.27, -1.24, 6);
    B.cyl(mExtra, 0.045, 0.74, -0.69, 1.27, 0.16, 6);
    B.cyl(mExtra, 0.045, 0.74, 0.69, 1.27, 0.16, 6);
    B.cyl(mExtra, 0.04, 1.40, -0.69, 1.63, -0.54, 6, 0, Math.PI / 2);
    B.cyl(mExtra, 0.04, 1.40, 0.69, 1.63, -0.54, 6, 0, Math.PI / 2);
    B.tbox(mRoof, 1.50, 1.40, 0.10, 2.00, 1.86, 0, 1.655, -0.42);
    B.box(mRoof, 1.34, 0.06, 1.70, 0, 1.705, -0.44);
    B.box(mRoof, 1.46, 0.09, 0.14, 0, 1.63, 0.56, 0, 0.20, 0);
    B.box(mAcc, 1.50, 0.035, 0.05, 0, 1.69, -1.40);
    B.box(mAcc, 1.50, 0.035, 0.05, 0, 1.69, 0.58);

    /* ===== زجاج + مقود + مرايات ===== */
    B.box(mGlass, 0.96, 0.54, 0.035, 0, 1.22, 0.82, 0, -0.16, 0);
    B.box(mChrome, 1.00, 0.04, 0.05, 0, 1.49, 0.78);
    B.box(mChrome, 1.00, 0.04, 0.05, 0, 0.96, 0.86);
    B.cyl(mBlack, 0.05, 0.34, 0, 0.92, 0.70, 6, 0, 0.45);
    B.box(mBlack, 0.40, 0.045, 0.045, 0, 1.10, 0.76);
    B.cyl(mBlack, 0.09, 0.055, -0.18, 1.10, 0.76, 8, 0, Math.PI / 2);
    B.cyl(mBlack, 0.09, 0.055, 0.18, 1.10, 0.76, 8, 0, Math.PI / 2);
    B.cyl(mChrome, 0.022, 0.22, -0.52, 1.22, 0.66, 5, 0, 0.35);
    B.cyl(mChrome, 0.022, 0.22, 0.52, 1.22, 0.66, 5, 0, 0.35);
    B.box(mChrome, 0.12, 0.08, 0.025, -0.55, 1.32, 0.65);
    B.box(mChrome, 0.12, 0.08, 0.025, 0.55, 1.32, 0.65);

    /* ===== الكراسي ===== */
    B.box(mSeat, 0.60, 0.10, 0.40, 0, 0.76, 0.42);
    B.box(mSeat, 0.60, 0.38, 0.09, 0, 0.95, 0.24);
    B.box(mSeat, 1.26, 0.13, 0.46, 0, 0.79, -0.66);
    B.box(mSeat, 1.26, 0.42, 0.11, 0, 1.00, -1.00);
    B.box(mSeat, 1.26, 0.09, 0.36, 0, 0.73, -0.22);
    B.box(mChrome, 0.30, 0.16, 0.30, 0, 0.44, 0.60);
    B.box(mBlack, 1.26, 0.02, 1.42, 0, FLOOR + 0.04, -0.52);

    /* ===== ستارة ===== */
    const mCloth = TK.mat(scene, '#d8cdb4');
    B.box(mCloth, 0.025, 0.14, 1.16, -0.71, 1.52, -0.56);
    B.box(mCloth, 0.025, 0.14, 1.16, 0.71, 1.52, -0.56);

    /* ===== رفارف + عجل ===== */
    B.box(mBlack, 0.28, 0.10, 0.70, -0.70, 0.66, -0.72);
    B.box(mBlack, 0.28, 0.10, 0.70, 0.70, 0.66, -0.72);
    B.box(mBlack, 0.28, 0.28, 0.05, -0.70, 0.48, -1.04);
    B.box(mBlack, 0.28, 0.28, 0.05, 0.70, 0.48, -1.04);
    B.box(mBody, 0.30, 0.10, 0.58, 0, 0.74, 0.84);
    B.box(mBody, 0.30, 0.22, 0.10, 0, 0.60, 1.06);

    /* ===== ورا ===== */
    B.box(mRed, 0.18, 0.10, 0.04, -0.50, 0.74, -1.31);
    B.box(mRed, 0.18, 0.10, 0.04, 0.50, 0.74, -1.31);
    B.box(mWhite, 0.32, 0.13, 0.025, 0, 0.52, -1.31);
    B.box(mAcc, 1.10, 0.26, 0.02, 0, 0.84, -1.31);
    B.box(mWhite, 0.55, 0.10, 0.02, 0, 0.98, -1.315);
    B.cyl(mChrome, 0.07, 0.40, 0.36, 0.26, -1.20, 6, 0, Math.PI / 2);
    B.cyl(mYellow, 0.20, 0.11, 0, 0.66, 1.19, 12, 0, Math.PI / 2);
    B.cyl(mChrome, 0.23, 0.04, 0, 0.66, 1.22, 12, 0, Math.PI / 2);
    B.cyl(mRed, 0.09, 0.04, -0.62, 1.50, 0.14, 8);
    B.cyl(mRed, 0.09, 0.04, 0.62, 1.50, 0.14, 8);
    B.box(mAcc, 0.035, 0.14, 0.035, -0.62, 1.58, 0.14);
    B.box(mAcc, 0.035, 0.14, 0.035, 0.62, 1.58, 0.14);

    /* ===== ستايلات ===== */
    if (style === 'open') {
      B.box(mAcc, 1.28, 0.05, 0.34, 0, 1.56, -1.44);
      B.box(mAcc, 0.05, 0.24, 0.05, -0.48, 1.44, -1.42);
      B.box(mAcc, 0.05, 0.24, 0.05, 0.48, 1.44, -1.42);
      B.box(mWhite, 0.03, 0.16, 1.24, -0.71, 0.74, -0.52);
      B.box(mWhite, 0.03, 0.16, 1.24, 0.71, 0.74, -0.52);
    } else if (style === 'armor') {
      B.box(mExtra, 1.46, 0.20, 0.10, 0, 0.44, 1.12);
      B.box(mExtra, 1.46, 0.18, 0.10, 0, 0.44, -1.32);
      B.box(mExtra, 0.09, 0.26, 1.30, -0.74, 0.50, -0.52);
      B.box(mExtra, 0.09, 0.26, 1.30, 0.74, 0.50, -0.52);
      B.box(mExtra, 0.94, 0.06, 0.80, 0, 1.76, -0.60);
      B.cyl(mExtra, 0.08, 0.46, -0.28, 0.24, -1.26, 6, 0, Math.PI / 2);
      B.cyl(mExtra, 0.08, 0.46, 0.28, 0.24, -1.26, 6, 0, Math.PI / 2);
    } else if (style === 'sport') {
      B.box(mAcc, 0.20, 0.02, 1.90, -0.20, FLOOR + 0.11, -0.20);
      B.box(mAcc, 0.20, 0.02, 1.90, 0.20, FLOOR + 0.11, -0.20);
      B.box(mAcc, 1.30, 0.05, 0.32, 0, 1.55, -1.46, 0, 0.16, 0);
      B.box(mAcc, 0.05, 0.20, 0.05, -0.46, 1.44, -1.42);
      B.box(mAcc, 0.05, 0.20, 0.05, 0.46, 1.44, -1.42);
      B.cyl(mChrome, 0.07, 0.40, -0.30, 0.26, -1.24, 6, 0, Math.PI / 2);
      B.cyl(mChrome, 0.07, 0.40, -0.14, 0.26, -1.24, 6, 0, Math.PI / 2);
      B.box(mBlack, 0.86, 0.09, 0.10, 0, 0.42, 1.20);
    }

    const bodyMeshes = B.finish(false);
    for (let i = 0; i < bodyMeshes.length; i++) bodyMeshes[i].parent = bodyRoot;

    // العجل
    const mTire = TK.mat(scene, P.tire);
    const mRim = TK.mat(scene, style === 'sport' ? P.yellow : P.rim);
    function wheel(r) {
      const w = new BABYLON.TransformNode('wheel', scene);
      const tb = new TK.Builder(scene);
      tb.cyl(mTire, r * 2, 0.16, 0, 0, 0, 14, 0, 0);
      const tire = tb.finish(false)[0];
      tire.parent = w;
      tire.rotation.z = Math.PI / 2;
      const rb = new TK.Builder(scene);
      rb.cyl(mRim, r * 1.12, 0.18, 0, 0, 0, 8, 0, 0);
      const rim = rb.finish(false)[0];
      rim.parent = w;
      rim.rotation.z = Math.PI / 2;
      w.parent = bodyRoot;
      return w;
    }
    const wFront = wheel(R);
    const wRL = wheel(R + 0.01), wRR = wheel(R + 0.01);
    wFront.position.set(0, R, 0.82);
    wRL.position.set(-0.64, R + 0.01, -0.72);
    wRR.position.set(0.64, R + 0.01, -0.72);

    return { root: root, bodyRoot: bodyRoot, wheels: { front: wFront, rl: wRL, rr: wRR } };
  };

  /* ---------- الفيزياء ---------- */
  TK.TukTuk = class {
    constructor(scene, cfg, spawn, usePhysics, heading, model) {
      this.scene = scene;
      this.cfg = cfg;
      this.spawn = spawn.clone();
      this.usePhysics = usePhysics;
      this.model = model || TK.buildTukModel(scene, cfg);

      const d = { w: 1.30, h: 0.92, d: 2.34 };
      this.chassis = BABYLON.MeshBuilder.CreateBox('chassis', { width: d.w, height: d.h, depth: d.d }, scene);
      this.chassis.isVisible = false;
      this.chassis.isPickable = false;
      this.chassis.position = spawn.clone();
      this.chassis.position.y = 1.25;
      this.heading0 = heading || 0;
      this.chassis.rotationQuaternion = BABYLON.Quaternion.RotationYawPitchRoll(this.heading0, 0, 0);
      this.model.root.parent = this.chassis;
      this.model.root.position.y = -(this.restY || 0.96); // الموديل مرسوم من الأرض

      this.restLen = 0.78;
      const wc = (this.model.wheelCenters && this.model.wheelCenters.length === 3) ? this.model.wheelCenters : null;
      const wheelY = 0.28;
      this.restY = wheelY + this.restLen - 0.10;
      const wy = wheelY - this.restY;
      if (wc) {
        this.attach = [
          { x: wc[0].x, y: wy, z: wc[0].z, steer: true, drive: false },
          { x: wc[1].x, y: wy, z: wc[1].z, steer: false, drive: true },
          { x: wc[2].x, y: wy, z: wc[2].z, steer: false, drive: true }
        ];
      } else {
        this.attach = [
          { x: 0, y: -0.68, z: 0.64, steer: true, drive: false },
          { x: -0.42, y: -0.68, z: -0.64, steer: false, drive: true },
          { x: 0.42, y: -0.68, z: -0.64, steer: false, drive: true }
        ];
      }
      this.wheelR = cfg.wheelR || 0.28;
      this.speed = 0;
      this.speedKmh = 0;
      this.steerAngle = 0;
      this.wheelSpin = 0;
      this.rattleT = 0;
      this.bumpKick = 0;
      this.rollVis = 0;
      this.pitchVis = 0;
      this.flippedTime = 0;
      this.lastSafe = spawn.clone();
      this.safeTimer = 0;
      this.contacts = 0;

      if (usePhysics) {
        this.agg = new BABYLON.PhysicsAggregate(this.chassis, BABYLON.PhysicsShapeType.BOX,
          { mass: cfg.mass, friction: 0.6, restitution: 0.05 }, scene);
        this.body = this.agg.body;
        this.body.setAngularDamping(0.85);
        this.body.setLinearDamping(0.02);
        this.body.disablePreStep = true;
      } else {
        this.kv = new BABYLON.Vector3(0, 0, 0);
        this.heading = 0;
      }

      // ظل بسيط
      const st = new BABYLON.DynamicTexture('shadowTex', { width: 64, height: 64 }, scene, false);
      const ctx = st.getContext();
      const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
      g.addColorStop(0, 'rgba(0,0,0,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
      st.update(false);
      const sm = new BABYLON.StandardMaterial('shadowMat', scene);
      sm.diffuseTexture = st; sm.opacityTexture = st; sm.disableLighting = true;
      sm.emissiveColor = new BABYLON.Color3(0, 0, 0);
      sm.freeze();
      this.shadow = BABYLON.MeshBuilder.CreatePlane('shadow', { size: 3.4 }, scene);
      this.shadow.material = sm;
      this.shadow.rotation.x = Math.PI / 2;
      this.shadow.isPickable = false;
    }

    get position() { return this.chassis.position; }

    worldPoint(local) {
      return BABYLON.Vector3.TransformCoordinates(local, this.chassis.getWorldMatrix());
    }

    update(dt, input, world) {
      dt = Math.min(dt, 1 / 25);
      const m = this.chassis.getWorldMatrix();
      const fwd = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(0, 0, 1), m).normalize();
      const right = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(1, 0, 0), m).normalize();
      const up = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(0, 1, 0), m).normalize();

      const targetSteer = input.steer * this.cfg.steer;
      this.steerAngle = TK.damp(this.steerAngle, targetSteer, 9, dt);

      if (this.usePhysics) this.updatePhysics(dt, input, world, fwd, right, up);
      else this.updateArcade(dt, input, world);

      const v = this.usePhysics ? this.body.getLinearVelocity() : this.kv;
      this.speed = v.length();
      this.speedKmh = Math.abs(BABYLON.Vector3.Dot(v, fwd)) * 3.6;

      this.updateVisual(dt, input, fwd, right, up);
      this.checkFlip(dt);
    }

    updatePhysics(dt, input, world, fwd, right, up) {
      const cfg = this.cfg;
      const body = this.body;
      const lin = body.getLinearVelocity();
      const ang = body.getAngularVelocity();
      const c = this.chassis.position;
      const mass = cfg.mass;
      const worldUp = BABYLON.Axis.Y;
      const dtc = Math.min(dt, 1 / 30);
      const groundMeshes = [world.ground, world.bumps].filter(Boolean);
      let contacts = 0;

      /* ---- 1) العجل: سوستة + مساعد ---- */
      for (let i = 0; i < 3; i++) {
        const a = this.attach[i];
        const ap = this.worldPoint(new BABYLON.Vector3(a.x, a.y, a.z));
        const ray = new BABYLON.Ray(ap, new BABYLON.Vector3(0, -1, 0), this.restLen + this.wheelR + 0.15);
        let best = null;
        for (let k = 0; k < groundMeshes.length; k++) {
          const hit = ray.intersectsMesh(groundMeshes[k], false);
          if (hit && hit.hit && (!best || hit.distance < best.distance)) best = hit;
        }
        if (!best) { a.comp = 0; a.dist = this.restLen; continue; }
        a.dist = best.distance;
        const comp = this.restLen - best.distance;
        if (comp <= 0) { a.comp = 0; continue; }
        a.comp = comp;
        contacts++;
        const cp = best.pickedPoint;
        const r = cp.subtract(c);
        const vAt = lin.add(BABYLON.Vector3.Cross(ang, r));
        const vUp = BABYLON.Vector3.Dot(vAt, worldUp);
        let f = cfg.springK * comp - cfg.springC * vUp;
        if (f < 0) f = 0;
        const maxF = mass * 9.81 * 2.2;
        if (f > maxF) f = maxF;
        body.applyImpulse(worldUp.scale(f * dtc), cp);
        this.lastComp = comp;
      }
      this.contacts = contacts;

      /* ---- 2) سرعة أمامية ---- */
      const speedAlong = BABYLON.Vector3.Dot(lin, fwd);
      let target = 0;
      if (input.gas > 0) target = cfg.maxSpeed * input.gas;
      const accelMax = input.brake > 0 ? 16 : cfg.accel;
      let aF = (target - speedAlong) / Math.max(dtc, 1e-4);
      if (aF > accelMax) aF = accelMax; else if (aF < -accelMax) aF = -accelMax;
      body.applyImpulse(fwd.scale(aF * mass * dtc), c);

      /* ---- 3) تماسك جانبي ---- */
      const vLat = BABYLON.Vector3.Dot(lin, right);
      let aLat = -vLat / Math.max(dtc, 1e-4);
      const gmax = cfg.gripMax;
      if (aLat > gmax) aLat = gmax; else if (aLat < -gmax) aLat = -gmax;
      body.applyImpulse(right.scale(aLat * mass * dtc), c);
      this.latAccel = aLat;

      /* ---- 4) الدركسيون ---- */
      const spd = Math.abs(speedAlong);
      const grip01 = Math.min(1, spd / 2.2);
      const dir = speedAlong >= 0 ? 1 : -1;
      const yawTarget = this.steerAngle * cfg.yawMax * grip01 * dir;
      const yawNow = BABYLON.Vector3.Dot(ang, worldUp);
      let yawCorr = (yawTarget - yawNow) * 6.0;
      if (yawCorr > 7) yawCorr = 7; else if (yawCorr < -7) yawCorr = -7;
      body.applyAngularImpulse(worldUp.scale(yawCorr * mass * 0.05 * dtc));

      /* ---- 5) الميل: عزم من الحمل الجانبي + مانع انقلاب بحد أقصى ---- */
      const I = mass * 0.55;
      const wn2 = 60, damp = 9.0;
      const tilt = BABYLON.Vector3.Cross(up, worldUp);
      const rollComp = BABYLON.Vector3.Dot(tilt, fwd);
      const pitchComp = BABYLON.Vector3.Dot(tilt, right);
      const rollRate = BABYLON.Vector3.Dot(ang, fwd);
      const pitchRate = BABYLON.Vector3.Dot(ang, right);

      const leanTorque = -aLat * mass * cfg.leanH * 0.55;
      const maxLean = mass * 9.81 * cfg.leanH * 0.9;

      const lim = cfg.rollLimit;
      let excess = 0;
      if (rollComp > lim) excess = rollComp - lim;
      else if (rollComp < -lim) excess = rollComp + lim;
      let trqRoll = excess * wn2 * I - rollRate * damp * I;
      trqRoll += TK.clamp(leanTorque, -maxLean, maxLean);
      let trqPitch = pitchComp * wn2 * I * 1.3 - pitchRate * damp * I;

      const trq = fwd.scale(TK.clamp(trqRoll, -mass * 40, mass * 40) * dtc)
        .add(right.scale(TK.clamp(trqPitch, -mass * 40, mass * 40) * dtc));
      body.applyAngularImpulse(trq);
    }

    updateArcade(dt, input, world) {
      const cfg = this.cfg;
      this.heading += this.steerAngle * (this.kv.length() * 0.9 + 0.4) * dt * 0.9;
      const fwd = new BABYLON.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
      let acc = 0;
      if (input.gas > 0) acc += cfg.engine / cfg.mass * input.gas * (1 - Math.min(1, this.kv.length() / cfg.maxSpeed));
      if (input.brake > 0) acc -= cfg.engine / cfg.mass * 1.4 * input.brake;
      this.kv = this.kv.add(fwd.scale(acc * dt));
      this.kv = this.kv.scale(1 - Math.min(0.9, 2.2 * dt));
      const np = this.chassis.position.add(this.kv.scale(dt));
      const lim = world.half + 4;
      np.x = TK.clamp(np.x, -lim, lim);
      np.z = TK.clamp(np.z, -lim, lim);
      np.y = 1.1;
      this.chassis.position.copyFrom(np);
      this.chassis.rotation.y = this.heading;
    }

    updateVisual(dt, input, fwd, right, up) {
      const cfg = this.cfg;
      const speedN = Math.min(1, this.speed / cfg.maxSpeed);
      const vel = this.usePhysics ? this.body.getLinearVelocity() : this.kv;
      const spin = BABYLON.Vector3.Dot(vel, fwd);
      this.wheelSpin += (spin / this.wheelR) * dt;

      const W = this.model.wheels;
      if (W.front) W.front.rotation.y = this.steerAngle;
      if (W.rl) W.rl.rotation.x = this.wheelSpin;
      if (W.rr) W.rr.rotation.x = this.wheelSpin;

      const targetRoll = TK.clamp(-this.steerAngle * speedN * 0.16 * cfg.lean, -0.09, 0.09);
      this.rollVis = TK.damp(this.rollVis, targetRoll, 6, dt);
      const accel = input.gas - input.brake;
      this.pitchVis = TK.damp(this.pitchVis, -accel * 0.035, 5, dt);

      this.rattleT += dt * (6 + speedN * 34);
      const amp = (0.006 + 0.022 * speedN) * cfg.shake + this.bumpKick * 0.05 * cfg.shake;
      const r1 = Math.sin(this.rattleT * 1.7) * amp;
      const r2 = Math.sin(this.rattleT * 2.3 + 1.1) * amp * 0.7;
      const r3 = Math.sin(this.rattleT * 3.1 + 2.2) * amp * 0.5;
      this.bumpKick *= Math.exp(-6 * dt);

      const b = this.model.bodyRoot;
      b.position.set(r2 * 0.9, Math.abs(r1) * 0.9 + this.bumpKick * 0.03, r3 * 0.5);
      b.rotation.z = this.rollVis + r1 * 1.4;
      b.rotation.x = this.pitchVis + r3 * 1.2;
      b.rotation.y = r2 * 0.5;

      this.shadow.position.set(this.chassis.position.x, 0.03, this.chassis.position.z);
    }

    checkFlip(dt) {
      const up = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(0, 1, 0), this.chassis.getWorldMatrix()).normalize();
      const dot = BABYLON.Vector3.Dot(up, new BABYLON.Vector3(0, 1, 0));
      if (dot < 0.30) {
        this.flippedTime += dt;
      } else {
        this.flippedTime = 0;
        this.safeTimer += dt;
        if (this.safeTimer > 1.5) {
          this.safeTimer = 0;
          if (this.speed < 1.5) this.lastSafe.copyFrom(this.chassis.position);
        }
      }
      if (this.flippedTime > 1.6) this.reset(true);
    }

    reset(keepPlace) {
      this.resets = (this.resets || 0) + 1;
      this.flippedTime = 0;
      const p = keepPlace ? this.lastSafe.clone() : this.spawn.clone();
      p.y = 1.3;
      this.chassis.position.copyFrom(p);
      this.chassis.rotationQuaternion = BABYLON.Quaternion.RotationYawPitchRoll(this.heading0 || 0, 0, 0);
      this.chassis.rotation.set(0, this.heading0 || 0, 0);
      if (this.usePhysics) {
        this.body.setLinearVelocity(BABYLON.Vector3.Zero());
        this.body.setAngularVelocity(BABYLON.Vector3.Zero());
      } else {
        this.kv.setAll(0); this.heading = 0;
      }
      this.speed = 0;
      return true;
    }

    dispose() {
      if (this.agg) this.agg.dispose();
      this.model.root.dispose();
      this.shadow.dispose();
      this.chassis.dispose();
    }
  };
})(window.TK);
