import * as THREE from "three";

/**
 * Generates an authentic Copperplate Mezzotint Rocker & Burnisher grain texture
 * with 3 distinct tonal values:
 * 1. Deep Velvet Ink (#070709)
 * 2. Cross-hatched Rocker Midtone (#5E5B54)
 * 3. Burnished Ivory/Silver White Stipple & Scratches (#F4F1EA)
 */
export function createMezzotintPaperTexture(width = 512, height = 512): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, width, height);

  // Layer A: Fine rocker cross-hatch lines (diagonal engraving burrs)
  ctx.strokeStyle = "rgba(244, 241, 234, 0.08)";
  ctx.lineWidth = 0.6;
  for (let i = -height; i < width + height; i += 5) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + height * 0.7, height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + height * 0.7, 0);
    ctx.lineTo(i, height);
    ctx.stroke();
  }

  // Layer B: Crisp white stipple dots & horizontal scraper scratches
  for (let i = 0; i < 6500; i++) {
    const x = (Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1) * width;
    const y = (Math.abs(Math.sin(i * 78.233) * 29471.1234) % 1) * height;
    const isWhiteBurr = i % 3 === 0;
    ctx.fillStyle = isWhiteBurr
      ? `rgba(244, 241, 234, ${0.06 + (i % 4) * 0.035})`
      : `rgba(5, 5, 7, ${0.18 + (i % 3) * 0.06})`;

    if (i % 17 === 0) {
      // Short drypoint white scratch line
      ctx.fillRect(x, y, 4.5 + (i % 6), 0.8);
    } else {
      ctx.fillRect(x, y, 1.1, 1.1);
    }
  }

  return canvas;
}

/**
 * Generates a Three.js CanvasTexture with Mezzotint cross-hatching & white stipple noise
 * for 3D crystal snowglobe shell & engraved volumetric clouds.
 */
export function createMezzotintThreeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#08080A";
    ctx.fillRect(0, 0, 512, 512);

    // 3-tier tonal stipple & white line hatching
    for (let y = 0; y < 512; y += 3) {
      ctx.strokeStyle = y % 9 === 0 ? "rgba(244,241,234,0.22)" : "rgba(168,162,152,0.09)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let x = 0; x < 512; x += 16) {
        const jitter = Math.sin(x * 0.05 + y * 0.1) * 1.4;
        if (x === 0) ctx.moveTo(x, y + jitter);
        else ctx.lineTo(x, y + jitter);
      }
      ctx.stroke();
    }

    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = i % 2 === 0 ? "rgba(244, 241, 234, 0.28)" : "rgba(130, 126, 118, 0.16)";
      ctx.fillRect(x, y, 1.2, 1.2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}
