/**
 * SMHI Weather Forecast Service
 * Fetches hourly forecasts for Swedish cities from SMHI PMP3g API
 */

import { createCircuitBreaker } from '@/utils';

export interface ForecastHour {
  time: string;
  temp: number;
  wind: number;
  humidity: number;
  symbol: number;
  symbolText: string;
  precipitation: number;
}

export interface CityForecast {
  name: string;
  lon: number;
  lat: number;
  hours: ForecastHour[];
}

export interface AllCityForecasts {
  cities: Record<string, CityForecast>;
}

// Weather symbol to emoji mapping
const WEATHER_EMOJI: Record<number, string> = {
  1: '\u2600\uFE0F',   // Clear sky
  2: '\u{1F324}\uFE0F', // Nearly clear
  3: '\u26C5',          // Half clear
  4: '\u{1F325}\uFE0F', // Cloudy
  5: '\u2601\uFE0F',   // Very cloudy
  6: '\u2601\uFE0F',   // Overcast
  7: '\u{1F32B}\uFE0F', // Fog
  8: '\u{1F326}\uFE0F', // Light rain shower
  9: '\u{1F327}\uFE0F', // Rain shower
  10: '\u{1F327}\uFE0F',// Heavy rain shower
  11: '\u26C8\uFE0F',  // Thunder
  15: '\u{1F328}\uFE0F',// Light snow
  16: '\u{1F328}\uFE0F',// Snow
  17: '\u{1F328}\uFE0F',// Heavy snow
  18: '\u{1F326}\uFE0F',// Light rain
  19: '\u{1F327}\uFE0F',// Rain
  20: '\u{1F327}\uFE0F',// Heavy rain
  21: '\u26C8\uFE0F',  // Thunder
  25: '\u{1F328}\uFE0F',// Light snowfall
  26: '\u{1F328}\uFE0F',// Snowfall
  27: '\u{1F328}\uFE0F',// Heavy snowfall
};

export function getWeatherEmoji(symbol: number): string {
  return WEATHER_EMOJI[symbol] || '\u2601\uFE0F';
}

const CITY_DISPLAY_NAMES: Record<string, string> = {
  stockholm: 'Stockholm',
  goteborg: 'Göteborg',
  malmo: 'Malmö',
  uppsala: 'Uppsala',
  linkoping: 'Linköping',
  umea: 'Umeå',
  lulea: 'Luleå',
  sundsvall: 'Sundsvall',
  orebro: 'Örebro',
  jonkoping: 'Jönköping',
  kiruna: 'Kiruna',
  visby: 'Visby',
  karlstad: 'Karlstad',
  vaxjo: 'Växjö',
};

export function getCityDisplayName(key: string): string {
  return CITY_DISPLAY_NAMES[key] || key;
}

const API_URL = '/api/smhi-forecast?all=true';
const breaker = createCircuitBreaker<AllCityForecasts | null>({ name: 'SMHI Forecast' });

export async function fetchAllCityForecasts(): Promise<AllCityForecasts | null> {
  return breaker.execute(async () => {
    const response = await fetch(API_URL, {
      headers: { 'Accept': 'application/json' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json() as AllCityForecasts;
  }, null);
}

export function getSmhiForecastStatus(): string {
  return breaker.getStatus();
}
