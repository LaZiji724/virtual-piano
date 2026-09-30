import * as THREE from 'three';

function random(seed = 83217) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

function texture(canvas, color = true) {
  const map = new THREE.CanvasTexture(canvas);
  if (color) map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

export function woodTexture(stage = false) {
  const canvas = document.createElement('canvas');
  canvas.width = stage ? 2048 : 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const rng = random(stage ? 4002 : 92183);
  const image = ctx.createImageData(canvas.width, canvas.height);
  const grain = Array.from({length: canvas.width}, () => rng());
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const plank = Math.floor(x / 128);
      const warp = Math.sin(y * .009 + plank * 2.1) * 4 + Math.sin(y * .027) * 1.4;
      const u = x + warp;
      const streak = Math.sin(u * .52 + Math.sin(y * .007 + u * .01) * 3);
      const fine = Math.sin(u * 2.9 + y * .017);
      const broad = Math.sin(u * .026 + Math.sin(y * .006) * .5);
      const n = (rng() - .5) * 5 + (grain[Math.floor(u + canvas.width) % canvas.width] - .5) * 9;
      let v = streak * 4 + fine * 1.4 + broad * 9 + n;
      if (stage) v += Math.sin(plank * 37.8) * 16;
      const joint = stage && (x % 128 < 2 || (y + (plank % 3) * 341) % 1024 < 2);
      const base = stage ? [126, 88, 53] : [194, 151, 91];
      const i = (y * canvas.width + x) * 4;
      for (let c = 0; c < 3; c++) image.data[i + c] = joint ? base[c] * .35 : base[c] + v * [1, .83, .6][c];
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return texture(canvas);
}

function microTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(256, 256);
  const rng = random(2181);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = 205 + rng() * 35;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v;
    pixels.data[i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  const map = texture(canvas, false);
  map.repeat.set(6, 6);
  return map;
}

export function makeMaterials() {
  const micro = microTexture();
  const wood = woodTexture();
  return {
    lacquer: new THREE.MeshPhysicalMaterial({ color: 0x101113, metalness: 0, roughness: .21, clearcoat: 1, clearcoatRoughness: .085, roughnessMap: micro, envMapIntensity: 1.05 }),
    underside: new THREE.MeshPhysicalMaterial({ color: 0x161310, metalness: 0, roughness: .3, clearcoat: .8, clearcoatRoughness: .16 }),
    ebony: new THREE.MeshPhysicalMaterial({ color: 0x111111, roughness: .32, clearcoat: .35, clearcoatRoughness: .26 }),
    ivory: new THREE.MeshPhysicalMaterial({ color: 0xece9df, roughness: .27, clearcoat: .32, clearcoatRoughness: .2 }),
    soundboard: new THREE.MeshPhysicalMaterial({ map: wood, color: 0xf2d4a5, roughness: .45, clearcoat: .2 }),
    maple: new THREE.MeshStandardMaterial({ map: wood, color: 0x97703e, roughness: .48 }),
    plate: new THREE.MeshPhysicalMaterial({ color: 0xb89147, metalness: .57, roughness: .33, roughnessMap: micro, clearcoat: .24 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a356, metalness: .9, roughness: .2 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xa9b5bf, metalness: .96, roughness: .23 }),
    pin: new THREE.MeshStandardMaterial({ color: 0x758695, metalness: .92, roughness: .28 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xb87945, metalness: .92, roughness: .31, roughnessMap: micro }),
    felt: new THREE.MeshStandardMaterial({ color: 0x70222a, roughness: 1, roughnessMap: micro }),
    damper: new THREE.MeshStandardMaterial({ color: 0x18130e, roughness: .5 }),
    wool: new THREE.MeshStandardMaterial({ color: 0xd7cbb7, roughness: 1 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: .85 }),
  };
}
