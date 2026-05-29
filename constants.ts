import { InventoryItem, Recipe } from './types';
import { computeExpiryStatus } from './utils/expiry';

const addDays = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const mockItem = (
  base: Omit<InventoryItem, 'expiryDate' | 'daysUntilExpiry' | 'status'>,
  offsetDays: number
): InventoryItem => {
  const expiryDate = addDays(offsetDays);
  return { ...base, expiryDate, ...computeExpiryStatus(expiryDate) };
};

export const MOCK_INVENTORY: InventoryItem[] = [
  mockItem({
    id: '1', name: 'Pain de blé entier', category: 'Boulangerie',
    quantity: 1, unit: 'unité', image: 'https://picsum.photos/id/102/200/200',
    barcode: '068826904016',
  }, 1),
  mockItem({
    id: '2', name: 'Pommes Gala', category: 'Fruits',
    quantity: 6, unit: 'unités', image: 'https://picsum.photos/id/429/200/200',
  }, 2),
  mockItem({
    id: '3', name: 'Lait 2%', category: 'Produits laitiers',
    quantity: 1, unit: 'L', image: 'https://picsum.photos/id/425/200/200',
    barcode: '06280000000',
  }, 3),
  mockItem({
    id: '4', name: 'Carottes', category: 'Légumes',
    quantity: 1, unit: 'kg', image: 'https://picsum.photos/id/292/200/200',
  }, 6),
  mockItem({
    id: '5', name: 'Poulet entier', category: 'Viandes',
    quantity: 1.5, unit: 'kg', image: 'https://picsum.photos/id/608/200/200',
  }, 9),
  mockItem({
    id: '6', name: 'Yogourt grec', category: 'Produits laitiers',
    quantity: 4, unit: 'unités', image: 'https://picsum.photos/id/425/200/200',
    barcode: '05680000000',
  }, 14),
];

export const MOCK_RECIPES: Recipe[] = [
  {
    id: 'r1',
    name: 'Poulet rôti aux carottes',
    description: 'Un classique savoureux et réconfortant avec des légumes rôtis.',
    image: 'https://picsum.photos/id/292/600/400',
    prepTime: 60,
    servings: 4,
    difficulty: 'Moyen',
    availableIngredients: 2,
    totalIngredients: 6,
    isSuggested: true,
    ingredients: ['Poulet', 'Carottes', 'Oignon', 'Huile', 'Thym', 'Sel']
  },
  {
    id: 'r2',
    name: 'Tartine au poulet et pommes',
    description: 'Combinaison savoureuse de sucré-salé sur pain grillé.',
    image: 'https://picsum.photos/id/1080/600/400', // Strawberries/Fruit logic
    prepTime: 15,
    servings: 2,
    difficulty: 'Facile',
    availableIngredients: 3,
    totalIngredients: 5,
    isSuggested: true,
    ingredients: ['Pain', 'Poulet', 'Pommes', 'Fromage', 'Miel']
  },
  {
    id: 'r3',
    name: 'Smoothie aux pommes et yogourt',
    description: 'Boisson rafraîchissante et nutritive pour bien commencer la journée.',
    image: 'https://picsum.photos/id/425/600/400',
    prepTime: 5,
    servings: 2,
    difficulty: 'Facile',
    availableIngredients: 3,
    totalIngredients: 5,
    isSuggested: true,
    ingredients: ['Pommes', 'Yogourt', 'Lait', 'Miel', 'Cannelle']
  }
];

// Correspond exactement à l'enum category_type de Supabase
export const CATEGORIES = [
  'Toutes',
  'Fruits', 'Légumes', 'Viandes', 'Poissons',
  'Produits laitiers', 'Boulangerie', 'Céréales',
  'Condiments', 'Boissons', 'Surgelés', 'Conserves', 'Autres',
];

// Correspond à l'enum unit_type de Supabase
export const UNITS = ['unité', 'unités', 'kg', 'g', 'L', 'ml', 'tasse', 'c. à soupe', 'c. à café', 'pincée', 'tranche'];

// Correspond à l'enum storage_location de Supabase
export const STORAGE_LOCATIONS = ['Réfrigérateur', 'Congélateur', 'Placard', 'Cave', 'Comptoir'];
