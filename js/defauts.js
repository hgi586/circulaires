// Réglages par défaut — générés à partir du programme Linux (circulaires.py), ne pas modifier à la main.
export const DEFAUTS = {
 "lists": [
  {
   "name": "Fruits-liste",
   "words": "fruits, pomme, poire, banane, orange, clémentine, mandarine, tangerine, pamplemousse, pomelo, citron, lime, raisin, fraise, framboise, bleuet, mûre, canneberge, cerise, pêche, nectarine, prune, abricot, kiwi, mangue, ananas, melon, cantaloup, pastèque, melon d'eau, papaye, avocat, grenade, figue, datte, kaki, litchi, carambole, pitahaya, fruit du dragon, goyave, fruit de la passion, petits fruits, baies, rhubarbe"
  },
  {
   "name": "Légumes-liste",
   "words": "légumes, carotte, brocoli, chou, chou-fleur, choux de Bruxelles, céleri, céleri-rave, laitue, romaine, mesclun, mélange de salade, épinards, chou frisé, kale, bette à carde, roquette, cresson, endive, tomate, concombre, poivron, piment, oignon, oignons verts, échalote, ail, poireau, pomme de terre, patate, patate douce, courge, courgette, zucchini, aubergine, haricot, pois, maïs, champignon, asperge, betterave, navet, radis, panais, rutabaga, fenouil, artichaut, bok choy, chou chinois, gingembre, citrouille, okra, gombo, yucca, manioc, edamame, rapini, germes de haricots, germes de soya, luzerne, pousses de pois, fines herbes, persil, coriandre"
  },
  {
   "name": "Aliments-suivis",
   "words": "fruits, pomme, poire, banane, orange, clémentine, mandarine, tangerine, pamplemousse, pomelo, citron, lime, raisin, fraise, framboise, bleuet, mûre, canneberge, cerise, pêche, nectarine, prune, abricot, kiwi, mangue, ananas, melon, cantaloup, pastèque, melon d'eau, papaye, avocat, grenade, figue, datte, kaki, litchi, carambole, pitahaya, fruit du dragon, goyave, fruit de la passion, petits fruits, baies, rhubarbe, légumes, carotte, brocoli, chou, chou-fleur, choux de Bruxelles, céleri, céleri-rave, laitue, romaine, mesclun, mélange de salade, épinards, chou frisé, kale, bette à carde, roquette, cresson, endive, tomate, concombre, poivron, piment, oignon, oignons verts, échalote, ail, poireau, pomme de terre, patate, patate douce, courge, courgette, zucchini, aubergine, haricot, pois, maïs, champignon, asperge, betterave, navet, radis, panais, rutabaga, fenouil, artichaut, bok choy, chou chinois, gingembre, citrouille, okra, gombo, yucca, manioc, edamame, rapini, germes de haricots, germes de soya, luzerne, pousses de pois, fines herbes, persil, coriandre, yogourt grec, yogurt grec, greek yogurt, granola, avoine, gruau, raisins secs, amande"
  }
 ],
 "categories": [
  {
   "name": "Légumes",
   "keywords": "@Légumes-liste",
   "must": "",
   "exclude": "surgelé, surgelée, congelé, frozen, croustilles, chips, soufflé, à la crème, plateau, légumineuses, mariné, olive, semoule, éclater, beurre",
   "prefer": "",
   "active": true
  },
  {
   "name": "Fruits",
   "keywords": "@Fruits-liste",
   "must": "",
   "exclude": "pomme de terre, pommes de terre, patate, surgelé, surgelée, congelé, frozen, séché, sec, déshydraté, poivron, tomate, ongles, plateau, céréales, bran, aux, érable, levure, fleur d'oranger, blossom",
   "prefer": "",
   "active": true
  },
  {
   "name": "Fruits et légumes congelés",
   "keywords": "surgelé, surgelée, congelé, congelée, frozen",
   "must": "@Fruits-liste, @Légumes-liste",
   "exclude": "poisson, crevette, frites, pomme de terre frite, pizza",
   "prefer": "",
   "active": true
  },
  {
   "name": "Yogourt grec nature 0 %",
   "keywords": "yogourt grec, yogurt grec, yaourt grec, greek yogurt",
   "must": "",
   "exclude": "à boire, glacé, barre, trempette, tzatziki",
   "prefer": "0%, nature, plain, sans gras",
   "active": true
  },
  {
   "name": "Bio",
   "keywords": "bio, biologique, organic, organique",
   "must": "@Aliments-suivis",
   "exclude": "aux, saveur, ongles, plateau, céréales, bran, levure, fleur d'oranger, à boire, glacé, mariné, olive, semoule, éclater, beurre, légumineuses",
   "prefer": "",
   "active": true
  },
  {
   "name": "Produits du Québec",
   "keywords": "Québec, d'ici",
   "must": "@Aliments-suivis",
   "exclude": "préparé, aux, saveur, ongles, plateau, céréales, bran, levure, fleur d'oranger, à boire, glacé, mariné, olive, semoule, éclater, beurre, légumineuses",
   "prefer": "",
   "active": true
  }
 ],
 "exclusions": [
  {
   "word": "viande",
   "reason": "viande"
  },
  {
   "word": "boeuf",
   "reason": "viande"
  },
  {
   "word": "porc",
   "reason": "viande"
  },
  {
   "word": "poulet",
   "reason": "viande"
  },
  {
   "word": "dinde",
   "reason": "viande"
  },
  {
   "word": "veau",
   "reason": "viande"
  },
  {
   "word": "agneau",
   "reason": "viande"
  },
  {
   "word": "jambon",
   "reason": "viande"
  },
  {
   "word": "bacon",
   "reason": "viande"
  },
  {
   "word": "saucisse",
   "reason": "viande"
  },
  {
   "word": "saucisson",
   "reason": "viande"
  },
  {
   "word": "pepperoni",
   "reason": "viande"
  },
  {
   "word": "salami",
   "reason": "viande"
  },
  {
   "word": "canard",
   "reason": "viande"
  },
  {
   "word": "lard",
   "reason": "viande"
  },
  {
   "word": "côtes levées",
   "reason": "viande"
  },
  {
   "word": "bifteck",
   "reason": "viande"
  },
  {
   "word": "rôti",
   "reason": "viande"
  },
  {
   "word": "fruits de mer",
   "reason": "pas un fruit"
  },
  {
   "word": "poisson",
   "reason": "poisson"
  },
  {
   "word": "thon",
   "reason": "poisson"
  },
  {
   "word": "saumon",
   "reason": "poisson"
  },
  {
   "word": "crevette",
   "reason": "poisson"
  },
  {
   "word": "vin",
   "reason": "boisson"
  },
  {
   "word": "vinaigre",
   "reason": "condiment"
  },
  {
   "word": "cidre",
   "reason": "boisson"
  },
  {
   "word": "moût",
   "reason": "boisson"
  },
  {
   "word": "bûche",
   "reason": "ultratransformé"
  },
  {
   "word": "panettone",
   "reason": "ultratransformé"
  },
  {
   "word": "pandoro",
   "reason": "ultratransformé"
  },
  {
   "word": "confit",
   "reason": "ultratransformé"
  },
  {
   "word": "sirop",
   "reason": "ultratransformé"
  },
  {
   "word": "syrup",
   "reason": "ultratransformé"
  },
  {
   "word": "assaisonnement",
   "reason": "ultratransformé"
  },
  {
   "word": "craquelins",
   "reason": "ultratransformé"
  },
  {
   "word": "toast",
   "reason": "ultratransformé"
  },
  {
   "word": "baguette",
   "reason": "ultratransformé"
  },
  {
   "word": "crémeur",
   "reason": "ultratransformé"
  },
  {
   "word": "bière",
   "reason": "boisson"
  },
  {
   "word": "dose",
   "reason": "boisson"
  },
  {
   "word": "shot",
   "reason": "boisson"
  },
  {
   "word": "pailles",
   "reason": "ultratransformé"
  },
  {
   "word": "samosa",
   "reason": "ultratransformé"
  },
  {
   "word": "bouchées",
   "reason": "ultratransformé"
  },
  {
   "word": "fromage",
   "reason": "ultratransformé"
  },
  {
   "word": "cannelloni",
   "reason": "ultratransformé"
  },
  {
   "word": "macaroni",
   "reason": "ultratransformé"
  },
  {
   "word": "cigares au chou",
   "reason": "ultratransformé"
  },
  {
   "word": "morue",
   "reason": "poisson"
  },
  {
   "word": "croûte",
   "reason": "ultratransformé"
  },
  {
   "word": "farci",
   "reason": "ultratransformé"
  },
  {
   "word": "rouleaux",
   "reason": "ultratransformé"
  },
  {
   "word": "crêpe",
   "reason": "ultratransformé"
  },
  {
   "word": "collation",
   "reason": "ultratransformé"
  },
  {
   "word": "nouilles",
   "reason": "ultratransformé"
  },
  {
   "word": "fécule",
   "reason": "ultratransformé"
  },
  {
   "word": "purée",
   "reason": "ultratransformé"
  },
  {
   "word": "huile",
   "reason": "pas visé"
  },
  {
   "word": "poudre",
   "reason": "supplément"
  },
  {
   "word": "capsules",
   "reason": "supplément"
  },
  {
   "word": "caps",
   "reason": "supplément"
  },
  {
   "word": "matcha",
   "reason": "pas visé"
  },
  {
   "word": "breuvage",
   "reason": "boisson"
  },
  {
   "word": "mccain",
   "reason": "ultratransformé"
  },
  {
   "word": "arachides",
   "reason": "pas visé"
  },
  {
   "word": "sauté",
   "reason": "ultratransformé"
  },
  {
   "word": "relish",
   "reason": "ultratransformé"
  },
  {
   "word": "chimes",
   "reason": "ultratransformé"
  },
  {
   "word": "jujubes",
   "reason": "ultratransformé"
  },
  {
   "word": "rissolé",
   "reason": "ultratransformé"
  },
  {
   "word": "farine",
   "reason": "pas visé"
  },
  {
   "word": "frites",
   "reason": "ultratransformé"
  },
  {
   "word": "croquette",
   "reason": "ultratransformé"
  },
  {
   "word": "pizza",
   "reason": "ultratransformé"
  },
  {
   "word": "croustilles",
   "reason": "ultratransformé"
  },
  {
   "word": "chips",
   "reason": "ultratransformé"
  },
  {
   "word": "pané",
   "reason": "ultratransformé"
  },
  {
   "word": "enrobé",
   "reason": "ultratransformé"
  },
  {
   "word": "pépites",
   "reason": "ultratransformé"
  },
  {
   "word": "soufflé",
   "reason": "ultratransformé"
  },
  {
   "word": "sauce",
   "reason": "ultratransformé"
  },
  {
   "word": "soupe",
   "reason": "ultratransformé"
  },
  {
   "word": "jus",
   "reason": "ultratransformé"
  },
  {
   "word": "boisson",
   "reason": "ultratransformé"
  },
  {
   "word": "smoothie",
   "reason": "ultratransformé"
  },
  {
   "word": "frappé",
   "reason": "ultratransformé"
  },
  {
   "word": "nectar",
   "reason": "ultratransformé"
  },
  {
   "word": "cocktail",
   "reason": "ultratransformé"
  },
  {
   "word": "compote",
   "reason": "ultratransformé"
  },
  {
   "word": "confiture",
   "reason": "ultratransformé"
  },
  {
   "word": "tartinade",
   "reason": "ultratransformé"
  },
  {
   "word": "gelée",
   "reason": "ultratransformé"
  },
  {
   "word": "pouding",
   "reason": "ultratransformé"
  },
  {
   "word": "biscuit",
   "reason": "ultratransformé"
  },
  {
   "word": "gâteau",
   "reason": "ultratransformé"
  },
  {
   "word": "tarte",
   "reason": "ultratransformé"
  },
  {
   "word": "muffin",
   "reason": "ultratransformé"
  },
  {
   "word": "croissant",
   "reason": "ultratransformé"
  },
  {
   "word": "pain",
   "reason": "ultratransformé"
  },
  {
   "word": "barre",
   "reason": "ultratransformé"
  },
  {
   "word": "bonbon",
   "reason": "ultratransformé"
  },
  {
   "word": "chocolat",
   "reason": "ultratransformé"
  },
  {
   "word": "crème glacée",
   "reason": "ultratransformé"
  },
  {
   "word": "sorbet",
   "reason": "ultratransformé"
  },
  {
   "word": "dessert",
   "reason": "ultratransformé"
  },
  {
   "word": "garniture",
   "reason": "ultratransformé"
  },
  {
   "word": "trempette",
   "reason": "ultratransformé"
  },
  {
   "word": "vinaigrette",
   "reason": "ultratransformé"
  },
  {
   "word": "mayonnaise",
   "reason": "ultratransformé"
  },
  {
   "word": "ketchup",
   "reason": "ultratransformé"
  },
  {
   "word": "repas",
   "reason": "ultratransformé"
  },
  {
   "word": "plat cuisiné",
   "reason": "ultratransformé"
  },
  {
   "word": "pâté",
   "reason": "ultratransformé"
  },
  {
   "word": "lasagne",
   "reason": "ultratransformé"
  },
  {
   "word": "tourtière",
   "reason": "ultratransformé"
  },
  {
   "word": "galette",
   "reason": "ultratransformé"
  },
  {
   "word": "friandise",
   "reason": "ultratransformé"
  },
  {
   "word": "croûtons",
   "reason": "ultratransformé"
  },
  {
   "word": "sandwich",
   "reason": "ultratransformé"
  },
  {
   "word": "hors-d'oeuvre",
   "reason": "ultratransformé"
  },
  {
   "word": "fondue",
   "reason": "ultratransformé"
  },
  {
   "word": "pâte",
   "reason": "ultratransformé"
  },
  {
   "word": "farce",
   "reason": "ultratransformé"
  },
  {
   "word": "mélange à",
   "reason": "ultratransformé"
  },
  {
   "word": "assaisonné",
   "reason": "ultratransformé"
  },
  {
   "word": "aromatisé",
   "reason": "ultratransformé"
  },
  {
   "word": "glacé",
   "reason": "ultratransformé"
  },
  {
   "word": "c'est prêt",
   "reason": "ultratransformé"
  },
  {
   "word": "prêt-à-manger",
   "reason": "ultratransformé"
  },
  {
   "word": "fries",
   "reason": "ultratransformé"
  },
  {
   "word": "juice",
   "reason": "ultratransformé"
  },
  {
   "word": "drink",
   "reason": "ultratransformé"
  },
  {
   "word": "cake",
   "reason": "ultratransformé"
  },
  {
   "word": "cookies",
   "reason": "ultratransformé"
  }
 ],
 "types": [
  {
   "label": "Ail",
   "keywords": "ail"
  },
  {
   "label": "Artichaut",
   "keywords": "artichaut"
  },
  {
   "label": "Asperge",
   "keywords": "asperge"
  },
  {
   "label": "Aubergine",
   "keywords": "aubergine"
  },
  {
   "label": "Betterave",
   "keywords": "betterave"
  },
  {
   "label": "Bette à carde",
   "keywords": "bette à carde, bettes à carde"
  },
  {
   "label": "Bok choy",
   "keywords": "bok choy, pak choi"
  },
  {
   "label": "Brocoli",
   "keywords": "brocoli"
  },
  {
   "label": "Carotte",
   "keywords": "carotte"
  },
  {
   "label": "Céleri",
   "keywords": "céleri"
  },
  {
   "label": "Céleri-rave",
   "keywords": "céleri-rave"
  },
  {
   "label": "Champignon",
   "keywords": "champignon"
  },
  {
   "label": "Chou",
   "keywords": "chou, chou vert, chou rouge, chou de Savoie"
  },
  {
   "label": "Chou chinois",
   "keywords": "chou chinois, chou nappa"
  },
  {
   "label": "Chou frisé (kale)",
   "keywords": "chou frisé, kale"
  },
  {
   "label": "Chou-fleur",
   "keywords": "chou-fleur"
  },
  {
   "label": "Choux de Bruxelles",
   "keywords": "choux de Bruxelles, chou de Bruxelles"
  },
  {
   "label": "Citrouille",
   "keywords": "citrouille"
  },
  {
   "label": "Concombre",
   "keywords": "concombre"
  },
  {
   "label": "Courge",
   "keywords": "courge"
  },
  {
   "label": "Courgette",
   "keywords": "courgette, zucchini"
  },
  {
   "label": "Cresson",
   "keywords": "cresson"
  },
  {
   "label": "Échalote",
   "keywords": "échalote"
  },
  {
   "label": "Edamame",
   "keywords": "edamame"
  },
  {
   "label": "Endive",
   "keywords": "endive"
  },
  {
   "label": "Épinards",
   "keywords": "épinard"
  },
  {
   "label": "Fenouil",
   "keywords": "fenouil"
  },
  {
   "label": "Fines herbes",
   "keywords": "fines herbes, persil, coriandre, basilic, aneth, menthe, ciboulette, thym, romarin"
  },
  {
   "label": "Germes et pousses",
   "keywords": "germes de haricots, germes de soya, luzerne, pousses de pois, pousses"
  },
  {
   "label": "Gingembre",
   "keywords": "gingembre"
  },
  {
   "label": "Gombo (okra)",
   "keywords": "okra, gombo"
  },
  {
   "label": "Haricot",
   "keywords": "haricot"
  },
  {
   "label": "Laitue",
   "keywords": "laitue, romaine, iceberg, frisée"
  },
  {
   "label": "Salade (mélange)",
   "keywords": "mesclun, mélange de salade, salade"
  },
  {
   "label": "Maïs",
   "keywords": "maïs"
  },
  {
   "label": "Manioc",
   "keywords": "yucca, manioc"
  },
  {
   "label": "Navet",
   "keywords": "navet"
  },
  {
   "label": "Oignon",
   "keywords": "oignon"
  },
  {
   "label": "Oignon vert",
   "keywords": "oignons verts, oignon vert"
  },
  {
   "label": "Panais",
   "keywords": "panais"
  },
  {
   "label": "Patate douce",
   "keywords": "patate douce"
  },
  {
   "label": "Piment",
   "keywords": "piment"
  },
  {
   "label": "Poireau",
   "keywords": "poireau"
  },
  {
   "label": "Pois",
   "keywords": "pois, pois mange-tout, pois sucrés"
  },
  {
   "label": "Poivron",
   "keywords": "poivron"
  },
  {
   "label": "Pomme de terre",
   "keywords": "pomme de terre, patate, grelots"
  },
  {
   "label": "Radis",
   "keywords": "radis"
  },
  {
   "label": "Rapini",
   "keywords": "rapini"
  },
  {
   "label": "Roquette",
   "keywords": "roquette"
  },
  {
   "label": "Rutabaga",
   "keywords": "rutabaga"
  },
  {
   "label": "Tomate",
   "keywords": "tomate"
  },
  {
   "label": "Légumes (mélange)",
   "keywords": "légumes"
  },
  {
   "label": "Abricot",
   "keywords": "abricot"
  },
  {
   "label": "Ananas",
   "keywords": "ananas"
  },
  {
   "label": "Avocat",
   "keywords": "avocat"
  },
  {
   "label": "Banane",
   "keywords": "banane"
  },
  {
   "label": "Plantain",
   "keywords": "plantain, banane plantain"
  },
  {
   "label": "Bleuet",
   "keywords": "bleuet"
  },
  {
   "label": "Canneberge",
   "keywords": "canneberge"
  },
  {
   "label": "Cantaloup",
   "keywords": "cantaloup"
  },
  {
   "label": "Carambole",
   "keywords": "carambole"
  },
  {
   "label": "Cerise",
   "keywords": "cerise"
  },
  {
   "label": "Citron",
   "keywords": "citron"
  },
  {
   "label": "Clémentine / mandarine",
   "keywords": "clémentine, mandarine, tangerine"
  },
  {
   "label": "Datte",
   "keywords": "datte"
  },
  {
   "label": "Figue",
   "keywords": "figue"
  },
  {
   "label": "Fraise",
   "keywords": "fraise"
  },
  {
   "label": "Framboise",
   "keywords": "framboise"
  },
  {
   "label": "Fruit de la passion",
   "keywords": "fruit de la passion"
  },
  {
   "label": "Fruit du dragon",
   "keywords": "pitahaya, fruit du dragon"
  },
  {
   "label": "Goyave",
   "keywords": "goyave"
  },
  {
   "label": "Grenade",
   "keywords": "grenade"
  },
  {
   "label": "Kaki",
   "keywords": "kaki"
  },
  {
   "label": "Kiwi",
   "keywords": "kiwi"
  },
  {
   "label": "Lime",
   "keywords": "lime, limette"
  },
  {
   "label": "Litchi",
   "keywords": "litchi"
  },
  {
   "label": "Mangue",
   "keywords": "mangue"
  },
  {
   "label": "Melon",
   "keywords": "melon, melon miel"
  },
  {
   "label": "Melon d'eau",
   "keywords": "melon d'eau, pastèque"
  },
  {
   "label": "Mûre",
   "keywords": "mûre"
  },
  {
   "label": "Nectarine",
   "keywords": "nectarine"
  },
  {
   "label": "Orange",
   "keywords": "orange"
  },
  {
   "label": "Pamplemousse",
   "keywords": "pamplemousse, pomelo"
  },
  {
   "label": "Papaye",
   "keywords": "papaye"
  },
  {
   "label": "Pêche",
   "keywords": "pêche"
  },
  {
   "label": "Poire",
   "keywords": "poire"
  },
  {
   "label": "Pomme",
   "keywords": "pomme"
  },
  {
   "label": "Prune",
   "keywords": "prune"
  },
  {
   "label": "Pruneau",
   "keywords": "pruneau"
  },
  {
   "label": "Raisin",
   "keywords": "raisin"
  },
  {
   "label": "Raisins secs",
   "keywords": "raisins secs, raisins sultana"
  },
  {
   "label": "Rhubarbe",
   "keywords": "rhubarbe"
  },
  {
   "label": "Petits fruits (mélange)",
   "keywords": "petits fruits, baies"
  },
  {
   "label": "Fruits (mélange)",
   "keywords": "fruits"
  },
  {
   "label": "Yogourt grec",
   "keywords": "yogourt grec, yogurt grec, yaourt grec, greek yogurt"
  },
  {
   "label": "Granola",
   "keywords": "granola"
  },
  {
   "label": "Avoine / gruau",
   "keywords": "avoine, gruau"
  },
  {
   "label": "Amandes",
   "keywords": "amande"
  }
 ],
 "mapNames": {
  "Adonis": "Adonis",
  "Club Entrepôt et Wholesale Club": "Club Entrepôt, Wholesale Club",
  "MarchesTAU": "Marchés Tau, Marché Tau",
  "Marche Nuvo Market": "Nuvo",
  "Supermarché Aurès": "Aurès",
  "Marche C & T": "Marché C&T, Marche C & T"
 }
};
