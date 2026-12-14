import { WeatherResponse, getWeatherCondition, getConditionLabel, getConditionIcon, City } from '../types/weather.js';

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const IP_API_URL = 'https://ipapi.co/json/';

const cache = new Map<string, { data: WeatherResponse; timestamp: number }>();
const WEATHER_CACHE_TTL = 10 * 60 * 1000; // 10 minutes
const GEOCODING_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

export async function fetchWeather(lat: number, lon: number, signal?: AbortSignal): Promise<WeatherResponse> {
  const key = `${lat},${lon}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < WEATHER_CACHE_TTL) {
    return cached.data;
  }

  const url = new URL(OPEN_METEO_URL);
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set('current', 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,is_day');
  url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max');
  url.searchParams.set('forecast_days', '3');
  url.searchParams.set('timezone', 'auto');

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) throw new Error(`API error: ${res.status}`);

  const data = await res.json();

  const conditionCode = data.current?.weather_code ?? 0;
  const weather: WeatherResponse = {
    current: {
      temperature: Math.round(data.current?.temperature_2m ?? 0),
      feelsLike: Math.round(data.current?.apparent_temperature ?? 0),
      humidity: data.current?.relative_humidity_2m ?? 0,
      windSpeed: Math.round(data.current?.wind_speed_10m ?? 0),
      windDirection: data.current?.wind_direction_10m ?? 0,
      weatherCode: conditionCode,
      isDay: data.current?.is_day === 1,
      time: data.current?.time ?? '',
    },
    daily: (data.daily?.time ?? []).map((date: string, i: number) => ({
      date,
      weatherCode: data.daily?.weather_code?.[i] ?? 0,
      tempMax: Math.round(data.daily?.temperature_2m_max?.[i] ?? 0),
      tempMin: Math.round(data.daily?.temperature_2m_min?.[i] ?? 0),
      precipProbability: data.daily?.precipitation_probability_max?.[i] ?? 0,
    })),
    condition: getWeatherCondition(conditionCode),
    conditionLabel: getConditionLabel(conditionCode),
  };

  cache.set(key, { data: weather, timestamp: Date.now() });
  return weather;
}

const geoCache = new Map<string, { data: City[]; timestamp: number }>();

export async function searchCity(name: string, signal?: AbortSignal): Promise<City[]> {
  if (name.length < 3) return [];

  const cached = geoCache.get(name);
  if (cached && Date.now() - cached.timestamp < GEOCODING_CACHE_TTL) {
    return cached.data;
  }

  const url = new URL(GEOCODING_URL);
  url.searchParams.set('name', name);
  url.searchParams.set('count', '10');
  url.searchParams.set('language', 'fr');
  url.searchParams.set('format', 'json');

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) throw new Error(`Geocoding error: ${res.status}`);

  const data = await res.json();
  const results: City[] = (data.results ?? []).map((r: any) => ({
    name: r.name,
    country: r.country,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone,
  }));

  geoCache.set(name, { data: results, timestamp: Date.now() });
  return results;
}

export async function getIpLocation(): Promise<City> {
  const res = await fetch(IP_API_URL, { method: 'GET' });
  if (!res.ok) throw new Error('IP location failed');

  const data = await res.json();
  return {
    name: data.city || 'Paris',
    country: data.country_name || 'France',
    latitude: data.latitude,
    longitude: data.longitude,
    timezone: data.timezone || 'Europe/Paris',
  };
}

export function clearWeatherCache() {
  cache.clear();
}