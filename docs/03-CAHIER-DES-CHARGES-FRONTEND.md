# MoodSky — Cahier des charges Frontend

## 1. Écrans et composants implémentés

### Vue principale unique (SPA)

```
┌─────────────────────────────────────────────────────────────────────┐
│  <header class="header">                                           │
│    [📍] <CitySearch />          <button class="refresh">🔄</button> │
│  </header>                                                            │
│                                                                     │
│  <main class="weather-bg" data-condition="clear">                   │
│    ┌───────────────────────────────────────────────────────────────┐│
│    │  <WeatherCard>                                                ││
│    │    [icon météo]                                              ││
│    │    [temp 72px] [condition texte]                             ││
│    │    Ressentie 24° · Hum 45% · Vent 12 km/h                    ││
│    │  </WeatherCard>                                               ││
│    └───────────────────────────────────────────────────────────────┘│
│                                                                     │
│    <details class="forecast-details">                             │
│      <summary>📅 Prévisions 3 jours</summary>                     │
│      <ForecastStrip />  ← scroll horizontal →                      │
│    </details>                                                       │
│  </main>                                                            │
│                                                                     │
│  <OfflineBanner />  (fixed bottom, "Données locales")              │
│  <ErrorToast />   (fixed top-right, role="alert")                  │
└─────────────────────────────────────────────────────────────────────┘
```

### Composants implémentés

| Fichier | Rôle | États gérés | Accessibilité clé |
|---------|------|-------------|-------------------|
| `main.ts` | Bootstrap global | init SW, events, cache, thème | CSP, preload CSS |
| `app.ts` | État global | EventTarget `appState`, `loading`, `offline` | `aria-live` sur météo |
| `WeatherCard.ts` | Température + condition | loading → loaded → error | `role=region`, texte ≥ 72px, `aria-live=polite` |
| `ForecastStrip.ts` | 3 prochains jours | empty (pas de données) | `aria-label="Prévisions 3 jours"`, scroll keyboard |
| `CitySearch.ts` | Recherche ville | idle → searching (debounce) → results → error → empty | `aria-autocomplete=list`, `aria-controls`, focus clavier |
| `RefreshButton.ts` | Rafraîchir | idle → spinning | `aria-label`, `aria-busy` pendant fetch |
| `OfflineBanner.ts` | Badge hors ligne | hidden → visible | `role=status`, `aria-live=assertive` |
| `ErrorToast.ts` | Toast erreur | hidden → visible (auto-dismiss 5s) | `role=alert`, `aria-live=assertive` |

---

## 2. Gestion d'état & Navigation

### Architecture d'état (Ponytail)

```typescript
// client/src/services/events.ts
const appState = new EventTarget() as WeatherEvents;

// Pseudo-code pattern
appState.addEventListener("weather:update", (e) => {
  weatherCard.render(e.detail);
  document.querySelector("main")!.className = "weather-bg " + e.detail.condition;
});

appState.addEventListener("loading:change", (e) => {
  refreshButton.setLoading(e.detail);
  skeleton.toggle(e.detail);
});
```

- **Un seul EventTarget global** (150 lignes max)
- **Pas de framework** (Redux, Zustand, Signals)
- **Événements typés** via `WeatherEventMap` (see `docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md` types)
- **Pas de routing** : Single Page Application (une seule page HTML)

### Synchronisation UI ↔ API

| Événement | Émetteur | Consommateur |
|-----------|----------|--------------|
| `weather:update` | `weather.fetch()` | `WeatherCard`, `ForecastStrip`, `main` (fond) |
| `loading:change` | `weather.fetch()`, `geocoding.search()` | `Skeleton`, `RefreshButton` |
| `weather:error` | `weather.fetch()` | `ErrorToast` |
| `city:change` | `CitySearch` | `weather.fetch()`, `storage.setCity()` |
| `offline:change` | `navigator.onLine` | `OfflineBanner` |

---

## 3. Intégration API

### 3.1 Services API (Vanilla TypeScript)

```typescript
// client/src/services/weather.ts
export async function fetchWeather(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<WeatherResponse> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lon));
  url.searchParams.set("current", "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,apparent_temperature,is_day");
  url.searchParams.set("daily", "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,windspeed_10m_max");
  url.searchParams.set("forecast_days", "3");
  url.searchParams.set("timezone", "auto");

  const cached = storage.getWeather(lat, lon);
  if (cached && Date.now() - cached.timestamp < 10 * 60 * 1000) {
    return cached.data; // TTL 10 min
  }

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) throw new WeatherError(res.status, await res.text());
  const data = await res.json();

  const mapped = mapOpenMeteoToWeather(data);
  storage.setWeather(lat, lon, mapped); // cache
  return mapped;
}

// Retry avec exponential backoff
export async function retry<T>(fn: () => Promise<T>, retries = 3, delay = 1000): Promise<T> {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i === retries - 1) throw e;
      await new Promise(r => setTimeout(r, delay * Math.pow(2, i)));
    }
  }
  throw new Error("Retry exhausted");
}
```

### 3.2 Endpoints branchés

| Fonctionnalité | Endpoint client | Cache | Fallback |
|----------------|-----------------|-------|----------|
| Météo actuelle + 3jours | `fetchWeather()` → Open-Meteo | localStorage 10 min (TTL) | Retry 3x, puis toast erreur |
| Recherche ville | `geocoding.search()` → Open-Meteo Geocoding | localStorage 24h par nom | Aucun |
| Position IP | `fetchIpLocation()` → ipapi.co | N/A (une seule fois) | Ville par défaut Paris |

### 3.3 Mock / Attente Backend

**Aucun mock nécessaire.** Tous les endpoints sont des APIs publiques tierces accessibles CORS. Le frontend est livré tel quel.

---

## 4. Variables d'environnement client

**Aucune variable d'environnement pour V1.**

```bash
# client/.env.example (vide - V1 sans clés)
# Variables publiques requises : aucune
# Les URLs API sont hardcodées dans services/ :
# - OPEN_WEATHER_URL (dans fetchWeather)
# - OPEN_GEOCODING_URL (dans geocoding.ts)
# - IP_GEO_URL (dans ipapi.ts)
```

> Toutes les URLs sont `https://` et publiques. Aucun `import.meta.env.VITE_*` requis.

---

## 5. Journal de passation pour le QA

### Scénarios UI à tester en priorité

| Scénario | Device | Étapes | Résultat attendu |
|----------|--------|--------|------------------|
| **Accueil** | Desktop 1440×900 | Ouvrir app → accepter location | Temp 72px, fond "sunny", prévisions 3 col |
| **Refuser géoloc** | Mobile 375×667 | Refuser → saisir "Lyon" | Résultats Lyon, historique ajouté |
| **Pull-to-refresh** | Mobile (iOS/Android) | Gesture ↓ | Spinner, nouvelles données, fond actualisé |
| **Offline** | Tous | Déconnecter réseau → rafraîchir | Badge "Données locales", affichage cache |
| **Erreur API** | Tous | Simuler 500 ou timeout | Toast "Service indisponible", retry auto |
| **Dark mode** | Tous | `prefers-color-scheme: dark` | Fond sombre, texte clair, animations |
| **Reduced motion** | Tous | `prefers-reduced-motion: reduce` | Aucune animation, transitions instant |

### Limites connues (à tester)

| Limite | Impact | Comment tester |
|--------|--------|----------------|
| Rate limit Open-Meteo (10k/jour) | App affichera erreur 429 après quota | Test CI: mock 429, vérifier toast + retry |
| Rate limit ipapi.co (1k/jour) | Fallback Paris si dépassé | Tester avec compteur API ou mock |
| Géoloc GPS hors ligne | Impossible — fallback IP | Tester en mode airplane |
| Fond "thunderstorm" CSS complexité | Peut ramer sur mobile bas | Tester sur Galaxy A10, vérifier 60 fps |
| Scroll horizontal prévisions | Défilement peut être saccadé | Tester avec 10 items (déjà 3, OK) |

### Checklist d'acceptation QA

- [ ] TTI < 2s sur 3G (Lab test avec Chrome DevTools)
- [ ] Temp affichée en ≥ 72px (WCAG AAA)
- [ ] Contraste texte/bg ≥ 4.5:1
- [ ] Navigation clavier complète (Tab, Enter, Échap)
- [ ] `aria-live` sur météo (NVDA/VoiceOver)
- [ ] Fond change bien en 6 états (sunny, cloudy, rain, thunder, snow, fog)
- [ ] Historique 5 villes persiste après refresh
- [ ] Cache météo remis à jour toutes les 10 min max
- [ ] Build gz < 100 Ko (vérifier `dist/assets/*.css.gz`, `*.js.gz`)

---

## 6. Spécifications techniques Frontend (Ponytail)

### 6.1 Structure des fichiers

```
client/
├── public/
│   ├── sw.js              # Workbox generateSW output
│   ├── manifest.webmanifest
│   ├── favicon.svg
│   └── assets/            # Icons, fonts (si besoin)
├── src/
│   ├── main.ts            # Entry: SW, events init, loading
│   ├── app.ts             # EventTarget global, init weather
│   ├── types/
│   │   ├── weather.ts
│   │   ├── geo.ts
│   │   └── events.ts
│   ├── services/
│   │   ├── weather.ts
│   │   ├── geocoding.ts
│   │   ├── storage.ts
│   │   └── events.ts
│   ├── components/
│   │   ├── WeatherCard.ts
│   │   ├── ForecastStrip.ts
│   │   ├── CitySearch.ts
│   │   ├── RefreshButton.ts
│   │   ├── OfflineBanner.ts
│   │   └── ErrorToast.ts
│   ├── utils/
│   │   ├── dom.ts
│   │   ├── format.ts
│   │   └── a11y.ts
│   └── styles/
│       ├── index.css
│       ├── tokens.css
│       ├── weather-bg.css
│       └── skeleton.css
```

### 6.2 Build & Déploiement

```json
// package.json scripts
{
  "dev": "vite",                                   // HMR localhost
  "build": "vite build",                           // prod dist/
  "preview": "vite preview",                       // test build local
  "@sveltejs/vite-plugin-svelte": "build"          // SW auto-gen
}
```

Build statique Netlify :

```toml
# netlify.toml
[build]
  publish = "client/dist"
  command = "cd client && npm ci && npm run build"
```

### 6.3 Performance

| Métrique | Cible | Métode |
|----------|-------|--------|
| LCP (First Contentful Paint) | < 1.5s | Lighthouse |
| TTI | < 2s | Chrome DevTools |
| JS gzipped | < 15 Ko | `dist/assets/*.js.gz` |
| CSS gzipped | < 10 Ko | `dist/assets/*.css.gz` |
| Images/fonts | ≤ 10 Ko | Icône emoji (pas d'images) |

---

*Document généré par le Développeur Frontend — Étape 4 terminée le 2026-12-14*