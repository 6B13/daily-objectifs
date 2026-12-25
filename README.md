# Daily et objectifs

Appli web installable (PWA) : journal alimentaire avec calories et macros, analyse de photos par Claude, scan de code-barres (Open Food Facts), objectifs du jour, calendrier et bilan.

- `public/` : le site à héberger (GitHub Pages).
- `src/` : modules TypeScript (Claude, scan), compilés dans `public/lib.js` avec `npm run build`.

Les données restent sur le téléphone (localStorage). La clé API Anthropic est saisie dans les réglages de l'appli et n'est jamais dans ce dépôt.
