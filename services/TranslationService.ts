// services/TranslationService.ts
import { Alert } from 'react-native';

// Type pour les fournisseurs de traduction supportés
type TranslationProvider = 'google-free-tier' | 'deepl-free' | 'unofficial-google';

// Configuration
// Pour DeepL Free: Inscrivez-vous sur deepl.com/pro-api (Plan Free) et obtenez une clé
const DEEPL_API_KEY = ''; // Votre clé API DeepL (optionnel)
const GOOGLE_API_KEY = ''; // Votre clé API Google Cloud (optionnel)

// Langue cible par défaut (utilisée si non spécifiée)
const DEFAULT_TARGET_LANG = 'fr';

interface TranslationResult {
  translatedText: string;
  detectedSourceLanguage?: string;
}

/**
 * Service de traduction pour l'application.
 * Permet de traduire du contenu dynamique (comme les recettes Spoonacular).
 */
export const translationService = {
  /**
   * Traduit un texte vers la langue cible
   * @param text Le texte à traduire
   * @param targetLang La langue cible (par défaut 'fr')
   */
  async translate(text: string, targetLang: string = DEFAULT_TARGET_LANG): Promise<string> {
    if (!text) return '';
    
    // Si la langue cible est l'anglais et le texte semble être en anglais, retourner tel quel
    // (Ceci est une simplification, idéalement on détecterait la langue)
    if (targetLang === 'en' && /^[a-zA-Z\s.,?!'"0-9]+$/.test(text)) {
      return text;
    }

    try {
      // 1. Essayer DeepL si une clé est configurée (Meilleure qualité)
      if (DEEPL_API_KEY) {
        return await this.translateWithDeepL(text, targetLang);
      }
      
      // 2. Essayer Google Cloud si une clé est configurée
      if (GOOGLE_API_KEY) {
        return await this.translateWithGoogleCloud(text, targetLang);
      }

      // 3. Fallback: Utiliser l'API "gratuite" (Unofficial) de Google
      // Attention: Utiliser avec modération, peut être limité
      return await this.translateWithGoogleFree(text, targetLang);
      
    } catch (error) {
      console.warn('Erreur de traduction:', error);
      return text; // Retourner le texte original en cas d'erreur
    }
  },

  /**
   * Traduit un tableau de textes (plus efficace que des appels unitaires)
   */
  async translateArray(texts: string[], targetLang: string = DEFAULT_TARGET_LANG): Promise<string[]> {
    if (!texts.length) return [];
    
    // Pour l'instant, on fait des appels séquentiels ou parallèles simples
    // Les APIs officielles supportent souvent le batching, à optimiser si besoin
    try {
      const promises = texts.map(t => this.translate(t, targetLang));
      return await Promise.all(promises);
    } catch (error) {
      console.warn('Erreur de traduction en lot:', error);
      return texts;
    }
  },

  // --- Implémentations spécifiques ---

  async translateWithDeepL(text: string, targetLang: string): Promise<string> {
    const url = 'https://api-free.deepl.com/v2/translate';
    const params = new URLSearchParams();
    params.append('auth_key', DEEPL_API_KEY);
    params.append('text', text);
    params.append('target_lang', targetLang.toUpperCase());

    const response = await fetch(url, { method: 'POST', body: params as any });
    const data = await response.json();
    
    return data.translations?.[0]?.text || text;
  },

  async translateWithGoogleCloud(text: string, targetLang: string): Promise<string> {
    const url = `https://translation.googleapis.com/language/translate/v2?key=${GOOGLE_API_KEY}`;
    const response = await fetch(url, {
      method: 'POST',
      body: JSON.stringify({ q: text, target: targetLang }),
    });
    const data = await response.json();
    return data.data?.translations?.[0]?.translatedText || text;
  },

  // API "Google Translate" non officielle (via endpoint client)
  // Usage: Prototypage uniquement. Pas recommandé pour la prod intensive.
  async translateWithGoogleFree(text: string, targetLang: string): Promise<string> {
    // encodage URI nécessaire
    const encodedText = encodeURIComponent(text);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodedText}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    // Le format de réponse est un tableau de tableaux complexes
    // data[0] contient les segments traduits
    if (data && data[0]) {
      return data[0].map((segment: any) => segment[0]).join('');
    }
    
    return text;
  }
};
