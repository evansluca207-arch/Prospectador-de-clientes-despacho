export const MAX_PDF_UPLOAD_BYTES = Math.floor(3.8 * 1024 * 1024); // 3.8 MB Vercel limit safeguard
const IMAGE_COMPRESS_THRESHOLD_BYTES = 850 * 1024; // 850 KB
const MAX_IMAGE_DIMENSION = 1800;

export interface PreparedDocumentPayload {
  mimeType: string;
  base64Data: string;
  nombreArchivo: string;
  compressed: boolean;
}

export function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

export function isStructuredImportFile(file: { name: string; type?: string }): boolean {
  const ext = getFileExtension(file.name);
  return ext === '.json' || ext === '.csv';
}

export function isDocumentOrImageFile(file: { name: string; type?: string }): boolean {
  const ext = getFileExtension(file.name);
  if (['.pdf', '.png', '.jpg', '.jpeg', '.webp'].includes(ext)) return true;
  const mime = (file.type || '').toLowerCase();
  return [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
  ].includes(mime);
}

export function inferDocumentMimeType(file: { name: string; type?: string }): string {
  const mime = (file.type || '').toLowerCase().trim();
  if (mime === 'image/jpg') return 'image/jpeg';
  if (
    mime === 'application/pdf' ||
    mime === 'image/png' ||
    mime === 'image/jpeg' ||
    mime === 'image/webp'
  ) {
    return mime;
  }
  const ext = getFileExtension(file.name);
  if (ext === '.pdf') return 'application/pdf';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

export function validatePdfFileSize(sizeBytes: number): string | null {
  if (sizeBytes > MAX_PDF_UPLOAD_BYTES) {
    const sizeMb = (sizeBytes / (1024 * 1024)).toFixed(1);
    return `El PDF pesa ${sizeMb} MB y supera el límite de 3.8 MB en Vercel. Sube únicamente las páginas de edictos/acuerdos o una captura de pantalla (PNG/JPG).`;
  }
  return null;
}

export function estimateBase64Bytes(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo seleccionado.'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo local.'));
    reader.readAsDataURL(file);
  });
}

function stripDataUrlPrefix(dataUrl: string): string {
  const marker = ';base64,';
  const idx = dataUrl.indexOf(marker);
  return idx !== -1 ? dataUrl.slice(idx + marker.length) : dataUrl;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo decodificar la imagen seleccionada.'));
    img.src = src;
  });
}

async function compressImageInBrowser(
  file: File,
  initialDataUrl: string,
  originalMime: string
): Promise<{ mimeType: string; base64Data: string; compressed: boolean }> {
  const img = await loadImageElement(initialDataUrl);
  const needsResize = img.width > MAX_IMAGE_DIMENSION || img.height > MAX_IMAGE_DIMENSION;
  const needsCompression = needsResize || file.size > IMAGE_COMPRESS_THRESHOLD_BYTES;

  if (!needsCompression) {
    return {
      mimeType: originalMime,
      base64Data: stripDataUrlPrefix(initialDataUrl),
      compressed: false,
    };
  }

  let targetWidth = img.width;
  let targetHeight = img.height;
  if (needsResize) {
    const ratio = Math.min(MAX_IMAGE_DIMENSION / img.width, MAX_IMAGE_DIMENSION / img.height);
    targetWidth = Math.max(1, Math.round(img.width * ratio));
    targetHeight = Math.max(1, Math.round(img.height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      mimeType: originalMime,
      base64Data: stripDataUrlPrefix(initialDataUrl),
      compressed: false,
    };
  }

  // White background avoids transparent PNG turning black in JPEG encoding
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const qualities = [0.84, 0.72, 0.6];
  let bestBase64 = '';
  for (const quality of qualities) {
    const encoded = canvas.toDataURL('image/jpeg', quality);
    bestBase64 = stripDataUrlPrefix(encoded);
    if (estimateBase64Bytes(bestBase64) <= MAX_PDF_UPLOAD_BYTES) {
      break;
    }
  }

  return {
    mimeType: 'image/jpeg',
    base64Data: bestBase64,
    compressed: true,
  };
}

export async function prepareDocumentForAnalysis(file: File): Promise<PreparedDocumentPayload> {
  const mimeType = inferDocumentMimeType(file);

  if (mimeType === 'application/pdf') {
    const sizeErr = validatePdfFileSize(file.size);
    if (sizeErr) {
      throw new Error(sizeErr);
    }
    const dataUrl = await readFileAsDataUrl(file);
    return {
      mimeType: 'application/pdf',
      base64Data: stripDataUrlPrefix(dataUrl),
      nombreArchivo: file.name,
      compressed: false,
    };
  }

  const dataUrl = await readFileAsDataUrl(file);
  const { mimeType: finalMime, base64Data, compressed } = await compressImageInBrowser(
    file,
    dataUrl,
    mimeType
  );

  if (estimateBase64Bytes(base64Data) > MAX_PDF_UPLOAD_BYTES) {
    throw new Error(
      'La imagen sigue superando 3.8 MB después de comprimirse. Recorta únicamente la zona del edicto o acuerdo e intenta de nuevo.'
    );
  }

  return {
    mimeType: finalMime,
    base64Data,
    nombreArchivo: file.name,
    compressed,
  };
}
