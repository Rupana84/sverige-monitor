/**
 * Swedish Security/Crisis Alerts Service
 * Aggregates alerts from Swedish authorities via krisinformation.se RSS
 */

import { createCircuitBreaker, getCSSColor } from '@/utils';

export type AlertSource = 'MSB' | 'SÄPO' | 'Polisen' | 'Krisinformation' | 'CERT-SE';
export type AlertLevel = 'info' | 'warning' | 'critical';
export type AlertCategory = 'civil' | 'cyber' | 'crime' | 'health' | 'crisis';

export interface SwedishAlert {
  id: string;
  source: AlertSource;
  level: AlertLevel;
  title: string;
  description: string;
  category: AlertCategory;
  region?: string;
  timestamp: Date;
  url: string;
}

const KRISINFORMATION_RSS = `/api/rss-proxy?url=${encodeURIComponent('https://www.krisinformation.se/rss/nyheter')}`;

const breaker = createCircuitBreaker<SwedishAlert[]>({ name: 'Swedish Alerts' });

/**
 * Classify an alert into a category based on title/description keywords.
 */
function classifyCategory(title: string, description: string): AlertCategory {
  const text = `${title} ${description}`.toLowerCase();
  if (/cyber|it-attack|data|hacker|intrång|cert|ddos/.test(text)) return 'cyber';
  if (/polis|brott|misstänkt|skjut|kniv|stöld|bedrägeri/.test(text)) return 'crime';
  if (/sjuk|hälsa|smitta|pandemi|virus|vård|epidemi/.test(text)) return 'health';
  if (/kris|terror|säkerhet|hot|beredskap|evakuer|attack|krig|explosion/.test(text)) return 'crisis';
  return 'civil';
}

/**
 * Infer alert level from title/description keywords.
 */
function classifyLevel(title: string, description: string): AlertLevel {
  const text = `${title} ${description}`.toLowerCase();
  if (/kritisk|allvarlig|extrem|fara|livsfara|evakuer|terror|krig/.test(text)) return 'critical';
  if (/varning|risk|hot|störning|incident|olycka|brand/.test(text)) return 'warning';
  return 'info';
}

/**
 * Try to extract a Swedish region from alert text.
 */
function extractRegion(title: string, description: string): string | undefined {
  const regions = [
    'Stockholm', 'Göteborg', 'Malmö', 'Uppsala', 'Norrbotten',
    'Västerbotten', 'Jämtland', 'Dalarna', 'Gävleborg', 'Värmland',
    'Skåne', 'Gotland', 'Halland', 'Blekinge', 'Kronoberg',
    'Kalmar', 'Östergötland', 'Södermanland', 'Västmanland',
    'Örebro', 'Västra Götaland', 'Jönköping', 'Norrbotten',
  ];
  const text = `${title} ${description}`;
  for (const region of regions) {
    if (text.includes(region)) return region;
  }
  return undefined;
}

/**
 * Detect source authority from alert text.
 */
function detectSource(title: string, description: string): AlertSource {
  const text = `${title} ${description}`.toLowerCase();
  if (/msb|myndigheten för samhällsskydd/.test(text)) return 'MSB';
  if (/säpo|säkerhetspolisen/.test(text)) return 'SÄPO';
  if (/polis/.test(text)) return 'Polisen';
  if (/cert-se|cert/.test(text)) return 'CERT-SE';
  return 'Krisinformation';
}

/**
 * Parse RSS XML text into SwedishAlert items.
 */
function parseRssAlerts(xmlText: string): SwedishAlert[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  const items = doc.querySelectorAll('item');
  const alerts: SwedishAlert[] = [];

  items.forEach((item, index) => {
    const title = item.querySelector('title')?.textContent?.trim() || '';
    const description = item.querySelector('description')?.textContent?.trim() || '';
    const link = item.querySelector('link')?.textContent?.trim() || 'https://www.krisinformation.se';
    const pubDate = item.querySelector('pubDate')?.textContent?.trim();
    const guid = item.querySelector('guid')?.textContent?.trim() || `kris-${index}`;

    const alert: SwedishAlert = {
      id: guid,
      source: detectSource(title, description),
      level: classifyLevel(title, description),
      title,
      description: description.slice(0, 500),
      category: classifyCategory(title, description),
      region: extractRegion(title, description),
      timestamp: pubDate ? new Date(pubDate) : new Date(),
      url: link,
    };

    alerts.push(alert);
  });

  return alerts;
}

/**
 * Fetch alerts from krisinformation.se RSS feed.
 */
export async function fetchSwedishAlerts(): Promise<SwedishAlert[]> {
  return breaker.execute(async () => {
    const response = await fetch(KRISINFORMATION_RSS);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const xmlText = await response.text();
    return parseRssAlerts(xmlText);
  }, []);
}

export function getSwedishAlertsStatus(): string {
  return breaker.getStatus();
}

/**
 * Get an icon/emoji string for a given alert category.
 */
export function getAlertIcon(category: AlertCategory): string {
  switch (category) {
    case 'cyber': return '\u{1F6E1}';   // shield
    case 'crime': return '\u{1F6A8}';   // police car light
    case 'health': return '\u{1FA7A}';  // stethoscope
    case 'crisis': return '\u26A0';     // warning
    case 'civil': return '\u2139';      // info
    default: return '\u2139';
  }
}

/**
 * Get a CSS color string for a given alert level.
 */
export function getAlertLevelColor(level: AlertLevel): string {
  switch (level) {
    case 'critical': return getCSSColor('--semantic-critical');
    case 'warning': return getCSSColor('--semantic-high');
    case 'info': return getCSSColor('--semantic-info');
    default: return getCSSColor('--text-dim');
  }
}
