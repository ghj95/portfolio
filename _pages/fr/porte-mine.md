---
title: "Modélisation 3D d'un porte-mine"
date: 2026-12-22
permalink: /fr/porte-mine/
excerpt: ""
lang: fr
alt_url: /posts/2026/12/blog-post-1/
blog_fr: true
---

<div style="display: flex; flex-wrap: wrap; row-gap: 6px; margin: 0 0 20px -11px; clip-path: inset(0 0 0 11px);">
  <span style="border-left: 1px solid #cfd4d7; color: #6f777d; padding: 0 10px; font-size: 0.75em; line-height: 1.3;">SolidWorks</span>
  <span style="border-left: 1px solid #cfd4d7; color: #6f777d; padding: 0 10px; font-size: 0.75em; line-height: 1.3;">Blender</span>
</div>

<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 20px 50px; margin: 0 0 30px;">
  <div style="flex: 1 1 300px; min-width: 0;">
    <img src="/portfolio/images/blog/porte_mine-1.webp" alt="Animation en vue éclatée du porte-mine" style="display: block; width: 100%;">
  </div>
  <div style="flex: 1 1 300px; min-width: 0;">
{% include drawing-deck.html lang="fr" %}
  </div>
</div>

## Le défi

Remodéliser un porte-mine Staedtler 925 35-07 dans SolidWorks. Le travail consistait à le reconstruire à partir du produit réel, en le démontant et en mesurant chaque pièce avant de les assembler.

L'objectif était de créer un assemblage fonctionnel sans interférence, construit à partir d'esquisses complètement contraintes et comprenant trois configurations (appuyé, au repos et flexible).

Voici les 16 pièces, réparties dans les deux sous-assemblages utilisés :

| Sous-assemblage | Pièces | Matériaux |
|---|---|---|
| Extérieur | Capuchon, agrafe, tube corps supérieur, bague indicateur de dureté, manchon de préhension, tête | Aluminium anodisé, acier chromé |
| Intérieur | Mine, mâchoire, bague mécanisme, O-ring, support à mâchoire, ressort, tube d'alimentation, aiguille gomme, gomme à effacer, bague gomme | Graphite, laiton, NBR, acier, HDPE, vinyle |

Le projet a été réalisé à deux. Le mécanisme intérieur a été modélisé par un coéquipier.

## Fonctionnement du mécanisme

1. Au repos, une bague en laiton garde les doigts de la mâchoire serrés sur la mine.
2. Une pression sur le capuchon pousse le tube d'alimentation, qui fait avancer la mâchoire et la mine.
3. La bague atteint sa butée et la mâchoire en sort.
4. Les doigts s'ouvrent et relâchent la mine.
5. Quand le capuchon est relâché, le ressort ramène la mâchoire dans la bague et les doigts se referment.

Seuls la mâchoire et le ressort changent de forme. Les autres pièces sont rigides.

## Assemblage

Les pièces ont d'abord été modélisées, puis regroupées en deux sous-assemblages et un assemblage principal :

```
5001  Assemblage principal
├── 5002  Sous-assemblage extérieur (pièces 1 à 6)
└── 5003  Sous-assemblage intérieur (pièces 7 à 16)
```

L'assemblage principal a trois configurations :

- **Repos** : capuchon relâché, mâchoire fermée, ressort à sa longueur installée.
- **Appuyé** : capuchon enfoncé, mâchoire ouverte, ressort comprimé.
- **Flexible** : le capuchon peut être déplacé avec la souris, dans la plage fixée par une contrainte de distance limite.

La mâchoire et le ressort ont leurs propres configurations. Pour le ressort, le nombre de spires reste le même et la hauteur de l'hélice change. Sa longueur libre dépasse l'espace disponible dans le porte-mine, donc il est déjà comprimé au repos.

## Interférences

La majeure partie du temps d'assemblage a servi à éliminer les interférences. Il y avait deux causes principales :

- **Écarts de 0,01 mm** : un rayon de 4,365 mm s'affiche 4,37 mm avec deux décimales, ce qui cachait de petits chevauchements. Une mesure à quatre décimales les a révélés.
- **Filetages décalés** : les filetages du tube corps supérieur et du manchon de préhension avaient le même pas, mais leurs crêtes se chevauchaient. Une contrainte d'angle a servi à tourner une pièce jusqu'à ce qu'ils s'emboîtent. La fin du filetage entrait aussi dans une surface lisse et a dû être corrigée.

Pour trouver la source de chaque interférence, toutes les pièces ont été supprimées de l'assemblage (fonction *Suppress*), puis réactivées une à la fois.

## Rendus

Le projet exigeait deux images photoréalistes : le porte-mine complet et une vue en coupe. Les deux ont été faites dans Blender. L'assemblage a été exporté de SolidWorks avec chaque pièce comme objet séparé, et les matériaux ont été recréés dans Blender. La coupe a été faite avec un modificateur booléen appliqué à chaque pièce.

<div style="display: flex; justify-content: space-between; margin-bottom: 20px; flex-wrap: wrap;">
  <div style="width: 48%; min-width: 300px; margin-bottom: 15px;">
    <img src="/portfolio/images/blog/porte_mine_full.png" alt="Rendu du porte-mine complet" style="width: 100%; box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);">
    <p style="text-align: center; font-style: italic; font-size: 0.9em; margin-top: 5px;">Porte-mine complet</p>
  </div>
  <div style="width: 48%; min-width: 300px; margin-bottom: 15px;">
    <img src="/portfolio/images/blog/porte_mine_cut.png" alt="Rendu en coupe du porte-mine" style="width: 100%; box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);">
    <p style="text-align: center; font-style: italic; font-size: 0.9em; margin-top: 5px;">Vue en coupe</p>
  </div>
</div>

## Animation

L'animation en haut de la page ne faisait pas partie des exigences du projet. Les pièces se séparent le long de l'axe du porte-mine, puis se rassemblent avec un léger rebond. Chaque direction compte 36 images, rendues à environ 10 secondes par image avec un fond transparent.

## Résultat

- Un assemblage de 16 pièces avec trois configurations
- Des mises en plan, dont une vue éclatée avec nomenclature
- Deux rendus et une animation
- Note : 100 % (projet de session du cours TCH007 Dessin technique pour l'ingénieur)
