import { logEvent } from './log';

const MAX_CHARS = 550000;   // la limite d'import/serveur est de 600 000 caractères

/* Charge l'image : createImageBitmap (rapide, gère l'orientation) puis repli sur <img> + URL d'objet. */
async function decode(file: File): Promise<{ src: CanvasImageSource; w: number; h: number; free: () => void }> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    return { src: bmp, w: bmp.width, h: bmp.height, free: () => bmp.close() };
  } catch (e1) {
    logEvent('photo-bitmap', e1);
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      return { src: img, w: img.naturalWidth, h: img.naturalHeight, free: () => URL.revokeObjectURL(url) };
    } catch (e2) { URL.revokeObjectURL(url); throw e2; }
  }
}

/* Réduit une image à 1000 px max, JPEG 0,7 (data URL) ; réessaie plus petit si le résultat est trop lourd. */
export async function shrink(file: File | undefined | null): Promise<string | null> {
  if (!file) return null;
  try {
    const d = await decode(file);
    try {
      if (!d.w || !d.h) throw new Error('image vide');
      for (const [side, q] of [[1000, .7], [800, .6], [600, .55]] as const) {
        const s = Math.min(1, side / Math.max(d.w, d.h)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(d.w * s)); c.height = Math.max(1, Math.round(d.h * s));
        const g = c.getContext('2d'); if (!g) throw new Error('canvas indisponible');
        g.drawImage(d.src, 0, 0, c.width, c.height);
        const url = c.toDataURL('image/jpeg', q);
        if (url.startsWith('data:image/jpeg') && url.length <= MAX_CHARS) return url;
      }
      throw new Error('image trop lourde après réduction');
    } finally { d.free(); }
  } catch (e) {
    logEvent('photo', e);
    const t = file.type || 'type inconnu', kb = Math.round(file.size / 1024);
    alert("Impossible de traiter cette photo (" + t + ', ' + kb + ' Ko). Essayez une autre photo, ou prenez-la directement avec « Prendre une photo ». ' +
      "Si le problème continue : Réglages > Diagnostic > Copier le journal.");
    return null;
  }
}
