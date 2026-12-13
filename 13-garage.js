/* ===== توك توك زعبولا — الجراج ===== */
(function (TK) {
  'use strict';

  TK.Garage = class {
    constructor() {
      this.engine = null;
      this.scene = null;
      this.models = [];
      this.index = 0;
      this.targetX = 0;
      this.camX = 0;
      this.open = false;
    }

    build() {
      if (this.engine) return;
      const canvas = document.getElementById('garageCanvas');
      this.engine = new BABYLON.Engine(canvas, false, { antialias: false, stencil: false, preserveDrawingBuffer: true });
      this.engine.setHardwareScalingLevel(Math.max(1, (window.devicePixelRatio || 1) * 0.6));
      const scene = new BABYLON.Scene(this.engine);
      scene.clearColor = new BABYLON.Color4(0.06, 0.05, 0.04, 1);
      this.scene = scene;

      const hemi = new BABYLON.HemisphericLight('h', new BABYLON.Vector3(0.2, 1, -0.2), scene);
      hemi.intensity = 0.85;
      hemi.groundColor = new BABYLON.Color3(0.25, 0.2, 0.15);
      const d1 = new BABYLON.DirectionalLight('d1', new BABYLON.Vector3(-0.5, -1, 0.6), scene);
      d1.intensity = 1.0;
      d1.diffuse = new BABYLON.Color3(1, 0.95, 0.85);
      const d2 = new BABYLON.DirectionalLight('d2', new BABYLON.Vector3(0.6, -0.6, -0.8), scene);
      d2.intensity = 0.5;
      d2.diffuse = new BABYLON.Color3(0.6, 0.8, 1);

      // أرضية دائرية
      const floor = BABYLON.MeshBuilder.CreateCylinder('floor', { diameter: 26, height: 0.1, tessellation: 24 }, scene);
      floor.position.y = -0.06;
      const fm = new BABYLON.StandardMaterial('fm', scene);
      fm.diffuseColor = new BABYLON.Color3(0.12, 0.11, 0.1);
      fm.specularColor = new BABYLON.Color3(0.15, 0.15, 0.15);
      floor.material = fm;
      floor.isPickable = false;

      const ids = Object.keys(TK.VARIANTS);
      for (let i = 0; i < ids.length; i++) {
        const cfg = TK.VARIANTS[ids[i]];
        const model = TK.buildTukModel(scene, cfg);
        model.root.position.set(i * 2.7, 0.02, 0);
        this.models.push(model);
      }

      const cam = new BABYLON.FreeCamera('gcam', new BABYLON.Vector3(0, 1.7, -4.4), scene);
      cam.fov = 0.85;
      cam.minZ = 0.1;
      cam.setTarget(new BABYLON.Vector3(0, 0.85, 0));
      scene.activeCamera = cam;
      this.cam = cam;

      scene.registerBeforeRender(() => {
        const t = this.engine.getDeltaTime() / 1000;
        this.camX += (this.targetX - this.camX) * Math.min(1, 8 * t);
        for (let i = 0; i < this.models.length; i++) {
          this.models[i].bodyRoot.rotation.y += t * 0.85;
          const isSel = (i === this.index);
          const s = isSel ? 1.12 : 0.92;
          this.models[i].root.scaling.setAll(s);
          this.models[i].root.position.y = isSel ? 0.06 + Math.sin(performance.now() / 600) * 0.03 : 0.0;
        }
        this.cam.position.x = this.camX;
        this.cam.position.y = 1.65;
        this.cam.position.z = -4.3;
        this.cam.setTarget(new BABYLON.Vector3(this.camX, 0.82, 0));
      });
    }

    show(index) {
      this.build();
      this.index = index || 0;
      this.targetX = this.index * 2.7;
      this.camX = this.targetX;
      this.open = true;
      const self = this;
      this.engine.resize();
      this.engine.runRenderLoop(function () { self.scene.render(); });
      this.syncInfo();
    }

    hide() {
      this.open = false;
      if (this.engine) this.engine.stopRenderLoop();
    }

    select(i) {
      const n = this.models.length;
      this.index = ((i % n) + n) % n;
      this.targetX = this.index * 2.7;
      this.syncInfo();
      TK.Audio.blip(520, 0.06, 'square');
    }

    syncInfo() {
      const ids = Object.keys(TK.VARIANTS);
      const cfg = TK.VARIANTS[ids[this.index]];
      document.getElementById('gName').textContent = cfg.name;
      document.getElementById('gTag').textContent = cfg.tag;
      document.getElementById('gDesc').textContent = cfg.desc;
      const s = cfg.stats;
      document.getElementById('gStats').innerHTML =
        '<div class="stat"><span>سرعة</span><div class="sbar"><i style="width:' + (s.speed / 5 * 100) + '%"></i></div></div>' +
        '<div class="stat"><span>ثبات</span><div class="sbar"><i style="width:' + (s.stable / 5 * 100) + '%"></i></div></div>' +
        '<div class="stat"><span>اهتزاز</span><div class="sbar"><i style="width:' + (s.rattle / 5 * 100) + '%"></i></div></div>';
      const dots = document.getElementById('gDots');
      dots.innerHTML = '';
      for (let i = 0; i < ids.length; i++) {
        const d = document.createElement('i');
        if (i === this.index) d.className = 'on';
        dots.appendChild(d);
      }
      return cfg;
    }

    get selected() { return Object.keys(TK.VARIANTS)[this.index]; }
  };
})(window.TK);
