# Circulaires — application web

**Ouvrir la page / Open the page : https://hgi586.github.io/circulaires/**

Les aubaines des circulaires de vos épiceries, par catégorie d'aliments, avec l'historique des plus bas prix.
Fonctionne entièrement dans le navigateur (Windows, Mac, Linux, téléphone) : rien à installer, aucun serveur,
aucun avertissement de sécurité, aucuns frais.

## Utilisation
1. Ouvrir la page, entrer son code postal, cocher ses épiceries.
2. À chaque ouverture (une fois par jour), la page lit les circulaires et produit le rapport : une feuille par
   catégorie, regroupée par type de produit, du moins cher au kg au plus cher, avec le plus bas prix jamais vu.
3. **Télécharger en Excel** donne un .xlsx (Excel, Numbers, Google Sheets, LibreOffice).
4. Optionnel : « Installer » (Chrome, Edge) ou « Ajouter au Dock » (Safari) pour avoir une icône.

**Langue** : menu en haut à droite, Français ou English (page, aide, rapport, fichier Excel). Les noms de catégories
et de types viennent des réglages et ne changent pas. Un nouvel utilisateur reçoit les catégories par défaut dans la
langue choisie (`js/defauts.js` ou `js/defauts-en.js`, mots-clés anglais + français) et les circulaires dans cette
langue ; la langue des circulaires (Réglages → Général) se choisit une fois : Flipp donne d'autres noms d'épiceries
et d'articles selon la langue, et l'historique ne correspondrait plus.

Réglages et historique restent dans le navigateur de l'utilisateur (IndexedDB). Aide → *Sauvegarder dans un fichier*
pour en garder une copie.

## Vie privée
- Le code postal n'est envoyé qu'au service des circulaires (Flipp).
- Distances : le centre du secteur postal (3 premiers caractères) vient de `data/secteurs_postaux_ca.tsv`, livré avec
  le site; seules ces coordonnées approximatives (et les adresses de succursales saisies) vont à OpenStreetMap.
- Aucune donnée n'est envoyée à l'auteur du site.

## Publier gratuitement sur GitHub Pages
1. Créer un dépôt public sur GitHub et y pousser ce dossier (sans `essais/`, déjà exclu par `.gitignore`).
2. Dans le dépôt : **Settings → Pages → Build and deployment → Source : Deploy from a branch**, branche `main`,
   dossier `/ (root)`.
3. Le site est en ligne quelques minutes plus tard à `https://<compte>.github.io/<dépôt>/`.

## Reprendre l'historique du programme Linux
```bash
python3 ~/Circulaires/programme/exporter-web.py
```
Puis, dans la page : Aide → *Restaurer une sauvegarde* → `~/Circulaires/circulaires-sauvegarde-web.json`.

## Structure
| Fichier | Rôle |
|---|---|
| `index.html`, `style.css` | page et mise en forme |
| `js/moteur.js` | texte, règles des catégories, prix au kg, types de produits (traduction fidèle de `circulaires.py`) |
| `js/collecte.js` | lecture des circulaires (Flipp) et classement |
| `js/lieux.js` | distances (GeoNames + OpenStreetMap) |
| `js/rapport.js` | construction des feuilles du rapport |
| `js/xlsx.js` | export Excel sans bibliothèque |
| `js/base.js` | stockage dans le navigateur, sauvegarde/restauration |
| `js/defauts.js` | catégories, listes, exclusions et types par défaut (générés depuis le programme Linux) |
| `js/defauts-en.js` | réglages par défaut pour un nouvel utilisateur anglophone |
| `js/i18n.js` | langue de l'affichage, textes français et anglais, formats des nombres |
| `js/app.js` | interface |

## Vérification
Le dossier `essais/` (non publié) compare la version web au programme Linux :
825 articles (classement, prix au kg, types : 0 différence) et le rapport complet case par case.

## Sources et licences des données
Circulaires : données publiques de Flipp (site non affilié à Flipp ni aux épiceries; les prix font foi en magasin).
Carte : © contributeurs OpenStreetMap, ODbL. Secteurs postaux : GeoNames, CC BY 4.0.
