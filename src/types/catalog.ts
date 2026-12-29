export type AvailabilityFilter = 'all' | 'available' | 'soldout';
export type ViewMode = 'grid' | 'list';

export interface Product {
  id: string;
  name: string;
  price: number | null;
  category: string;
  description: string;
  code: string;
  available: boolean;
  imageDataUrl: string;
  imageWidth: number;
  imageHeight: number;
  imageBytes: number;
  isDemo?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  whatsappNumber: string;
  whatsappMessage: string;
  socialHandle: string;
  logoDataUrl: string | null;
  categories: string[];
  currencySymbol: string;
}

export interface PdfOptions {
  title: string;
  subtitle: string;
  onlyAvailable: boolean;
  selectedCategories: string[];
  columns: 2 | 3;
  showPrices: boolean;
  showDescriptions: boolean;
  groupByCategory: boolean;
  includeFooterContact: boolean;
}

export interface CatalogBackup {
  version: 1;
  exportedAt: string;
  app: 'novedades-marlene';
  settings: StoreSettings;
  products: Product[];
}

export const DEFAULT_CATEGORIES: string[] = [
  'Juguetes',
  'Cosméticos',
  'Novedades',
  'Accesorios',
  'Regalos',
];

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Novedades Marlene',
  tagline: 'Venta de juguetes, cosméticos y novedades',
  whatsappNumber: '',
  whatsappMessage:
    '¡Hola! Te comparto el catálogo disponible de hoy en Novedades Marlene ✨ Si te gusta algo, mándame captura o el nombre del producto.',
  socialHandle: '',
  logoDataUrl: null,
  categories: [...DEFAULT_CATEGORIES],
  currencySymbol: '$',
};
