# ÉcoPanier

Application Expo/React Native conçue pour réduire le gaspillage alimentaire. Elle centralise l’inventaire domestique, les dates d’expiration, les recettes compatibles et les circulaires.

## Fonctions présentes

- Authentification et synchronisation avec Supabase
- Inventaire avec catégories, quantités et dates d’expiration
- Capture ou sélection d’images
- Suggestions de recettes et compatibilité avec l’inventaire
- Consultation de circulaires
- Interface bilingue français/anglais et thèmes clair/sombre

## Stack vérifiée

- Expo 54.0.34
- React Native 0.81.5 et React 19.1
- TypeScript 5.9
- Supabase JS 2.97
- React Native Web 0.21

## Installation et vérification

```bash
npm ci
npx tsc --noEmit
npx expo export --platform web
npm start
```

Les intégrations Supabase, Spoonacular et Gemini nécessitent leurs variables d’environnement respectives. Aucune clé privée ne doit être ajoutée au dépôt.
