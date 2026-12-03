# AM-17 — critères d'acceptation

- [x] Protocole B (état des sources par mission, requêtes, paramètres, budgets, configurations) commité avant tout manifeste et tout résultat B (commits dans cet ordre) — `mesures/comparee/protocole.md`, commit `60cbd1a`, seul et premier ; manifestes et résultats ensuite (`c9d2181`)
- [x] Pour chaque mission, configuration B et B+A′ et budget (4 000, 8 000) : manifeste JSON gardé, jetons estimés, informations critiques P / p / ✗ selon la grille d'AM-12 inchangée, critère de réussite ; A repris d'AM-12 avec sa source citée — `mesures/comparee/manifestes/` (14 manifestes ; M3 sans cible de code : B+A′ = B), `mesures/comparee/resultats.md` § 1, 3, 4 ; A cité de `mesures/resultats.md` § 2 et § 7
- [x] Rejouabilité : la commande `paquet` relancée sur les mêmes sources redonne le même manifeste, vérifié pour au moins une mission — les 4 missions × 2 budgets, sur des copies fraîches, `cmp` sans écart (`resultats.md` § 2)
- [x] Chaque information critique manquante ou partielle en B rattachée à une cause (inventaire, classement, exclusion motivée, portée lexicale) — `mesure-comparee.md` § 4 (17 informations)
- [x] Rapport avec conclusion sur la qualité à budget fixé et recommandations pour D-128 volet (a), #3 et les réglages, présentées comme propositions — `mesure-comparee.md` § 6 et § 7
- [x] `node --test` vert (tests existants inchangés) — 154/154 dans le bac (correction 1 : `node_modules`, ignoré par Git, copié depuis `C:/jgr/archimetrics` au même `package.json` ; sans lui, 6 fichiers échouaient faute de `typescript`)
