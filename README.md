# Patrimoine

Application locale de suivi de patrimoine, issue du Google Sheet « Suivi Patrimoine - V1.4 ».
Tout reste sur la machine : les données vivent dans `data/patrimoine.json` (ignoré par git).

## Lancer

```bash
npm install
npm start          # ouvre http://127.0.0.1:5173
```

Sans `data/patrimoine.json`, l'app affiche `data/exemple.json` ; la première modification crée le vrai fichier.

## Mise à jour mensuelle

Bouton **+ Saisie du mois** : le mois suivant le dernier mois complet est proposé, la valeur de M-1 est en
placeholder (`= M-1` pour la reprendre, `auto` pour un prêt = M-1 moins l'amortissement moyen observé),
**Compléter avec M-1** remplit toutes les lignes vides. Chaque enregistrement copie l'état précédent dans
`data/backups/AAAA-MM-JJ.json`.

Les valeurs s'éditent aussi directement dans **Historique**, et les paramètres d'une ligne (classe, détention,
TRI, fiscalité, clôture…) dans **Lignes**.

## Calculs

- Valeurs saisies à 100 %, multipliées par le % de détention.
- Net = actifs − passifs ; liquidités = actifs marqués « Dispo ».
- TRI net net = TRI net théorique × (1 − fiscalité) ; rendement annuel = Σ valeur × TRI net net.
- Projection de dette : amortissement mensuel moyen observé, extrapolé linéairement.

## Réimporter depuis le Google Sheet

Exporter en CSV les onglets « Param - actifs/passifs », « Historique - Patrimoine » et « Invest durable », puis :

```bash
npx tsx scripts/import-sheet.ts param.csv historique.csv invest.csv   # écrase data/patrimoine.json
```

## Développement

```bash
npm test           # vitest (inclut un contrôle des totaux sur les données réelles si présentes)
npm run build      # tsc + vite build
```
