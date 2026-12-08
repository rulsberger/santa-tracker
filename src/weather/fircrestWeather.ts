export type WeatherEffect = 'snowy' | 'cloudy' | 'sunny';

export interface FircrestWeather {
  /** Air temperature in degrees Fahrenheit, rounded; null when the station did not report one. */
  tempF: number | null;
  /** Short NWS description such as "Mostly Cloudy". */
  condition: string;
  effect: WeatherEffect;
}

// Fircrest, WA. NWS resolves this to a grid and its nearest observation stations.
const POINT = '47.2418,-122.5115';
const API = 'https://api.weather.gov';
const TIMEOUT_MS = 8000;

/** Maps an NWS text description to the scene effect. */
export const classifyCondition = (text: string): WeatherEffect => {
  const t = text.toLowerCase();
  if (/snow|flurr|sleet|blizzard|ice pellets/.test(t)) return 'snowy';
  if (/cloud|overcast|rain|shower|drizzle|fog|mist|haze|thunder|storm/.test(t)) return 'cloudy';
  return 'sunny';
};

const getJson = async <T>(url: string, signal: AbortSignal): Promise<T> => {
  const res = await fetch(url, { signal, headers: { Accept: 'application/geo+json' } });
  if (!res.ok) throw new Error(`Weather request failed (${res.status})`);
  return res.json() as Promise<T>;
};

interface StationsResponse {
  features: { properties: { stationIdentifier: string } }[];
}
interface ObservationResponse {
  properties: { textDescription?: string; temperature?: { value: number | null } };
}

let stationId: string | undefined;

/** Latest observation near Fircrest from the National Weather Service. Rejects on any failure or after a timeout. */
export const fetchFircrestWeather = async (): Promise<FircrestWeather> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    if (!stationId) {
      const point = await getJson<{ properties: { observationStations: string } }>(
        `${API}/points/${POINT}`,
        controller.signal
      );
      const stations = await getJson<StationsResponse>(point.properties.observationStations, controller.signal);
      stationId = stations.features[0]?.properties.stationIdentifier;
      if (!stationId) throw new Error('No observation station near Fircrest');
    }
    const obs = await getJson<ObservationResponse>(
      `${API}/stations/${stationId}/observations/latest`,
      controller.signal
    );
    const condition = obs.properties.textDescription?.trim();
    if (!condition) throw new Error('Observation has no condition');
    const celsius = obs.properties.temperature?.value;
    return {
      tempF: typeof celsius === 'number' ? Math.round((celsius * 9) / 5 + 32) : null,
      condition,
      effect: classifyCondition(condition)
    };
  } finally {
    clearTimeout(timer);
  }
};
