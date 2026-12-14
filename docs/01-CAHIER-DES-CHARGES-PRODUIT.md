# MoodSky — Cahier des charges produit

## 1. Vision & Objectifs

### Problème résolu
Les applications météo actuelles sont soit trop techniques (données brutes), soit trop chargées en publicités. L'utilisateur veut un aperçu visuel immédiat de la météo : "Il fait quel temps ?" → réponse en un coup d'œil via l'ambiance visuelle.

### Cible
- **Primaire** : Utilisateurs quotidiens (18–55 ans) consultant la météo 1–3 fois/jour sur mobile/web
- **Secondaire** : Développeurs curieux d'un exemple "single-page" propre avec API publique

### KPI de succès (MVP)
| Indicateur | Cible V1 |
|------------|----------|
| Temps de chargement initial (TTI) | < 2 s sur 3G |
| Taux d'erreur API météo | < 1 % |
| Affichage fond météo cohérent | 100 % des cas gérés |
| Accessibilité (WCAG 2.1 AA) | Contraste, focus, labels |

---

## 2. Personas & Parcours utilisateurs

### Persona principal : "Léa, 32 ans, citadine pressée"
- Ouvre l'app le matin avant de partir
- Veut savoir : "Parapluie ? Veste ? Short ?" en < 3 s
- Ne veut **pas** : créer un compte, accepter des cookies, voir des pubs

### Parcours clé (Happy Path)
1. **Arrivée** → Page unique, géolocalisation demandée (ou fallback IP)
2. **Chargement** → Squelette visible (< 500 ms), puis données météo
3. **Lecture** → Fond animé selon météo + température géante + condition courte
4. **Action optionnelle** → Clic "Détails" → déploie humidité, vent, prévisions 3 jours
5. **Rechargement** → Pull-to-refresh ou auto-refresh 10 min

### Parcours dégradés
- **Géolocalisation refusée** → Input ville manuel + bouton "Ma position"
- **API météo indisponible** → Message doux + fond neutre + retry auto dans 30 s
- **Hors ligne** → Cache last-known + badge "Données locales"

---

## 3. Fonctionnalités du MVP (V1) — Priorisées P0 / P1

| ID | User Story | Critères d'acceptation | Priorité |
|----|------------|------------------------|----------|
| **US-01** | En tant qu'utilisateur, je vois la météo actuelle de ma position dès l'ouverture | • Température affichée en grand (≥ 72 px)  <br>• Condition météo (texte + icône) <br>• Fond d'écran animé cohérent avec la condition <br>• Localisation auto (GPS → IP fallback) | P0 |
| **US-02** | En tant qu'utilisateur, je peux rafraîchir les données manuellement | • Bouton/pull-to-refresh fonctionnel <br>• Indicateur de chargement visible <br>• Mise à jour fond + données atomique | P0 |
| **US-03** | En tant qu'utilisateur, je vois les prévisions 3 jours | • 3 cartes horizontales (jour / nuit) <br>• Temp min/max + icône + probabilité pluie <br>• Scroll horizontal fluide sur mobile | P1 |
| **US-04** | En tant qu'utilisateur, je peux changer de ville manuellement | • Autocomplete ≥ 3 caractères (API géocodage gratuite) <br>• Sélection met à jour l'affichage immédiatement <br>• Historique 5 dernières villes (localStorage) | P1 |
| **US-05** | En tant qu'utilisateur, l'app est accessible | • Contraste ≥ 4.5:1 sur tous les textes <br>• Navigation clavier complète (Tab, Enter, Échap) <br>• `aria-live` sur mise à jour météo <br>• Thème respectant `prefers-color-scheme` | P1 |
| **US-06** | En tant qu'utilisateur, l'app fonctionne hors ligne (dernières données) | • Service Worker cache `index.html` + assets + dernière réponse API <br>• Badge "Hors ligne / Données locales" visible <br>• Sync auto à la reconnexion | P1 |

---

## 4. Fonctionnalités hors périmètre V1 (Backlog V2)

| ID | Idée | Raison exclusion V1 |
|----|------|---------------------|
| V2-01 | Authentification / comptes utilisateurs | Pas de valeur pour MVP, ajoute complexité |
| V2-02 | Notifications push météo (alertes orage, etc.) | Nécessite backend + consentement, hors scope "dashboard" |
| V2-03 | Cartes météo interactives (radar, couches) | Trop lourd, API gratuite limitée |
| V2-04 | Partage social / captures d'écran stylées | Nice-to-have, pas core value |
| V2-05 | Multi-langues (i18n) | FR/EN suffisant pour V1, ajout trivial plus tard |
| V2-06 | Widgets OS (iOS/Android) | Nécessite build natif, hors web MVP |
| V2-07 | Historique météo / graphiques | Données non dispo sur API gratuite courante |
| V2-08 | Mode "planification voyage" (météo multi-villes) | Étend le scope single-city |

---

## 5. Contraintes métier & Règles de gestion

| Contrainte | Détail |
|------------|--------|
| **API météo** | Gratuite, sans clé ou clé libre (ex: Open-Meteo, wttr.in, WeatherAPI free tier). **Pas de facturation possible.** |
| **Géolocalisation** | Browser Geolocation API (HTTPS requis) + fallback IP (ipapi.co ou similaire gratuit). |
| **Géocodage ville** | API gratuite (Open-Meteo geocoding, Nominatim, ou simili). Rate limit respecté. |
| **Fonds animés** | CSS/Canvas/WebGL légers (< 50 Ko gzippés), pas de vidéo. 6 thèmes : soleil, nuages, pluie, orage, neige, brume. |
| **Rafraîchissement** | Auto 10 min + manuel. Pas de WebSocket (API REST only). |
| **Données personnelles** | Aucune. Pas de tracking, pas de cookies, pas de localStorage hors historique villes (5 entrées max). |
| **Navigateurs cibles** | Dernières 2 versions Chrome, Firefox, Safari, Edge (mobile + desktop). |
| **Hébergement** | Statique (Netlify, Vercel, GitHub Pages, Cloudflare Pages). Pas de serveur Node requis pour V1. |
| **Budget** | 0 € / mois (tiers gratuits uniquement). |

---

## 6. Journal de passation pour l'Architecte

### Points d'attention
1. **Choix API météo** : Valider une API gratuite *sans clé* ou avec clé *non sensible* (ex: Open-Meteo = sans clé, 10k req/jour). Documenter le choix dans `docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md`.
2. **Géocodage** : Même contrainte (gratuit, rate limit bas). Prévoir cache côté client (localStorage 24h).
3. **Fonds animés** : Définir la stratégie : CSS-only (préféré) vs Canvas vs Lottie. Poids total < 100 Ko.
4. **Architecture** : Single-page static (Vite/Vanilla/React/Preact/Svelte) → build statique. Pas de backend V1.
5. **Service Worker** : Workbox ou SW manuel minimal. Stratégie `stale-while-revalidate` pour API météo.
6. **Accessibilité** : Tester avec lecteur d'écran (NVDA/VoiceOver) + axe-core en CI.

### Questions ouvertes pour l'Architecte
- Framework frontend ? (Vanilla TS + Vite recommandé pour Ponytail — zéro dépo, 15 Ko gz)
- Gestion d'état ? (Signals/Store minimal ou `useState` + context si React)
- Tests : Vitest + Playwright ? (QA définira la stratégie)
- Déploiement : Netlify (gratuit, preview deploy, headers CSP faciles) ?

### Risques identifiés
| Risque | Probabilité | Impact | Mitigation |
|--------|-------------|--------|------------|
| API météo change / coupe accès gratuit | Moyenne | Élevé | Abstraction `WeatherProvider` + fallback wttr.in |
| Rate limit géocodage atteint | Faible | Moyen | Cache localStorage 24h + debounce 300 ms |
| Fond animé trop lourd sur mobile bas de gamme | Moyenne | Moyen | Option `prefers-reduced-motion` + fallback statique |
| HTTPS requis pour géolocalisation (localhost) | Certain | Bloquant | `vite --host` + `mkcert` ou tunnel (ngrok/cloudflared) pour dev local |

---

*Document généré par le Product Manager — Étape 1 terminée le 2026-12-14*