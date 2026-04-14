/**
 * Swedish Electricity Grid Balance Service
 * Fetches real-time production vs consumption and power mix data
 * from the Electricity Maps API via our edge proxy.
 */

import { createCircuitBreaker } from '@/utils';

export interface PowerBreakdown {
  nuclear?: number;
  wind?: number;
  hydro?: number;
  solar?: number;
  biomass?: number;
  gas?: number;
  coal?: number;
  oil?: number;
  geothermal?: number;
  unknown?: number;
}

export interface GridBalanceData {
  zone: string;
  /** Total production in MW */
  production: number | null;
  /** Total consumption in MW */
  consumption: number | null;
  /** Carbon intensity in gCO2eq/kWh */
  carbonIntensity: number | null;
  /** Percentage of production from fossil fuels */
  fossilFuelPercentage: number;
  /** Percentage of production from renewables */
  renewablePercentage: number;
  /** Power production breakdown by source in MW */
  powerBreakdown: PowerBreakdown;
  /** ISO timestamp of the data */
  timestamp: string;
}

const API_URL = '/api/grid-balance';
const breaker = createCircuitBreaker<GridBalanceData | null>({ name: 'Grid Balance' });

export async function fetchGridBalance(): Promise<GridBalanceData | null> {
  return breaker.execute(async () => {
    const response = await fetch(API_URL, {
      headers: { 'Accept': 'application/json' },
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    return await response.json() as GridBalanceData;
  }, null);
}

export function getGridBalanceStatus(): string {
  return breaker.getStatus();
}

/** Get a status color based on carbon intensity */
export function getGridStatusColor(carbonIntensity: number | null): string {
  if (carbonIntensity == null) return '#666';
  if (carbonIntensity < 30) return '#44ff88';    // very clean (green)
  if (carbonIntensity < 100) return '#88dd44';   // clean (light green)
  if (carbonIntensity < 200) return '#ffcc44';   // moderate (yellow)
  if (carbonIntensity < 400) return '#ff8844';   // dirty (orange)
  return '#ff4444';                               // very dirty (red)
}

/** Get a human-readable carbon level label */
export function getCarbonLevel(carbonIntensity: number | null): string {
  if (carbonIntensity == null) return 'Okänd';
  if (carbonIntensity < 30) return 'Mycket ren';
  if (carbonIntensity < 100) return 'Ren';
  if (carbonIntensity < 200) return 'Måttlig';
  if (carbonIntensity < 400) return 'Hög';
  return 'Mycket hög';
}

/** Display name for power source */
export function getSourceLabel(source: string): string {
  const labels: Record<string, string> = {
    nuclear: 'Kärnkraft',
    wind: 'Vindkraft',
    hydro: 'Vattenkraft',
    solar: 'Solkraft',
    biomass: 'Biomassa',
    gas: 'Naturgas',
    coal: 'Kol',
    oil: 'Olja',
    geothermal: 'Geotermisk',
    unknown: 'Övrigt',
  };
  return labels[source] ?? source;
}

/** CSS color for each power source */
export function getSourceColor(source: string): string {
  const colors: Record<string, string> = {
    nuclear: '#ff66aa',
    wind: '#44ccff',
    hydro: '#4488ff',
    solar: '#ffdd44',
    biomass: '#88cc44',
    gas: '#ff8844',
    coal: '#888888',
    oil: '#aa6644',
    geothermal: '#cc66ff',
    unknown: '#666666',
  };
  return colors[source] ?? '#666666';
}
