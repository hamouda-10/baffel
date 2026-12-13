export const PLATE_PROXY_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261212_185510_d09bc7e5-d285-4112-83dc-a3fbd05602c3.png&w=3504&q=85';

export interface ProcessedPlateAssets {
  plateUrl: string;
  stoneUrl: string | null;
  cleanup: () => void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function canvasToObjectUrl(canvas: HTMLCanvasElement, quality = 0.9): Promise<string> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas toBlob failed'));
          return;
        }
        resolve(URL.createObjectURL(blob));
      },
      'image/webp',
      quality
    );
  });
}

/**
 * Loads the PUFFLE Atelier shelf plate with crossOrigin="anonymous",
 * synthesizes the exact 48x48 bunny left-eye patch mathematically from the bunny's right eye
 * (x 444-492, y 1046-1094 -> flipped horizontally, radial centre darkening, feathered circular alpha)
 * painted at (331k, 1044k), and constructs the mirrored 8-band stone texture for phone viewports.
 */
export async function processAtelierPlate(): Promise<ProcessedPlateAssets> {
  const createdUrls: string[] = [];
  const cleanup = () => {
    for (const url of createdUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore revoke errors
      }
    }
  };

  try {
    const plateImg = await loadImage(PLATE_PROXY_URL);
    const W = plateImg.naturalWidth || 3504;
    const H = plateImg.naturalHeight || 2336;
    const k = W / 3504;

    // 1. Main canvas with the shelf plate
    const plateCanvas = document.createElement('canvas');
    plateCanvas.width = W;
    plateCanvas.height = H;
    const pctx = plateCanvas.getContext('2d');
    if (!pctx) throw new Error('2D context unavailable');
    pctx.drawImage(plateImg, 0, 0, W, H);

    // 2. Synthesize the 48x48 bunny left-eye patch from its right eye (x: 444..492, y: 1046..1094)
    const patchSize = Math.max(24, Math.round(48 * k));
    const eyeCanvas = document.createElement('canvas');
    eyeCanvas.width = patchSize;
    eyeCanvas.height = patchSize;
    const ectx = eyeCanvas.getContext('2d');

    if (ectx) {
      // Flip horizontally while drawing the right-eye crop
      ectx.save();
      ectx.translate(patchSize, 0);
      ectx.scale(-1, 1);
      ectx.drawImage(
        plateImg,
        444 * k,
        1046 * k,
        48 * k,
        48 * k,
        0,
        0,
        patchSize,
        patchSize
      );
      ectx.restore();

      const imgData = ectx.getImageData(0, 0, patchSize, patchSize);
      const data = imgData.data;
      const cx = (patchSize - 1) / 2;
      const cy = (patchSize - 1) / 2;
      const rDarkInner = 9 * (patchSize / 48);
      const rDarkOuter = 19 * (patchSize / 48);
      const rAlphaInner = 14 * (patchSize / 48);
      const rAlphaOuter = 22 * (patchSize / 48);

      for (let y = 0; y < patchSize; y++) {
        for (let x = 0; x < patchSize; x++) {
          const idx = (y * patchSize + x) * 4;
          const dist = Math.hypot(x - cx, y - cy);

          // Darken centre to 72% (RGB * 0.72, 0.72, 0.70 inside r=9, ramping linearly to 1.0 at r=19)
          let tDark = 1;
          if (dist <= rDarkInner) {
            tDark = 0;
          } else if (dist < rDarkOuter) {
            tDark = (dist - rDarkInner) / (rDarkOuter - rDarkInner);
          }
          const mR = 0.72 + (1 - 0.72) * tDark;
          const mG = 0.72 + (1 - 0.72) * tDark;
          const mB = 0.7 + (1 - 0.7) * tDark;

          data[idx] = Math.round(data[idx] * mR);
          data[idx + 1] = Math.round(data[idx + 1] * mG);
          data[idx + 2] = Math.round(data[idx + 2] * mB);

          // Circular alpha: 1 inside r=14, fades linearly to 0 at r=22
          let alphaMul = 1;
          if (dist >= rAlphaOuter) {
            alphaMul = 0;
          } else if (dist > rAlphaInner) {
            alphaMul = 1 - (dist - rAlphaInner) / (rAlphaOuter - rAlphaInner);
          }
          data[idx + 3] = Math.round(data[idx + 3] * alphaMul);
        }
      }
      ectx.putImageData(imgData, 0, 0);

      // Paint patched eye at (331k, 1044k) size 48k x 48k
      pctx.drawImage(eyeCanvas, 331 * k, 1044 * k, 48 * k, 48 * k);
    }

    const plateUrl = await canvasToObjectUrl(plateCanvas, 0.9);
    createdUrls.push(plateUrl);

    // 3. Build phone stone wall texture: bw = round(W / 2), bh = round(165k), stacked 8 times with odd bands mirrored vertically
    let stoneUrl: string | null = null;
    try {
      const bw = Math.round(W / 2);
      const bh = Math.round(165 * k);
      const stoneCanvas = document.createElement('canvas');
      stoneCanvas.width = bw;
      stoneCanvas.height = bh * 8;
      const sctx = stoneCanvas.getContext('2d');
      if (sctx) {
        const srcBandH = Math.round(330 * k);
        for (let i = 0; i < 8; i++) {
          sctx.save();
          if (i % 2 === 1) {
            sctx.translate(0, (i + 1) * bh);
            sctx.scale(1, -1);
            sctx.drawImage(plateCanvas, 0, 0, W, srcBandH, 0, 0, bw, bh);
          } else {
            sctx.drawImage(plateCanvas, 0, 0, W, srcBandH, 0, i * bh, bw, bh);
          }
          sctx.restore();
        }
        stoneUrl = await canvasToObjectUrl(stoneCanvas, 0.9);
        createdUrls.push(stoneUrl);
      }
    } catch {
      stoneUrl = null;
    }

    return { plateUrl, stoneUrl, cleanup };
  } catch {
    return { plateUrl: PLATE_PROXY_URL, stoneUrl: null, cleanup };
  }
}
