export type CategoryStyle = { emoji: string; bgColor: string; darkBgColor: string };

const KEYWORD_MAP: Array<[string[], CategoryStyle]> = [
  [
    ['poulet', 'boeuf', 'porc', 'agneau', 'dinde', 'viande', 'steak', 'bacon', 'veau', 'lapin'],
    { emoji: '🥩', bgColor: '#fde8e8', darkBgColor: '#3b1f1f' },
  ],
  [
    ['saumon', 'thon', 'crevette', 'poisson', 'moule', 'homard', 'crabe', 'fruits de mer', 'tilapia', 'cabillaud'],
    { emoji: '🐟', bgColor: '#e8f4fd', darkBgColor: '#1a2e3b' },
  ],
  [
    ['soupe', 'bouillon', 'potage', 'velouté', 'minestrone', 'bisque'],
    { emoji: '🍲', bgColor: '#fff3e0', darkBgColor: '#2e2010' },
  ],
  [
    ['pâtes', 'spaghetti', 'lasagne', 'linguine', 'macaroni', 'tagliatelle', 'penne', 'fettuccine', 'gnocchi'],
    { emoji: '🍝', bgColor: '#fff8e1', darkBgColor: '#2e2a10' },
  ],
  [
    ['pizza', 'focaccia'],
    { emoji: '🍕', bgColor: '#fce4ec', darkBgColor: '#2e101a' },
  ],
  [
    ['salade', 'légume', 'courgette', 'carotte', 'brocoli', 'épinard', 'tomate', 'poivron', 'aubergine', 'chou'],
    { emoji: '🥗', bgColor: '#e8f5e9', darkBgColor: '#1a2e1c' },
  ],
  [
    ['riz', 'risotto', 'pilaf', 'paella'],
    { emoji: '🍚', bgColor: '#f3e5f5', darkBgColor: '#221a2e' },
  ],
  [
    ['gâteau', 'tarte', 'dessert', 'brownie', 'cookie', 'muffin', 'fondant', 'crêpe', 'flan', 'mousse', 'clafoutis'],
    { emoji: '🍰', bgColor: '#fce4ec', darkBgColor: '#2e101a' },
  ],
  [
    ['omelette', 'œuf', 'quiche', 'frittata'],
    { emoji: '🍳', bgColor: '#fff9c4', darkBgColor: '#2e2a10' },
  ],
  [
    ['fromage', 'gratin', 'fondue', 'raclette', 'tartiflette'],
    { emoji: '🧀', bgColor: '#fff3e0', darkBgColor: '#2e2010' },
  ],
  [
    ['sandwich', 'burger', 'wrap', 'toast', 'croque'],
    { emoji: '🥪', bgColor: '#f1f8e9', darkBgColor: '#1a2e10' },
  ],
  [
    ['curry', 'tajine', 'couscous', 'wok', 'pad thai', 'naan'],
    { emoji: '🍛', bgColor: '#fff3e0', darkBgColor: '#2e2010' },
  ],
];

const DEFAULT_STYLE: CategoryStyle = { emoji: '🍽️', bgColor: '#f3f4f6', darkBgColor: '#1f2937' };

export function getRecipeStyle(name: string, ingredients: string[]): CategoryStyle {
  const text = `${name} ${ingredients.join(' ')}`.toLowerCase();
  for (const [keywords, style] of KEYWORD_MAP) {
    if (keywords.some(k => text.includes(k))) return style;
  }
  return DEFAULT_STYLE;
}
