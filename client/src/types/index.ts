export interface WeatherEvents {
  addEventListener<K extends keyof WeatherEventMap>(
    type: K,
    listener: (ev: WeatherEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions
  ): void;
  removeEventListener<K extends keyof WeatherEventMap>(
    type: K,
    listener: (ev: WeatherEventMap[K]) => void,
    options?: boolean | EventListenerOptions
  ): void;
  dispatchEvent<K extends keyof WeatherEventMap>(event: WeatherEventMap[K]): boolean;
}

export interface WeatherEventMap {
  'weather:loaded': CustomEvent<{ weather: any; condition: string }>;
  'weather:error': CustomEvent<{ message: string; retry: boolean }>;
  'loading:changed': CustomEvent<boolean>;
  'offline:changed': CustomEvent<boolean>;
  'city:changed': CustomEvent<any>;
}

export const createAppState = (): WeatherEvents => {
  return new EventTarget() as WeatherEvents;
};