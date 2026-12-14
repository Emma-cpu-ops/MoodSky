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
│  Netlify (gratuit)                                                  │
│  │                                                                │
│  ├── Build (GitHub Actions)                                       │
│  │     1. npm ci                                                  │
│  │     2. npm run lint                                            │
│  │     3. npm run test:unit                                       │
│  │     4. npm run build → client/dist/                            │
│  │                                                                │
│  ├── Hébergement statique                                         │
│  │     • client/dist/index.html  ← page principale              │
│  │     • client/dist/assets/*.{css,js,webmanifest}               │
│  │     • client/dist/sw.js  ← Service Worker (Workbox)           │
│  │                                                                │
│  ├── HTTPS (TLS 1.3, certificat Netlify auto)                      │
│  ├── Domaine par défaut: moodsky.netlify.app                    │
│  └── Custom domain (optionnel): moodsky.app                       │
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
| Frontend SPA | Netlify | Gratuit | Build statique, CDN global |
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

### Variables Netlify (à définir dans UI Netlify si besoin)

| Variable | Valeur | Utilisation |
|----------|--------|-------------|
| `NODE_VERSION` | `20` | Version Node CI |
| `BUILD_COMMAND` | `cd client && npm ci && npm run build` | Build CI |
| `PUBLISH_DIR` | `client/dist` | Dossier publish |
| `DEPLOY_CONTEXT` | (auto) | Contexte CI (deploy-preview, production) |

---

## 3. Pipelines CI/CD & Conteneurisation

### GitHub Actions (`.github/workflows/ci.yml`)

```yaml
name: CI / CD
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

env:
  NODE_VERSION: '20'

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Lint & Format check
        run: |
          npm run lint
          npm run format:check

      - name: Run unit tests
        run: npm run test:unit -- --coverage
        env:
          CI: true

      - name: Run e2e tests
        run: npm run test:e2e

      - name: Build
        run: cd client && npm run build

      - name: Upload artifacts
        uses: actions/upload-artifact@v4
        with:
          name: static-site
          path: client/dist/

      - name: Deploy to Netlify
        uses: nwtgck/actions-netlify@v2
        with:
          publish-dir: './client/dist'
          production-branch: 'main'
          github-token: ${{ secrets.GITHUB_TOKEN }}
          netlify-auth-token: ${{ secrets.NETLIFY_AUTH_TOKEN }}
          netlify-site-id: ${{ secrets.NETLIFY_SITE_ID }}
```

### Dockerfile (optionnel - pas utilisé V1)

```dockerfile
# Dockerfile statique minimal
FROM nginx:alpine AS production
COPY client/dist/ /usr/share/nginx/html/
COPY .github/workflows/nginx.conf /etc/nginx/conf.d/default.conf
```

> **Note** : Non requis car Netlify sert le dossier `client/dist` directement en S3/CloudFront.

---

## 4. Procédure d'installation, de build et de démarrage

### Prérequis

| Outil | Version | Installation |
|-------|---------|--------------|
| Node.js | ≥ 18.x | `nvm install 20` ou `npm install node@20` |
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
npm run build        # → client/dist/
# Vérification:
npx serve -s dist    # Preview local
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

### Déploiement Netlify (manuel)

```bash
# Connecter le repo sur https://app.netlify.com
# Site settings → Build & deploy
# Build command: cd client && npm ci && npm run build
# Publish directory: client/dist
```

---

## 5. Procédure de sauvegarde & Rollback

### Sauvegarde — **Aucune donnée à sauvegarder**

- **Application statique** : Aucun contenu généré côté serveur
- **Cache navigateur** : Géré par Service Worker (pas de sauvegarde requise)
- **Historique villes** : Stocké `localStorage` client → pas de serveur

### Rollback Netlify

Netlify conserve les déploiements antérieurs. Pour rollback :

1. **Dashboard Netlify** → Deploys
2. Sélectionner un déploiement précédent → "Deploy details" → "Rollback to this deploy"
3. Ou en CLI :
   ```bash
   netlify deploy --prod --dir=client/dist --message="Rollback to previous version"
   ```

### Reversion en cas d'incident

| Scénario | Action |
|----------|--------|
| Build échoue | Vérifier logs CI → corriger → re-deploy |
| API tierce défaillante | Les toast + retry + fallback Paris gèrent |
| Fonctionnalité bloquante | Rollback à commit précédent (Netlify conserve 1000 déploiements) |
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

*Document généré par le DevOps & Release Manager — Étape 6 terminée le 2026-12-14*