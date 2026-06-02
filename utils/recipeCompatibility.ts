import { InventoryItem } from '../types';

function removeAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Mots ignorés lors de la comparaison (articles, prépositions, unités de mesure),
// car ils ne représentent pas un ingrédient à proprement parler.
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

// Calcule le pourcentage d'ingrédients d'une recette déjà présents dans l'inventaire.
// La correspondance est jugée valide si les noms se contiennent l'un l'autre (niveau 1)
// ou si au moins un mot-clé est partagé après tokenisation (niveau 2).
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
      if (invNorms[idx].includes(ingNorm) || ingNorm.includes(invNorms[idx])) return true;
      return ingTokens.some(t => invTokenSets[idx].has(t));
    });
  });

  return Math.round((matched.length / recipeIngredients.length) * 100);
}
