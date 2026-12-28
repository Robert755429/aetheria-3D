Aetheria.buildWorld = function (scene) {
  const stoneTex = Aetheria.makeNoiseTextures([186, 178, 165], 2.2, 6);
  const marbleTex = Aetheria.makeNoiseTextures([222, 218, 208], 1.6, 2);
  const mossTex = Aetheria.makeNoiseTextures([82, 128, 72], 2.0, 2);

  const mats = {
    floor: new THREE.MeshStandardMaterial({ map: stoneTex.colorTex, roughnessMap: stoneTex.roughTex, color: 0xffffff, roughness: 0.85, metalness: 0.05 }),
    marble: new THREE.MeshStandardMaterial({ map: marbleTex.colorTex, roughnessMap: marbleTex.roughTex, color: 0xffffff, roughness: 0.62, metalness: 0.08 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0xb8864b, roughness: 0.28, metalness: 0.85 }),
    bark: new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.92, metalness: 0.02 }),
    foliage: new THREE.MeshStandardMaterial({ map: mossTex.colorTex, color: 0x6ea85e, emissive: 0x2e4a1c, emissiveIntensity: 0.25, roughness: 0.72 }),
    water: new THREE.MeshStandardMaterial({ color: 0x1e607d, roughness: 0.06, metalness: 0.85, transparent: true, opacity: 0.86 }),
    crystal: new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1c, emissiveIntensity: 0.75, roughness: 0.18, metalness: 0.25 }),
  };

  const ws = Aetheria.worldSize;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ws, 1.2, ws), mats.floor);
  floor.position.y = -0.6; floor.receiveShadow = true; scene.add(floor);

  const wallGeoH = new THREE.BoxGeometry(ws, 1.6, 1.2);
  const wallGeoV = new THREE.BoxGeometry(1.2, 1.6, ws);
  [[0, 0.8, -ws / 2, wallGeoH], [0, 0.8, ws / 2, wallGeoH], [-ws / 2, 0.8, 0, wallGeoV], [ws / 2, 0.8, 0, wallGeoV]].forEach(([x, y, z, g]) => {
    const w = new THREE.Mesh(g, mats.marble);
    w.position.set(x, y, z); w.castShadow = w.receiveShadow = true; scene.add(w);
  });

  const pool = new THREE.Mesh(new THREE.PlaneGeometry(10, 10, 24, 24), mats.water);
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.03, 0); pool.receiveShadow = true; scene.add(pool);

  [[0, 0.14, -5.2, 10.8, 0.28, 0.6], [0, 0.14, 5.2, 10.8, 0.28, 0.6], [-5.2, 0.14, 0, 0.6, 0.28, 10], [5.2, 0.14, 0, 0.6, 0.28, 10]].forEach(([x, y, z, w, h, d]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.marble);
    b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b);
  });

  const aoDiscs = [];
  function addContactAO(x, z, radius, opacity = 0.34) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, `rgba(10,12,18,${opacity})`); g.addColorStop(1, 'rgba(10,12,18,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z); scene.add(m); aoDiscs.push(m);
    return m;
  }

  const pillars = [];
  [[-9,-9],[9,-9],[-9,9],[9,9],[-14,0],[14,0],[0,-14],[0,14],[-15,-14],[15,-14],[-15,14],[15,14]].forEach(([x, z], i) => {
    const h = 4.6 + (i % 3) * 1.1;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, h, 16), mats.marble);
    p.position.set(x, h / 2, z); p.castShadow = p.receiveShadow = true; scene.add(p);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.35, 1.7), mats.bronze);
    cap.position.set(x, h + 0.15, z); cap.castShadow = cap.receiveShadow = true; scene.add(cap);
    addContactAO(x, z, 1.55, 0.42);
    pillars.push({ x, z, r: 0.9 });
  });

  [[-17,-7],[17,-8],[-17,7],[17,8],[-7,-17],[7,17]].forEach(([x, z]) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.0, 10), mats.bark);
    trunk.position.set(x, 1.5, z); trunk.castShadow = trunk.receiveShadow = true; scene.add(trunk);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 1), mats.foliage);
    crown.position.set(x, 3.9, z); crown.castShadow = crown.receiveShadow = true; scene.add(crown);
    addContactAO(x, z, 2.2, 0.35);
    pillars.push({ x, z, r: 0.65 });
  });

  const crystals = [[0,1.2,-9],[0,1.2,9],[-9,1.2,0],[9,1.2,0],[-12,1.2,-12],[12,1.2,-12],[-12,1.2,12],[12,1.2,12],[0,1.8,0],[-18,1.2,0],[18,1.2,0],[0,1.2,-18]]
    .map(([x, y, z], idx) => {
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mats.crystal);
      mesh.position.set(x, y, z); mesh.castShadow = true; scene.add(mesh);
      return { mesh, baseY: y, collected: false, phase: idx * 0.7 };
    });

  return { stoneTex, marbleTex, mats, pool, poolBaseY: pool.geometry.attributes.position.array.slice(), pillars, crystals, aoDiscs, addContactAO };
};
