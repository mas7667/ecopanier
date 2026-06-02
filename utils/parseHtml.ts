// Spoonacular renvoie ses descriptions et instructions sous forme de HTML brut.
// Ces deux fonctions nettoient ce HTML pour un affichage lisible dans l'application.

// Supprime toutes les balises HTML et décode les entités courantes (ex : &amp; → &).
export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#\d+;/g, '')
    .trim();
}

// Convertit une liste HTML (<ol><li>…</li></ol>) en tableau de chaînes,
// en utilisant les balises </li> comme séparateurs avant de supprimer le HTML restant.
export function parseHtmlSteps(html: string): string[] {
  return html
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#\d+;/g, '')
    .split('\n')
    .map(s => s.trim())
    .filter(s => s.length > 0);
}
