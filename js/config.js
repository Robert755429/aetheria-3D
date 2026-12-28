window.Aetheria = window.Aetheria || {};

Aetheria.worldSize = 44;
Aetheria.sunDir = new THREE.Vector3(24, 30, 18).normalize();

Aetheria.vfxState = {
  shadows: true,
  noise3Scale: true,
  sss: true,
  volumetric: true,
  motionBlur: true,
  colorGrade: true,
  particles: true,
  reflections: true,
  hdri: true,
  ao: true,
  roughness: true,
};

Aetheria.vfxLabels = {
  shadows: 'Ombre + Anti-Flicker',
  noise3Scale: 'Rumore 3-Scale',
  sss: 'Subsurface Scattering',
  volumetric: 'Luce Volumetrica',
  motionBlur: 'Motion Blur',
  colorGrade: 'Color Grade Filmico',
  particles: 'Particelle Reattive',
  reflections: 'Riflessi Acqua',
  hdri: 'HDRI / Env Lighting',
  ao: 'AO di Contatto',
  roughness: 'Roughness Variata',
};
