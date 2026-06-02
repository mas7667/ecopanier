import { Recipe } from '../types';

const HF_SPACE_URL = (process.env.EXPO_PUBLIC_HF_SPACE_URL ?? '').replace(/\/$/, '');

interface RawRecipe {
  id: string;
  name: string;
  description: string;
  prepTime: number;
  servings: number;
  difficulty: string;
  ingredients: string[];
  steps: string[];
  image?: string | null;
}

function toRecipe(r: RawRecipe): Recipe {
  return {
    id: `ai-${r.id}`,
    name: r.name,
    description: r.description,
    image: r.image ?? undefined,
    prepTime: r.prepTime,
    servings: r.servings,
    difficulty: (['Facile', 'Moyen', 'Difficile'] as const).includes(
      r.difficulty as Recipe['difficulty']
    )
      ? (r.difficulty as Recipe['difficulty'])
      : 'Moyen',
    ingredients: r.ingredients,
    steps: r.steps,
    isSuggested: true,
  };
}

export const aiRecipeService = {
  isConfigured(): boolean {
    return Boolean(HF_SPACE_URL);
  },

  async generateRecipes(
    ingredients: string[],
    options: { language?: string; count?: number } = {}
  ): Promise<Recipe[]> {
    if (!HF_SPACE_URL) throw new Error('EXPO_PUBLIC_HF_SPACE_URL non défini dans .env');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90_000); // 90s — cold start HF

    try {
      const res = await fetch(`${HF_SPACE_URL}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredients,
          language: options.language ?? 'fr',
          count: options.count ?? 5,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const msg = await res.text().catch(() => String(res.status));
        throw new Error(`API IA: ${msg}`);
      }

      const data = await res.json();
      return (data.recipes as RawRecipe[]).map(toRecipe);
    } finally {
      clearTimeout(timer);
    }
  },
};
