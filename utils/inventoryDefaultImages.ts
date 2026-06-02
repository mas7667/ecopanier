export type CategoryStyle = {
  emoji: string;
  bgColor: string;
  darkBgColor: string;
  defaultImage?: number;
};

const CATEGORY_MAP: Record<string, CategoryStyle> = {
  'Fruits':            { emoji: '🍎', bgColor: '#fde8e8', darkBgColor: '#3b1f1f', defaultImage: require('../assets/fruits.png') },
  'Légumes':           { emoji: '🥦', bgColor: '#e8f5e9', darkBgColor: '#1a2e1c', defaultImage: require('../assets/legumes.png') },
  'Viandes':           { emoji: '🥩', bgColor: '#fde8e8', darkBgColor: '#3b1f1f', defaultImage: require('../assets/viandes.png') },
  'Poissons':          { emoji: '🐟', bgColor: '#e8f4fd', darkBgColor: '#1a2e3b' },
  'Produits laitiers': { emoji: '🥛', bgColor: '#f3e5f5', darkBgColor: '#221a2e', defaultImage: require('../assets/laitier.png') },
  'Boulangerie':       { emoji: '🍞', bgColor: '#fff8e1', darkBgColor: '#2e2a10', defaultImage: require('../assets/boulangerie.png') },
  'Céréales':          { emoji: '🌾', bgColor: '#fff3e0', darkBgColor: '#2e2010' },
  'Condiments':        { emoji: '🧄', bgColor: '#f1f8e9', darkBgColor: '#1a2e10', defaultImage: require('../assets/condiments.png') },
  'Boissons':          { emoji: '🥤', bgColor: '#e3f2fd', darkBgColor: '#0d1e2e' },
  'Surgelés':          { emoji: '🧊', bgColor: '#e1f5fe', darkBgColor: '#0a1e2a' },
  'Conserves':         { emoji: '🥫', bgColor: '#f0fdf4', darkBgColor: '#0f2318' },
  'Autres':            { emoji: '🍽️', bgColor: '#f3f4f6', darkBgColor: '#1f2937' },
};

const DEFAULT_STYLE: CategoryStyle = { emoji: '🍽️', bgColor: '#f3f4f6', darkBgColor: '#1f2937' };

export function getCategoryStyle(category: string): CategoryStyle {
  return CATEGORY_MAP[category] ?? DEFAULT_STYLE;
}
