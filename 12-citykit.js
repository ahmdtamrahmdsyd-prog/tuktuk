/* ===== كيت مباني Kenney City Kit (CC0) ===== */
(function (TK) {
  'use strict';

  const FILES = [
    'kit/building-a.glb', 'kit/building-c.glb', 'kit/building-e.glb', 'kit/building-f.glb',
    'kit/building-h.glb', 'kit/building-j.glb', 'kit/building-k.glb', 'kit/building-m.glb',
    'kit/low-detail-building-a.glb', 'kit/low-detail-building-c.glb',
    'kit/low-detail-building-e.glb', 'kit/low-detail-building-g.glb',
    'kit/low-detail-building-wide-a.glb'
  ];
  const DETAILS = ['kit/detail-awning.glb', 'kit/detail-awning-wide.glb', 'kit/detail-overhang.glb'];

  // ألوان محارة مصرية
  const TINTS = ['#e2cfa6', '#d9c39a', '#cfd8de', '#e6d193', '#e8dcc2', '#cbb894', '#dcc79f'];

  function loadOne(scene, url) {
    return BABYLON.SceneLoader.ImportMeshAsync('', '', url, scene).then(function (res) {
      const root = res.meshes[0];
      const meshes = res.meshes.filter(function (m) { return m.getTotalVertices() > 0; });
      // دمج تحت ميش واحد + حساب الأبعاد
      const merged = meshes.length > 1 ? BABYLON.Mesh.MergeMeshes(meshes, true, true, undefined, false, false) : meshes[0];
      if (!merged) return null;
      merged.parent = null;
      merged.setParent(null);
      merged.computeWorldMatrix(true);
      const bb = merged.getBoundingInfo().boundingBox;
      const size = bb.maximumWorld.subtract(bb.minimumWorld);
      const mesh = merged.clone('tpl_' + url);
      merged.dispose();
      mesh.rotation.set(0, 0, 0);
      mesh.position.set(0, 0, 0);
      mesh.setEnabled(false);
      mesh.isPickable = false;
      // لون المحارة
      if (mesh.material) {
        const mat = mesh.material.clone('cm_' + url);
        mat.diffuseColor = BABYLON.Color3.FromHexString(TINTS[Math.floor(Math.random() * TINTS.length)]);
        mat.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
        mat.ambientColor = new BABYLON.Color3(0.55, 0.55, 0.52);
        mesh.material = mat;
      }
      return { url: url, mesh: mesh, w: size.x, h: size.y, d: size.z, minY: bb.minimumWorld.y };
    }).catch(function (e) { console.warn('kit load fail', url, e && e.message); return null; });
  }

  function loadEgypt(scene) {
    return BABYLON.SceneLoader.ImportMeshAsync('', '', 'egypt.glb', scene).then(function (res) {
      const meshes = res.meshes.filter(function (m) { return m.getTotalVertices() > 0; });
      const merged = meshes.length > 1 ? BABYLON.Mesh.MergeMeshes(meshes, true, true, undefined, false, false) : meshes[0];
      merged.setParent(null);
      merged.computeWorldMatrix(true);
      const bb = merged.getBoundingInfo().boundingBox;
      const size = bb.maximumWorld.subtract(bb.minimumWorld);
      const tpl = merged.clone('egyptTpl');
      merged.dispose();
      tpl.setEnabled(false);
      tpl.position.set(0, 0, 0); tpl.rotation.set(0, 0, 0);
      tpl.isPickable = false;
      console.log('EGYPT bbox', size.x.toFixed(2), size.y.toFixed(2), size.z.toFixed(2), 'minY', bb.minimumWorld.y.toFixed(2), 'tris', tpl.getTotalVertices());
      return { mesh: tpl, w: size.x, h: size.y, d: size.z, minY: bb.minimumWorld.y };
    }).catch(function (e) { console.warn('egypt fail', e && e.message); return null; });
  }

  TK.loadCityKit = async function (scene) {
    const all = await Promise.all(FILES.map(function (f) { return loadOne(scene, f); }));
    const details = await Promise.all(DETAILS.map(function (f) { return loadOne(scene, f); }));
    const egypt = await loadEgypt(scene);
    return {
      buildings: all.filter(Boolean),
      details: details.filter(Boolean),
      egypt: egypt
    };
  };
})(window.TK);
