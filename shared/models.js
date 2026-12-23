/* Noël Momo - chargement des modèles 3D exportés depuis Blender (assets/models/*.json).
   NM_MODELS.load(['traineau','renne']) -> Promise<{ traineau: { data: Float32Array, count, glow: {data, count}|null, anchors, bounds } }>
   data : sommets x y z nx ny nz r g b (stride 9 flottants = 36 octets), triangles à facettes. */
(function () {
  'use strict';
  function decode(b64) {
    const s = atob(b64), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return new Float32Array(u.buffer);
  }
  const base = () => (window.NM && NM.root ? NM.root : '../../') + 'assets/models/';
  const cache = {};
  function one(name) {
    if (!cache[name]) cache[name] = fetch(base() + name + '.json').then(r => {
      if (!r.ok) throw new Error('Modèle introuvable : ' + name); return r.json();
    }).then(d => ({
      name, data: decode(d.data), count: d.vertexCount, anchors: d.anchors || {}, bounds: d.bounds,
      glow: d.glow ? { data: decode(d.glow.data), count: d.glow.vertexCount } : null,
    }));
    return cache[name];
  }
  window.NM_MODELS = {
    NAMES: ['traineau', 'renne', 'rodolphe', 'pere-noel', 'pere-fouettard', 'maison-a', 'maison-b', 'maison-c', 'immeuble', 'eglise', 'sapin', 'sapin-geant', 'cadeau', 'lampadaire', 'montagne-a', 'montagne-b', 'montagne-c'],
    load(names) { names = names || this.NAMES; return Promise.all(names.map(one)).then(list => { const o = {}; list.forEach(m => o[m.name] = m); return o; }); },
    decode,
  };
})();
