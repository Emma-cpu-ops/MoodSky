# MoodSky — Cahier des charges Backend

## 1. Base de données & Migrations

**V1 = Aucune base de données.**

L'application est 100 % statique côté client (`client/`). Aucune persistance serveur n'est requise pour le MVP :
- Données météo : API tierce (Open-Meteo) appelée directement depuis le navigateur
- Géocodage : API tierce (Open-Meteo Geocoding) appelée directement depuis le navigateur
- Fallback IP : API tierce (ipapi.co) appelée directement depuis le navigateur
- Préférences utilisateur (ville courante, historique 5 villes) : `localStorage` navigateur uniquement

> **Pas de migrations, pas de seed, pas de schéma BDD.**

---

## 2. Endpoints API livrés

**V1 = Aucun endpoint backend propriétaire.**

Tous les appels réseau sortants vont vers des APIs publiques tierces documentées dans `docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md §5` :

| Service | Endpoint | Auth | Rate Limit | Usage |
|---------|----------|------|------------|-------|
| Open-Meteo Forecast | `GET https://api.open-meteo.com/v1/forecast` | Aucune | 10k req/jour | Météo actuelle + 3 jours |
| Open-Meteo Geocoding | `GET https://geocoding-api.open-meteo.com/v1/search` | Aucune | Non documenté (raisonnable) | Autocomplete ville |
| ipapi.co | `GET https://ipapi.co/json/` | Aucune | 1k req/jour | Fallback GPS refusé |

> Le frontend gère : retry, cache (TTL 10 min météo / 24h geo), fallback, erreurs.

---

## 3. Authentification & Sécurité

| Aspect | Décision V1 |
|--------|-------------|
| **Authentification** | Aucune. Application publique, sans compte utilisateur. |
| **Autorisation** | N/A. |
| **Validation entrée** | Côté client uniquement (TypeScript + checks runtime). Pas de validation serveur. |
| **Secrets / Clés API** | Aucune. Toutes les APIs tierces sont sans clé. |
| **CORS** | Géré par les APIs tierces (toutes autorisent `*`). |
| **Rate limiting** | Respecté côté client (cache + debounce). Pas de proxy. |
| **HTTPS** | Fourni par Netlify (certificat auto). Requis pour Geolocation API. |

---

## 4. Variables d'environnement serveur

**Aucune variable d'environnement requise pour V1.**

Le fichier `.env.example` à la racine est volontairement vide (hors commentaire) :

```bash
# MoodSky V1 — Aucune variable d'environnement requise
# APIs météo & géocodage : sans clé (Open-Meteo, ipapi.co)
# Déploiement statique Netlify : pas de runtime serveur

# Variables prévues pour V2 éventuelle (backend notifications, sync multi-devices) :
# DATABASE_URL=
# NOTIFICATION_API_KEY=
# ENCRYPTION_SECRET=
```

> Toute future variable devra être ajoutée ici **avant** implémentation backend V2.

---

## 5. Journal de passation pour le QA & DevOps

### Points critiques

1. **Aucun serveur à déployer** — Le build Vite génère un dossier `client/dist/` statique. Netlify sert `index.html` + assets + SW.
2. **HTTPS obligatoire en local pour la géolocalisation** — Documenter dans `README.md` : `mkcert` ou `npx https-localhost` + `vite --host`.
3. **APIs tierces = points de défaillance externes** — QA doit tester : rate limit (429), indisponibilité (5xx), schéma réponse changé.
4. **Pas de secrets** — Rien à injecter dans l'environnement CI/CD.

### Cas limites à tester (QA)

| Scénario | Comportement attendu |
|----------|---------------------|
| Open-Meteo 429 (rate limit) | Toast erreur "Trop de requêtes", retry auto 30s, fond neutre |
| Open-Meteo 500/timeout | Toast erreur "Service indisponible", retry auto 30s, max 3 essais |
| ipapi.co 429 | Ville par défaut (Paris) + toast info "Géolocalisation IP limitée" |
| Géolocalisation refusée | CitySearch focusé, placeholder "Rechercher une ville…" |
| Hors ligne (SW cache) | Badge "Données locales" visible, dernières données affichées |
| `prefers-reduced-motion` | Aucune animation (fond + UI), transitions 0ms |

### Prérequis DevOps

- **Build** : `cd client && npm run build` → `client/dist/`
- **Deploy** : Netlify connecté au repo, build command `cd client && npm run build`, publish dir `client/dist`
- **Headers** : Netlify `_headers` pour CSP (voir `docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md §6`)
- **Redirects** : Netlify `_redirects` : `/* /index.html 200` (SPA fallback)

### Pour V2 (si backend ajouté)

Si le produit évolue vers notifications push, favoris cloud, ou multi-devices :
1. Créer `server/` (Node/TypeScript, Fastify ou Hono)
2. Base de données : SQLite (Turso/libSQL) ou PostgreSQL (Neon) — gratuit tier
3. Auth : Magic link email ou Web Push (VAPID) — pas de mot de passe
4. Nouveau cahier `docs/04-CAHIER-DES-CHARGES-BACKEND.md` v2 à rédiger
5. Mettre à jour `docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md` (architecture hybride)

---

*Document généré par le Développeur Backend — Étape 3 terminée le 2026-12-14*