import { translationService } from './TranslationService';

const SPOONACULAR_API_KEY = process.env.EXPO_PUBLIC_SPOONACULAR_API_KEY ?? '';
const BASE_URL = 'https://api.spoonacular.com'

// Dictionnaire de traduction français -> anglais pour les ingrédients courants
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

// Fonction pour traduire un ingrédient en anglais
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
  // Rechercher par ingrédients
  async searchByIngredients(ingredients: string[], options?: SearchOptions): Promise<Recipe[]> {
    const targetLang = options?.language || 'fr';
    // Traduire les ingrédients en anglais
    const translatedIngredients = ingredients.map(ing => translateIngredient(ing));
    console.log('Ingrédients originaux:', ingredients);
    console.log('Ingrédients traduits:', translatedIngredients);
    
    const url = `${BASE_URL}/recipes/findByIngredients?ingredients=${translatedIngredients.join(',')}&number=3`;
    console.log('Spoonacular URL:', url);
    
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
    console.log('Spoonacular raw response:', data);
    
    if (!Array.isArray(data)) {
      console.error('Expected array but got:', typeof data, data);
      throw new Error('Invalid response format from Spoonacular API');
    }
    
    // Construction des objets
    const recipes = data.map((r: any) => ({
      id: r.id,
      title: r.title, // Sera traduit ci-dessous
      image: r.image,
      usedIngredients: r.usedIngredients?.map((i: any) => i.name) || [],
      missedIngredients: r.missedIngredients?.map((i: any) => i.name) || [],
    }));

    // Traduire les titres pour l'affichage liste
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

  // Rechercher par mot-clé
  async searchRecipes(query: string, options?: SearchOptions): Promise<Recipe[]> {
    const targetLang = options?.language || 'fr';
    // Traduire le mot clé en anglais si nécessaire (Spoonacular attend de l'anglais)
    let translatedQuery = query;
    if (targetLang !== 'en') {
       // TODO: Idéalement il faudrait traduire la requête VERS l'anglais pour la recherche
       // Mais pour l'instant on laisse tel quel ou on implémente une traduction inverse simple
    }

    const url = `${BASE_URL}/recipes/complexSearch?query=${translatedQuery}&number=10`;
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

    // Traduire les titres trouvés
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

  // Obtenir les détails d'une recette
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

    // Traduction (en parallèle pour la vitesse)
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
        ingredients: ingredientsTr, // Liste traduite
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

  // Recettes aléatoires
  async getRandomRecipes(number: number = 5): Promise<Recipe[]> {
    const response = await fetch(
      `${BASE_URL}/recipes/random?number=${number}&apiKey=${SPOONACULAR_API_KEY}`
    )
    const data = await response.json()
    return data.recipes.map((r: any) => ({
      id: r.id,
      title: r.title,
      image: r.image,
      readyInMinutes: r.readyInMinutes,
      servings: r.servings,
    }))
  },
}