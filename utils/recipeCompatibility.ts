import { InventoryItem } from '../types';

function removeAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

const STOP = new Set([
  'de','d','le','la','les','un','une','des','du','au','aux','et','l',
  'of','the','a','an','and','or','with','in','cup','tbsp','tsp','tablespoon',
  'teaspoon','tablespoons','teaspoons','cups','whole','fresh','large','small',
]);

function tokenize(s: string): string[] {
  return removeAccents(s)
    .toLowerCase()
    .replace(/\d+(\.\d+)?/g, ' ')
    .split(/[\s,\-\/()]+/)
    .filter(w => w.length >= 3 && !STOP.has(w));
}

export function computeCompatibility(
  recipeIngredients: string[],
  inventory: InventoryItem[]
): number {
  if (recipeIngredients.length === 0) return 0;

  const invNorms = inventory.map(i => removeAccents(i.name.toLowerCase()));
  const invTokenSets = inventory.map(i => new Set(tokenize(i.name)));

  const matched = recipeIngredients.filter(ing => {
    const ingNorm = removeAccents(ing.toLowerCase());
    const ingTokens = tokenize(ing);
    if (ingTokens.length === 0) return false;

    return inventory.some((_, idx) => {
      // Niveau 1 : containment normalisé
      if (invNorms[idx].includes(ingNorm) || ingNorm.includes(invNorms[idx])) return true;
      // Niveau 2 : overlap de tokens
      return ingTokens.some(t => invTokenSets[idx].has(t));
    });
  });

  return Math.round((matched.length / recipeIngredients.length) * 100);
}
