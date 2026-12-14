# MoodSky — Cahier des charges technique

## 1. Stack technique retenue & Justifications

| Couche | Choix | Justification (Ponytail = le moins de code possible) |
|--------|-------|-----------------------------------------------------|
| **Build / Dev** | **Vite 5** + TypeScript | Zéro config, HMR instantané, build statique natif, ~15 Ko gz app vide |
| **Runtime** | **Vanilla TypeScript** (pas de React/Preact/Svelte) | Pas de Virtual DOM, pas de bundle framework, signaux natifs via `signal-utils` (1 Ko) ou simple `EventTarget` — suffit pour 6 composants |
| **CSS** | **CSS natif + Custom Properties** + `@layer` | Pas de CSS-in-JS, pas de Tailwind (poids), variables CSS pour theming météo, `@layer` pour ordre prévisible |
| **Animations fond** | **CSS-only** (keyframes + `prefers-reduced-motion`) | 0 Ko JS, GPU-acceleré, 6 thèmes météo en ~3 Ko CSS gzippés |
| **État** | **`EventTarget` natif** (pub/sub) + `localStorage` | 0 dépo, typable, assez pour météo + ville + historique 5 villes |
| **API météo** | **Open-Meteo** (gratuit, sans clé, CORS OK, 10k req/jour) | `https://api.open-meteo.com/v1/forecast` — current + daily 3 jours en 1 appel |
| **Géocodage** | **Open-Meteo Geocoding** (gratuit, sans clé) | `https://geocoding-api.open-meteo.com/v1/search` — autocomplete + coords |
| **Fallback IP** | **ipapi.co** (gratuit, 1k req/jour, CORS) | `https://ipapi.co/json/` — seulement si GPS refusé |
| **Service Worker** | **Workbox (generateSW)** via Vite plugin | `stale-while-revalidate` pour API, cache first pour assets, ~3 Ko gz |
| **Déploiement** | **Netlify** (gratuit, preview deploy, headers `_headers`, redirects `_redirects`) | Push → live, HTTPS auto, CSP facile, pas de config serveur |
| **Tests** | **Vitest** (unit) + **Playwright** (e2e) | Rapides, natifs Vite, CI GitHub Actions gratuite |
| **Lint/Format** | **Biome** (remplace ESLint + Prettier) | 1 outil, 10x plus vite, config unique |

> **Règle Ponytail appliquée** : Aucune dépendance pour "plus tard". Chaque ligne de config justifiée par un besoin V1 explicite.

---

## 2. Arborescence complète du projet

```
MoodSky/
├── .github/
│   └── workflows/
│       └── ci.yml              # CI: lint + typecheck + test + build
├── client/                     # 🔒 Périmètre Frontend exclusif
│   ├── public/
│   │   ├── sw.js               # Service Worker (généré par Workbox)
│   │   ├── manifest.webmanifest
│   │   └── favicon.svg
│   ├── src/
│   │   ├── main.ts             # Bootstrap: register SW, init app, hydrate cache
│   │   ├── app.ts              # Racine: état global (EventTarget), routing trivial
│   │   ├── styles/
│   │   │   ├── index.css       # @layer reset, tokens, base, components, utilities
│   │   │   ├── tokens.css      # Design tokens (couleurs, spacing, typography, motion)
│   │   │   ├── weather-bg.css  # 6 thèmes météo animés (CSS-only)
│   │   │   └── skeleton.css    # États de chargement
│   │   ├── components/
│   │   │   ├── WeatherCard.ts          # Température géante + condition + icône
│   │   │   ├── ForecastStrip.ts        # 3 jours horizontal scroll
│   │   │   ├── CitySearch.ts           # Autocomplete + historique 5 villes
│   │   │   ├── RefreshButton.ts        # Pull-to-refresh + bouton
│   │   │   ├── OfflineBanner.ts        # Badge "Données locales"
│   │   │   └── ErrorToast.ts           # Erreur API douce + retry
│   │   ├── services/
│   │   │   ├── weather.ts      # Open-Meteo client (typé, retry, cache 10 min)
│   │   │   ├── geocoding.ts    # Open-Meteo Geocoding + ipapi.co fallback
│   │   │   ├── storage.ts      # localStorage wrapper typé (ville, historique, cache)
│   │   │   └── events.ts       # EventTarget global typé (WeatherEvents)
│   │   ├── types/
│   │   │   ├── weather.ts      # Interfaces Open-Meteo response mappées
│   │   │   ├── geo.ts          # Ville, coordonnées, historique
│   │   │   └── events.ts       # Types événements globaux
│   │   └── utils/
│   │       ├── dom.ts          # Helpers: qs, qsa, on, off, raf, debounce
│   │       ├── format.ts       # Temp, date, vent, traduction codes météo FR
│   │       └── a11y.ts         # focusTrap, announce, prefersReducedMotion
│   ├── index.html              # Shell minimal + preload critical CSS
│   ├── vite.config.ts          # Vite + Workbox + Biome + build config
│   ├── tsconfig.json
│   └── package.json
├── tests/                      # 🔒 Périmètre QA exclusif
│   ├── unit/
│   │   ├── weather.test.ts
│   │   ├── geocoding.test.ts
│   │   ├── storage.test.ts
│   │   └── format.test.ts
│   ├── e2e/
│   │   ├── happy-path.spec.ts
│   │   ├── offline.spec.ts
│   │   ├── a11y.spec.ts
│   │   └── city-search.spec.ts
│   └── fixtures/
│       ├── open-meteo-current.json
│       ├── open-meteo-daily.json
│       └── geocoding-paris.json
├── docs/
│   ├── 01-CAHIER-DES-CHARGES-PRODUIT.md
│   ├── 02-CAHIER-DES-CHARGES-TECHNIQUE.md   ← CE FICHIER
│   ├── 03-CAHIER-DES-CHARGES-FRONTEND.md    (à venir)
│   ├── 04-CAHIER-DES-CHARGES-BACKEND.md     (N/A V1 - pas de backend)
│   ├── 05-CAHIER-DES-CHARGES-QA.md          (à venir)
│   ├── 06-CAHIER-DES-CHARGES-DEPLOIEMENT.md (à venir)
│   └── STATUS.md
├── .env.example                # Variables requises (aucune pour V1 - APIs sans clé)
├── .gitignore
├── package.json                # Workspace root (scripts CI)
├── README.md                   (à venir - DevOps)
└── AGENTS.md
```

> **Note** : Dossier `server/` absent — V1 100 % statique. Backend = APIs publiques tierces.

---

## 3. Architecture UI/UX & Liste des écrans

### 3.1 Navigation & Structure (Single Page)

```
┌─────────────────────────────────────────────────────────────┐
│  <header>                                                    │
│   ┌─────────────────────────────────────────────────────┐   │
│   │ 📍 [CitySearch]              [RefreshButton] 🔄     │   │
│   └─────────────────────────────────────────────────────┘   │
│  </header>                                                   │
│                                                              │
│  <main class="weather-bg" data-condition="clear">           │
│   ┌─────────────────────────────────────────────────────┐   │
│   │              <WeatherCard> (aria-live=polite)       │   │
│   │         22°C  ☀️  Ensoleillé                        │   │
│   │         Ressentie 24° · Humidité 45% · Vent 12 km/h │   │
│   └─────────────────────────────────────────────────────┘   │
│                                                              │
│   <details class="forecast-details">                        │
│     <summary>📅 Prévisions 3 jours</summary>                │
│     <ForecastStrip> ← scroll horizontal →                  │   │
│   </details>                                                │
│  </main>                                                     │
│                                                              │
│  <OfflineBanner> (fixed bottom, aria-live=assertive)       │
│  <ErrorToast> (fixed top-right, role=alert)                 │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Composants clés & États

| Composant | États | Accessibilité |
|-----------|-------|---------------|
| **WeatherCard** | `loading` (skeleton) → `loaded` → `error` (retry) | `aria-live=polite`, `role=region`, texte grand ≥ 72px |
| **ForecastStrip** | `loading` → `loaded` (3 cartes) → `empty` (pas de données) | `aria-label="Prévisions 3 jours"`, focus visible sur cartes |
| **CitySearch** | `idle` → `searching` (debounce 300ms) → `results` / `error` / `empty` | `aria-autocomplete=list`, `aria-controls`, clavier complet |
| **RefreshButton** | `idle` → `spinning` → `success` (toast) / `error` | `aria-label="Rafraîchir"`, `aria-busy` pendant chargement |
| **OfflineBanner** | `hidden` → `visible` (données locales) → `dismissed` | `role=status`, `aria-live=assertive`, bouton fermer |
| **ErrorToast** | `hidden` → `visible` (auto-dismiss 5s ou clic) | `role=alert`, `aria-live=assertive` |

### 3.3 Design System — Tokens (CSS Custom Properties)

```css
/* client/src/styles/tokens.css */
@layer tokens {
  :root {
    /* Couleurs sémantiques (light/dark auto via prefers-color-scheme) */
    --color-bg: #f5f5f5;
    --color-bg-elevated: #ffffff;
    --color-text: #1a1a1a;
    --color-text-muted: #666666;
    --color-primary: #2563eb;
    --color-primary-hover: #1d4ed8;
    --color-error: #dc2626;
    --color-success: #16a34a;
    --color-border: #e5e5e5;
    --color-focus: #2563eb;
    --color-overlay: rgba(0,0,0,0.08);

    /* Typographie */
    --font-sans: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    --font-mono: ui-monospace, SFMono-Regular, monospace;
    --text-xs: 0.75rem;    --text-sm: 0.875rem;  --text-base: 1rem;
    --text-lg: 1.125rem;   --text-xl: 1.25rem;   --text-2xl: 1.5rem;
    --text-3xl: 1.875rem;  --text-4xl: 2.25rem;  --text-5xl: 3rem;
    --text-6xl: 3.75rem;   --text-7xl: 4.5rem;   --text-8xl: 6rem;  /* Temp principale */

    /* Espacement (base 4px) */
    --space-1: 0.25rem;  --space-2: 0.5rem;  --space-3: 0.75rem;
    --space-4: 1rem;     --space-5: 1.25rem;  --space-6: 1.5rem;
    --space-8: 2rem;     --space-10: 2.5rem;  --space-12: 3rem;

    /* Rayons */
    --radius-sm: 0.25rem;  --radius-md: 0.5rem;  --radius-lg: 0.75rem;
    --radius-full: 9999px;

    /* Ombres */
    --shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
    --shadow-md: 0 4px 6px -1px rgba(0,0,0,0.1);
    --shadow-lg: 0 10px 15px -3px rgba(0,0,0,0.1);

    /* Transitions */
    --transition-fast: 150ms ease-out;
    --transition-base: 250ms ease-out;
    --transition-slow: 350ms ease-out;

    /* Z-index */
    --z-toast: 100;
    --z-banner: 50;
    --z-modal: 200;
  }

  @media (prefers-color-scheme: dark) {
    :root {
      --color-bg: #0f172a;
      --color-bg-elevated: #1e293b;
      --color-text: #f1f5f9;
      --color-text-muted: #94a3b8;
      --color-primary: #3b82f6;
      --color-primary-hover: #60a5fa;
      --color-border: #334155;
      --color-overlay: rgba(0,0,0,0.3);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :root {
      --transition-fast: 0ms;
      --transition-base: 0ms;
      --transition-slow: 0ms;
    }
  }
}
```

### 3.4 Fonds animés météo (CSS-only, ~3 Ko gz)

```css
/* client/src/styles/weather-bg.css */
@layer components {
  .weather-bg {
    position: relative;
    min-height: 100vh;
    transition: background var(--transition-slow);
    overflow: hidden;
  }

  .weather-bg::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    opacity: 0.6;
    animation: none;
  }

  /* 6 thèmes via data-condition sur <main> */
  .weather-bg[data-condition="clear"]::before {
    background: radial-gradient(ellipse at 20% 20%, #fef08a 0%, transparent 50%),
                radial-gradient(ellipse at 80% 80%, #fde047 0%, transparent 40%);
    animation: sunPulse 8s ease-in-out infinite;
  }

  .weather-bg[data-condition="cloudy"]::before {
    background: linear-gradient(135deg, #94a3b8 0%, #64748b 50%, #475569 100%);
    animation: cloudDrift 20s linear infinite;
  }

  .weather-bg[data-condition="rain"]::before {
    background: linear-gradient(180deg, #1e3a5f 0%, #0f172a 100%);
    animation: rainFall 1s linear infinite;
    background-image: url("data:image/svg+xml,<svg>...gouttes...</svg>");
  }

  .weather-bg[data-condition="thunderstorm"]::before {
    background: linear-gradient(180deg, #1e1b4b 0%, #0f172a 100%);
    animation: flash 3s ease-in-out infinite;
  }

  .weather-bg[data-condition="snow"]::before {
    background: linear-gradient(180deg, #e0e7ff 0%, #ffffff 100%);
    animation: snowFall 10s linear infinite;
    background-image: url("data:image/svg+xml,<svg>...flocons...</svg>");
  }

  .weather-bg[data-condition="fog"]::before {
    background: linear-gradient(180deg, #94a3b8 0%, #64748b 100%);
    animation: fogDrift 15s ease-in-out infinite;
  }

  @keyframes sunPulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.05); } }
  @keyframes cloudDrift { 0% { background-position: 0 0; } 100% { background-position: 200% 0; } }
  @keyframes rainFall { 0% { background-position: 0 0; } 100% { background-position: 0 100%; } }
  @keyframes flash { 0%,90%,100% { opacity: 0.6; } 92% { opacity: 1; } 94% { opacity: 0.6; } 96% { opacity: 1; } }
  @keyframes snowFall { 0% { background-position: 0 0; } 100% { background-position: 0 200%; } }
  @keyframes fogDrift { 0%,100% { filter: blur(0); } 50% { filter: blur(4px); } }

  @media (prefers-reduced-motion: reduce) {
    .weather-bg::before { animation: none !important; }
  }
}
```

> **Poids** : ~3 Ko gz (SVG inline base64 pour gouttes/flocons). Pas de Canvas, pas de JS, GPU-friendly.

---

## 4. Modèle de données (BDD) — Côté client uniquement

> **V1 = Pas de base de données**. État persistant dans `localStorage` uniquement.

### 4.1 Entités TypeScript

```typescript
// client/src/types/weather.ts
export interface WeatherCurrent {
  temperature: number;        // °C
  windSpeed: number;          // km/h
  windDirection: number;      // degrés
  humidity: number;           // %
  weatherCode: number;        // Code WMO (voir mapping)
  time: string;               // ISO 8601 local
  isDay: 1 | 0;
}

export interface WeatherDaily {
  date: string;               // YYYY-MM-DD
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipitationProbability: number; // 0-100
  precipitationSum: number;   // mm
  windSpeedMax: number;       // km/h
}

export interface WeatherResponse {
  current: WeatherCurrent;
  daily: WeatherDaily[];      // 3 éléments (today + 2 jours)
  timezone: string;
  latitude: number;
  longitude: number;
}

// Mapping WMO → condition UI + icône
export const WMO_CODES: Record<number, { label: string; icon: string; condition: ConditionKey }> = {
  0:  { label: "Ciel dégagé",       icon: "☀️",  condition: "clear" },
  1:  { label: "Principalement dégagé", icon: "🌤️", condition: "clear" },
  2:  { label: "Partiellement nuageux", icon: "⛅", condition: "cloudy" },
  3:  { label: "Couvert",           icon: "☁️",  condition: "cloudy" },
  45: { label: "Brouillard",        icon: "🌫️",  condition: "fog" },
  48: { label: "Brouillard givrant", icon: "🌫️",  condition: "fog" },
  51: { label: "Bruine légère",     icon: "🌦️",  condition: "rain" },
  53: { label: "Bruine modérée",    icon: "🌧️",  condition: "rain" },
  55: { label: "Bruine dense",      icon: "🌧️",  condition: "rain" },
  61: { label: "Pluie légère",      icon: "🌦️",  condition: "rain" },
  63: { label: "Pluie modérée",     icon: "🌧️",  condition: "rain" },
  65: { label: "Pluie forte",       icon: "🌧️",  condition: "rain" },
  71: { label: "Neige légère",      icon: "🌨️",  condition: "snow" },
  73: { label: "Neige modérée",     icon: "❄️",   condition: "snow" },
  75: { label: "Neige forte",       icon: "❄️",   condition: "snow" },
  80: { label: "Averses légères",   icon: "🌦️",  condition: "rain" },
  81: { label: "Averses modérées",  icon: "🌧️",  condition: "rain" },
  82: { label: "Averses violentes", icon: "🌧️",  condition: "rain" },
  95: { label: "Orage",             icon: "⛈️",  condition: "thunderstorm" },
  96: { label: "Orage grêle légère", icon: "⛈️", condition: "thunderstorm" },
  99: { label: "Orage grêle forte",  icon: "⛈️", condition: "thunderstorm" },
};

export type ConditionKey = "clear" | "cloudy" | "rain" | "thunderstorm" | "snow" | "fog";
```

```typescript
// client/src/types/geo.ts
export interface City {
  name: string;
  country: string;
  admin1?: string;      // Région/État
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface GeocodingResponse {
  results: City[];
  generationtime_ms: number;
}

export interface StoredCity extends City {
  searchedAt: number;   // timestamp pour tri historique
}
```

```typescript
// client/src/types/events.ts
export interface WeatherEvents extends EventTarget {
  addEventListener<K extends keyof WeatherEventMap>(type: K, listener: (ev: WeatherEventMap[K]) => void, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof WeatherEventMap>(type: K, listener: (ev: WeatherEventMap[K]) => void, options?: boolean | EventListenerOptions): void;
  dispatchEvent<K extends keyof WeatherEventMap>(event: WeatherEventMap[K]): boolean;
}

export interface WeatherEventMap {
  "weather:update": CustomEvent<WeatherResponse>;
  "weather:error": CustomEvent<{ message: string; retry: boolean }>;
  "city:change": CustomEvent<City>;
  "city:history-update": CustomEvent<StoredCity[]>;
  "offline:change": CustomEvent<boolean>;
  "loading:change": CustomEvent<boolean>;
}
```

---

## 5. Contrat d'API (Endpoints externes)

> **Architecture** : Client → APIs publiques tierces. Pas de proxy backend V1.

### 5.1 Open-Meteo — Météo actuelle + 3 jours

```
GET https://api.open-meteo.com/v1/forecast
```

| Paramètre | Valeur | Requis |
|-----------|--------|--------|
| `latitude` | `number` | ✅ |
| `longitude` | `number` | ✅ |
| `current` | `temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m` | ✅ |
| `daily` | `weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,windspeed_10m_max` | ✅ |
| `forecast_days` | `3` | ✅ |
| `timezone` | `auto` | ✅ |

**Réponse succès (200)** — mappée vers `WeatherResponse` (voir types)

**Erreurs** :
- `400` : Paramètres invalides → `weather:error` `{ message: "Coordonnées invalides", retry: false }`
- `429` : Rate limit (10k/jour) → `weather:error` `{ message: "Trop de requêtes, réessayez plus tard", retry: true }`
- `5xx` : Serveur → `weather:error` `{ message: "Service météo indisponible", retry: true }`

---

### 5.2 Open-Meteo Geocoding — Autocomplete ville

```
GET https://geocoding-api.open-meteo.com/v1/search
```

| Paramètre | Valeur | Requis |
|-----------|--------|--------|
| `name` | `string` (≥ 3 caractères) | ✅ |
| `count` | `10` | ✅ |
| `language` | `fr` | ✅ |
| `format` | `json` | ✅ |

**Réponse succès (200)** → `GeocodingResponse` (voir types)

**Erreurs** : Même codes qu'au-dessus. Cache localStorage 24h par requête.

---

### 5.3 ipapi.co — Fallback IP (GPS refusé)

```
GET https://ipapi.co/json/
```

**Réponse succès (200)** :
```json
{
  "latitude": 48.8566,
  "longitude": 2.3522,
  "city": "Paris",
  "region": "Île-de-France",
  "country_name": "France",
  "timezone": "Europe/Paris"
}
```
→ Converti en `City` pour initialiser l'app.

**Erreurs** : `429` (1k/jour) → fallback ville par défaut (Paris) + toast info.

---

## 6. Sécurité & Authentification

| Aspect | Décision V1 |
|--------|-------------|
| **Authentification** | Aucune. App 100 % publique, sans compte. |
| **Secrets / Clés API** | Aucune. Open-Meteo + ipapi.co = sans clé. |
| **Variables d'env** | `.env.example` vide (documenté pour V2 futur). |
| **CSP** | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src https://api.open-meteo.com https://geocoding-api.open-meteo.com https://ipapi.co;` via Netlify `_headers` |
| **HTTPS** | Obligatoire (Netlify auto). Requis pour Geolocation API. |
| **Données perso** | Aucune collectée. `localStorage` : ville courante + historique 5 villes (utilisateur seul). |
| **Cookies** | Aucun. |
| **Tracking / Analytics** | Aucun. |

---

## 7. Journal de passation pour Frontend & Backend

### 7.1 Ordre d'implémentation recommandé (Frontend)

| Sprint | Livrable | Fichiers concernés | Critère Done |
|--------|----------|-------------------|--------------|
| **1** | **Bootstrap + Design tokens + Weather BG** | `main.ts`, `styles/tokens.css`, `styles/weather-bg.css`, `index.html` | Page vide avec fond "clear" animé, tokens OK, dark/light auto |
| **2** | **Services météo + géocodage + storage** | `services/weather.ts`, `services/geocoding.ts`, `services/storage.ts`, `types/*` | Appel Open-Meteo OK, autocomplete ville OK, cache localStorage 10 min météo / 24h geo |
| **3** | **État global + Composants cœur** | `app.ts`, `services/events.ts`, `components/WeatherCard.ts`, `components/RefreshButton.ts` | Temp géante + condition + fond sync, refresh manuel + auto 10 min |
| **4** | **Composants secondaires + A11y** | `components/ForecastStrip.ts`, `components/CitySearch.ts`, `components/OfflineBanner.ts`, `components/ErrorToast.ts`, `utils/a11y.ts` | 3 jours scroll, recherche ville + historique 5, badge offline, toast erreur, clavier complet |
| **5** | **Service Worker + Polish + Build** | `vite.config.ts` (Workbox), `public/manifest.webmanifest`, `styles/skeleton.css` | SW `stale-while-revalidate`, installable PWA, skeletons < 500ms, build < 100 Ko gz |
| **6** | **Tests + CI** | `tests/unit/*`, `tests/e2e/*`, `.github/workflows/ci.yml` | Couverture ≥ 80% unit, 4 scénarios e2e passent, CI verte |

### 7.2 Backend — **N/A pour V1**

> Aucun code backend à écrire. Les "endpoints" sont des APIs tierces documentées en §5.
> Si V2 ajoute backend (notifications, favoris multi-devices) → nouveau cahier `docs/04-CAHIER-DES-CHARGES-BACKEND.md`.

### 7.3 Points d'attention pour le développeur Frontend

1. **Géolocalisation HTTPS** : En local, `vite --host` + `mkcert` (ou `npx https-localhost`) pour tester GPS. Doc dans `README.md`.
2. **Mapping WMO** : Utiliser `WMO_CODES` exact — ne pas recréer. Tests unitaires sur codes limites (45, 48, 95, 99).
3. **Fond météo** : Le `data-condition` sur `<main>` piloté par `weather:update` → un seul `classList` swap.
4. **Cache** : `storage.ts` gère TTL (10 min météo, 24h geo). Invalider sur `city:change` + `weather:update`.
5. **Réduit mouvement** : `@media (prefers-reduced-motion: reduce)` désactive TOUTES les animations (fond + transitions UI).
6. **Erreurs** : `ErrorToast` auto-retry 30s sur `retry: true`. Max 3 tentatives puis fond neutre + message.
7. **Performance** : Budget JS < 30 Ko gz (cible ~15 Ko). Pas de `moment.js`/`date-fns` — `Intl.DateTimeFormat` + `format.ts` natif.

---

*Document généré par l'Architecte & UI/UX — Étape 2 terminée le 2026-12-14*