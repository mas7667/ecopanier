import { supabase } from './supabaseClient';
import { Recipe } from '../types';

async function getUserId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Non authentifié');
  return user.id;
}

function rowToRecipe(row: any): Recipe {
  return {
    id: row.recipe_id,
    name: row.name,
    description: row.description ?? '',
    image: row.image ?? undefined,
    prepTime: row.prep_time ?? 30,
    servings: row.servings ?? undefined,
    difficulty: (row.difficulty as Recipe['difficulty']) ?? 'Moyen',
    ingredients: Array.isArray(row.ingredients) ? row.ingredients : [],
    steps: Array.isArray(row.steps) ? row.steps : [],
    availableIngredients: row.available_ingredients ?? undefined,
    totalIngredients: row.total_ingredients ?? undefined,
    isSaved: true,
  };
}

export const recipeService = {
  async saveRecipe(recipe: Recipe): Promise<void> {
    const user_id = await getUserId();
    const { error } = await supabase.from('saved_recipes').upsert(
      {
        user_id,
        recipe_id: recipe.id,
        name: recipe.name,
        description: recipe.description,
        image: recipe.image ?? null,
        prep_time: recipe.prepTime,
        servings: recipe.servings ?? null,
        difficulty: recipe.difficulty,
        ingredients: recipe.ingredients,
        steps: recipe.steps ?? [],
        available_ingredients: recipe.availableIngredients ?? null,
        total_ingredients: recipe.totalIngredients ?? null,
      },
      { onConflict: 'user_id,recipe_id' }
    );
    if (error) throw error;
  },

  async unsaveRecipe(recipeId: string): Promise<void> {
    const user_id = await getUserId();
    const { error } = await supabase
      .from('saved_recipes')
      .delete()
      .eq('user_id', user_id)
      .eq('recipe_id', recipeId);
    if (error) throw error;
  },

  async getSavedRecipes(): Promise<Recipe[]> {
    const user_id = await getUserId();
    const { data, error } = await supabase
      .from('saved_recipes')
      .select('*')
      .eq('user_id', user_id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(rowToRecipe);
  },

  async isSaved(recipeId: string): Promise<boolean> {
    const user_id = await getUserId();
    const { count, error } = await supabase
      .from('saved_recipes')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user_id)
      .eq('recipe_id', recipeId);
    if (error) return false;
    return (count ?? 0) > 0;
  },

  async upsertRating(recipeId: string, rating: number, comment: string): Promise<void> {
    const user_id = await getUserId();
    const { error } = await supabase.from('recipe_ratings').upsert(
      {
        user_id,
        recipe_id: recipeId,
        rating,
        comment,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,recipe_id' }
    );
    if (error) throw error;
  },

  async getRating(recipeId: string): Promise<{ rating: number; comment: string } | null> {
    const user_id = await getUserId();
    const { data, error } = await supabase
      .from('recipe_ratings')
      .select('rating, comment')
      .eq('user_id', user_id)
      .eq('recipe_id', recipeId)
      .single();
    if (error || !data) return null;
    return { rating: data.rating ?? 0, comment: data.comment ?? '' };
  },
};
