# MoodSky — Cahier des charges Déploiement

## 1. Architecture de déploiement cible

```
┌─────────────────────────────────────────────────────────────────────┐
│  GitHub Repository                                                  │
│  ├─ client/              # Code source Frontend (Vanilla TS)     │
│  ├─ docs/                # Cahiers des charges                    │
│  └─ .github/workflows/    # CI/CD                                  │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│  GitHub Pages (gratuit)                                             │
│  │                                                                │
│  ├── Build (GitHub Actions)                                       │
│  │     1. npm ci                                                  │
│  │     2. npm run build → client/dist/                            │
│  │                                                                │
│  ├── Hébergement statique                                         │
│  │     • client/dist/index.html  ← page principale              │
│  │     • client/dist/assets/*.{css,js,webmanifest}               │
│  │     • client/dist/sw.js  ← Service Worker (Workbox)           │
│  │                                                                │
│  ├── HTTPS (TLS 1.3, certificat GitHub Pages auto)                 │
│  ├── Domaine par défaut: emma-cpu-ops.github.io/MoodSky/          │
│  └── Custom domain (optionnel)                                   │
└─────────────────────────────────────────────────────────────────────┘
                          ↕
                          │ CORS autorisé
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│  APIs Tierces (gratuites)                                           │
│  • Open-Meteo    → météo & géocodage (10k req/jour)               │
│  • ipapi.co      → fallback IP (1k req/jour)                       │
└─────────────────────────────────────────────────────────────────────┘
```

### Architecture résumée

| Composant | Hébergement | Coût | Notes |
|-----------|-------------|------|-------|
| Frontend SPA | GitHub Pages | Gratuit | Build statique, CDN global |
| Backend | **Aucun** | 0 € | V1 100% statique |
| Base de données | **Aucune** | 0 € | Pas de BDD pour V1 |
| APIs tierces | Cloudflare | Gratuit | Open-Meteo, ipapi.co |

---

## 2. Checklist des variables d'environnement de production

### Variables requises (V1)

**Aucune variable d'environnement requise.** L'application fonctionne entièrement avec :
- URLs API codées en dur dans `client/src/services/*.ts`
- Aucun `VITE_*` à définir

### `.env.example` (racine du projet)

```bash
# MoodSky — Variables d'environnement (V1)
# --------------------------------------------------
# Application 100% statique — aucune variable requise.
# Les URLs API tierces sont intégrées en dur (CORS autorisé).

# Optionnel pour V2 (backend notifications, synchronisation) :
# DATABASE_URL=postgresql://user:pass@host:5432/db
# ENCRYPTION_SECRET=32_chars_hex_string
# NOTIFICATION_API_KEY=optional_for_production
```

### Variables GitHub Actions (à définir dans Settings > Secrets)

| Variable | Valeur | Utilisation |
|----------|--------|-------------|
| `NODE_VERSION` | `22` | Version Node CI |
| `GITHUB_TOKEN` | (auto) | Auth GitHub Actions |

---

## 3. Pipelines CI/CD

### GitHub Actions (`.github/workflows/deploy.yml`)

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Set up Node
        uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
          cache-dependency-path: client/package-lock.json

      - name: Install dependencies
        run: npm ci --prefix client

      - name: Build
        env:
          GITHUB_ACTIONS: 'true'
        run: npm run build --prefix client

      - name: Setup Pages
        uses: actions/configure-pages@v5

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: client/dist

  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

---

## 4. Procédure d'installation, de build et de démarrage

### Prérequis

| Outil | Version | Installation |
|-------|---------|--------------|
| Node.js | ≥ 18.x | `nvm install 22` ou `npm install node@22` |
| npm | ≥ 9.x | `npm install -g npm@latest` |
| Vite | (inclus) | Détecté automatiquement |

### Installation locale

```bash
# 1. Clone
git clone https://github.com/USER/MoodSky.git
cd MoodSky

# 2. Install root + client
npm ci               # install root (package.json)
cd client
npm ci               # install client (package.json)

# 3. Dev mode
npm run dev          # → http://localhost:5173
# HTTPS pour géolocalisation :
npm run dev -- --host
```

### Build de production

```bash
cd client
GITHUB_ACTIONS=true npm run build   # → client/dist/
# Vérification:
npx serve -s dist     # Preview local
```

### Tests

```bash
# Unitaires
npm run test:unit

# E2E (Playwright)
npm run test:e2e

# Lint
npm run lint
npm run format
```

### Déploiement GitHub Pages (automatique)

Le workflow GitHub Actions déclenche le déploiement automatiquement:
1. Push sur `main` → build → déploiement
2. URL: https://emma-cpu-ops.github.io/MoodSky/

---

## 5. Procédure de sauvegarde & Rollback

### Sauvegarde — **Aucune donnée à sauvegarder**

- **Application statique** : Aucun contenu généré côté serveur
- **Cache navigateur** : Géré par Service Worker (pas de sauvegarde requise)
- **Historique villes** : Stocké `localStorage` client → pas de serveur

### Rollback GitHub Pages

GitHub Pages conserve les versions antérieures via GitHub:

1. **Rollback manuel** : 
   ```bash
   git checkout <commit-hash>
   git push origin main:gh-pages
   ```

2. Ou via l'interface GitHub:
   - Go to repository > Pages
   - Click "Deployment" to select previous version

### Reversion en cas d'incident

| Scénario | Action |
|----------|--------|
| Build échoue | Vérifier logs CI → corriger → re-deploy |
| API tierce défaillante | Les toast + retry + fallback Paris gèrent |
| Fonctionnalité bloquante | Rollback à commit précédent |
| Rate limit API | Documenter pour l'utilisateur → prévoir failover V2 vers autre API |

---

## 6. Monitoring & Observabilité (V1)

### Logs disponibles

- **CI/CD** : GitHub Actions logs (build, test, lint)
- **Console navigateur** : `console.error` → toast erreur utilisateur

### Monitoring (externe)

Aucun monitoring APM requis V1. Optionnel pour V2 :
- [UptimeRobot](https://grafana.com/docs/) gratuit pour vérifier disponibilité site
- [LogRocket](https://logrocket.com/) gratuit pour sessions utilisateurs

---

*Document généré par le DevOps & Release Manager — Étape 6 mise à jour le 2026-12-14*