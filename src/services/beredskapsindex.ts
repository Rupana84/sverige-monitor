/**
 * Beredskapsindex (Swedish Preparedness Index)
 * Composite score per län (county) based on multiple signals:
 * - SMHI weather warnings
 * - Electricity prices
 * - News signal density
 * - Known infrastructure status
 *
 * Score: 0-100 (0 = all clear, 100 = critical)
 */

import type { SmhiWarning } from './smhi-warnings';
import type { ElectricityPriceData } from './electricity-prices';

export interface LanScore {
  lan: string;
  lanCode: string;
  score: number;           // 0-100
  level: 'normal' | 'elevated' | 'high' | 'critical';
  components: {
    weather: number;       // 0-30
    energy: number;        // 0-25
    security: number;      // 0-25
    infrastructure: number;// 0-20
  };
  activeWarnings: string[];
  elZone: ElZone;
}

type ElZone = 'SE1' | 'SE2' | 'SE3' | 'SE4';

export interface BeredskapsData {
  timestamp: Date;
  national: number;        // National average
  nationalLevel: 'normal' | 'elevated' | 'high' | 'critical';
  counties: LanScore[];
}

// Swedish counties (län) with their electricity zone and approximate coordinates
const SWEDISH_COUNTIES: Array<{
  name: string;
  code: string;
  elZone: ElZone;
  lat: number;
  lon: number;
}> = [
  { name: 'Norrbotten', code: 'BD', elZone: 'SE1', lat: 66.5, lon: 20.0 },
  { name: 'Västerbotten', code: 'AC', elZone: 'SE1', lat: 64.5, lon: 18.5 },
  { name: 'Jämtland', code: 'Z', elZone: 'SE2', lat: 63.2, lon: 15.0 },
  { name: 'Västernorrland', code: 'Y', elZone: 'SE2', lat: 63.0, lon: 17.5 },
  { name: 'Gävleborg', code: 'X', elZone: 'SE2', lat: 61.0, lon: 16.5 },
  { name: 'Dalarna', code: 'W', elZone: 'SE3', lat: 61.0, lon: 14.5 },
  { name: 'Värmland', code: 'S', elZone: 'SE3', lat: 59.7, lon: 13.5 },
  { name: 'Örebro', code: 'T', elZone: 'SE3', lat: 59.3, lon: 15.2 },
  { name: 'Västmanland', code: 'U', elZone: 'SE3', lat: 59.6, lon: 16.5 },
  { name: 'Uppsala', code: 'C', elZone: 'SE3', lat: 59.9, lon: 17.6 },
  { name: 'Stockholm', code: 'AB', elZone: 'SE3', lat: 59.3, lon: 18.1 },
  { name: 'Södermanland', code: 'D', elZone: 'SE3', lat: 59.0, lon: 16.5 },
  { name: 'Östergötland', code: 'E', elZone: 'SE3', lat: 58.4, lon: 15.6 },
  { name: 'Västra Götaland', code: 'O', elZone: 'SE3', lat: 58.0, lon: 12.5 },
  { name: 'Jönköping', code: 'F', elZone: 'SE3', lat: 57.8, lon: 14.2 },
  { name: 'Gotland', code: 'I', elZone: 'SE3', lat: 57.6, lon: 18.5 },
  { name: 'Kronoberg', code: 'G', elZone: 'SE4', lat: 56.9, lon: 14.8 },
  { name: 'Kalmar', code: 'H', elZone: 'SE4', lat: 57.0, lon: 16.4 },
  { name: 'Halland', code: 'N', elZone: 'SE4', lat: 56.9, lon: 12.8 },
  { name: 'Blekinge', code: 'K', elZone: 'SE4', lat: 56.2, lon: 15.6 },
  { name: 'Skåne', code: 'M', elZone: 'SE4', lat: 55.7, lon: 13.2 },
];

function getWeatherScore(warnings: SmhiWarning[], countyName: string): { score: number; active: string[] } {
  const active: string[] = [];
  let score = 0;

  for (const w of warnings) {
    // Check if warning area overlaps with this county
    const areaLower = w.area.toLowerCase();
    const countyLower = countyName.toLowerCase();

    const firstWord = areaLower.split(' ')[0] || '';
    if (areaLower.includes(countyLower) || countyLower.includes(firstWord)) {
      active.push(w.headline);
      switch (w.severity) {
        case 'Extreme': score += 30; break;
        case 'Severe': score += 20; break;
        case 'Moderate': score += 10; break;
        case 'Minor': score += 5; break;
      }
    }
  }

  return { score: Math.min(score, 30), active };
}

function getEnergyScore(priceData: ElectricityPriceData | null, elZone: ElZone): number {
  if (!priceData || !priceData.zones[elZone]) return 0;

  const zone = priceData.zones[elZone];
  const current = zone.current ?? zone.avg;

  // Score based on price (SEK/kWh): <0.3 = 0, 0.3-1 = 5, 1-2 = 10, 2-5 = 15, >5 = 25
  const ore = current * 100;
  if (ore < 30) return 0;
  if (ore < 100) return 5;
  if (ore < 200) return 10;
  if (ore < 500) return 15;
  return 25;
}

function getLevel(score: number): 'normal' | 'elevated' | 'high' | 'critical' {
  if (score < 15) return 'normal';
  if (score < 35) return 'elevated';
  if (score < 60) return 'high';
  return 'critical';
}

export function calculateBeredskapsindex(
  warnings: SmhiWarning[],
  priceData: ElectricityPriceData | null,
): BeredskapsData {
  const counties: LanScore[] = SWEDISH_COUNTIES.map(county => {
    const weather = getWeatherScore(warnings, county.name);
    const energy = getEnergyScore(priceData, county.elZone);
    const security = 0;       // Future: integrate SÄPO/MSB alerts
    const infrastructure = 0; // Future: integrate Trafikverket/outages

    const totalScore = Math.min(weather.score + energy + security + infrastructure, 100);

    return {
      lan: county.name,
      lanCode: county.code,
      score: totalScore,
      level: getLevel(totalScore),
      components: {
        weather: weather.score,
        energy,
        security,
        infrastructure,
      },
      activeWarnings: weather.active,
      elZone: county.elZone,
    };
  });

  const national = counties.length > 0
    ? Math.round(counties.reduce((sum, c) => sum + c.score, 0) / counties.length)
    : 0;

  return {
    timestamp: new Date(),
    national,
    nationalLevel: getLevel(national),
    counties: counties.sort((a, b) => b.score - a.score),
  };
}

export function getLevelColor(level: string): string {
  switch (level) {
    case 'critical': return '#ff4444';
    case 'high': return '#ff8844';
    case 'elevated': return '#ffcc44';
    case 'normal': return '#44ff88';
    default: return '#888';
  }
}

export function getLevelLabel(level: string): string {
  switch (level) {
    case 'critical': return 'Kritisk';
    case 'high': return 'Hög';
    case 'elevated': return 'Förhöjd';
    case 'normal': return 'Normal';
    default: return 'Okänd';
  }
}

export { SWEDISH_COUNTIES };
