import { InventoryItem } from '../types';

export interface CirculaireResult {
  productName: string;
  banner: string;
  currentPrice: number;
  originalPrice?: number;
  unit: string;
  onSale: boolean;
  validTo?: string;
}

// Fallback mock data (IGA, Metro, Maxi) — activated when Flipp API is unreachable
const MOCK_PRICES: Record<string, CirculaireResult[]> = {
  lait: [
    { productName: 'Lait 2% Lactantia 4L', banner: 'IGA', currentPrice: 6.49, unit: '4 L', onSale: false },
    { productName: 'Lait 2% Natrel 4L', banner: 'Metro', currentPrice: 5.99, originalPrice: 6.49, unit: '4 L', onSale: true, validTo: '2026-06-01' },
    { productName: 'Lait 2% Maxi 4L', banner: 'Maxi', currentPrice: 5.79, unit: '4 L', onSale: false },
  ],
  pain: [
    { productName: 'Pain blé entier Gadoua', banner: 'IGA', currentPrice: 4.29, unit: '675 g', onSale: false },
    { productName: 'Pain blé entier Wonder', banner: 'Metro', currentPrice: 3.99, originalPrice: 4.49, unit: '675 g', onSale: true, validTo: '2026-05-30' },
    { productName: 'Pain blé entier Maxi', banner: 'Maxi', currentPrice: 3.49, unit: '675 g', onSale: false },
  ],
  pommes: [
    { productName: 'Pommes Gala', banner: 'IGA', currentPrice: 2.99, unit: 'kg', onSale: false },
    { productName: 'Pommes Gala', banner: 'Metro', currentPrice: 2.49, originalPrice: 3.29, unit: 'kg', onSale: true, validTo: '2026-05-29' },
    { productName: 'Pommes Gala', banner: 'Maxi', currentPrice: 2.29, unit: 'kg', onSale: false },
  ],
  carottes: [
    { productName: 'Carottes baby', banner: 'IGA', currentPrice: 2.99, unit: '1 kg', onSale: false },
    { productName: 'Carottes entières', banner: 'Metro', currentPrice: 1.99, unit: '1 kg', onSale: false },
    { productName: 'Carottes', banner: 'Maxi', currentPrice: 1.79, originalPrice: 2.29, unit: '1 kg', onSale: true, validTo: '2026-06-02' },
  ],
  poulet: [
    { productName: 'Cuisses de poulet Exceldor', banner: 'IGA', currentPrice: 8.99, originalPrice: 11.99, unit: 'kg', onSale: true, validTo: '2026-05-30' },
    { productName: 'Poulet entier Flamingo', banner: 'Metro', currentPrice: 9.49, unit: 'kg', onSale: false },
    { productName: 'Poitrine de poulet', banner: 'Maxi', currentPrice: 7.99, unit: 'kg', onSale: false },
  ],
  yogourt: [
    { productName: 'Yogourt grec Oikos 750g', banner: 'IGA', currentPrice: 5.99, unit: '750 g', onSale: false },
    { productName: 'Yogourt grec Liberté 750g', banner: 'Metro', currentPrice: 4.99, originalPrice: 6.49, unit: '750 g', onSale: true, validTo: '2026-05-31' },
    { productName: 'Yogourt Danone 650g', banner: 'Maxi', currentPrice: 3.99, unit: '650 g', onSale: false },
  ],
  fromage: [
    { productName: 'Cheddar fort Cracker Barrel 400g', banner: 'IGA', currentPrice: 7.99, unit: '400 g', onSale: false },
    { productName: 'Cheddar medium Black Diamond 400g', banner: 'Metro', currentPrice: 6.99, originalPrice: 8.49, unit: '400 g', onSale: true, validTo: '2026-06-01' },
    { productName: 'Mozzarella Saputo 400g', banner: 'Maxi', currentPrice: 5.99, unit: '400 g', onSale: false },
  ],
  beurre: [
    { productName: 'Beurre salé Gay Lea 454g', banner: 'IGA', currentPrice: 6.49, unit: '454 g', onSale: false },
    { productName: 'Beurre non salé Lactantia 454g', banner: 'Metro', currentPrice: 5.99, unit: '454 g', onSale: false },
    { productName: 'Beurre Irresistibles 454g', banner: 'Maxi', currentPrice: 5.49, originalPrice: 6.29, unit: '454 g', onSale: true, validTo: '2026-06-03' },
  ],
};

function findMockKey(query: string): string | null {
  const q = query.toLowerCase().trim();
  for (const key of Object.keys(MOCK_PRICES)) {
    if (q.includes(key) || key.includes(q)) return key;
  }
  return null;
}

async function fetchFromFlipp(query: string, postalCode: string): Promise<CirculaireResult[]> {
  const url = `https://backflipp.wishabi.com/flipp/items/search?locale=fr-CA&q=${encodeURIComponent(query)}&postal_code=${postalCode}`;
  console.log('[Flipp] GET', url);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { 'Accept': 'application/json', 'User-Agent': 'EcoPanier/1.0' },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }

  console.log('[Flipp] HTTP', response.status, 'pour', query);
  if (!response.ok) throw new Error(`Flipp HTTP ${response.status}`);

  const data = await response.json();
  const items: any[] = data.items ?? data ?? [];
  console.log('[Flipp] Résultats bruts:', items.length, 'pour', query);

  if (!Array.isArray(items) || items.length === 0) throw new Error('Aucun résultat Flipp');

  const results = items.slice(0, 15).map((item: any): CirculaireResult => ({
    productName: item.name ?? item.brand ?? query,
    banner: item.merchant ?? item.merchant_name ?? item.flyer_publisher ?? 'Inconnu',
    currentPrice: parseFloat(item.current_price ?? item.price ?? 0),
    originalPrice: item.original_price ? parseFloat(item.original_price) : undefined,
    unit: item.disclaimer_text ?? item.size ?? '',
    onSale: !!item.original_price && parseFloat(item.original_price) > parseFloat(item.current_price ?? 0),
    validTo: item.valid_to ?? undefined,
  })).filter(r => r.currentPrice > 0);

  const merchants = [...new Set(results.map(r => r.banner))];
  console.log('[Flipp] Bannières reçues:', merchants.join(', '));
  return results;
}

export const circulairesService = {
  async searchProduct(query: string, postalCode = 'G0R3A0'): Promise<CirculaireResult[]> {
    try {
      const results = await fetchFromFlipp(query, postalCode);
      if (results.length > 0) return results;
      console.log('[Flipp] Résultats vides pour', query, '→ fallback mock');
    } catch (err: any) {
      console.warn('[Flipp] Erreur API pour', query, ':', err.message, '→ fallback mock');
    }

    const key = findMockKey(query);
    if (key) console.log('[Flipp] Mock utilisé pour clé:', key);
    return key ? MOCK_PRICES[key] : [];
  },

  async matchInventory(
    inventory: InventoryItem[],
    postalCode = 'G0R3A0'
  ): Promise<Map<string, CirculaireResult[]>> {
    const result = new Map<string, CirculaireResult[]>();
    await Promise.all(
      inventory.map(async item => {
        const prices = await this.searchProduct(item.name, postalCode);
        if (prices.length > 0) result.set(item.id, prices);
      })
    );
    return result;
  },

  getDealsFromResults(results: Map<string, CirculaireResult[]>): CirculaireResult[] {
    const deals: CirculaireResult[] = [];
    results.forEach(prices => {
      deals.push(...prices.filter(p => p.onSale));
    });
    return deals.sort((a, b) => {
      const savA = a.originalPrice ? a.originalPrice - a.currentPrice : 0;
      const savB = b.originalPrice ? b.originalPrice - b.currentPrice : 0;
      return savB - savA;
    });
  },
};
