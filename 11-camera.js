/* ===== توك توك زعبولا — الكاميرا ===== */
(function (TK) {
  'use strict';

  TK.ChaseCam = class {
    constructor(scene) {
      const cam = new BABYLON.FreeCamera('chase', new BABYLON.Vector3(0, 5, -10), scene);
      cam.minZ = 0.15;
      cam.maxZ = 260;
      cam.fov = 0.95;
      cam.inertia = 0;
      this.cam = cam;
      this.heading = 0;
      this.pos = new BABYLON.Vector3(0, 5, -10);
      this.look = new BABYLON.Vector3(0, 1, 0);
    }

    snap(target) {
      const m = target.chassis.getWorldMatrix();
      const fwd = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(0, 0, 1), m);
      this.heading = Math.atan2(fwd.x, fwd.z);
      const p = target.position;
      this.pos.copyFrom(p).addInPlace(new BABYLON.Vector3(-Math.sin(this.heading) * 8.6, 4.9, -Math.cos(this.heading) * 8.6));
      this.look.copyFrom(p).addInPlace(new BABYLON.Vector3(0, 1.1, 0));
      this.cam.position.copyFrom(this.pos);
      this.cam.setTarget(this.look);
    }

    update(dt, target, speed) {
      const m = target.chassis.getWorldMatrix();
      const fwd = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(0, 0, 1), m);
      const want = Math.atan2(fwd.x, fwd.z);
      let d = want - this.heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      const follow = 3.2 + Math.min(2.2, speed * 0.35);
      this.heading += d * (1 - Math.exp(-follow * dt));

      const back = 8.6 + Math.min(2.6, speed * 0.32);
      const height = 4.9 + Math.min(1.0, speed * 0.12);
      const p = target.position;
      const desired = new BABYLON.Vector3(
        p.x - Math.sin(this.heading) * back,
        p.y + height,
        p.z - Math.cos(this.heading) * back
      );
      const k = 1 - Math.exp(-9 * dt);
      this.pos.copyFrom(BABYLON.Vector3.Lerp(this.pos, desired, k));
      this.cam.position.copyFrom(this.pos);

      const ahead = new BABYLON.Vector3(
        p.x + Math.sin(this.heading) * (2.4 + speed * 0.25),
        p.y + 1.35,
        p.z + Math.cos(this.heading) * (2.4 + speed * 0.25)
      );
      this.look.copyFrom(BABYLON.Vector3.Lerp(this.look, ahead, 1 - Math.exp(-11 * dt)));
      this.cam.setTarget(this.look);
    }
  };

  TK.MenuCam = class {
    constructor(scene, center) {
      const cam = new BABYLON.FreeCamera('menuCam', new BABYLON.Vector3(center.x, 2.4, center.z - 6), scene);
      cam.minZ = 0.1;
      cam.maxZ = 260;
      cam.fov = 0.85;
      this.cam = cam;
      this.center = center.clone();
      this.t = 0;
      cam.setTarget(center);
    }
    update(dt) {
      this.t += dt * 0.22;
      const r = 5.4 + Math.sin(this.t * 0.7) * 0.5;
      this.cam.position.set(
        this.center.x + Math.sin(this.t) * r,
        this.center.y + 1.55 + Math.sin(this.t * 1.3) * 0.18,
        this.center.z + Math.cos(this.t) * r
      );
      this.cam.setTarget(this.center);
    }
  };
})(window.TK);
