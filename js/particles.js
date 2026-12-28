Aetheria.createParticles = function (scene) {
  const MAX = 180;
  const pos = new Float32Array(MAX * 3);
  const vel = [];

  for (let i = 0; i < MAX; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 34;
    pos[i * 3 + 1] = 0.4 + Math.random() * 6;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 34;
    vel.push(new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.1 + Math.random() * 0.2, (Math.random() - 0.5) * 0.25));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffe8b0, size: 0.16, transparent: true, opacity: 0.72, depthWrite: false });
  const points = new THREE.Points(geo, mat);
  scene.add(points);

  let cursor = 0;
  function spawnBurst(x, y, z, count = 12, speed = 3.2) {
    if (!Aetheria.vfxState.particles) return;
    for (let i = 0; i < count; i++) {
      const idx = cursor++ % MAX;
      pos[idx * 3] = x; pos[idx * 3 + 1] = y; pos[idx * 3 + 2] = z;
      vel[idx].set((Math.random() - 0.5) * speed, Math.random() * speed * 0.8 + 0.8, (Math.random() - 0.5) * speed);
    }
    geo.attributes.position.needsUpdate = true;
  }

  function update(dt) {
    if (!Aetheria.vfxState.particles) return;
    for (let i = 0; i < MAX; i++) {
      pos[i * 3] += vel[i].x * dt;
      pos[i * 3 + 1] += vel[i].y * dt;
      pos[i * 3 + 2] += vel[i].z * dt;
      vel[i].multiplyScalar(0.985);
      if (pos[i * 3 + 1] < 0.08) {
        pos[i * 3] = (Math.random() - 0.5) * 34;
        pos[i * 3 + 1] = 0.8 + Math.random() * 5.0;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 34;
        vel[i].set((Math.random() - 0.5) * 0.25, 0.1 + Math.random() * 0.2, (Math.random() - 0.5) * 0.25);
      }
    }
    geo.attributes.position.needsUpdate = true;
  }

  return { points, spawnBurst, update };
};
