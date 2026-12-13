/* ===== توك توك زعبولا — input ===== */
(function (TK) {
  'use strict';

  TK.Input = class {
    constructor(hud) {
      this.steer = 0;
      this.gas = 0;
      this.brake = 0;
      this.keys = {};
      this.touch = { left: false, right: false, gas: false, brake: false };
      this.enabled = false;

      const self = this;
      function bindHold(el, on, off) {
        if (!el) return;
        const start = function (e) { e.preventDefault(); on(); el.classList.add('on'); };
        const end = function (e) { if (e) e.preventDefault(); off(); el.classList.remove('on'); };
        el.addEventListener('pointerdown', start);
        el.addEventListener('pointerup', end);
        el.addEventListener('pointercancel', end);
        el.addEventListener('pointerleave', end);
        el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      }
      bindHold(document.getElementById('btnLeft'), function () { self.touch.left = true; }, function () { self.touch.left = false; });
      bindHold(document.getElementById('btnRight'), function () { self.touch.right = true; }, function () { self.touch.right = false; });
      bindHold(document.getElementById('btnGas'), function () { self.touch.gas = true; }, function () { self.touch.gas = false; });
      bindHold(document.getElementById('btnBrake'), function () { self.touch.brake = true; }, function () { self.touch.brake = false; });

      window.addEventListener('keydown', function (e) {
        self.keys[e.key.toLowerCase()] = true;
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(e.key.toLowerCase()) >= 0) e.preventDefault();
      });
      window.addEventListener('keyup', function (e) { self.keys[e.key.toLowerCase()] = false; });
      window.addEventListener('blur', function () { self.keys = {}; self.touch = { left: false, right: false, gas: false, brake: false }; });
    }

    update() {
      const k = this.keys;
      let steer = 0, gas = 0, brake = 0;
      if (k['arrowleft'] || k['a']) steer -= 1;
      if (k['arrowright'] || k['d']) steer += 1;
      if (k['arrowup'] || k['w']) gas = 1;
      if (k['arrowdown'] || k['s'] || k[' ']) brake = 1;
      if (this.touch.left) steer -= 1;
      if (this.touch.right) steer += 1;
      if (this.touch.gas) gas = 1;
      if (this.touch.brake) brake = 1;
      this.steer = TK.clamp(steer, -1, 1);
      this.gas = gas;
      this.brake = brake;
      return this;
    }
  };
})(window.TK);
