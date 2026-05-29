import { InventoryItem } from '../types';
import { computeExpiryStatus } from '../utils/expiry';

export interface NormalizedProduct {
  name: string;
  category: string;
  unit: string;
  image: string;
  barcode: string;
  spoonacularName: string; // English name for Spoonacular queries
}

// OpenFoodFacts category prefix → app category (valeurs exactes de l'enum Supabase category_type)
const CATEGORY_MAP: Record<string, string> = {
  'en:dairy':                 'Produits laitiers',
  'en:dairies':               'Produits laitiers',
  'fr:produits-laitiers':     'Produits laitiers',
  'en:cheeses':               'Produits laitiers',
  'en:yogurts':               'Produits laitiers',
  'en:milks':                 'Produits laitiers',
  'en:meats':                 'Viandes',
  'en:poultry':               'Viandes',
  'fr:viandes':               'Viandes',
  'en:beef':                  'Viandes',
  'en:chicken':               'Viandes',
  'en:fish':                  'Poissons',
  'en:seafood':               'Poissons',
  'en:fruits':                'Fruits',
  'fr:fruits':                'Fruits',
  'en:vegetables':            'Légumes',
  'fr:legumes':               'Légumes',
  'en:breads':                'Boulangerie',
  'en:bread':                 'Boulangerie',
  'fr:pains':                 'Boulangerie',
  'en:pastries':              'Boulangerie',
  'en:cereals':               'Céréales',
  'en:breakfast-cereals':     'Céréales',
  'en:frozen-foods':          'Surgelés',
  'en:beverages':             'Boissons',
  'en:sodas':                 'Boissons',
  'en:juices':                'Boissons',
  'en:waters':                'Boissons',
  'en:snacks':                'Conserves',
  'en:condiments':            'Condiments',
  'en:sauces':                'Condiments',
  'en:canned-foods':          'Conserves',
};

// French ingredient name → English (supplements the SpoonacularService dict)
const FR_TO_EN: Record<string, string> = {
  'lait':       'milk',
  'fromage':    'cheese',
  'beurre':     'butter',
  'yaourt':     'yogurt',
  'yogourt':    'yogurt',
  'poulet':     'chicken',
  'bœuf':       'beef',
  'boeuf':      'beef',
  'porc':       'pork',
  'pomme':      'apple',
  'pommes':     'apples',
  'carotte':    'carrot',
  'carottes':   'carrots',
  'pain':       'bread',
  'riz':        'rice',
  'pâtes':      'pasta',
  'œuf':        'egg',
  'œufs':       'eggs',
};

function mapUnit(offQuantity: string): string {
  const q = (offQuantity || '').toLowerCase().trim();
  if (q.includes('kg')) return 'kg';
  if (/\d\s*g\b/.test(q)) return 'g';
  if (/\d\s*l\b/.test(q) && !q.includes('ml')) return 'L';
  if (q.includes('ml')) return 'ml';
  if (q.includes('tranche')) return 'tranche';
  return 'unité';
}

function mapCategory(offCategories: string[]): string {
  for (const tag of offCategories) {
    const normalized = tag.toLowerCase().trim();
    const match = CATEGORY_MAP[normalized];
    if (match) return match;
  }
  return 'Autres';
}

function cleanProductName(offProduct: any): string {
  return (
    offProduct.product_name_fr ||
    offProduct.product_name_en ||
    offProduct.product_name ||
    'Produit inconnu'
  ).trim();
}

function extractSpoonacularName(offProduct: any): string {
  // Prefer English name for Spoonacular
  const enName = (offProduct.product_name_en || '').trim().toLowerCase();
  if (enName) return enName;

  const frName = (offProduct.product_name_fr || offProduct.product_name || '').trim().toLowerCase();
  const translated = FR_TO_EN[frName];
  if (translated) return translated;

  // Fall back to first English category tag
  const categories: string[] = offProduct.categories_tags ?? [];
  const enCat = categories.find((t: string) => t.startsWith('en:'));
  if (enCat) return enCat.replace('en:', '').replace(/-/g, ' ');

  return frName || 'food';
}

export function normalizeProduct(offProduct: any, barcode: string): NormalizedProduct {
  const categories: string[] = offProduct.categories_tags ?? [];
  const result: NormalizedProduct = {
    name: cleanProductName(offProduct),
    category: mapCategory(categories),
    unit: mapUnit(offProduct.quantity ?? ''),
    image: offProduct.image_front_small_url || 'https://picsum.photos/200',
    barcode,
    spoonacularName: extractSpoonacularName(offProduct),
  };
  console.log('[ProductNorm] OFF→Normalisé:', {
    barcode,
    name: result.name,
    category: result.category,
    spoonacularName: result.spoonacularName,
    image: result.image?.slice(0, 60),
    categories_tags: categories.slice(0, 5),
  });
  return result;
}

export function normalizedProductToInventoryItem(product: NormalizedProduct): InventoryItem {
  const defaultExpiry = new Date();
  defaultExpiry.setDate(defaultExpiry.getDate() + 30);
  const expiryDate = defaultExpiry.toISOString().slice(0, 10);
  const { daysUntilExpiry, status } = computeExpiryStatus(expiryDate);

  return {
    id: Date.now().toString(),
    name: product.name,
    category: product.category,
    quantity: 1,
    unit: product.unit,
    expiryDate,
    daysUntilExpiry,
    status,
    image: product.image,
    barcode: product.barcode,
  };
}
