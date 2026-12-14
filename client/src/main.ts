import { fetchWeather, searchCity, getIpLocation } from './services/weather.js';
import { getCityHistory, addCityToHistory } from './services/storage.js';
import { createAppState } from './types/index.js';

const appState = createAppState();

let currentCity: { name: string; lat: number; lon: number; timezone: string } | null = null;

const elements = {
  skeleton: document.getElementById('skeleton'),
  content: document.querySelector('.weather-content') as HTMLElement,
  temperature: document.getElementById('temperature'),
  conditionIcon: document.getElementById('condition-icon') as HTMLElement,
  conditionText: document.getElementById('condition-text'),
  feelsLike: document.getElementById('feels-like'),
  details: document.getElementById('details'),
  forecastStrip: document.getElementById('forecast-strip'),
  cityInput: document.getElementById('city-input') as HTMLInputElement,
  refreshBtn: document.getElementById('refresh-btn') as HTMLButtonElement,
  offlineBanner: document.getElementById('offline-banner') as HTMLElement,
  errorToast: document.getElementById('error-toast') as HTMLElement,
  errorMessage: document.getElementById('error-message'),
  errorRetry: document.getElementById('error-retry') as HTMLButtonElement,
  app: document.getElementById('weather-app') as HTMLElement,
};

const DEBOUNCE_MS = 300;
let searchTimeout: number;

function showLoading(show: boolean) {
  appState.dispatchEvent(new CustomEvent('loading:changed', { detail: show }));
  elements.skeleton.hidden = !show;
  elements.content.hidden = show;
}

function showError(message: string, retry: boolean = true) {
  elements.errorMessage.textContent = message;
  elements.errorToast.hidden = !retry;
  if (!retry) elements.errorToast.hidden = true;
}

function hideError() {
  elements.errorToast.hidden = true;
}

function setWeather(weather: any) {
  elements.skeleton.hidden = true;
  elements.content.hidden = false;

  elements.temperature.textContent = `${weather.current.temperature}°C`;
  elements.conditionIcon.textContent = weather.conditionIcon || '☀️';
  elements.conditionText.textContent = weather.conditionLabel;

  const windDir = Math.round(weather.current.windDirection / 45) * 45;
  const windIcons = ['→', '↗', '↑', '↖', '←', '↙', '↓', '↘'];
  const windDirIcon = weather.current.windDirection >= 337.5 || weather.current.windDirection < 22.5
    ? windIcons[0]
    : windIcons[Math.floor(weather.current.windDirection / 45) % 8];

  elements.details.innerHTML = `
    <div>Ressentie: ${weather.current.feelsLike}°C</div>
    <div>Humidité: ${weather.current.humidity}%</div>
    <div>Vent: ${weather.current.windSpeed} km/h ${windDirIcon}</div>
  `;

  elements.forecastStrip.innerHTML = weather.daily.slice(0, 3).map((day: any, i: number) => {
    const date = new Date(day.date);
    const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    const icon = weather.conditionIcon || '☀️';
    return `
      <div class="forecast-day" style="min-width: 80px">
        <div class="forecast-date">${dayNames[date.getDay()]}</div>
        <div class="forecast-icon">${icon}</div>
        <div class="forecast-temp">${Math.round(day.tempMax)}°/${Math.round(day.tempMin)}°</div>
        <div class="forecast-precip">${day.precipProbability}%</div>
      </div>
    `;
  }).join('');

  elements.app.dataset.condition = weather.condition;
}

async function loadWeather(lat: number, lon: number) {
  showLoading(true);
  hideError();

  try {
    const weather = await fetchWeather(lat, lon);
    setWeather(weather);
  } catch (e) {
    showError('Impossible de charger la météo', true);
  }
}

async function initializeWithLocation() {
  if (!navigator.geolocation) {
    await loadWeather(48.8566, 2.3522);
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      await loadWeather(pos.coords.latitude, pos.coords.longitude);
    },
    async () => {
      try {
        const city = await getIpLocation();
        addCityToHistory(city as any);
        currentCity = city;
        await loadWeather(city.latitude, city.longitude);
      } catch {
        await loadWeather(48.8566, 2.3522);
      }
    },
    { enableHighAccuracy: false, timeout: 5000 }
  );
}

elements.refreshBtn.addEventListener('click', async () => {
  if (currentCity) {
    await loadWeather(currentCity.lat, currentCity.lon);
  }
});

elements.cityInput.addEventListener('input', (e) => {
  const target = e.target as HTMLInputElement;
  clearTimeout(searchTimeout);

  if (target.value.length < 3) return;

  searchTimeout = setTimeout(async () => {
    try {
      const results = await searchCity(target.value);
      if (results.length === 1) {
        const city = results[0];
        addCityToHistory(city as any);
        currentCity = city;
        target.value = city.name;
        await loadWeather(city.latitude, city.longitude);
      } else if (results.length > 0) {
        // Pour un vrai autocomplete, afficher une liste déroulante
        // Ici, on prend le premier résultat
        const city = results[0];
        addCityToHistory(city as any);
        currentCity = city;
        target.value = city.name;
        await loadWeather(city.latitude, city.longitude);
      }
    } catch (e) {
      showError('Ville inconnue', false);
    }
  }, DEBOUNCE_MS);
});

// Gestion hors ligne
window.addEventListener('online', () => {
  elements.offlineBanner.hidden = true;
  if (currentCity) loadWeather(currentCity.lat, currentCity.lon);
});

window.addEventListener('offline', () => {
  elements.offlineBanner.hidden = false;
});

elements.errorRetry.addEventListener('click', () => {
  if (currentCity) loadWeather(currentCity.lat, currentCity.lon);
});

// Initialisation
document.addEventListener('DOMContentLoaded', async () => {
  // Afficher l'historique dans l'input
  const history = getCityHistory();
  if (history.length > 0) {
    elements.cityInput.value = history[0].name;
  }

  // Détection thème clair/sombre
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', prefersDark);

  await initializeWithLocation();

  // Vérifier si on est en ligne
  if (!navigator.onLine) {
    elements.offlineBanner.hidden = false;
  }
});

// Service Worker registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}