export interface StoredCity {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  searchedAt: number;
}

const HISTORY_KEY = 'moodsky_city_history';

export function getCityHistory(): StoredCity[] {
  try {
    const data = localStorage.getItem(HISTORY_KEY);
    if (!data) return [];
    const history = JSON.parse(data) as StoredCity[];
    return history.sort((a, b) => b.searchedAt - a.searchedAt).slice(0, 5);
  } catch {
    return [];
  }
}

export function addCityToHistory(city: StoredCity): void {
  const history = getCityHistory();
  const existingIndex = history.findIndex(c => c.name === city.name && c.country === city.country);
  if (existingIndex >= 0) {
    history.splice(existingIndex, 1);
  }
  history.unshift({ ...city, searchedAt: Date.now() });
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 5)));
}

export function clearHistory(): void {
  localStorage.removeItem(HISTORY_KEY);
}