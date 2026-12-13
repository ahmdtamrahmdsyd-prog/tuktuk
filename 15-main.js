/* ===== توك توك زعبولا — main ===== */
(function () {
  'use strict';
  const V = TK.VARIANTS;
  const IDS = Object.keys(V);
  const $ = function (id) { return document.getElementById(id); };

  let engine = null, scene = null, world = null, tuk = null, chase = null, menuCam = null;
  let input = null, garage = null, showcase = null, usePhysics = false;
  let state = 'boot';
  let money = parseInt(localStorage.getItem('tuktuk_money') || '0', 10) || 0;
  let variant = localStorage.getItem('tuktuk_variant') || 'shanab';
  let fuel = parseFloat(localStorage.getItem('tuktuk_fuel') || '1');
  if (!(fuel >= 0 && fuel <= 1)) fuel = 1;
  let nearPad = null, refuelOpen = false, pumpOn = false, outOfFuelSaid = false;
  let settings = { sound: true, voice: true, quality: 1 };
  try { const s = JSON.parse(localStorage.getItem('tuktuk_settings')); if (s) settings = Object.assign(settings, s); } catch (e) { }

  let mission = null, passengerNode = null, markerDisc = null, markerCone = null;
  let bubbleT = 0, nextMissionT = 0, hudT = 0, mapT = 0, missionCount = 0;
  const perf = { fps: 0, frames: 0, t0: 0, dc: 0, tris: 0, meshes: 0 };

  /* ---------------- تحميل ---------------- */
  function setLoad(p, txt) {
    const b = $('loadBar'); if (b) b.style.width = (p * 100).toFixed(0) + '%';
    if (txt) $('loadTxt').textContent = txt;
  }
  function fatal(msg) {
    $('loading').classList.add('hidden');
    $('fatalMsg').innerHTML = msg;
    $('fatal').classList.remove('hidden');
  }

  function applyQuality() {
    if (!engine) return;
    const dpr = window.devicePixelRatio || 1;
    const q = settings.quality;
    const factor = q === 0 ? 0.42 : (q === 1 ? 0.58 : 0.78);
    engine.setHardwareScalingLevel(Math.max(0.75, dpr * factor));
  }

  async function boot() {
    setLoad(0.05, 'بنجهّز المحرك...');
    try {
      engine = new BABYLON.Engine($('game'), false, {
        antialias: false, stencil: false, preserveDrawingBuffer: true,
        powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false
      });
    } catch (e) {
      fatal('المتصفح مش قادر يشغّل الرسومات (WebGL). جرّب تحدّث كروم أو تفتح اللعبة على تليفون تاني.');
      return;
    }
    applyQuality();
    // texture quality default

    scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.55, 0.72, 0.88, 1);
    scene.ambientColor = new BABYLON.Color3(0.55, 0.55, 0.52);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogDensity = 0.0045;
    scene.fogColor = new BABYLON.Color3(0.86, 0.72, 0.58);
    scene.skipPointerMovePicking = true;
    scene.autoClear = true;
    scene.blockMaterialDirtyMechanism = true;

    TK.makeSky(scene);

    const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0.2, 1, -0.1), scene);
    hemi.intensity = 0.85;
    hemi.diffuse = new BABYLON.Color3(0.78, 0.80, 0.92);
    hemi.groundColor = new BABYLON.Color3(0.60, 0.50, 0.42);
    const sun = new BABYLON.DirectionalLight('sun', new BABYLON.Vector3(-0.55, -1.0, 0.45), scene);
    sun.intensity = 1.45;
    sun.diffuse = new BABYLON.Color3(1, 0.86, 0.66);

    sun.shadowMinZ = 1; sun.shadowMaxZ = 120;
    const shadowGen = new BABYLON.ShadowGenerator(1024, sun);
    shadowGen.useBlurExponentialShadowMap = false;
    shadowGen.darkness = 0.42;
    shadowGen.bias = 0.006;
    window.__shadowGen = shadowGen;

    setLoad(0.18, 'بنبني الحارة...');
    await new Promise(function (r) { setTimeout(r, 30); });
    setLoad(0.22, 'بننزّل مباني الحارة...');
    try { TK.CITY_KIT = await TK.loadCityKit(scene); } catch (e) { console.warn('kit', e); TK.CITY_KIT = null; }
    world = TK.buildWorld(scene, TK.CITY_KIT);
    world.meshes.forEach(function (m) {
      shadowGen.addShadowCaster(m, false);
      m.receiveShadows = true;
    });
    world.ground.receiveShadows = true;
    setLoad(0.45, 'بنركّب الفيزياء...');

    try {
      if (typeof HavokPhysics !== 'function') throw new Error('Havok not loaded');
      const hk = await HavokPhysics();
      const plugin = new BABYLON.HavokPlugin(true, hk);
      scene.enablePhysics(new BABYLON.Vector3(0, -9.81, 0), plugin);
      const pe = scene.getPhysicsEngine();
      if (pe.setTimeStep) pe.setTimeStep(1 / 60);
      if (pe.setSubTimeStep) pe.setSubTimeStep(1 / 60); // خطوات ثابتة مهما كان الـfps
      usePhysics = true;
    } catch (e) {
      usePhysics = false;
      console.warn('physics fallback', e);
    }
    setLoad(0.65, usePhysics ? 'الفيزياء جاهزة...' : 'بنكمل من غير فيزياء...');

    if (usePhysics) {
      const _nc = window.__NOCOL ? 0 : world.colliders.length;
      for (let i = 0; i < _nc; i++) {
        const c = world.colliders[i];
        const m = BABYLON.MeshBuilder.CreateBox('col', { width: c.w, height: c.h, depth: c.d }, scene);
        m.position.set(c.x, c.h / 2, c.z);
        m.isVisible = false;
        m.isPickable = false;
        new BABYLON.PhysicsAggregate(m, BABYLON.PhysicsShapeType.BOX, { mass: 0, friction: 0.9, restitution: 0.05 }, scene);
      }
    }

    setLoad(0.72, 'بنركّب التوك توك...');
    try {
      TK.TUK_TEMPLATE = await TK.loadTukModel(scene, { url: 'rickshaw.glb', length: 2.635 });
      TK.TUK_TEMPLATE.root.setEnabled(false);
    } catch (e) { console.warn('glb fallback', e); TK.TUK_TEMPLATE = null; }

    setLoad(0.8, 'بنجهّز الكاميرا...');
    chase = new TK.ChaseCam(scene);
    const spawn = world.spawnSpot || new BABYLON.Vector3(0, 0, 9);
    world.spawn = spawn.clone();
    menuCam = new TK.MenuCam(scene, new BABYLON.Vector3(spawn.x, 1.0, spawn.z));
    scene.activeCamera = menuCam.cam;

    input = new TK.Input();
    garage = new TK.Garage();
    TK.Voice.init();

    showShowcase();
    setLoad(1, 'يلا بينا...');
    setTimeout(function () {
      $('loading').classList.add('hidden');
      $('menu').classList.remove('hidden');
      state = 'menu';
      syncMenu();
    }, 250);

    engine.runRenderLoop(tick);
    window.addEventListener('resize', function () { engine.resize(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) TK.Audio.setEngine(0, 0, false);
    });
    bindUI();
  }

  function showShowcase() {
    if (showcase) { showcase.root.dispose(); showcase = null; }
    const cfg = V[variant] || V.shanab;
    const p = world.spawn;
    showcase = TK.TUK_TEMPLATE ? TK.cloneTuk(TK.TUK_TEMPLATE, scene) : TK.buildTukModel(scene, cfg);
    showcase.root.position.set(p.x, 0.02, p.z);
    showcase.root.rotation.y = -0.6;
    if (menuCam) menuCam.center = new BABYLON.Vector3(p.x, 1.0, p.z);
  }

  /* ---------------- المنيو ---------------- */
  function syncMenu() {
    $('menuTukName').textContent = 'التوك توك: ' + (V[variant] ? V[variant].name : 'أبو شنب');
    $('menuMoney').textContent = '💰 ' + money + ' ج.م';
  }

  function lockLandscape() {
    try {
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(function () { });
      }
    } catch (e) { }
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(function () { });
      }
    } catch (e) { }
  }

  function bindUI() {
    document.addEventListener('pointerdown', function once() {
      lockLandscape();
      document.removeEventListener('pointerdown', once);
    }, { once: true });
    $('btnPlay').addEventListener('click', function () {
      TK.Audio.init(); TK.Audio.blip(660, 0.08, 'square');
      openGarage(true);
    });
    $('btnGarage').addEventListener('click', function () {
      TK.Audio.init(); TK.Audio.blip(560, 0.08, 'square');
      openGarage(false);
    });
    $('btnSettings').addEventListener('click', function () {
      $('settings').classList.remove('hidden');
      syncSettings();
    });
    $('btnSetClose').addEventListener('click', function () { $('settings').classList.add('hidden'); });

    $('btnGarageClose').addEventListener('click', function () {
      garage.hide();
      $('garage').classList.add('hidden');
      if (state === 'menu') { engine.runRenderLoop(tick); }
    });
    $('gPrev').addEventListener('click', function () { garage.select(garage.index - 1); });
    $('gNext').addEventListener('click', function () { garage.select(garage.index + 1); });
    $('btnGaragePick').addEventListener('click', function () {
      variant = garage.selected;
      localStorage.setItem('tuktuk_variant', variant);
      TK.Audio.init(); TK.Audio.blip(720, 0.1, 'triangle');
      startPlay();
    });

    $('btnPause').addEventListener('click', function () {
      if (state !== 'play') return;
      state = 'menu';
      TK.Audio.stopEngine();
      TK.Voice.stop();
      if (tuk) { tuk.dispose(); tuk = null; }
      clearMission();
      $('hud').classList.add('hidden');
      $('menu').classList.remove('hidden');
      scene.activeCamera = menuCam.cam;
      showShowcase();
      syncMenu();
      engine.runRenderLoop(tick);
    });

    const soundBtn = $('setSound'), voiceBtn = $('setVoice');
    soundBtn.addEventListener('click', function () {
      settings.sound = !settings.sound;
      TK.Audio.enabled = settings.sound;
      saveSettings(); syncSettings();
    });
    voiceBtn.addEventListener('click', function () {
      settings.voice = !settings.voice;
      if (!settings.voice) TK.Voice.stop();
      saveSettings(); syncSettings();
    });
    const seg = $('setQuality');
    seg.addEventListener('click', function (e) {
      const q = e.target.getAttribute('data-q');
      if (q === null) return;
      settings.quality = parseInt(q, 10);
      applyQuality(); saveSettings(); syncSettings();
    });
    $('setReset').addEventListener('click', function () {
      money = 0; saveMoney(); syncMenu(); toast('اتصفّرت الفلوس');
    });

    // شاشة التزويد
    const rfBtns = document.querySelectorAll('#refuel .rf-btn');
    for (let i = 0; i < rfBtns.length; i++) {
      rfBtns[i].addEventListener('click', function (e) {
        e.preventDefault();
        refuel(parseInt(this.getAttribute('data-amt'), 10) || 0);
      });
    }
    $('refuelClose').addEventListener('click', function (e) { e.preventDefault(); closeRefuel(); });
  }

  function syncSettings() {
    TK.Audio.enabled = settings.sound;
    $('setSound').className = 'toggle' + (settings.sound ? ' on' : '');
    $('setSound').textContent = settings.sound ? 'شغال' : 'مقفول';
    $('setVoice').className = 'toggle' + (settings.voice ? ' on' : '');
    $('setVoice').textContent = settings.voice ? 'شغال' : 'مقفول';
    const btns = $('setQuality').querySelectorAll('button');
    for (let i = 0; i < btns.length; i++) {
      btns[i].className = (parseInt(btns[i].getAttribute('data-q'), 10) === settings.quality) ? 'on' : '';
    }
  }
  function saveSettings() { localStorage.setItem('tuktuk_settings', JSON.stringify(settings)); }
  function saveMoney() { localStorage.setItem('tuktuk_money', String(money)); }
  function saveFuel() { localStorage.setItem('tuktuk_fuel', fuel.toFixed(3)); }

  /* ---------------- التزويد بالبنزين ---------------- */
  function fuelPct() { return Math.round(fuel * 100); }

  function openRefuel() {
    if (refuelOpen) return;
    refuelOpen = true;
    const p = $('refuel');
    $('refuelCash').textContent = money;
    $('refuelTank').textContent = fuelPct() + '٪';
    p.classList.remove('hidden');
    if (settings.sound) { TK.Audio.startPump(); pumpOn = true; }
  }
  function closeRefuel() {
    if (!refuelOpen) return;
    refuelOpen = false;
    $('refuel').classList.add('hidden');
    if (pumpOn) { TK.Audio.stopPump(); pumpOn = false; }
  }

  function refuel(amount) {
    // amount بالجنيه: ١٠٠ = تنك كامل، وكل ١٠ جنيه = ١٠٪
    const want = amount / 100;             // نسبة التنك المطلوبة
    const room = Math.max(0, 1 - fuel);    // الفاضي في التنك
    if (room < 0.01) { toast('التنك مليان يا أسطى'); return; }
    if (money <= 0) {
      fuel = Math.max(fuel, 0.5); saveFuel();
      bubble('معكش فلوس', 2.2);
      setTimeout(function () { bubble('مليتلك نص التنك ببلاش، ظبط حالك', 3.4); }, 2300);
      TK.Audio.blip(300, 0.2, 'square');
      $('refuelTank').textContent = fuelPct() + '٪';
      return;
    }
    let spend, add;
    if (money >= amount) { spend = Math.min(amount, Math.ceil(room * 100)); add = Math.min(want, room); }
    else { spend = money; add = Math.min(money / 100, room); }
    money -= spend; fuel = Math.min(1, fuel + add);
    saveMoney(); saveFuel();
    $('money').textContent = money;
    $('menuMoney').textContent = '💰 ' + money + ' ج.م';
    $('refuelCash').textContent = money;
    $('refuelTank').textContent = fuelPct() + '٪';
    TK.Audio.cash();
    toast('تم التفويل · -' + spend + ' ج.م', 1700);
  }

  /* ---------------- الجراج ---------------- */
  function openGarage(mustPick) {
    if (state === 'play') return;
    engine.stopRenderLoop();
    $('menu').classList.add('hidden');
    $('garage').classList.remove('hidden');
    const idx = Math.max(0, IDS.indexOf(variant));
    garage.show(idx);
    $('btnGarageClose').style.display = mustPick ? 'none' : 'block';
    $('btnGaragePick').textContent = mustPick ? 'اركب ده وابدأ' : 'اركب ده';
  }

  /* ---------------- اللعب ---------------- */
  function startPlay() {
    garage.hide();
    $('garage').classList.add('hidden');
    $('menu').classList.add('hidden');
    $('settings').classList.add('hidden');
    $('hud').classList.remove('hidden');
    if (showcase) { showcase.root.dispose(); showcase = null; }
    if (tuk) { tuk.dispose(); tuk = null; }

    const cfg = V[variant] || V.shanab;
    const mdl = TK.TUK_TEMPLATE ? TK.cloneTuk(TK.TUK_TEMPLATE, scene) : null;
    tuk = new TK.TukTuk(scene, cfg, world.spawn, usePhysics, Math.PI / 2, mdl);
    if (window.__shadowGen && tuk.root) {
      tuk.root.getChildMeshes().forEach(function (m) { window.__shadowGen.addShadowCaster(m, false); });
      tuk.root.getChildMeshes().forEach(function (m) { m.receiveShadows = true; });
    }
    tuk.chassis.computeWorldMatrix(true);
    chase.snap(tuk);
    scene.activeCamera = chase.cam;
    state = 'play';
    TK.Audio.init();
    TK.Audio.startEngine();
    engine.runRenderLoop(tick);
    startMission();
    toast('يلا يا أسطى 🛺');
  }

  function pickSpot(from, minDist) {
    const spots = world.missionSpots;
    let best = null, bestD = -1;
    for (let tries = 0; tries < 60; tries++) {
      const s = spots[Math.floor(Math.random() * spots.length)];
      const d = BABYLON.Vector3.Distance(new BABYLON.Vector3(s.x, 0, s.z), from);
      if (d > minDist) return s;
      if (d > bestD) { bestD = d; best = s; }
    }
    return best;
  }

  function clearMission() {
    if (passengerNode) { passengerNode.dispose(); passengerNode = null; }
    if (markerDisc) { markerDisc.dispose(); markerDisc = null; }
    if (markerCone) { markerCone.dispose(); markerCone = null; }
    mission = null;
  }

  function makePerson(pos) {
    const node = new BABYLON.TransformNode('passenger', scene);
    const B = new TK.Builder(scene);
    const skin = TK.mat(scene, TK.PAL.skin), shirt = TK.mat(scene, TK.PAL.sh1), pants = TK.mat(scene, TK.PAL.pants), hair = TK.mat(scene, TK.PAL.hair);
    B.box(pants, 0.15, 0.76, 0.15, -0.09, 0.38, 0);
    B.box(pants, 0.15, 0.76, 0.15, 0.09, 0.38, 0);
    B.box(shirt, 0.42, 0.6, 0.25, 0, 1.06, 0);
    B.box(skin, 0.11, 0.48, 0.11, -0.26, 1.06, 0);
    B.box(skin, 0.11, 0.48, 0.11, 0.26, 1.06, 0);
    B.sphere(skin, 0.25, 0, 1.52, 0, 6);
    B.box(hair, 0.23, 0.09, 0.23, 0, 1.63, 0);
    const meshes = B.finish(false);
    for (let i = 0; i < meshes.length; i++) meshes[i].parent = node;
    node.position.set(pos.x, 0, pos.z);
    return node;
  }

  function startMission() {
    clearMission();
    const from = tuk ? new BABYLON.Vector3(tuk.position.x, 0, tuk.position.z) : world.spawn;
    const a = pickSpot(from, 14);
    const b = pickSpot(new BABYLON.Vector3(a.x, 0, a.z), 16);
    mission = { phase: 'pickup', pickup: new BABYLON.Vector3(a.x, 0, a.z), dest: new BABYLON.Vector3(b.x, 0, b.z), fare: 0 };
    missionCount++;
    passengerNode = makePerson(mission.pickup);
    markerDisc = BABYLON.MeshBuilder.CreateCylinder('marker', { diameter: 2.8, height: 0.05, tessellation: 20 }, scene);
    const mm = new BABYLON.StandardMaterial('mm', scene);
    mm.diffuseColor = new BABYLON.Color3(0.9, 0.12, 0.12);
    mm.emissiveColor = new BABYLON.Color3(0.7, 0.05, 0.05);
    mm.alpha = 0.75;
    markerDisc.material = mm;
    markerDisc.isPickable = false;
    markerDisc.position.set(mission.pickup.x, 0.06, mission.pickup.z);
    markerCone = BABYLON.MeshBuilder.CreateCylinder('markerCone', { diameterTop: 0, diameterBottom: 0.7, height: 0.8, tessellation: 4 }, scene);
    markerCone.material = mm;
    markerCone.isPickable = false;
    markerCone.position.set(mission.pickup.x, 3.0, mission.pickup.z);

    $('missionText').textContent = 'روح للزبون';
    bubble('يا أسطى! توك توك!', 2.6);
    if (settings.voice) TK.Voice.say('يا أسطى، توك توك');
  }

  function bubble(txt, secs) {
    const b = $('bubble');
    b.textContent = txt;
    b.classList.remove('hidden');
    bubbleT = secs || 2.5;
  }

  function toast(txt, ms) {
    const t = $('toast');
    t.textContent = txt;
    t.classList.remove('hidden');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.add('hidden'); }, ms || 1800);
  }

  function updateMission(dt) {
    if (!mission) return;
    const tp = tuk.position;
    const target = mission.phase === 'pickup' ? mission.pickup : mission.dest;
    const d = Math.hypot(tp.x - target.x, tp.z - target.z);

    if (mission.phase === 'pickup') {
      if (d < 3.4 && tuk.speed < 3.2) {
        mission.phase = 'ride';
        if (passengerNode) { passengerNode.dispose(); passengerNode = null; }
        if (markerDisc) markerDisc.position.set(mission.dest.x, 0.06, mission.dest.z);
        if (markerCone) markerCone.position.set(mission.dest.x, 3.0, mission.dest.z);
        $('missionText').textContent = 'وصّل الزبون';
        bubble('خدني على ' + destName(mission.dest) + ' يا أسطى', 3);
        if (settings.voice) TK.Voice.say('خدني على ' + destName(mission.dest));
        TK.Audio.blip(520, 0.12, 'triangle');
      }
    } else if (mission.phase === 'ride') {
      if (d < 3.6 && tuk.speed < 3.4) {
        const fare = 10 + Math.round(d0Fare(mission) * 1.4);
        money += fare;
        saveMoney();
        TK.Audio.cash();
        mission.phase = 'paid';
        nextMissionT = 3.2;
        $('missionText').textContent = 'وصلت! +' + fare + ' ج.م';
        const thanks = ['شكراً يا أسطى', 'ربنا يكرمك يا أسطى', 'تسلم إيدك يا أسطى', 'الله ينور عليك'];
        const t = thanks[Math.floor(Math.random() * thanks.length)];
        bubble(t + ' · ' + fare + ' جنيه', 3);
        if (settings.voice) TK.Voice.say(t);
        toast('+' + fare + ' ج.م', 1600);
      }
    } else if (mission.phase === 'paid') {
      nextMissionT -= dt;
      if (nextMissionT <= 0) startMission();
    }

    if (markerCone) {
      markerCone.rotation.y += dt * 2.2;
      markerCone.position.y = 2.6 + Math.sin(performance.now() / 380) * 0.18;
    }
    if (markerDisc) {
      const s = 1 + Math.sin(performance.now() / 320) * 0.07;
      markerDisc.scaling.set(s, 1, s);
    }
  }

  const PLACES = ['السوق', 'المدرسة', 'الكشري', 'المسجد', 'الورشة', 'بيت العروسة', 'الجزار', 'الحلاق'];
  function destName(p) {
    const i = Math.abs(Math.round(p.x + p.z)) % PLACES.length;
    return PLACES[i];
  }
  function d0Fare(m) {
    return Math.hypot(m.dest.x - m.pickup.x, m.dest.z - m.pickup.z);
  }

  /* ---------------- HUD ---------------- */
  const mapCanvas = $('map');
  const mctx = mapCanvas ? mapCanvas.getContext('2d') : null;

  function drawMap() {
    if (!mctx || !world) return;
    const S = 120, half = world.half + 5, k = S / (2 * half);
    mctx.clearRect(0, 0, S, S);
    mctx.fillStyle = '#2c2822';
    mctx.fillRect(0, 0, S, S);
    mctx.fillStyle = '#1a1712';
    for (let i = 0; i < world.blocks.length; i++) {
      const b = world.blocks[i];
      const w = world.cell * k;
      mctx.fillRect((b.x + half) * k - w / 2, (b.z + half) * k - w / 2, w, w);
    }
    if (mission) {
      const t = mission.phase === 'pickup' ? mission.pickup : mission.dest;
      mctx.fillStyle = '#e8383f';
      mctx.beginPath();
      mctx.arc((t.x + half) * k, (t.z + half) * k, 3.4, 0, 6.3);
      mctx.fill();
    }
    if (tuk) {
      const m = tuk.chassis.getWorldMatrix();
      const f = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(0, 0, 1), m);
      const ang = Math.atan2(f.x, f.z);
      const px = (tuk.position.x + half) * k, py = (tuk.position.z + half) * k;
      mctx.save();
      mctx.translate(px, py);
      mctx.rotate(-ang);
      mctx.fillStyle = '#5fd08a';
      mctx.beginPath();
      mctx.moveTo(0, -5); mctx.lineTo(3.6, 4); mctx.lineTo(-3.6, 4);
      mctx.closePath(); mctx.fill();
      mctx.restore();
    }
  }

  function updateHUD(dt) {
    if (tuk) {
      $('speedVal').textContent = Math.round(tuk.speedKmh);
      TK.Audio.setEngine(Math.min(1, tuk.speed / (V[variant] ? V[variant].maxSpeed : 10)), input.gas, settings.sound);
    }
    hudT += dt;
    if (hudT > 0.15) {
      hudT = 0;
      if (mission) {
        const target = mission.phase === 'pickup' ? mission.pickup : mission.dest;
        const d = Math.hypot(tuk.position.x - target.x, tuk.position.z - target.z);
        $('dist').textContent = Math.round(d);
      }
      $('money').textContent = money;
      const fg = $('fuelBar');
      if (fg) {
        fg.style.width = Math.max(2, fuelPct()) + '%';
        fg.style.background = fuel < 0.2 ? '#e04a3f' : (fuel < 0.45 ? '#e0a33f' : '#5fd08a');
        $('fuelTxt').textContent = fuelPct() + '٪';
      }
    }
    if (bubbleT > 0) {
      bubbleT -= dt;
      if (bubbleT <= 0) $('bubble').classList.add('hidden');
    }
    mapT += dt;
    if (mapT > 0.12) { mapT = 0; drawMap(); }
  }

  function checkPads() {
    const pads = (world && world.gasPads) || [];
    let found = null;
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      const d = Math.hypot(tuk.position.x - p.x, tuk.position.z - p.z);
      if (d < p.r) { found = p; break; }
    }
    nearPad = found;
    if (found && Math.abs(tuk.speed) < 1.6) openRefuel();
    else if (!found) closeRefuel();
  }

  /* ---------------- الحلقة ---------------- */
  function tick() {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.1);
    input.update();

    if (state === 'menu') {
      menuCam.update(dt);
      if (showcase && showcase.bodyRoot) showcase.bodyRoot.rotation.y += dt * 0.35;
    } else if (state === 'play' && tuk) {
      if (fuel <= 0) { input.gas = 0; if (!outOfFuelSaid) { outOfFuelSaid = true; bubble('خلص البنزين يا أسطى — فوّل من البنزينة', 3.2); } }
      else if (input.gas > 0) {
        fuel = Math.max(0, fuel - dt * (0.0012 + 0.0022 * input.gas + Math.min(0.0016, tuk.speed * 0.0004)));
        if (fuel > 0) outOfFuelSaid = false;
        if (Math.random() < 0.08) saveFuel();
      }
      tuk.update(dt, input, world);
      checkPads();
      chase.update(dt, tuk, tuk.speed);
      updateMission(dt);
      updateHUD(dt);
    }

    scene.render();

    perf.frames++;
    const now = performance.now();
    if (now - perf.t0 > 1000) {
      perf.fps = Math.round((perf.frames * 1000) / (now - perf.t0));
      perf.frames = 0; perf.t0 = now;
      perf.dc = scene.getActiveMeshes ? scene.getActiveMeshes().length : 0;
      perf.tris = engine.getRenderingCanvas() ? scene.getTotalVertices() : 0;
      perf.meshes = scene.meshes.length;
    }
  }

  window.TKGame = {
    get state() { return state; },
    get perf() { return perf; },
    get tuk() { return tuk; },
    get usePhysics() { return usePhysics; },
    get scene() { return scene; },
    get money() { return money; },
    get input() { return input; },
    get mission() { return mission; },
    voiceAvailable: function () { return !!(TK.Voice.arVoice); },
    startPlay: startPlay,
    selectVariant: function (id) { if (V[id]) variant = id; },
    openGarage: openGarage
  };

  perf.t0 = performance.now();
  window.addEventListener('load', function () {
    if (typeof BABYLON === 'undefined') {
      fatal('مكتبة الرسم (Babylon.js) مش اتحمّلت. اتأكد إن النت شغال وجرّب تحدّث الصفحة.');
      return;
    }
    boot().catch(function (e) {
      console.error(e);
      fatal('حصلت مشكلة وأنا بجهّز اللعبة: ' + (e && e.message ? e.message : e));
    });
  });
})();
