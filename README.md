# 🌍 Climate Stress Test Simulator

> Outil interactif de simulation de stress test climatique sur portefeuilles financiers — conforme aux référentiels BCE, EBA, NGFS et TCFD.

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat&logo=vite&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-3-22B5BF?style=flat)
![License](https://img.shields.io/badge/License-MIT-green?style=flat)

**[🚀 Demo live](https://climate-stress-test.vercel.app)**

---

## Contexte

Cet outil a été développé dans le cadre d'un portfolio Consultant Manager Risques ESG — Secteur Financier. Il simule l'impact de scénarios climatiques sur des portefeuilles de financement et d'investissement, en s'appuyant sur les méthodologies de référence utilisées par les régulateurs européens et les institutions financières.

---

## Fonctionnalités

### 4 scénarios NGFS
| Scénario | Cible température | Risque dominant |
|---|---|---|
| Net Zero 2050 | +1.5°C | Transition (élevé) |
| Below 2°C | +1.8°C | Transition (modéré) |
| Delayed Transition | +1.8°C | Transition (critique) |
| Hot House World | +3.0°C | Physique (critique) |

### Moteur de calcul
- **Risque de transition** : exposition aux actifs carbo-intensifs sous contrainte réglementaire et prix carbone
- **Risque physique** : pertes liées aux événements climatiques extrêmes et dégradation des actifs
- **Actifs échoués (stranded assets)** : dépréciation des actifs incompatibles avec les trajectoires de décarbonation
- **Intensité carbone pondérée** du portefeuille (tCO₂/M€)
- **Score d'alignement** sur trajectoire température

### 8 secteurs couverts
Pétrole & Gaz · Utilities / Énergie · Automobile · Immobilier · Agriculture & Alimentation · Services Financiers · Technologie · Santé / Pharma

### 4 vues analytiques
- **Résultats** — KPIs agrégés, décomposition des pertes, comparaison inter-scénarios
- **Projection** — Courbes d'évolution temporelle 2025–2030 / 2025–2050
- **Par Secteur** — Analyse granulaire avec niveau de risque par position
- **Profil Risque** — Radar TCFD multi-scénarios + checklist d'alignement réglementaire BCE/EBA

### Portefeuille configurable
- Ajout / suppression de positions sectorielles
- Montants en M€ modifiables en temps réel
- Recalcul instantané sur l'ensemble des vues

---

## Stack technique

| Technologie | Usage |
|---|---|
| React 19 | UI & state management |
| Vite 5 | Build tool & dev server |
| Recharts | Visualisations (AreaChart, BarChart, RadarChart) |
| CSS-in-JS | Styling inline, animations CSS |

---

## Installation locale

```bash
# Cloner le repo
git clone https://github.com/thiagolefebure/climate-stress-test.git
cd climate-stress-test

# Installer les dépendances
npm install

# Lancer en développement
npm run dev
```

Ouvrir [http://localhost:5173](http://localhost:5173)

---

## Déploiement

Le projet est déployé automatiquement sur **Vercel** à chaque push sur `main`.

```bash
npm run build   # Build de production → dossier dist/
npm run preview # Prévisualisation locale du build
```

---

## Références méthodologiques

- **NGFS** — Network for Greening the Financial System, *Climate Scenarios for Central Banks and Supervisors*
- **BCE** — Guide relatif aux risques climatiques et environnementaux (novembre 2020)
- **EBA** — Action Plan on Sustainable Finance & Guidelines on loan origination and monitoring
- **TCFD** — Task Force on Climate-related Financial Disclosures, cadre en 4 piliers
- **PCAF** — Partnership for Carbon Accounting Financials, méthodologie Scope 3 catégorie 15 (émissions financées)

---

## Auteur

**Thiago Lefebure**  
Consultant Risques ESG — Secteur Financier  
[LinkedIn](https://www.linkedin.com/in/thiago-lefebure-818a14b2/) · [GitHub](https://github.com/thiagolefebure)

