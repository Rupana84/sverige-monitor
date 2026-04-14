/**
 * Swedish Electricity Prices Service
 * Fetches day-ahead spot prices for Swedish bidding zones SE1-SE4
 * Data from elprisetjustnu.se (Nord Pool data)
 */

import { createCircuitBreaker } from '@/utils';

export type ElZone = 'SE1' | 'SE2' | 'SE3' | 'SE4';

export interface ElectricityPrice {
  zone: ElZone;
  SEK_per_kWh: number;
  EUR_per_kWh: number;
  time_start: string;
  time_end: string;
}

export interface ZoneSummary {
  current: number | null;
  min: number;
  max: number;
  avg: number;
  unit: string;
}

export interface ElectricityPriceData {
  date: string;
  zones: Record<string, ZoneSummary>;
  prices: ElectricityPrice[];
}

const API_URL = '/api/electricity-prices';
const breaker = createCircuitBreaker<ElectricityPriceData | null>({ name: 'Electricity Prices' });

export async function fetchElectricityPrices(zone?: ElZone): Promise<ElectricityPriceData | null> {
  return breaker.execute(async () => {
    const params = zone ? `?zone=${zone}` : '';
    const response = await fetch(`${API_URL}${params}`, {
      headers: { 'Accept': 'application/json' },
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    return await response.json() as ElectricityPriceData;
  }, null);
}

export function getElectricityPriceStatus(): string {
  return breaker.getStatus();
}

/** Get a human-readable price level */
export function getPriceLevel(sekPerKwh: number): 'low' | 'medium' | 'high' | 'extreme' {
  // Swedish price thresholds (öre/kWh converted from SEK/kWh)
  const ore = sekPerKwh * 100;
  if (ore < 30) return 'low';
  if (ore < 100) return 'medium';
  if (ore < 200) return 'high';
  return 'extreme';
}

/** Format price as öre/kWh which is the Swedish standard */
export function formatElPrice(sekPerKwh: number): string {
  const ore = sekPerKwh * 100;
  return `${ore.toFixed(1)} öre/kWh`;
}

/** Get CSS color for price level */
export function getElPriceColor(sekPerKwh: number): string {
  const level = getPriceLevel(sekPerKwh);
  switch (level) {
    case 'low': return '#44ff88';     // green
    case 'medium': return '#ffcc44';  // yellow
    case 'high': return '#ff8844';    // orange
    case 'extreme': return '#ff4444'; // red
  }
}

/** Zone display names */
export const ZONE_NAMES: Record<ElZone, string> = {
  SE1: 'Norra Sverige (Luleå)',
  SE2: 'Norra Mellansverige (Sundsvall)',
  SE3: 'Södra Mellansverige (Stockholm)',
  SE4: 'Södra Sverige (Malmö)',
};
