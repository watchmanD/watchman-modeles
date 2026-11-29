# Watchman Studio — catalogue de modèles

Ce dépôt est le **catalogue en ligne** du plugin Photoshop « Watchman Studio » (affiches d'église).
Le plugin lit `catalogue.json` sur `https://raw.githubusercontent.com/watchmanD/watchman-modeles/main/catalogue.json`
et télécharge les nouveaux dossiers de `modeles/`. Tout ce qui est poussé sur `main` arrive chez les utilisateurs.

## Organisation

- `modeles/<id>/` : `modele.psd`, `modele.json`, `apercu.jpg` — un dossier par modèle (généré, ne pas éditer à la main).
- `generateur/series/AAAA-MM-JJ-x.js` : la **source** des modèles, une série par fichier (tableau de modèles).
- `generateur/build.js` : construit une série → `modeles/<id>/`, `apercus/<serie>.png`, puis `catalogue.json`.
- `generateur/catalogue.js` : reconstruit `catalogue.json` seul.
- `polices/` et `polices-watchman.zip` : les polices à installer une fois (licence OFL).

## Ajouter des modèles

```bash
cd generateur && npm install          # une fois par session
node build.js series/2026-12-01-a.js  # refuse un id existant ; --remplacer pour reconstruire
```

Puis regarder `apercus/<serie>.png` (Read) et corriger tout chevauchement avant de pousser.

## Règles de conception (style « affiche gospel américaine », inspiré de churchflow-six.vercel.app)

Ne jamais copier une affiche existante (textes, compositions, logos, noms réels) : reprendre seulement le style.

- Format 1080 × 1350 px. Calques listés du bas vers le haut. Prendre exemple sur les séries existantes.
- Fond toujours éclatant : `fond` (foncé) + au moins une `lueur` (`fond2`, souvent aussi `accent2`), puis des effets :
  `rayons`, `halo`, `reflets`, `etincelles`, `bokeh`, `fumee` (nuages), `projecteurs`, `trame` (overlay ~0.25), `vignette`, `degradeBas`.
- Titre géant en `impact` (souvent `italique: true`, `ombre: true`), mélangé avec `script` (manuscrit), `black`, `serif`.
- Orateurs : `k: 'decoupe'` (photo détourée automatiquement, posée en bas de la zone). Placer le titre **avant** la découpe
  pour qu'il passe derrière la personne, ou **après** pour qu'il passe devant. `personnes: n` pour une photo de groupe.
- Infos dans des cartouches (`forme` RR), bandes (`R`), pilules, séparateurs ; lieu avec un point (`E`).
- Rôles de couleur : `fond, fond2, accent, accent2, texte, texte2, sur` (texte posé sur `accent`). 5 palettes par modèle, vives et contrastées.
- Polices (fichiers dans `polices/`, installées une fois par l'utilisateur) : `impact` (Anton), `bebas` (Bebas Neue), `oswald` (Oswald Bold),
  `black` / `bold` / `regular` (Montserrat Black/Bold/Medium), `serif` / `serifi` / `serifn` (Playfair Bold / Italic / Black Italic),
  `script` (Kaushan Script, pinceau), `elegant` (Great Vibes, calligraphie fine). Aucune autre police.
- Effets Photoshop sur les textes (`effet:`) : `titre` (brillance + relief + ombre, défaut des titres `impact/bebas/oswald` avec `ombre: true`),
  `metal` (brillance forte + relief + contour blanc), `lueur` (halo blanc, défaut des `script/elegant` avec ombre), `neon`, `contour`, `ombre`, `aucun`.
  Ils sont neutres (blanc/noir) et suivent donc toutes les palettes.
- Textures automatiques ajoutées par build.js à chaque modèle : `Nuages` (fumée fractale) et `Poussière lumineuse` (désactiver : `sansTextures: true`).
  Effets supplémentaires disponibles : `nuages` (o: seuil, force, y0, y1, graine), `fuites` (fuites de lumière), `flare` (reflet d'objectif), `poussiere`.
- Chaque texte a une largeur `w` qui ne déborde pas du format ni d'une autre zone ; textes ≥ 22 px.
- Ids : minuscules, chiffres et tirets, uniques dans tout `modeles/`. Noms affichés en français.
- Textes d'exemple neutres : « MINISTÈRE DE LA GRÂCE », « Salle principale, avenue de l'Église · Bangui », « +236 00 00 00 00 ».
- Varier d'une série à l'autre : composition (orateur à gauche/droite/centre, groupe, sans photo), ambiance
  (nuit étoilée, feu, néon, or, aube, océan, fumée, scène), occasions (culte, croisade, séminaire, veillée, concert,
  conférence, jeunesse, femmes, hommes, enfants, mariage, baptême, deuil, Noël, Pâques, Nouvel An, jeûne, retraite…).
