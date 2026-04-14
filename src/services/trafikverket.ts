/**
 * Trafikverket Transport Alerts Service
 * Aggregates Swedish transport disruption news via Google News RSS as a fallback
 * (Trafikverket's own API requires an API key).
 */

import { createCircuitBreaker, fetchWithProxy, getCSSColor } from '@/utils';
import { escapeHtml } from '@/utils/sanitize';

export interface TransportAlert {
  id: string;
  type: 'train' | 'road' | 'flight' | 'ferry';
  severity: 'low' | 'medium' | 'high';
  title: string;
  description: string;
  region: string;
  timestamp: Date;
}

const breaker = createCircuitBreaker<TransportAlert[]>({ name: 'Trafikverket' });

// Keywords used to classify transport type from headline text
const TYPE_KEYWORDS: Record<TransportAlert['type'], string[]> = {
  train: ['tåg', 'järnväg', 'sj ', 'pendeltåg', 'tunnelbana', 'spårvagn', 'train', 'rail'],
  flight: ['flyg', 'arlanda', 'landvetter', 'bromma', 'flygplats', 'flight', 'airport'],
  ferry: ['färja', 'färje', 'gotlandsbåten', 'ferry', 'sjöfart', 'waxholm'],
  road: ['väg', 'trafik', 'motorväg', 'e4', 'e6', 'e18', 'e20', 'olycka', 'road', 'traffic', 'highway'],
};

const SEVERITY_KEYWORDS: Record<TransportAlert['severity'], string[]> = {
  high: ['inställ', 'stängt', 'allvarlig', 'stopp', 'kaos', 'cancelled', 'closed', 'major'],
  medium: ['försen', 'störning', 'begräns', 'varning', 'delay', 'disruption', 'warning'],
  low: ['risk', 'planerad', 'arbete', 'info', 'planned', 'maintenance'],
};

const REGION_KEYWORDS: Record<string, string[]> = {
  'Stockholm': ['stockholm', 'arlanda', 'bromma', 'solna', 'nacka'],
  'Göteborg': ['göteborg', 'gothenburg', 'landvetter', 'västra götaland'],
  'Malmö': ['malmö', 'skåne', 'öresund'],
  'Norrland': ['norrland', 'luleå', 'umeå', 'sundsvall', 'kiruna', 'gällivare'],
  'Dalarna': ['dalarna', 'falun', 'borlänge', 'mora'],
  'Värmland': ['värmland', 'karlstad'],
  'Gotland': ['gotland', 'visby'],
};

function classifyType(text: string): TransportAlert['type'] {
  const lower = text.toLowerCase();
  for (const [type, keywords] of Object.entries(TYPE_KEYWORDS) as Array<[TransportAlert['type'], string[]]>) {
    if (keywords.some(kw => lower.includes(kw))) return type;
  }
  return 'road'; // default
}

function classifySeverity(text: string): TransportAlert['severity'] {
  const lower = text.toLowerCase();
  for (const [severity, keywords] of Object.entries(SEVERITY_KEYWORDS) as Array<[TransportAlert['severity'], string[]]>) {
    if (keywords.some(kw => lower.includes(kw))) return severity;
  }
  return 'low';
}

function classifyRegion(text: string): string {
  const lower = text.toLowerCase();
  for (const [region, keywords] of Object.entries(REGION_KEYWORDS)) {
    if (keywords.some(kw => lower.includes(kw))) return region;
  }
  return 'Sverige';
}

function parseRssItems(xmlText: string): TransportAlert[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  const items = doc.querySelectorAll('item');
  const alerts: TransportAlert[] = [];

  items.forEach((item, index) => {
    const title = item.querySelector('title')?.textContent ?? '';
    const description = item.querySelector('description')?.textContent ?? '';
    const pubDate = item.querySelector('pubDate')?.textContent;
    const fullText = `${title} ${description}`;

    alerts.push({
      id: `transport-${Date.now()}-${index}`,
      type: classifyType(fullText),
      severity: classifySeverity(fullText),
      title: escapeHtml(title),
      description: escapeHtml(description).slice(0, 300),
      region: classifyRegion(fullText),
      timestamp: pubDate ? new Date(pubDate) : new Date(),
    });
  });

  return alerts;
}

const GOOGLE_NEWS_RSS = 'https://news.google.com/rss/search?q=sverige+trafik+störning+OR+tåg+OR+flyg+OR+färja&hl=sv&gl=SE&ceid=SE:sv';

export async function fetchTransportAlerts(): Promise<TransportAlert[]> {
  return breaker.execute(async () => {
    const proxyPath = `/api/rss-proxy?url=${encodeURIComponent(GOOGLE_NEWS_RSS)}`;
    const response = await fetchWithProxy(proxyPath);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const xmlText = await response.text();
    const alerts = parseRssItems(xmlText);
    // Sort by severity (high first), then by timestamp (newest first)
    alerts.sort((a, b) => {
      const sevOrder: Record<TransportAlert['severity'], number> = { high: 0, medium: 1, low: 2 };
      const sevDiff = sevOrder[a.severity] - sevOrder[b.severity];
      if (sevDiff !== 0) return sevDiff;
      return b.timestamp.getTime() - a.timestamp.getTime();
    });
    return alerts.slice(0, 20);
  }, []);
}

export function getTransportIcon(type: TransportAlert['type']): string {
  switch (type) {
    case 'train': return '\uD83D\uDE86';  // 🚆
    case 'road': return '\uD83D\uDE97';   // 🚗
    case 'flight': return '\u2708\uFE0F';  // ✈️
    case 'ferry': return '\u26F4\uFE0F';   // ⛴️
    default: return '\uD83D\uDEA7';       // 🚧
  }
}

export function getTransportSeverityColor(severity: TransportAlert['severity']): string {
  switch (severity) {
    case 'high': return getCSSColor('--semantic-critical');
    case 'medium': return getCSSColor('--semantic-elevated');
    case 'low': return getCSSColor('--text-dim');
    default: return getCSSColor('--text-dim');
  }
}

export function getTransportAlertStatus(): string {
  return breaker.getStatus();
}
