// Catégories d'aliments — correspondent exactement à l'enum category_type dans Supabase.
// "Toutes" est uniquement un filtre d'affichage, pas une valeur stockée.
export const CATEGORIES = [
  'Toutes',
  'Fruits', 'Légumes', 'Viandes', 'Poissons',
  'Produits laitiers', 'Boulangerie', 'Céréales',
  'Condiments', 'Boissons', 'Surgelés', 'Conserves', 'Autres',
];

// Unités de mesure — correspondent à l'enum unit_type dans Supabase.
export const UNITS = ['unité', 'unités', 'kg', 'g', 'L', 'ml', 'tasse', 'c. à soupe', 'c. à café', 'pincée', 'tranche'];
