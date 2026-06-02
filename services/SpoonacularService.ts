import { translationService } from './TranslationService';

const SPOONACULAR_API_KEY = process.env.EXPO_PUBLIC_SPOONACULAR_API_KEY ?? '';
const BASE_URL = 'https://api.spoonacular.com'

// Table de correspondance pour les ingrédients courants, car Spoonacular n'accepte que l'anglais.
// La traduction complète passe par TranslationService, mais ce dictionnaire couvre les cas fréquents sans appel réseau.
const ingredientTranslations: { [key: string]: string } = {
  // Produits laitiers
  'lait': 'milk',
  'lait 2%': 'milk',
  'fromage': 'cheese',
  'beurre': 'butter',
  'yaourt': 'yogurt',
  'yogourt': 'yogurt',
  'crème': 'cream',
  
  // Viandes
  'poulet': 'chicken',
  'poulet entier': 'whole chicken',
  'boeuf': 'beef',
  'porc': 'pork',
  'agneau': 'lamb',
  'dinde': 'turkey',
  
  // Légumes
  'carottes': 'carrots',
  'tomates': 'tomatoes',
  'oignons': 'onions',
  'ail': 'garlic',
  'pommes de terre': 'potatoes',
  'salade': 'lettuce',
  'épinards': 'spinach',
  'brocoli': 'broccoli',
  'courgettes': 'zucchini',
  'poivrons': 'peppers',
  
  // Fruits
  'pommes': 'apples',
  'bananes': 'bananas',
  'oranges': 'oranges',
  'fraises': 'strawberries',
  'raisins': 'grapes',
  
  // Pain et céréales
  'pain': 'bread',
  'pain de blé entier': 'whole wheat bread',
  'riz': 'rice',
  'pâtes': 'pasta',
  'farine': 'flour',
  
  // Autres
  'oeufs': 'eggs',
  'œufs': 'eggs',
  'sucre': 'sugar',
  'sel': 'salt',
  'huile': 'oil',
};

// Retourne la traduction anglaise d'un ingrédient si elle existe dans le dictionnaire local,
// sinon renvoie l'ingrédient tel quel (TranslationService prendra le relais pour les cas inconnus).
function translateIngredient(ingredient: string): string {
  const lowerIngredient = ingredient.toLowerCase().trim();
  return ingredientTranslations[lowerIngredient] || ingredient;
}

export interface Recipe {
  id: number
  title: string
  image: string
  readyInMinutes?: number
  servings?: number
  usedIngredients?: string[]
  missedIngredients?: string[]
}

export interface RecipeDetails extends Recipe {
  instructions: string
  ingredients: string[]
  summary: string
  sourceUrl?: string
  diets?: string[]
}

interface SearchOptions {
  language?: string;
}

export const spoonacularService = {
  // Recherche des recettes réalisables avec les ingrédients fournis (triés par urgence d'expiration côté appelant).
  // Les noms sont traduits vers le français après réception de la réponse.
  async searchByIngredients(ingredients: string[], options?: SearchOptions): Promise<Recipe[]> {
    const targetLang = options?.language || 'fr';
    const translatedIngredients = ingredients.map(ing => translateIngredient(ing));
    const url = `${BASE_URL}/recipes/findByIngredients?ingredients=${translatedIngredients.join(',')}&number=3`;
    
    const response = await fetch(url, {
      headers: {
        'x-api-key': SPOONACULAR_API_KEY,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Spoonacular error response:', errorText);
      throw new Error(`Spoonacular API error: ${response.status} - ${errorText}`);
    }
    
    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error('Invalid response format from Spoonacular API');
    }

    const recipes = data.map((r: any) => ({
      id: r.id,
      title: r.title, // Sera traduit ci-dessous
      image: r.image,
      usedIngredients: r.usedIngredients?.map((i: any) => i.name) || [],
      missedIngredients: r.missedIngredients?.map((i: any) => i.name) || [],
    }));

    try {
        const titles = await translationService.translateArray(recipes.map((r: any) => r.title), targetLang);
        recipes.forEach((r: any, index: number) => {
            if (titles[index]) r.title = titles[index];
        });
    } catch (e) {
        console.warn('Erreur traduction titres:', e);
    }

    return recipes;
  },

  // Recherche de recettes par mot-clé libre. Spoonacular retourne les titres en anglais,
  // qui sont ensuite traduits vers la langue de l'utilisateur.
  async searchRecipes(query: string, options?: SearchOptions): Promise<Recipe[]> {
    const targetLang = options?.language || 'fr';
    const url = `${BASE_URL}/recipes/complexSearch?query=${query}&number=10`;
    const response = await fetch(url, {
      headers: {
        'x-api-key': SPOONACULAR_API_KEY,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`Spoonacular API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.results || !Array.isArray(data.results)) {
      throw new Error('Invalid response format from Spoonacular API');
    }
    
    const recipes = data.results.map((r: any) => ({
      id: r.id,
      title: r.title,
      image: r.image,
    }));

    try {
        const titles = await translationService.translateArray(recipes.map((r: any) => r.title), targetLang);
        recipes.forEach((r: any, index: number) => {
            if (titles[index]) r.title = titles[index];
        });
    } catch (e) {
        console.warn('Erreur traduction titres:', e);
    }
    
    return recipes;
  },

  // Récupère les détails complets d'une recette (titre, résumé, ingrédients, instructions)
  // et traduit l'ensemble en parallèle pour minimiser le temps d'attente.
  async getRecipeById(id: number, options?: SearchOptions): Promise<RecipeDetails> {
    const targetLang = options?.language || 'fr';
    const url = `${BASE_URL}/recipes/${id}/information`;
    const response = await fetch(url, {
      headers: {
        'x-api-key': SPOONACULAR_API_KEY,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`Spoonacular API error: ${response.status}`);
    }
    
    const r = await response.json();

    try {
      const [titleTr, summaryTr, instructionsTr, ingredientsTr] = await Promise.all([
        translationService.translate(r.title, targetLang),
        translationService.translate(r.summary?.replace(/<[^>]*>/g, '') || '', targetLang),
        translationService.translate(r.instructions || '', targetLang),
        translationService.translateArray(r.extendedIngredients?.map((i: any) => i.original) || [], targetLang)
      ]);

      return {
        id: r.id,
        title: titleTr,
        image: r.image,
        readyInMinutes: r.readyInMinutes,
        servings: r.servings,
        instructions: instructionsTr,
        ingredients: ingredientsTr,
        summary: summaryTr,
        sourceUrl: r.sourceUrl,
        diets: r.diets,
      }
    } catch (e) {
      console.warn('Erreur de traduction:', e);
      return {
        id: r.id,
        title: r.title,
        image: r.image,
        readyInMinutes: r.readyInMinutes,
        servings: r.servings,
        instructions: r.instructions || '',
        ingredients: r.extendedIngredients?.map((i: any) => i.original) || [],
        summary: r.summary?.replace(/<[^>]*>/g, '') || '',
        sourceUrl: r.sourceUrl,
        diets: r.diets,
      }
    }
  },

}