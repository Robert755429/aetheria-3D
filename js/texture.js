Aetheria.createProceduralHDRI = function (renderer) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#1e4b8a');
  grad.addColorStop(0.45, '#7cb1df');
  grad.addColorStop(0.55, '#f2d9b8');
  grad.addColorStop(1.0, '#3a424d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const sunGrad = ctx.createRadialGradient(366, 72, 2, 366, 72, 64);
  sunGrad.addColorStop(0, 'rgba(255,252,235,1)');
  sunGrad.addColorStop(0.2, 'rgba(255,220,150,0.85)');
  sunGrad.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromEquirectangular(tex);
  tex.dispose();
  pmrem.dispose();
  return rt.texture;
};

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy), b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1), d = hash2D(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

Aetheria.makeNoiseTextures = function (baseRGB, scale = 1, repeat = 4) {
  const size = 256;
  const colC = document.createElement('canvas');
  const rghC = document.createElement('canvas');
  colC.width = colC.height = rghC.width = rghC.height = size;
  const colCtx = colC.getContext('2d');
  const rghCtx = rghC.getContext('2d');
  const colImg = colCtx.createImageData(size, size);
  const rghImg = rghCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * scale;
      const v = (y / size) * scale;
      const n = valueNoise(u * 2.5, v * 2.5) * 0.5
              + valueNoise(u * 9 + 13.7, v * 9 + 7.2) * 0.32
              + valueNoise(u * 28 + 3.1, v * 28 + 19.4) * 0.18;
      const shade = 0.78 + n * 0.42;
      const idx = (y * size + x) * 4;
      colImg.data[idx] = Math.min(255, baseRGB[0] * shade);
      colImg.data[idx + 1] = Math.min(255, baseRGB[1] * shade);
      colImg.data[idx + 2] = Math.min(255, baseRGB[2] * shade);
      colImg.data[idx + 3] = 255;

      const rv = Math.floor(175 + n * 70);
      rghImg.data[idx] = rghImg.data[idx + 1] = rghImg.data[idx + 2] = rv;
      rghImg.data[idx + 3] = 255;
    }
  }
  colCtx.putImageData(colImg, 0, 0);
  rghCtx.putImageData(rghImg, 0, 0);

  const colorTex = new THREE.CanvasTexture(colC);
  colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.repeat.set(repeat, repeat);
  colorTex.colorSpace = THREE.SRGBColorSpace;

  const roughTex = new THREE.CanvasTexture(rghC);
  roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(repeat, repeat);
  return { colorTex, roughTex };
};
