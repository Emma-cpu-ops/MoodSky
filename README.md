# MoodSky — Dashboard météo animé

> Dashboard météo statique avec fond animé qui change selon la conditions météo réelle.

## Vue d'ensemble

**MoodSky** est une application web 100 % statique qui affiche la météo actuelle et les prévisions 3 jours, avec un thème visuel dynamique basé sur les conditions (soleil, nuages, pluie, orage, neige, brume).

### Technologies

| Couche | Technologie |
|--------|-------------|
| Build | Vite 5 + TypeScript |
| Runtime | Vanilla TS (sans framework) |
| CSS | CSS natif + Custom Properties |
| Animations | CSS-only (keyframes) |
| Service Worker | Workbox (cache offline) |
| Hébergement | GitHub Pages (statique) |
| API météo | Open-Meteo (gratuit, sans clé) |

## Cahiers des charges

- [x] [Produit (PM)](docs/01-CAHIER-DES-CHARGES-PRODUIT.md)
- [x] [Technique (Architecte)](docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md)
- [x] [Backend](docs/04-CAHIER-DES-CHARGES-BACKEND.md) - Pas de backend V1
- [x] [Frontend](docs/03-CAHIER-DES-CHARGES-FRONTEND.md)
- [x] [QA](docs/05-CAHIER-DES-CHARGES-QA.md)
- [x] [Déploiement](docs/06-CAHIER-DES-CHARGES-DEPLOIEMENT.md)

## Installation & développement

```bash
# Clone et installation
git clone <url>
cd MoodSky

# Installation dépendances
npm ci                # root
cd client && npm ci   # client

# Démarrage dev (http://localhost:5173)
npm run dev

# HTTPS pour géolocalisation GPS
npx https-localhost   # crée certificat local
npm run dev -- --host
```

## Build & déploiement

```bash
# Build production
cd client && npm run build
# Résultat dans client/dist/

# Preview local
npx serve -s dist
```

## Stack technique

- **Vanilla TypeScript** : zéro framework, 15 Ko gz cible
- **6 thèmes météo** : CSS-only animations (sun, cloud, rain, thunder, snow, fog)
- **Service Worker** : cache `stale-while-revalidate`, offline support
- **Géocodage** : Open-Meteo Geocoding + ipapi.co fallback
- **Accessibilité** : WCAG 2.1 AA (contrast, keyboard nav, aria-live)

## Dossiers

```
client/                    # Frontend Vite
  src/components/         # UI components
  src/services/           # API clients
  src/types/              # TypeScript interfaces
  src/styles/             # CSS tokens, weather-bg themes
  public/                 # Assets, sw.js
tests/                    # Tests (Vitest + Playwright)
docs/                     # Cahiers des charges
```

## Envoi de feedback / Issues

Ouvrez un *issue* sur GitHub pour signaler un bug ou proposer une évolution.

---

*© 2026 — Généré par l'orchestration 6-agents (Ponytail)*