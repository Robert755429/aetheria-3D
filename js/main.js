(() => {
  const canvas = document.getElementById('gameCanvas');
  const scoreText = document.getElementById('scoreText');
  const fpsText = document.getElementById('fpsText');
  const startScreen = document.getElementById('startScreen');
  const winScreen = document.getElementById('winScreen');
  const winTimeText = document.getElementById('winTimeText');
  const vfxPanel = document.getElementById('vfxPanel');
  const toggleList = document.getElementById('toggleList');
  const profilerList = document.getElementById('profilerList');
  const vignetteOverlay = document.getElementById('vignetteOverlay');
  const grainOverlay = document.getElementById('grainOverlay');
  const motionBlurOverlay = document.getElementById('motionBlurOverlay');
  const godRayOverlay = document.getElementById('godRayOverlay');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8bb4d9);
  scene.fog = new THREE.FogExp2(0x9fc0de, 0.014);
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 180);

  const envMapTexture = Aetheria.createProceduralHDRI(renderer);
  scene.environment = envMapTexture;

  const hemiLight = new THREE.HemisphereLight(0xbbe0ff, 0x5c5346, 0.55);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe7c2, 2.3);
  sunLight.position.copy(Aetheria.sunDir).multiplyScalar(36);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2; sunLight.shadow.camera.far = 90;
  Object.assign(sunLight.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22 });
  sunLight.shadow.bias = -0.0004; sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight); scene.add(sunLight.target);

  const world = Aetheria.buildWorld(scene);
  const fx = Aetheria.createParticles(scene);

  // Player
  const player = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.8, 8, 16), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.48, metalness: 0.15 }));
  body.position.y = 0.85; body.castShadow = body.receiveShadow = true; player.add(body);
  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.65), new THREE.MeshStandardMaterial({ color: 0xf4a261, emissive: 0x7c3e12, emissiveIntensity: 0.2, roughness: 0.82 }));
  scarf.position.set(0, 1.25, -0.2); scarf.castShadow = true; player.add(scarf);
  player.position.set(0, 0, 11); scene.add(player);
  const playerAO = world.addContactAO(0, 11, 0.75, 0.45);

  let velY = 0, onGround = true, dashTimer = 0, gameActive = false, startTime = 0, collected = 0, stepTimer = 0;
  let lastToggledKey = 'colorGrade';
  const timings = {};

  const tryJump = () => { if (gameActive && onGround) { velY = 8.4; onGround = false; fx.spawnBurst(player.position.x, 0.2, player.position.z, 10, 2.2); } };
  const tryDash = () => { if (gameActive && dashTimer <= 0) { dashTimer = 0.28; fx.spawnBurst(player.position.x, 0.6, player.position.z, 14, 3.6); } };
  const input = Aetheria.setupControls(canvas, tryJump, tryDash);

  function applyVfx() {
    const s = Aetheria.vfxState;
    sunLight.castShadow = renderer.shadowMap.enabled = s.shadows;
    world.mats.floor.map = s.noise3Scale ? world.stoneTex.colorTex : null;
    world.mats.marble.map = s.noise3Scale ? world.marbleTex.colorTex : null;
    world.mats.floor.color.setHex(s.noise3Scale ? 0xffffff : 0xbab2a5);
    world.mats.marble.color.setHex(s.noise3Scale ? 0xffffff : 0xdcd8ce);
    world.mats.floor.roughnessMap = s.roughness ? world.stoneTex.roughTex : null;
    world.mats.marble.roughnessMap = s.roughness ? world.marbleTex.roughTex : null;
    world.mats.floor.roughness = s.roughness ? 0.85 : 0.5;
    world.mats.marble.roughness = s.roughness ? 0.62 : 0.5;
    world.mats.floor.needsUpdate = world.mats.marble.needsUpdate = true;
    world.mats.foliage.emissiveIntensity = s.sss ? 0.36 : 0;
    world.mats.crystal.emissiveIntensity = s.sss ? 0.85 : 0.15;
    scene.environment = s.hdri ? envMapTexture : null;
    hemiLight.intensity = s.hdri ? 0.55 : 0.35;
    world.mats.water.metalness = s.reflections ? 0.88 : 0.15;
    world.mats.water.roughness = s.reflections ? 0.06 : 0.45;
    world.aoDiscs.forEach((d) => (d.visible = s.ao));
    fx.points.visible = s.particles;
    renderer.toneMapping = s.colorGrade ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    vignetteOverlay.style.opacity = s.colorGrade ? '1' : '0';
    grainOverlay.style.opacity = s.colorGrade ? '0.06' : '0';
    if (!s.volumetric) godRayOverlay.style.opacity = '0';
    if (!s.motionBlur) motionBlurOverlay.style.opacity = '0';
  }

  function buildVfxUI() {
    toggleList.innerHTML = '';
    Object.keys(Aetheria.vfxState).forEach((key) => {
      const label = document.createElement('label');
      label.className = 'toggle-item';
      label.innerHTML = `<span>${Aetheria.vfxLabels[key]}</span><input type="checkbox" ${Aetheria.vfxState[key] ? 'checked' : ''} />`;
      label.querySelector('input').addEventListener('change', (e) => { Aetheria.vfxState[key] = e.target.checked; lastToggledKey = key; applyVfx(); });
      toggleList.appendChild(label);
    });
  }

  document.getElementById('soloLastBtn').addEventListener('click', () => {
    Object.keys(Aetheria.vfxState).forEach((k) => (Aetheria.vfxState[k] = k === lastToggledKey));
    buildVfxUI(); applyVfx();
  });
  document.getElementById('vfxToggleBtn').addEventListener('click', () => vfxPanel.classList.toggle('hidden'));
  document.getElementById('closeVfxBtn').addEventListener('click', () => vfxPanel.classList.add('hidden'));

  function resetGame() {
    player.position.set(0, 0, 11); velY = 0; onGround = true; dashTimer = 0; collected = 0;
    startTime = performance.now(); scoreText.textContent = `0 / ${world.crystals.length}`;
    world.crystals.forEach((c) => { c.collected = false; c.mesh.visible = true; });
    winScreen.classList.add('hidden'); startScreen.classList.add('hidden'); gameActive = true;
  }
  document.getElementById('playBtn').addEventListener('click', resetGame);
  document.getElementById('restartBtn').addEventListener('click', resetGame);

  buildVfxUI(); applyVfx();

  let lastFrame = performance.now(), fpsTimer = 0, frames = 0;
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const t = now * 0.001;

    let ix = input.joyVec.x, iz = input.joyVec.y;
    if (input.keys['KeyW'] || input.keys['ArrowUp']) iz -= 1;
    if (input.keys['KeyS'] || input.keys['ArrowDown']) iz += 1;
    if (input.keys['KeyA'] || input.keys['ArrowLeft']) ix -= 1;
    if (input.keys['KeyD'] || input.keys['ArrowRight']) ix += 1;
    const len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }

    let speed = dashTimer > 0 ? ((dashTimer -= dt), 15.5) : 7.4;
    const fwd = new THREE.Vector3(-Math.sin(input.camYaw), 0, -Math.cos(input.camYaw));
    const rgt = new THREE.Vector3(Math.cos(input.camYaw), 0, -Math.sin(input.camYaw));
    const move = new THREE.Vector3().addScaledVector(rgt, ix).addScaledVector(fwd, -iz);

    if (gameActive && move.lengthSq() > 0.001) {
      move.normalize(); player.position.addScaledVector(move, speed * dt);
      const ang = Math.atan2(move.x, move.z);
      player.rotation.y += Math.atan2(Math.sin(ang - player.rotation.y), Math.cos(ang - player.rotation.y)) * Math.min(1, dt * 10);
      if (onGround && (stepTimer += dt) > 0.24) { stepTimer = 0; fx.spawnBurst(player.position.x, 0.1, player.position.z, 3, 1.1); }
    }

    const lim = Aetheria.worldSize / 2 - 1.4;
    player.position.x = Math.max(-lim, Math.min(lim, player.position.x));
    player.position.z = Math.max(-lim, Math.min(lim, player.position.z));
    for (const p of world.pillars) {
      const dx = player.position.x - p.x, dz = player.position.z - p.z, d = Math.hypot(dx, dz), m = p.r + 0.45;
      if (d < m && d > 0.001) { player.position.x = p.x + (dx / d) * m; player.position.z = p.z + (dz / d) * m; }
    }

    velY -= 21 * dt; player.position.y += velY * dt;
    if (player.position.y <= 0) { if (!onGround && velY < -4) fx.spawnBurst(player.position.x, 0.1, player.position.z, 8, 2); player.position.y = 0; velY = 0; onGround = true; }
    playerAO.position.set(player.position.x, 0.03, player.position.z);

    camera.position.lerp(player.position.clone().add(new THREE.Vector3(
      Math.sin(input.camYaw) * Math.cos(input.camPitch) * 9.5,
      Math.sin(input.camPitch) * 9.5 + 1.6,
      Math.cos(input.camYaw) * Math.cos(input.camPitch) * 9.5
    )), Math.min(1, dt * 8));
    camera.lookAt(player.position.x, player.position.y + 1.3, player.position.z);

    let t0 = performance.now();
    if (Aetheria.vfxState.shadows) {
      const sx = Math.round(player.position.x / 0.5) * 0.5, sz = Math.round(player.position.z / 0.5) * 0.5;
      sunLight.target.position.set(sx, 0, sz);
      sunLight.position.set(sx + Aetheria.sunDir.x * 34, Aetheria.sunDir.y * 34, sz + Aetheria.sunDir.z * 34);
    }
    timings['Ombre'] = performance.now() - t0;

    t0 = performance.now();
    if (Aetheria.vfxState.reflections) {
      const arr = world.pool.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) arr[i + 2] = Math.sin(world.poolBaseY[i] * 1.1 + t * 2.2) * 0.045 + Math.cos(world.poolBaseY[i + 1] * 1.3 + t * 1.8) * 0.045;
      world.pool.geometry.attributes.position.needsUpdate = true;
      world.pool.geometry.computeVertexNormals();
    }
    timings['Acqua'] = performance.now() - t0;

    world.crystals.forEach((c) => {
      if (c.collected) return;
      c.mesh.rotation.y += dt * 1.8; c.mesh.position.y = c.baseY + Math.sin(t * 2.4 + c.phase) * 0.25;
      if (gameActive && c.mesh.position.distanceTo(player.position.clone().add(new THREE.Vector3(0, 0.9, 0))) < 1.35) {
        c.collected = true; c.mesh.visible = false; collected++;
        scoreText.textContent = `${collected} / ${world.crystals.length}`;
        fx.spawnBurst(c.mesh.position.x, c.mesh.position.y, c.mesh.position.z, 22, 4.5);
        if (collected >= world.crystals.length) {
          gameActive = false; winTimeText.textContent = `Tempo finale: ${((performance.now() - startTime) / 1000).toFixed(1)}s`; winScreen.classList.remove('hidden');
        }
      }
    });

    t0 = performance.now(); fx.update(dt); timings['Particelle'] = performance.now() - t0;

    if (Aetheria.vfxState.volumetric) {
      const look = new THREE.Vector3(); camera.getWorldDirection(look);
      godRayOverlay.style.opacity = (0.08 + Math.max(0, look.dot(Aetheria.sunDir)) * 0.45 + Math.sin(t * 0.5) * 0.03).toFixed(3);
    }
    if (Aetheria.vfxState.motionBlur) motionBlurOverlay.style.opacity = (gameActive && len > 0.1 ? (dashTimer > 0 ? 0.85 : 0.24) : 0).toFixed(2);

    t0 = performance.now(); renderer.render(scene, camera); timings['Render'] = performance.now() - t0;

    frames++; fpsTimer += dt;
    if (fpsTimer >= 0.5) {
      fpsText.textContent = `${Math.round(frames / fpsTimer)} FPS`;
      frames = 0; fpsTimer = 0;
      if (!vfxPanel.classList.contains('hidden')) {
        profilerList.innerHTML = Object.entries(timings).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<li><span>${k}</span><span>${v.toFixed(2)} ms</span></li>`).join('');
      }
    }
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  requestAnimationFrame(animate);
})();
