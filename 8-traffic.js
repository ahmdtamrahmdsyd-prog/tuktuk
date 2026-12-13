/* ===== إشارات مرور بدورة زمنية (أخضر ٨ / أصفر ٢ / أحمر ٨) ===== */
(function (TK) {
  'use strict';

  const CYCLE = 18;          // ٨ أخضر + ٢ أصفر + ٨ أحمر
  const GREEN = 8, YELLOW = 2;

  function lampMats(scene) {
    if (lampMats.cache) return lampMats.cache;
    function m(name, hex, em) {
      const mm = new BABYLON.StandardMaterial(name, scene);
      mm.diffuseColor = BABYLON.Color3.FromHexString(hex);
      mm.emissiveColor = em ? BABYLON.Color3.FromHexString(hex).scale(0.9) : BABYLON.Color3.FromHexString(hex).scale(0.06);
      mm.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
      return mm;
    }
    lampMats.cache = {
      redOn: m('tlRedOn', '#e03a2a', true), redOff: m('tlRedOff', '#3a1410', false),
      yelOn: m('tlYelOn', '#f0b81c', true), yelOff: m('tlYelOff', '#3a2f0c', false),
      grnOn: m('tlGrnOn', '#22c05a', true), grnOff: m('tlGrnOff', '#0d2a16', false)
    };
    return lampMats.cache;
  }

  /* intersections: [{x, z}] — التقاطع بين شارع طولي (محور X) وشارع عرضي (محور Z) */
  TK.buildTrafficLights = function (scene, intersections, opts) {
    const o = opts || {};
    const mainHalf = (o.mainWidth || 18) / 2;
    const crossHalf = (o.crossWidth || 12) / 2;
    const mats = lampMats(scene);
    const poleMat = o.poleMat || new BABYLON.StandardMaterial('tlPole', scene);
    if (!o.poleMat) { poleMat.diffuseColor = new BABYLON.Color3(0.16, 0.16, 0.15); poleMat.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05); }
    const headMat = o.headMat || new BABYLON.StandardMaterial('tlHead', scene);
    if (!o.headMat) { headMat.diffuseColor = new BABYLON.Color3(0.12, 0.12, 0.12); headMat.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05); }

    const heads = [];   // {axis:'x'|'z', lamps:{r,y,g}}
    intersections.forEach(function (it) {
      // ٤ أركان: كل ركن فيه إشارة للاتجاه اللي بيعدّي جنبه
      for (let sx = -1; sx <= 1; sx += 2) {
        for (let sz = -1; sz <= 1; sz += 2) {
          const px = it.x + sx * (crossHalf + 1.6);
          const pz = it.z + sz * (mainHalf + 1.6);
          const pole = BABYLON.MeshBuilder.CreateCylinder('tlp', { diameter: 0.16, height: 3.7, tessellation: 6 }, scene);
          pole.position.set(px, 1.85, pz);
          pole.material = poleMat; pole.isPickable = false;
          const head = BABYLON.MeshBuilder.CreateBox('tlh', { width: 0.34, height: 0.95, depth: 0.26 }, scene);
          head.position.set(px, 3.95, pz);
          head.material = headMat; head.isPickable = false;
          // الاتجاه اللي بيخدمه الركن: sx=0 على محور X؟ — إشارة محور X بتبص على العربيات اللي ماشية في X
          const axis = (sx === sz) ? 'x' : 'z';
          const lamps = {};
          const order = [['r', 4.28, mats.redOff], ['y', 3.99, mats.yelOff], ['g', 3.70, mats.grnOff]];
          for (const [k, y] of order) {
            const l = BABYLON.MeshBuilder.CreateSphere('tll', { diameter: 0.2, segments: 6 }, scene);
            l.position.set(px, y, pz + 0.15);
            l.material = order.find(o2 => o2[0] === k)[2];
            l.isPickable = false;
            lamps[k] = l;
          }
          heads.push({ axis: axis, lamps: lamps });
        }
      }
    });

    let t = 0;
    function stateFor(axis) {
      const p = t % CYCLE;
      const xGreen = p < GREEN, xYellow = p >= GREEN && p < GREEN + YELLOW;
      if (axis === 'x') return xGreen ? 'green' : (xYellow ? 'yellow' : 'red');
      // المحور العرضي معاكس: أخضر بعد ما الطولي يبقى أحمر، وأصفره في آخر الدورة
      const pz = (p + GREEN + YELLOW) % CYCLE;
      if (pz < GREEN) return 'green';
      if (pz < GREEN + YELLOW) return 'yellow';
      return 'red';
    }
    function apply() {
      const sx = stateFor('x'), sz = stateFor('z');
      for (const h of heads) {
        const st = (h.axis === 'x') ? sx : sz;
        h.lamps.r.material = (st === 'red') ? mats.redOn : mats.redOff;
        h.lamps.y.material = (st === 'yellow') ? mats.yelOn : mats.yelOff;
        h.lamps.g.material = (st === 'green') ? mats.grnOn : mats.grnOff;
      }
    }
    apply();
    return {
      update: function (dt) { t = (t + dt) % CYCLE; apply(); },
      stateFor: stateFor,
      get time() { return t; }
    };
  };
})(window.TK || (window.TK = {}));
