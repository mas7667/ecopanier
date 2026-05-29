# CLAUDE.md — EcoPanier

> Gestionnaire de garde-manger intelligent et assistant culinaire  
> Projet de fin d'études (ESP) — 420-VC8-LP | Cégep de La Pocatière  
> Étudiant : Fily Sara KEITA | Superviseur : Michel Pelletier

---

## Vue d'ensemble du projet

EcoPanier est une application mobile native (iOS/Android) visant à **réduire le gaspillage alimentaire** et **optimiser le budget d'épicerie**. Elle combine scan de codes-barres, OCR pour les dates de péremption, suggestions de recettes par IA, et (optionnellement) consultation de circulaires locales.

---

## Stack technologique

| Couche | Technologie | Notes |
|---|---|---|
| Mobile | React Native | iOS + Android avec une seule base de code. Flutter/Dart est l'alternative. |
| Backend / BDD | Supabase (PostgreSQL) | Auth, inventaire, cache recettes |
| Scan code-barres | `mobile_scanner` | Formats EAN/UPC |
| OCR dates | `google_ml_kit_text_recognition` | Post-traitement Regex requis |
| API produits | Open Food Facts | Base ouverte, gratuite |
| API recettes | Modèle IA entraîné ou Agent IA (fallback : Spoonacular) | Données d'entraînement sur Kaggle |
| API circulaires | Mock data / scraping (exploratoire) | Aucune API publique disponible |
| Design | Figma | Maquettes UI |
| Dev tools | VS Code, Git/GitHub, Postman | |

---

## Architecture des modules

```
EcoPanier/
├── module-inventaire/       # Scan code-barres + CRUD Supabase + appel Open Food Facts
├── module-ocr/              # Caméra → ML Kit → Regex dates → correction manuelle
├── module-recettes/         # Modèle IA / Agent IA → suggestions selon ingrédients dispo
├── module-notifications/    # Rappels de péremption (logique de seuil)
├── module-circulaires/      # (Exploratoire) Rabais épiciers ou mock data
└── shared/                  # Auth Supabase, composants UI communs, types
```

---

## Conventions de code

- **Langue du code** : anglais (variables, fonctions, commentaires)
- **Langue de l'UI et de la documentation** : français
- **Nommage** : `camelCase` pour les variables/fonctions, `PascalCase` pour les composants React Native
- **Gestion de l'asynchronisme** : `async/await` (pas de `.then()` chaîné)
- **Gestion des erreurs** : toujours wrapper les appels API dans un `try/catch` avec message utilisateur lisible
- **Git** : commits en français, préfixés (`feat:`, `fix:`, `docs:`, `test:`, `chore:`)

---

## Points techniques critiques

### OCR — Dates de péremption
- ML Kit retourne du texte brut : appliquer une Regex pour extraire les dates
- Formats canadiens attendus : `2025 MR 15`, `MAR 2025`, `2025-03-15`, etc.
- **Toujours** proposer à l'utilisateur de corriger manuellement si l'OCR échoue
- Ne jamais bloquer l'ajout d'un produit sur un échec OCR

### Codes-barres — Produits introuvables
- Si Open Food Facts ne retourne rien → afficher un formulaire d'ajout manuel
- Stocker les produits inconnus dans Supabase pour enrichissement futur

### Module Circulaires (MVP)
- Ne pas dépendre d'un scraper instable pour le rendu final
- Stratégie de repli : mock data statique ou saisie manuelle de prix
- Si scraping tenté : une seule bannière ciblée (ex : IGA ou Metro)

### Modèle IA — Recettes
- Si le modèle entraîné sur Kaggle n'est pas satisfaisant → fallback sur l'API Spoonacular
- Toujours filtrer les suggestions sur les ingrédients **proches de la péremption** en priorité

---

## Planification (rappel)

| Phase | Semaines | Durée |
|---|---|---|
| Analyse, maquettes Figma, MCD/MLD | 1–3 | ~15h |
| Développement cœur (Scan + Inventaire) | 4–7 | ~30h |
| Fonctionnalités avancées (OCR + Recettes) | 8–10 | ~25h |
| Notifications + Module Circulaires (MVP) | 11–12 | ~15h |
| Tests, optimisation, rapport final | 13–15 | ~25h |
| **Total estimé** | | **~110h** |

---

## Risques et stratégies

| Risque | Niveau | Stratégie |
|---|---|---|
| OCR — formats de dates variés | 🔴 Élevé | Correction manuelle toujours disponible |
| Absence d'API circulaires publiques | 🔴 Élevé | Mock data ou saisie manuelle pour le MVP |
| Modèle IA — recettes inadaptées | 🟡 Moyen | Fallback sur Spoonacular API |
| Produit non trouvé dans Open Food Facts | 🟡 Moyen | Formulaire d'ajout manuel |

---

## Commandes utiles (à adapter selon la structure du projet)

```bash
# Installer les dépendances
npm install

# Lancer l'app en dev
npx expo start          # si Expo
npx react-native run-android
npx react-native run-ios

# Tests
npm test

# Linter
npm run lint
```

---

## Ressources clés

- [Open Food Facts API](https://world.openfoodfacts.org/data)
- [Google ML Kit — Text Recognition](https://developers.google.com/ml-kit/vision/text-recognition)
- [Supabase Docs](https://supabase.com/docs)
- [React Native Docs](https://reactnative.dev/docs/getting-started)
- [mobile_scanner package](https://pub.dev/packages/mobile_scanner)
- [Spoonacular API](https://spoonacular.com/food-api) (fallback recettes)
- [Kaggle Datasets](https://www.kaggle.com/) (données d'entraînement modèle)

---

## Instructions pour Claude (assistant IA)

- Ce projet est un **projet scolaire individuel** en contexte cégep (DEC Informatique 420.A0)
- Prioriser la **simplicité et la lisibilité** du code sur l'optimisation prématurée
- Toujours proposer des solutions **sans coût** (tiers gratuits uniquement)
- Quand une fonctionnalité est marquée *exploratoire*, suggérer d'abord le **MVP minimum viable**
- Pour les suggestions de code React Native, utiliser les hooks fonctionnels (`useState`, `useEffect`, etc.)
- Les réponses peuvent être en **français**
