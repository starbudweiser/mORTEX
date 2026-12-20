# Rapport avant la 3.0.0

20 décembre 2026. La version précédente publiée est la 2.1.1.

## Pourquoi une 3.0.0

La nouvelle interface (Flat Mat) remplace entièrement l'ancienne : il n'y a plus de réglage pour revenir en arrière. Les données ne changent pas (mods, profils, réglages, sauvegardes de Time Machine), mais l'application se voit et se manie autrement, et elle embarque de vraies nouvelles fonctions.

## Ce qui change

- **Interface** : Accueil, Mods, Plugins, Collections, Profils, Sauvegardes, Téléchargements, Time Machine, Réglages recodés. Thèmes sombre et sable, tailles de 90 à 150 %, police très lisible en option.
- **Couleur** : l'orange du « m » du logo par défaut, six autres teintes au choix (Réglages › Apparence).
- **Plugins** : nettoyeur intégré (ITM et UDR) avec annulation, assistant de conflits, plugins légers.
- **Pour les agents** : ligne de commande `mortex` et serveur MCP.
- **Téléchargements** : « Vider les terminés » ne se fige plus avec des dizaines de milliers d'archives, noms de mods lisibles.
- **Sauvegardes** : page recodée, capture d'écran, plugins manquants signalés, import depuis un autre profil.
- **Rust** : instantanés de Time Machine environ 13 fois plus rapides, parcours de dossier plus rapide.

## Essais sur la version installée

| Essai                                                                                                                           | Résultat                                       |
| ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Test intensif (15 pages × 5 tours, 10 changements de thème, palette ⌘K ×8, Plugins 2 274 lignes, Téléchargements 20 563 lignes) | 0 erreur                                       |
| Mémoire après 75 changements de page                                                                                            | +0,1 Mo, 0 nœud de plus                        |
| Repos pendant 10 s                                                                                                              | 0 mise en page, 0 recalcul de style            |
| Ligne de commande                                                                                                               | 14 commandes répondent, chemins piégés refusés |
| Texte sous 12 px à 100 %                                                                                                        | 0 (1 080 relevés avant l'harmonisation)        |
| Icônes sous 14 px                                                                                                               | 30 (100 avant)                                 |
| Textes trop près d'un bord (108 mesures, tailles courantes)                                                                     | 22 après correction, 106 avant                 |

Les mesures couvrent 15 pages, 20 combinaisons de zoom et de taille de texte, avec la police du système et la police lisible.

## Défauts trouvés par les essais, corrigés

- Texte blanc sur l'orange en thème sable (contraste 2,15:1) : le texte reste foncé.
- Étiquettes d'état de Vortex en jaune saturé, illisibles : aplat pastel.
- Texte collé au bord : onglets de l'Éditeur de réglages, note de Time Machine, zones de dépôt de Vortex, boutons Vortex.
- Barre latérale masquée en petite fenêtre : la liste défile, le bloc de la bouteille reste visible.
- Réglages de Vortex : interrupteurs à droite du libellé.

## Limites connues

- Zoom 150 % et texte 150 % en même temps : la page dépasse la largeur de la fenêtre. Chaque réglage seul tient.
- Atelier DXMT, Éditeur de réglages, Outils, Parcourir Nexus Mods, Jeux et Extensions gardent la mise en page de Vortex, restylée aux couleurs et aux tailles de mORTEX. Elles ne sont pas encore recodées : leur maquette reste à faire. L'Éditeur de réglages montre beaucoup d'orange (les préréglages sont des boutons principaux de Vortex).
- Sauvegardes : essayées avec des données factices. Aucune vraie sauvegarde dans la bouteille, Skyrim n'a jamais été lancé. L'import depuis un second profil n'a pas été essayé.
- Le thème sable est vérifié par contraste calculé et par captures des pages principales, pas page par page à toutes les tailles.

## À faire de votre côté

- Supprimer le code mort devenu inutilisé (je n'ai pas le droit de supprimer) :

```bash
cd /Volumes/SKYRIM/TOOLS/MAC/mORTEX
rm src/renderer/src/mortex/ui/primitives.tsx src/renderer/src/mortex/ui/MIcon.tsx src/stylesheets/mortex/ui.css src/renderer/src/mortex/engine/cleaner/diag.real.test.ts
```

- Plus tard, avec les anciennes pages de Vortex qui ne servent plus : `src/renderer/src/views/layout/ClassicLayout.tsx` et les pages d'origine passées en argument de `withMortexPage`.

## Release

La notarisation, le tag `v3.0.0`, la release GitHub et la mise à jour de la page Nexus attendent votre « oui ». Le zip Nexus doit être identique à celui de GitHub.
