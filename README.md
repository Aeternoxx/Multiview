# Page de présentation — MultiView

Page vitrine statique pour [MultiView](https://github.com/Aeternoxx/Multiview) :
aucune dépendance, aucun build, aucun framework. Trois fichiers et trois images.

```
multiview-site/
├── index.html              contenu, structure sémantique, maquette overlay
├── README.md
├── LICENSE                 texte MIT du dépôt (poussé avec la page)
└── assets/
    ├── css/style.css       design system (@layer, couleurs oklab, fluide)
    ├── js/app.js           interactions en vanilla JS
    └── img/
        ├── icon.png            icône officielle (récupérée du dépôt)
        ├── multiview-live.png  capture « grille Live » (dépôt, screenshots/)
        └── multiview-bibli.png capture « bibliothèque » (dépôt, screenshots/)
```

## Aperçu local

N'importe quel serveur statique suffit (le compteur d'étoiles GitHub appelle l'API,
il a besoin d'une origine http) :

```powershell
python -m http.server 8123 --directory multiview-site
# http://localhost:8123
```

En ouvrant `index.html` en `file:` la page fonctionne aussi : seul le compteur
d'étoiles peut rester à sa valeur par défaut.

## Publier sur GitHub Pages

Voir plus bas « Publication : où vit la page » : la page est déjà en ligne sur la
branche `gh-pages`, et c'est cette branche qu'il faut pousser.

## Ce qui est interactif

| Élément | Comportement |
| --- | --- |
| Maquette du hero | trois fenêtres de flux : épingler, couper le son, solo, plein écran, retour à la grille ; bouton « simuler le focus du jeu » qui rend les fenêtres épinglées transparentes aux clics (via `:has()`), statistiques animées |
| Compteurs d'étoiles et de version | lus en direct sur `https://api.github.com/repos/Aeternoxx/Multiview` |
| Onglets « faible latence » | `role="tablist"` navigable au clavier (flèches) |
| FAQ | un seul volet ouvert à la fois |
| Captures | carrousel de deux vues (points, flèches, glissement tactile, défilement auto de 7 s arrêté au survol, au focus, en arrière-plan et à la première interaction) |
| Visionneuse | clic sur une capture pour l'agrandir ; `Esc` ferme, `←` `→` changent de vue ; le focus revient à l'élément d'ouverture |
| Boutons copier | `navigator.clipboard` avec repli `execCommand` |
| Thème sombre / clair | mémorisé dans `localStorage`, résolu avant le premier rendu |

## Accessibilité & contraintes

- Lighthouse : accessibilité, bonnes pratiques et SEO à 100.
- `prefers-reduced-motion` : animations et transitions neutralisées.
- Toute l'interface est pilotable au clavier, avec lien d'évitement et libellés explicites.
- Sans JavaScript, le carrousel ne s'arme pas : les deux captures s'affichent empilées,
  la barre de contrôle reste masquée.
- Le compteur de la visionneuse est une région `role="status"` ; celui du carrousel ne
  l'est pas, pour ne pas parler toutes les sept secondes.
- Le bandeau d'avertissement sur le plein écran exclusif et les anti-cheats reprend
  les limites décrites dans le README du dépôt : elles ne sont pas contournables.

## Version et installeur : ce qui suit le dépôt tout seul

La page interroge l'API GitHub à chaque visite (`/releases/latest` + le dépôt).
Sont réécrits automatiquement, sans toucher au code à la publication d'une release :

| Information | Élément |
| --- | --- |
| Numéro de version | badge d'en-tête `#chip-version`, bouton du hero `#hero-ver` |
| Date de la release | `#kv-release` |
| Nom et taille de l'installeur | `#kv-size`, `#cta-file`, `#cta-size`, `#fact-size` |
| Lien de téléchargement direct | `#btn-dl` (URL de l'asset de la dernière release) |
| Compteur d'étoiles | `#star-count` |

Si l'API est indisponible (hors ligne, bloqueur, quota 60 requêtes/heure/IP), le texte
écrit dans `index.html` reste affiché : c'est le repli, à garder juste au moment de la
publication. Le chercher avec `1.3.3` dans `index.html`.

Le bouton du hero pointe en dur vers `…/releases/latest` : il ne peut pas casser.
Celui du bas de page ne pointe vers l'asset précis que grâce au JavaScript.

## Publication : où vit la page

La page est publiée sur la branche orpheline `gh-pages`, à sa racine :

```
gh-pages (aucun lien avec main)
├── index.html
├── LICENSE                 texte MIT du dépôt, servi avec la page
├── README.md               ce fichier
├── assets/css/style.css
├── assets/js/app.js
└── assets/img/{icon.png, multiview-live.png, multiview-bibli.png}
```

Source Pages : branche `gh-pages`, dossier `/` — https://aeternoxx.github.io/Multiview/.

Pages ne sait servir que la racine d'une branche ou `/docs` : `/docs/site` n'est pas
proposable, d'où la branche séparée. `main` garde seulement les exclusions prettier et
eslint, et `docs/` reste réservé aux notes de version.

Pour mettre à jour la page après une modification locale :

```
Copy-Item -Recurse -Force multiview-site\index.html, multiview-site\assets, multiview-site\LICENSE <clone>\
git add -A && git commit -m "…" && git push origin HEAD:gh-pages
```

Les deux captures viennent de `screenshots/` dans le dépôt : les recopier ici quand
l'interface change (`multiview-live.png` sert aussi d'`og:image`, en URL absolue).

Pages sert des fichiers statiques : il n'exécute rien et ne compile rien, la page visible
est exactement ce qui a été poussé. Le déploiement prend 20 à 60 s, et le CDN garde les
anciens fichiers quelques minutes (`Ctrl`+`Shift`+`R` pour forcer).
Aucune action ni dépendance : l'appel à l'API GitHub part du navigateur du visiteur,
donc de son IP — le quota n'est pas partagé entre les visiteurs.

Le README de `main` pointe vers la page (sections Téléchargement des deux langues) et la
section « Publier une version » rappelle que la page suit les releases toute seule.

## Licence

Le dépôt est sous licence MIT depuis le 2 décembre 2026 (`LICENSE` : *Copyright (c) 2026
Aeternoxx*). Le fichier `LICENSE` est poussé à la racine de `gh-pages` avec la page, qui
est publiée sous la même licence. MIT est annoncée à cinq endroits — faits du hero,
tableau des exigences, FAQ, bouton d'appel en bas, pied de page (+ le lien du menu du
bas) : chercher `MIT` dans `index.html` si la licence changeait.
