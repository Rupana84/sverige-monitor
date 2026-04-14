/**
 * SMHI Weather Warnings Service
 * Fetches and parses Swedish weather warnings from SMHI's open API
 */

import { createCircuitBreaker, getCSSColor } from '@/utils';

export interface SmhiWarning {
  id: string;
  event: string;
  severity: 'Extreme' | 'Severe' | 'Moderate' | 'Minor';
  level: number; // SMHI warning level 1-3
  headline: string;
  description: string;
  area: string;
  onset: Date;
  expires: Date;
  centroid?: [number, number];
  warningType: string;
}

// SMHI raw response — flat array of warnings
interface SmhiRawWarning {
  id: number;
  normalProbability: boolean;
  event: {
    sv: string;
    en: string;
    code: string;
  };
  descriptions: Array<{
    title: { sv: string; en: string };
    text: { sv: string; en: string };
  }>;
  warningAreas: Array<{
    id: number;
    approximateStart: string;
    approximateEnd: string;
    areaName: { sv: string; en: string };
    warningLevel: {
      sv: string;
      en: string;
      code: string; // "YELLOW" | "ORANGE" | "RED"
    };
    eventDescription?: {
      sv: string;
      en: string;
    };
    affectedAreas: Array<{
      id: number;
      sv: string;
      en: string;
    }>;
    descriptions: Array<{
      title: { sv: string; en: string };
      text: { sv: string; en: string };
    }>;
  }>;
}

type SmhiResponse = SmhiRawWarning[];

const SMHI_API = '/api/smhi-warnings';
const breaker = createCircuitBreaker<SmhiWarning[]>({ name: 'SMHI Warnings' });

function mapSeverity(code: string): SmhiWarning['severity'] {
  switch (code) {
    case 'RED': return 'Extreme';
    case 'ORANGE': return 'Severe';
    case 'YELLOW': return 'Moderate';
    default: return 'Minor';
  }
}

function mapLevel(code: string): number {
  switch (code) {
    case 'RED': return 3;
    case 'ORANGE': return 2;
    case 'YELLOW': return 1;
    default: return 0;
  }
}

// Approximate centroids for Swedish weather areas
const AREA_CENTROIDS: Record<string, [number, number]> = {
  'Bottenviken': [22.5, 64.5],
  'Bottenhavet': [19.0, 61.5],
  'Östersjön': [19.0, 57.5],
  'Västra Götaland': [12.5, 58.0],
  'Stockholm': [18.07, 59.33],
  'Skåne': [13.2, 55.7],
  'Norrbotten': [20.0, 66.5],
  'Västerbotten': [18.5, 64.5],
  'Jämtland': [15.0, 63.2],
  'Dalarna': [14.5, 61.0],
  'Gävleborg': [16.5, 61.0],
  'Värmland': [13.5, 59.7],
  'Gotland': [18.5, 57.6],
};

function getAreaCentroid(areaName: string): [number, number] | undefined {
  for (const [key, coords] of Object.entries(AREA_CENTROIDS)) {
    if (areaName.includes(key)) return coords;
  }
  // Default: center of Sweden
  return [16.0, 62.0];
}

export async function fetchSmhiWarnings(): Promise<SmhiWarning[]> {
  return breaker.execute(async () => {
    const response = await fetch(SMHI_API, {
      headers: { 'Accept': 'application/json' },
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data: SmhiResponse = await response.json();

    if (!Array.isArray(data)) return [];

    const warnings: SmhiWarning[] = [];

    for (const w of data) {
      const eventName = w.event?.sv || w.event?.en || 'Okänd varning';

      for (const area of w.warningAreas || []) {
        const levelCode = area.warningLevel?.code || 'YELLOW';
        const areaName = area.areaName?.sv || area.areaName?.en || 'Okänt område';
        const descText = area.descriptions?.[0]?.text?.sv
          || area.descriptions?.[0]?.text?.en
          || w.descriptions?.[0]?.text?.sv
          || '';
        const eventDesc = area.eventDescription?.sv || area.eventDescription?.en || '';

        warnings.push({
          id: `smhi-${w.id}-${area.id}`,
          event: eventName,
          severity: mapSeverity(levelCode),
          level: mapLevel(levelCode),
          headline: eventDesc ? `${eventName}: ${eventDesc} — ${areaName}` : `${eventName} — ${areaName}`,
          description: descText.slice(0, 500),
          area: areaName,
          onset: new Date(area.approximateStart),
          expires: new Date(area.approximateEnd),
          centroid: getAreaCentroid(areaName),
          warningType: w.event?.code || eventName,
        });
      }
    }

    return warnings;
  }, []);
}

export function getSmhiWarningStatus(): string {
  return breaker.getStatus();
}

export function getSmhiSeverityColor(severity: SmhiWarning['severity']): string {
  switch (severity) {
    case 'Extreme': return getCSSColor('--semantic-critical');
    case 'Severe': return getCSSColor('--semantic-high');
    case 'Moderate': return getCSSColor('--semantic-elevated');
    case 'Minor': return getCSSColor('--semantic-elevated');
    default: return getCSSColor('--text-dim');
  }
}
