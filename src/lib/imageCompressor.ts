export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
}

export interface CompressionOptions {
  maxDimension?: number;
  quality?: number;
  mimeType?: 'image/jpeg' | 'image/webp' | 'image/png';
  fillWhiteBackground?: boolean;
}

const DEFAULT_MAX_DIMENSION = 800;
const DEFAULT_QUALITY = 0.72;

/**
 * Estimates the decoded byte length of a base64 Data URL.
 */
export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIndex + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

/**
 * Loads an image Blob into a drawable source, respecting EXIF orientation when
 * createImageBitmap is available.
 */
async function loadDrawableImage(
  blob: Blob
): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Compresses and resizes an image client-side via Canvas API before saving to IndexedDB.
 * Default target: max 800px longest side, image/jpeg at quality 0.72 for crisp & tiny PDFs.
 */
export async function compressImageBlob(
  blob: Blob,
  options: CompressionOptions = {}
): Promise<CompressedImageResult> {
  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options.quality ?? DEFAULT_QUALITY;
  const mimeType = options.mimeType ?? 'image/jpeg';
  const fillWhite = options.fillWhiteBackground ?? mimeType === 'image/jpeg';

  const { source, width, height, cleanup } = await loadDrawableImage(blob);

  try {
    let targetWidth = width;
    let targetHeight = height;

    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        targetWidth = maxDimension;
        targetHeight = Math.max(1, Math.round((height / width) * maxDimension));
      } else {
        targetHeight = maxDimension;
        targetWidth = Math.max(1, Math.round((width / height) * maxDimension));
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Tu navegador no soporta compresión Canvas 2D.');
    }

    if (fillWhite) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

    const dataUrl = canvas.toDataURL(mimeType, quality);
    const compressedBytes = estimateDataUrlBytes(dataUrl);

    return {
      dataUrl,
      width: targetWidth,
      height: targetHeight,
      originalBytes: blob.size,
      compressedBytes,
    };
  } finally {
    cleanup();
  }
}

/**
 * Fetches a local/static asset URL and compresses it into a Data URL so it works
 * offline inside IndexedDB and jsPDF.
 */
export async function fetchAndCompressImageUrl(
  url: string,
  options: CompressionOptions = {}
): Promise<CompressedImageResult> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`No se pudo cargar la imagen: ${url}`);
  }
  const blob = await response.blob();
  return compressImageBlob(blob, options);
}
