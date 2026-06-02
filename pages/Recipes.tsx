import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import { RecipesProps, Recipe } from '../types';
import { useAppContext } from '../context/AppContext';
import { translations } from '../i18n/translations';
import GenerateRecipe from './GenerateRecipe';
import RecipeDetail from './RecipeDetail';
import { computeCompatibility } from '../utils/recipeCompatibility';
import { recipeService } from '../services/recipeService';
import { spoonacularService } from '../services/SpoonacularService';
import { getRecipeStyle } from '../utils/recipeDefaultImages';
import { stripHtml, parseHtmlSteps } from '../utils/parseHtml';

const COMPAT_FILTERS = [0, 25, 50, 75] as const;

// Module-level cache — persists for the entire app session (until closed)
let sessionSuggestedRecipes: Recipe[] = [];

const Recipes: React.FC<RecipesProps> = ({ inventory }) => {
  const { isDarkMode, language } = useAppContext();
  const t = translations[language];
  const [activeTab, setActiveTab] = useState<'suggested' | 'all'>('suggested');
  const [showGeneratePage, setShowGeneratePage] = useState(false);
  const [minCompatibility, setMinCompatibility] = useState<0 | 25 | 50 | 75>(0);
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [suggestedRecipes, setSuggestedRecipes] = useState<Recipe[]>(sessionSuggestedRecipes);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [imgErrors, setImgErrors] = useState<Set<string>>(new Set());

  useEffect(() => {
    recipeService.getSavedRecipes()
      .then(recipes => setSavedRecipes(recipes))
      .catch(() => {});
  }, []);

  // Auto-generate suggestions: all inventory sorted by urgency (expiring first)
  useEffect(() => {
    if (inventory.length === 0) return;
    // Skip if already fetched this session (cache populated) and not a manual refresh
    if (sessionSuggestedRecipes.length > 0 && refreshKey === 0) return;

    let cancelled = false;
    const fetchSuggestions = async () => {
      setLoadingSuggestions(true);
      setSuggestedRecipes([]);
      try {
        // Ingrédients triés par urgence d'expiration
        const sortedIngredients = [...inventory]
          .sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry)
          .map(i => i.name);

        const results = await spoonacularService.searchByIngredients(sortedIngredients, { language });
        const recipes: Recipe[] = [];
        for (const r of results.slice(0, 3)) {
          if (cancelled) break;
          try {
            const details = await spoonacularService.getRecipeById(r.id, { language });
            recipes.push({
              id: `spoon-${r.id}`,
              name: details.title,
              description: details.summary ? stripHtml(details.summary) : '',
              image: details.image,
              prepTime: details.readyInMinutes || 30,
              servings: details.servings,
              difficulty: 'Moyen' as const,
              ingredients: details.ingredients,
              steps: details.instructions ? parseHtmlSteps(details.instructions) : [],
              availableIngredients: r.usedIngredients?.length || 0,
              totalIngredients: (r.usedIngredients?.length || 0) + (r.missedIngredients?.length || 0),
              isSuggested: true,
            });
          } catch {}
        }
        if (!cancelled) {
          setSuggestedRecipes(recipes);
          sessionSuggestedRecipes = recipes;
        }
      } catch {}
      if (!cancelled) setLoadingSuggestions(false);
    };

    fetchSuggestions();
    return () => { cancelled = true; };
  }, [refreshKey, language]);

  const activeRecipes = activeTab === 'suggested' ? suggestedRecipes : savedRecipes;
  const recipesWithScore = activeRecipes
    .map(recipe => ({
      recipe,
      compatibility: computeCompatibility(recipe.ingredients, inventory),
    }))
    .filter(({ compatibility }) => compatibility >= minCompatibility)
    .sort((a, b) => b.compatibility - a.compatibility);

  const handleRecipesGenerated = (recipes: Recipe[]) => {
    setSavedRecipes(prev => {
      const existingIds = new Set(prev.map(r => r.id));
      const newRecipes = recipes.filter(r => !existingIds.has(r.id));
      return [...prev, ...newRecipes];
    });
    setShowGeneratePage(false);
  };

  if (selectedRecipe) {
    return (
      <RecipeDetail
        recipe={selectedRecipe}
        onBack={() => setSelectedRecipe(null)}
      />
    );
  }

  const mainContent = (
    <View style={[styles.container, isDarkMode && styles.darkContainer]}>
      <Header appName="EcoManger" />
      <ScrollView contentContainerStyle={[styles.content, isDarkMode && styles.darkContent]}>
        <View style={styles.header}>
          <Text style={[styles.title, isDarkMode && styles.darkTitle]}>{t.recipesTitle}</Text>
          <Text style={[styles.subtitle, isDarkMode && styles.darkSubtitle]}>{t.recipesSubtitle}</Text>
        </View>

        {/* Tabs */}
        <View style={[styles.tabs, isDarkMode && styles.darkTabs]}>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'suggested' && styles.tabActive, isDarkMode && styles.darkTab, activeTab === 'suggested' && isDarkMode && styles.darkTabActive]}
            onPress={() => setActiveTab('suggested')}
          >
            <Ionicons name="sparkles" size={14} color={activeTab === 'suggested' ? '#fff' : isDarkMode ? '#6b7280' : '#6b7280'} />
            <Text style={[styles.tabText, activeTab === 'suggested' && styles.tabTextActive, isDarkMode && styles.darkTabText, activeTab === 'suggested' && isDarkMode && styles.darkTabTextActive]}>{t.suggested}</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'all' && styles.tabActive, isDarkMode && styles.darkTab, activeTab === 'all' && isDarkMode && styles.darkTabActive]}
            onPress={() => setActiveTab('all')}
          >
            <Text style={[styles.tabText, activeTab === 'all' && styles.tabTextActive, isDarkMode && styles.darkTabText, activeTab === 'all' && isDarkMode && styles.darkTabTextActive]}>{t.all}</Text>
          </TouchableOpacity>
        </View>

        {/* Chef IA card — present in both tabs, content adapts */}
        <View style={[styles.aiCard, isDarkMode && styles.darkAiCard]}>
          <View style={styles.aiHeader}>
            <Ionicons name="sparkles" size={20} color="#00C8B4" />
            <Text style={[styles.aiTitle, isDarkMode && styles.darkAiTitle]}>Assistant culinaire</Text>
          </View>
          {activeTab === 'suggested' ? (
            <>
              <Text style={[styles.aiDesc, isDarkMode && styles.darkAiDesc]}>
                {inventory.filter(i => i.status === 'urgent' || i.status === 'soon').length > 0
                  ? `${inventory.filter(i => i.status === 'urgent' || i.status === 'soon').length} aliment(s) expirent bientôt — recettes suggérées automatiquement en priorité.`
                  : `Recettes générées automatiquement à partir de vos ${inventory.length} ingrédients.`}
              </Text>
              <TouchableOpacity
                style={styles.aiButton}
                onPress={() => setShowGeneratePage(true)}
                disabled={loadingSuggestions}
              >
                {loadingSuggestions ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Ionicons name="sparkles" size={16} color="#fff" />
                    <Text style={styles.aiButtonText}>Rechercher une recette</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={[styles.aiDesc, isDarkMode && styles.darkAiDesc]}>
                Choisissez vos ingrédients parmi votre inventaire et laissez le Chef IA vous proposer des recettes personnalisées.
              </Text>
              <TouchableOpacity
                style={styles.aiButton}
                onPress={() => setShowGeneratePage(true)}
              >
                <Text style={styles.aiButtonText}>Rechercher une recette</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Filtres de compatibilité */}
        <View style={styles.filterRow}>
          {COMPAT_FILTERS.map(level => (
            <TouchableOpacity
              key={level}
              style={[styles.filterChip, minCompatibility === level && styles.filterChipActive, isDarkMode && styles.darkFilterChip, minCompatibility === level && isDarkMode && styles.darkFilterChipActive]}
              onPress={() => setMinCompatibility(level)}
            >
              <Text style={[styles.filterChipText, minCompatibility === level && styles.filterChipTextActive]}>
                {level === 0 ? t.all : `${level}%+`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recipe List */}
        <View style={styles.list}>
          {activeTab === 'suggested' && loadingSuggestions ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#00C8B4" />
              <Text style={[styles.loadingText, isDarkMode && { color: '#9ca3af' }]}>
                Recherche de recettes pour vos ingrédients...
              </Text>
            </View>
          ) : activeTab === 'suggested' && inventory.length === 0 ? (
            <View style={styles.emptyFilter}>
              <Ionicons name="basket-outline" size={48} color={isDarkMode ? '#374151' : '#d1d5db'} />
              <Text style={[styles.emptyFilterText, isDarkMode && styles.darkTitle]}>Inventaire vide</Text>
              <Text style={[styles.emptyFilterText, { fontSize: 13, opacity: 0.7 }]}>
                Ajoutez des aliments pour obtenir des suggestions automatiques
              </Text>
            </View>
          ) : activeTab === 'all' && savedRecipes.length === 0 ? (
            <View style={styles.emptyFilter}>
              <Ionicons name="restaurant-outline" size={48} color={isDarkMode ? '#374151' : '#d1d5db'} />
              <Text style={[styles.emptyFilterText, isDarkMode && styles.darkTitle]}>{t.noRecipesYet}</Text>
              <Text style={[styles.emptyFilterText, isDarkMode && styles.darkTitle, { fontSize: 13, marginTop: 4, opacity: 0.7 }]}>{t.noRecipesYetDesc}</Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowGeneratePage(true)}>
                <Ionicons name="sparkles" size={16} color="#fff" />
                <Text style={styles.emptyBtnText}>{t.generateWithInventory}</Text>
              </TouchableOpacity>
            </View>
          ) : recipesWithScore.length === 0 ? (
            <View style={styles.emptyFilter}>
              <Ionicons name="filter-outline" size={40} color={isDarkMode ? '#374151' : '#e5e7eb'} />
              <Text style={[styles.emptyFilterText, isDarkMode && styles.darkTitle]}>
                {t.noRecipesYet} ({minCompatibility}%+)
              </Text>
            </View>
          ) : (
            recipesWithScore.map(({ recipe, compatibility }) => (
              <View key={recipe.id} style={styles.card}>
                <View style={styles.imageContainer}>
                  {(() => {
                    const rs = getRecipeStyle(recipe.name, recipe.ingredients);
                    const showPlaceholder = !recipe.image || imgErrors.has(recipe.id);
                    return showPlaceholder ? (
                      <View style={[styles.imagePlaceholder, { backgroundColor: isDarkMode ? rs.darkBgColor : rs.bgColor }]}>
                        <Text style={styles.placeholderEmoji}>{rs.emoji}</Text>
                      </View>
                    ) : (
                      <Image
                        source={{ uri: recipe.image }}
                        style={styles.image}
                        onError={() => setImgErrors(prev => new Set(prev).add(recipe.id))}
                      />
                    );
                  })()}
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{compatibility}% compatible</Text>
                  </View>
                  {recipe.isSaved && (
                    <View style={styles.savedBadge}>
                      <Ionicons name="bookmark" size={12} color="#fff" />
                      <Text style={styles.savedBadgeText}>{t.savedRecipe}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.cardBody}>
                  <Text style={[styles.cardTitle, isDarkMode && styles.darkCardTitle]}>{recipe.name}</Text>
                  <Text style={[styles.cardDesc, isDarkMode && styles.darkCardDesc]} numberOfLines={2}>{recipe.description}</Text>

                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <Ionicons name="time-outline" size={14} color="#9ca3af" />
                      <Text style={[styles.metaText, isDarkMode && styles.darkMetaText]}>{recipe.prepTime} min</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Ionicons name="people-outline" size={14} color="#9ca3af" />
                      <Text style={[styles.metaText, isDarkMode && styles.darkMetaText]}>{recipe.servings} pers.</Text>
                    </View>
                    <View style={[styles.difficultyBadge, isDarkMode && styles.darkDifficultyBadge]}>
                      <Text style={[styles.difficultyText, isDarkMode && styles.darkDifficultyText]}>{recipe.difficulty}</Text>
                    </View>
                  </View>

                  <View style={styles.progressContainer}>
                    <View style={styles.progressHeader}>
                      <Text style={[styles.progressLabel, isDarkMode && styles.darkProgressLabel]}>Compatibilité</Text>
                      <Text style={[styles.progressValue, { color: compatibility > 50 ? '#00C8B4' : '#9ca3af' }]}>
                        {compatibility}%
                      </Text>
                    </View>
                    <View style={[styles.track, isDarkMode && styles.darkTrack]}>
                      <View style={[styles.bar, { width: `${compatibility}%` }]} />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.actionButton, isDarkMode && styles.darkActionButton]}
                    onPress={() => setSelectedRecipe(recipe)}
                  >
                    <Ionicons name="book-outline" size={16} color="#fff" />
                    <Text style={styles.actionButtonText}>Voir la recette</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

    </View>
  );

  // Page de génération de recette
  if (showGeneratePage) {
    return (
      <GenerateRecipe
        inventory={inventory}
        onBack={() => setShowGeneratePage(false)}
        onRecipesGenerated={handleRecipesGenerated}
      />
    );
  }

  return mainContent;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  darkContainer: {
    backgroundColor: '#111827',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  darkContent: {
    backgroundColor: '#111827',
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
  },
  darkTitle: {
    color: '#fff',
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  darkSubtitle: {
    color: '#d1d5db',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 4,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  darkTabs: {
    backgroundColor: '#1f2937',
    borderColor: '#374151',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  darkTab: {
    backgroundColor: '#1f2937',
  },
  tabActive: {
    backgroundColor: '#111827',
  },
  darkTabActive: {
    backgroundColor: '#00C8B4',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  darkTabText: {
    color: '#9ca3af',
  },
  tabTextActive: {
    color: '#fff',
  },
  darkTabTextActive: {
    color: '#fff',
  },
  aiCard: {
    backgroundColor: '#ecfdf5',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#d1fae5',
  },
  darkAiCard: {
    backgroundColor: '#1f2937',
    borderColor: '#374151',
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#065f46',
  },
  darkAiTitle: {
    color: '#00C8B4',
  },
  aiDesc: {
    fontSize: 13,
    color: '#047857',
    marginBottom: 16,
    lineHeight: 20,
  },
  darkAiDesc: {
    color: '#9ca3af',
  },
  aiButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#00C8B4',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  aiButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  suggestedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ecfdf5',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#d1fae5',
  },
  darkSuggestedBar: {
    backgroundColor: '#1f2937',
    borderColor: '#374151',
  },
  suggestedBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  suggestedBarText: {
    fontSize: 12,
    color: '#065f46',
    fontWeight: '500',
    flexShrink: 1,
  },
  darkSuggestedBarText: {
    color: '#9ca3af',
  },
  refreshBtn: {
    padding: 4,
    marginLeft: 8,
  },
  generateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  darkGenerateCard: {
    backgroundColor: '#1f2937',
    borderColor: '#374151',
  },
  generateCardText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  darkGenerateCardText: {
    color: '#fff',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  darkFilterChip: {
    backgroundColor: '#1f2937',
    borderColor: '#374151',
  },
  filterChipActive: {
    backgroundColor: '#111827',
    borderColor: '#111827',
  },
  darkFilterChipActive: {
    backgroundColor: '#00C8B4',
    borderColor: '#00C8B4',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  emptyFilter: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  emptyFilterText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#00C8B4',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginTop: 8,
  },
  emptyBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  list: {
    gap: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  imageContainer: {
    height: 180,
    backgroundColor: '#e5e7eb',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderEmoji: {
    fontSize: 64,
  },
  badge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  savedBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#00C8B4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  savedBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  cardBody: {
    padding: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  darkCardTitle: {
    color: '#fff',
  },
  cardDesc: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  darkCardDesc: {
    color: '#9ca3af',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  darkMetaText: {
    color: '#9ca3af',
  },
  difficultyBadge: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  darkDifficultyBadge: {
    backgroundColor: '#374151',
  },
  difficultyText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#4b5563',
  },
  darkDifficultyText: {
    color: '#d1d5db',
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
  },
  darkProgressLabel: {
    color: '#6b7280',
  },
  progressValue: {
    fontSize: 10,
    fontWeight: '700',
  },
  darkProgressValue: {
    fontWeight: '700',
  },
  track: {
    height: 6,
    backgroundColor: '#f3f4f6',
    borderRadius: 3,
    overflow: 'hidden',
  },
  darkTrack: {
    backgroundColor: '#374151',
  },
  bar: {
    height: '100%',
    backgroundColor: '#00C8B4',
    borderRadius: 3,
  },
  actionButton: {
    backgroundColor: '#111827',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
  },
  darkActionButton: {
    backgroundColor: '#00C8B4',
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  darkModalContainer: {
    backgroundColor: '#111827',
  },
  modalImage: {
    width: '100%',
    height: 300,
    backgroundColor: '#111827',
  },
  closeBtn: {
    position: 'absolute',
    top: 40,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.1)',
    padding: 8,
    borderRadius: 20,
    zIndex: 10,
  },
  emptyModalContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginTop: 24,
    textAlign: 'center',
  },
  darkEmptyModalTitle: {
    color: '#fff',
  },
  emptyModalSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 8,
    textAlign: 'center',
  },
  darkEmptyModalSubtitle: {
    color: '#9ca3af',
  },
  modalContent: {
    padding: 24,
    marginTop: -24,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalHeader: {
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  modalMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalMetaText: {
    color: '#6b7280',
    fontWeight: '600',
  },
  dot: {
    color: '#d1d5db',
  },
  modalDesc: {
    fontSize: 16,
    color: '#4b5563',
    lineHeight: 24,
    marginBottom: 32,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  ingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00C8B4',
    marginRight: 12,
  },
  ingText: {
    fontSize: 16,
    color: '#374151',
  },
  stepRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  stepNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  stepNumText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  stepText: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
  },
});

export default Recipes;