import { createStore, get, set } from 'idb-keyval';
import {
  CatalogBackup,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  Product,
  StoreSettings,
} from '../types/catalog';
import { estimateDataUrlBytes } from './imageCompressor';

const catalogStore = createStore('novedades-marlene-db', 'catalog-store');

const KEYS = {
  PRODUCTS: 'products_v1',
  SETTINGS: 'settings_v1',
  INITIALIZED: 'initialized_v1',
} as const;

export interface PersistedState {
  products: Product[];
  settings: StoreSettings;
  initialized: boolean;
}

/**
 * Loads products and store settings strictly from IndexedDB (never localStorage).
 */
export async function loadPersistedState(): Promise<PersistedState> {
  const [rawProducts, rawSettings, initialized] = await Promise.all([
    get<Product[]>(KEYS.PRODUCTS, catalogStore),
    get<Partial<StoreSettings>>(KEYS.SETTINGS, catalogStore),
    get<boolean>(KEYS.INITIALIZED, catalogStore),
  ]);

  const mergedSettings: StoreSettings = {
    ...DEFAULT_SETTINGS,
    ...(rawSettings ?? {}),
    categories:
      rawSettings?.categories && rawSettings.categories.length > 0
        ? rawSettings.categories
        : [...DEFAULT_CATEGORIES],
  };

  return {
    products: Array.isArray(rawProducts) ? rawProducts : [],
    settings: mergedSettings,
    initialized: Boolean(initialized),
  };
}

export async function saveProductsToDb(products: Product[]): Promise<void> {
  await set(KEYS.PRODUCTS, products, catalogStore);
}

export async function saveSettingsToDb(settings: StoreSettings): Promise<void> {
  await set(KEYS.SETTINGS, settings, catalogStore);
}

export async function markDbInitialized(): Promise<void> {
  await set(KEYS.INITIALIZED, true, catalogStore);
}

export function estimateStorageBytes(
  products: Product[],
  settings: StoreSettings
): number {
  let total = 0;
  for (const product of products) {
    total += product.imageBytes || estimateDataUrlBytes(product.imageDataUrl);
    total += 320; // approximate metadata overhead per record
  }
  if (settings.logoDataUrl) {
    total += estimateDataUrlBytes(settings.logoDataUrl);
  }
  return total;
}

export function buildBackupPayload(
  products: Product[],
  settings: StoreSettings
): CatalogBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'novedades-marlene',
    settings,
    products,
  };
}

export function parseBackupPayload(jsonText: string): {
  products: Product[];
  settings: StoreSettings;
} {
  const parsed = JSON.parse(jsonText) as Partial<CatalogBackup>;
  if (!parsed || !Array.isArray(parsed.products)) {
    throw new Error('El archivo no es un respaldo válido de Novedades Marlene.');
  }

  const sanitizedProducts: Product[] = parsed.products
    .filter(
      (item): item is Product =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.imageDataUrl === 'string'
    )
    .map((item) => ({
      id: item.id,
      name: item.name.trim() || 'Producto sin nombre',
      price: typeof item.price === 'number' && Number.isFinite(item.price) ? item.price : null,
      category: typeof item.category === 'string' && item.category.trim() ? item.category.trim() : 'Novedades',
      description: typeof item.description === 'string' ? item.description : '',
      code: typeof item.code === 'string' ? item.code : '',
      available: Boolean(item.available),
      imageDataUrl: item.imageDataUrl,
      imageWidth: typeof item.imageWidth === 'number' ? item.imageWidth : 800,
      imageHeight: typeof item.imageHeight === 'number' ? item.imageHeight : 800,
      imageBytes:
        typeof item.imageBytes === 'number'
          ? item.imageBytes
          : estimateDataUrlBytes(item.imageDataUrl),
      isDemo: Boolean(item.isDemo),
      createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
      updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
    }));

  const mergedSettings: StoreSettings = {
    ...DEFAULT_SETTINGS,
    ...(parsed.settings ?? {}),
    categories:
      parsed.settings?.categories && parsed.settings.categories.length > 0
        ? parsed.settings.categories
        : [...DEFAULT_CATEGORIES],
  };

  return {
    products: sanitizedProducts,
    settings: mergedSettings,
  };
}
