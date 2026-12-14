export interface WeatherCurrent {
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  weatherCode: number;
  isDay: boolean;
  time: string;
}

export interface WeatherDaily {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipProbability: number;
}

export interface WeatherResponse {
  current: WeatherCurrent;
  daily: WeatherDaily[];
  condition: ConditionKey;
  conditionLabel: string;
}

export interface City {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export type ConditionKey = 'clear' | 'cloudy' | 'rain' | 'thunderstorm' | 'snow' | 'fog';

export const WMO_CODES: Record<number, { label: string; icon: string; condition: ConditionKey }> = {
  0: { label: "Ciel dégagé", icon: "☀️", condition: "clear" },
  1: { label: "Principalement dégagé", icon: "🌤️", condition: "clear" },
  2: { label: "Partiellement nuageux", icon: "⛅", condition: "clear" },
  3: { label: "Couvert", icon: "☁️", condition: "cloudy" },
  45: { label: "Brouillard", icon: "🌫️", condition: "fog" },
  48: { label: "Brouillard givrant", icon: "🌫️", condition: "fog" },
  51: { label: "Bruine légère", icon: "🌦️", condition: "rain" },
  53: { label: "Bruine modérée", icon: "🌧️", condition: "rain" },
  55: { label: "Bruine dense", icon: "🌧️", condition: "rain" },
  61: { label: "Pluie légère", icon: "🌦️", condition: "rain" },
  63: { label: "Pluie modérée", icon: "🌧️", condition: "rain" },
  65: { label: "Pluie forte", icon: "🌧️", condition: "rain" },
  71: { label: "Neige légère", icon: "🌨️", condition: "snow" },
  73: { label: "Neige modérée", icon: "❄️", condition: "snow" },
  75: { label: "Neige dense", icon: "❄️", condition: "snow" },
  80: { label: "Averses légères", icon: "🌦️", condition: "rain" },
  81: { label: "Averses modérées", icon: "🌧️", condition: "rain" },
  82: { label: "Averses violentes", icon: "🌧️", condition: "rain" },
  95: { label: "Orage", icon: "⛈️", condition: "thunderstorm" },
  96: { label: "Orage + grêle", icon: "⛈️", condition: "thunderstorm" },
  99: { label: "Orage violent", icon: "⛈️", condition: "thunderstorm" },
};

export function getWeatherCondition(code: number): ConditionKey {
  const entry = WMO_CODES[code];
  return entry ? entry.condition : 'clear';
}

export function getConditionLabel(code: number): string {
  const entry = WMO_CODES[code];
  return entry ? entry.label : 'Inconnu';
}

export function getConditionIcon(code: number): string {
  const entry = WMO_CODES[code];
  return entry ? entry.icon : '❓';
}