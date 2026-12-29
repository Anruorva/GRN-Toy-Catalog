import { Product } from '../types/catalog';
import { fetchAndCompressImageUrl } from './imageCompressor';

interface DemoSeedItem {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  code: string;
  available: boolean;
  assetPath: string;
}

const DEMO_ITEMS: DemoSeedItem[] = [
  {
    id: 'demo-sirena-magica',
    name: 'Muñeca Sirena Mágica',
    price: 185,
    category: 'Juguetes',
    description: 'Cabello lavanda brillante y cola tornasol con base.',
    code: 'JUG-01',
    available: true,
    assetPath: './demo/sirena-magica.jpg',
  },
  {
    id: 'demo-paleta-sombras',
    name: 'Paleta de Sombras Kawaii + Brocha',
    price: 165,
    category: 'Cosméticos',
    description: '9 tonos mate y glitter con espejo integrado y brocha suave.',
    code: 'COS-01',
    available: true,
    assetPath: './demo/paleta-sombras.jpg',
  },
  {
    id: 'demo-camion-pastel',
    name: 'Camión Volteo Pastel',
    price: 140,
    category: 'Juguetes',
    description: 'Plástico resistente rosa y menta, ruedas grandes.',
    code: 'JUG-02',
    available: true,
    assetPath: './demo/camion-pastel.jpg',
  },
  {
    id: 'demo-set-lipgloss',
    name: 'Trío Lip Gloss & Lip Oil',
    price: 120,
    category: 'Cosméticos',
    description: 'Set de 3 brillos hidratantes: fresa, durazno y mora.',
    code: 'COS-02',
    available: true,
    assetPath: './demo/set-lipgloss.jpg',
  },
  {
    id: 'demo-espejo-gatito',
    name: 'Espejo de Mano Gatito con Moño',
    price: 95,
    category: 'Novedades',
    description: 'Diseño kawaii rosa pastel, ligero y práctico para bolsa.',
    code: 'NOV-01',
    available: true,
    assetPath: './demo/espejo-gatito.jpg',
  },
  {
    id: 'demo-mochila-conejito',
    name: 'Mini Mochila Peluche Conejito',
    price: 240,
    category: 'Regalos',
    description: 'Felpa ultrasuave con cierre frontal y tirantes ajustables.',
    code: 'REG-01',
    available: false,
    assetPath: './demo/mochila-conejito.jpg',
  },
];

/**
 * Generates initial demo products stored in IndexedDB on first app launch so the
 * catalog and PDF export can be tested immediately.
 */
export async function buildInitialDemoProducts(): Promise<Product[]> {
  const now = Date.now();
  const results = await Promise.all(
    DEMO_ITEMS.map(async (item, index): Promise<Product | null> => {
      try {
        const compressed = await fetchAndCompressImageUrl(item.assetPath, {
          maxDimension: 800,
          quality: 0.72,
          mimeType: 'image/jpeg',
        });

        return {
          id: item.id,
          name: item.name,
          price: item.price,
          category: item.category,
          description: item.description,
          code: item.code,
          available: item.available,
          imageDataUrl: compressed.dataUrl,
          imageWidth: compressed.width,
          imageHeight: compressed.height,
          imageBytes: compressed.compressedBytes,
          isDemo: true,
          createdAt: now - (DEMO_ITEMS.length - index) * 60_000,
          updatedAt: now - (DEMO_ITEMS.length - index) * 60_000,
        };
      } catch {
        return null;
      }
    })
  );

  return results.filter((p): p is Product => p !== null);
}
