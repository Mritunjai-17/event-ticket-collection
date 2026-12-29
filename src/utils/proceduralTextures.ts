import * as THREE from "three";
import { createSeededRandom } from "./seededRandom";

interface TextureBundle {
  concreteMap: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  floorMap: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  stageDeckMap: THREE.CanvasTexture;
  facadeWindowMap: THREE.CanvasTexture;
  facadeWindowEmissive: THREE.CanvasTexture;
}

let cachedTextures: TextureBundle | null = null;
const signTextureCache = new Map<string, THREE.CanvasTexture>();

function makeNoiseCanvas(
  size: number,
  seed: number,
  baseRGB: [number, number, number],
  variance: number,
  streakX = 0,
  streakY = 0
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  const rng = createSeededRandom(seed);

  for (let y = 0; y < size; y += 1) {
    const rowNoise = streakX ? (rng() - 0.5) * streakX : 0;
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const n = (rng() - 0.5) * variance + rowNoise;
      const colNoise = streakY ? Math.sin((x / size) * Math.PI * 16) * streakY : 0;
      img.data[idx] = Math.max(0, Math.min(255, baseRGB[0] + n + colNoise));
      img.data[idx + 1] = Math.max(0, Math.min(255, baseRGB[1] + n + colNoise));
      img.data[idx + 2] = Math.max(0, Math.min(255, baseRGB[2] + n + colNoise));
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

function toRepeatTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isSRGB = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function getArenaTextures(): TextureBundle | null {
  if (typeof document === "undefined") return null;
  if (cachedTextures) return cachedTextures;

  const concreteBase = makeNoiseCanvas(256, 101, [42, 45, 51], 18, 6, 0);
  const concreteBumpCanvas = makeNoiseCanvas(256, 102, [128, 128, 128], 46, 10, 0);

  const floorCanvas = makeNoiseCanvas(256, 201, [22, 24, 29], 12, 0, 0);
  const fCtx = floorCanvas.getContext("2d");
  if (fCtx) {
    fCtx.strokeStyle = "rgba(255,255,255,0.035)";
    fCtx.lineWidth = 1;
    for (let i = 0; i <= 256; i += 32) {
      fCtx.beginPath();
      fCtx.moveTo(i, 0);
      fCtx.lineTo(i, 256);
      fCtx.stroke();
      fCtx.beginPath();
      fCtx.moveTo(0, i);
      fCtx.lineTo(256, i);
      fCtx.stroke();
    }
  }

  const floorRoughCanvas = makeNoiseCanvas(256, 202, [205, 205, 205], 32);

  // Fine woven upholstery texture for realistic stadium seats
  const fabricCanvas = document.createElement("canvas");
  fabricCanvas.width = 128;
  fabricCanvas.height = 128;
  const fabCtx = fabricCanvas.getContext("2d");
  if (fabCtx) {
    fabCtx.fillStyle = "#808080";
    fabCtx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        fabCtx.fillStyle = (x + y) % 8 === 0 ? "#9c9c9c" : "#666666";
        fabCtx.fillRect(x, y, 2, 2);
      }
    }
  }

  const stageDeckCanvas = makeNoiseCanvas(256, 301, [28, 30, 36], 10, 0, 0);
  const sCtx = stageDeckCanvas.getContext("2d");
  if (sCtx) {
    sCtx.strokeStyle = "rgba(255,255,255,0.06)";
    sCtx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      sCtx.beginPath();
      sCtx.moveTo(i, 0);
      sCtx.lineTo(i, 256);
      sCtx.stroke();
      sCtx.beginPath();
      sCtx.moveTo(0, i);
      sCtx.lineTo(256, i);
      sCtx.stroke();
    }
  }

  // Illuminated multi-story concourse curtain-wall glazing texture
  const facadeCanvas = document.createElement("canvas");
  facadeCanvas.width = 512;
  facadeCanvas.height = 256;
  const fgCtx = facadeCanvas.getContext("2d");

  const facadeEmissiveCanvas = document.createElement("canvas");
  facadeEmissiveCanvas.width = 512;
  facadeEmissiveCanvas.height = 256;
  const feCtx = facadeEmissiveCanvas.getContext("2d");

  if (fgCtx && feCtx) {
    fgCtx.fillStyle = "#1c2029";
    fgCtx.fillRect(0, 0, 512, 256);
    feCtx.fillStyle = "#000000";
    feCtx.fillRect(0, 0, 512, 256);

    const rngF = createSeededRandom(409);
    const cols = 16;
    const rows = 4;
    const cw = 512 / cols;
    const rh = 256 / rows;

    for (let r = 0; r < rows; r += 1) {
      // Dark concrete floor slab spandrels between concourse galleries
      fgCtx.fillStyle = "#2b303c";
      fgCtx.fillRect(0, r * rh, 512, 12);

      for (let c = 0; c < cols; c += 1) {
        const lit = rngF() > 0.22;
        const warmShift = rngF();
        fgCtx.fillStyle = lit ? "#473b2c" : "#141821";
        fgCtx.fillRect(c * cw + 4, r * rh + 14, cw - 8, rh - 18);

        if (lit) {
          feCtx.fillStyle =
            warmShift > 0.72
              ? "rgba(255, 224, 178, 0.85)"
              : warmShift > 0.25
                ? "rgba(240, 194, 132, 0.72)"
                : "rgba(148, 176, 232, 0.45)";
          feCtx.fillRect(c * cw + 5, r * rh + 15, cw - 10, rh - 20);
        }
      }
    }
  }

  cachedTextures = {
    concreteMap: toRepeatTexture(concreteBase, 6, 6, true),
    concreteBump: toRepeatTexture(concreteBumpCanvas, 6, 6, false),
    floorMap: toRepeatTexture(floorCanvas, 12, 12, true),
    floorRoughness: toRepeatTexture(floorRoughCanvas, 12, 12, false),
    fabricBump: toRepeatTexture(fabricCanvas, 4, 4, false),
    stageDeckMap: toRepeatTexture(stageDeckCanvas, 8, 4, true),
    facadeWindowMap: toRepeatTexture(facadeCanvas, 10, 1, true),
    facadeWindowEmissive: toRepeatTexture(facadeEmissiveCanvas, 10, 1, true),
  };

  return cachedTextures;
}

export function getSectionSignTexture(
  code: string,
  subLabel: string
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const key = `${code}-${subLabel}`;
  const existing = signTextureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 104;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(16, 18, 24, 0.92)";
    ctx.fillRect(0, 0, 256, 104);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.26)";
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 96);

    ctx.fillStyle = "#F5F4EF";
    ctx.font = "700 44px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(code, 128, 42);

    ctx.fillStyle = "#E85336";
    ctx.font = "700 18px Inter, system-ui, sans-serif";
    ctx.fillText(subLabel.toUpperCase(), 128, 78);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  signTextureCache.set(key, tex);
  return tex;
}
