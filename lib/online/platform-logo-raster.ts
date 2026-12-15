// Raster logo platform (GS v 0) untuk struk online. Browser saja; gagal -> null -> struk cetak nama teks.
export interface LogoRaster { widthBytes: number; height: number; data: Uint8Array }

const cache = new Map<string, LogoRaster>();
const WIDTH = 160; // sama dengan logo Teh Poci (20 byte)

/** RGBA -> bit raster 1bpp (1 = hitam). Transparan dianggap putih. Murni, diuji di test-online. */
export const rgbaToRaster = (rgba: ArrayLike<number>, width: number, height: number): LogoRaster => {
  const widthBytes = Math.ceil(width / 8);
  const data = new Uint8Array(widthBytes * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const lum = (0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]) * (rgba[i + 3] / 255) + 255 * (1 - rgba[i + 3] / 255);
      if (lum < 128) data[y * widthBytes + (x >> 3)] |= 0x80 >> (x & 7);
    }
  }
  return { widthBytes, height, data };
};

export const getPlatformLogoRaster = (code: string): LogoRaster | null => cache.get(code) ?? null;

export const preloadPlatformLogo = (code: string, url: string | null): void => {
  if (typeof window === "undefined" || !url || cache.has(code)) return;
  const img = new Image();
  img.onload = () => {
    try {
      const h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * WIDTH));
      const canvas = document.createElement("canvas");
      canvas.width = WIDTH;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, WIDTH, h);
      ctx.drawImage(img, 0, 0, WIDTH, h);
      cache.set(code, rgbaToRaster(ctx.getImageData(0, 0, WIDTH, h).data, WIDTH, h));
    } catch {}
  };
  img.src = url; // onerror: biarkan, cache kosong -> fallback teks
};
