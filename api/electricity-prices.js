/**
 * Swedish Electricity Prices API
 * Fetches day-ahead spot prices from the public elprisetjustnu.se API
 * which provides Nord Pool data for Swedish bidding zones SE1-SE4.
 *
 * GET /api/electricity-prices              — today's prices for all zones
 * GET /api/electricity-prices?zone=SE3     — today's prices for SE3 only
 * GET /api/electricity-prices?date=2026-03-24 — prices for a specific date
 *
 * Data source: https://www.elprisetjustnu.se/elpris-api
 */

import { getCorsHeaders, isDisallowedOrigin } from './_cors.js';

export const config = { runtime: 'edge' };

const ZONES = ['SE1', 'SE2', 'SE3', 'SE4'];

function getDateString(dateParam) {
  if (dateParam) return dateParam;
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function fetchZonePrices(zone, dateStr) {
  // elprisetjustnu.se API format: /api/v1/prices/{year}/{month-day}_{zone}.json
  const [year, month, day] = dateStr.split('-');
  const url = `https://www.elprisetjustnu.se/api/v1/prices/${year}/${month}-${day}_${zone}.json`;

  const response = await fetch(url, {
    headers: { 'User-Agent': 'SverigeMonitor/0.1' },
  });

  if (!response.ok) {
    return [];
  }

  const data = await response.json();

  return data.map(entry => ({
    zone,
    SEK_per_kWh: entry.SEK_per_kWh,
    EUR_per_kWh: entry.EUR_per_kWh,
    EXR: entry.EXR,
    time_start: entry.time_start,
    time_end: entry.time_end,
  }));
}

export default async function handler(request) {
  const cors = getCorsHeaders(request);
  if (isDisallowedOrigin(request)) {
    return new Response(JSON.stringify({ error: 'Origin not allowed' }), { status: 403, headers: cors });
  }

  try {
    const url = new URL(request.url);
    const zoneParam = url.searchParams.get('zone')?.toUpperCase();
    const dateParam = url.searchParams.get('date');
    const dateStr = getDateString(dateParam);

    const zonesToFetch = zoneParam && ZONES.includes(zoneParam)
      ? [zoneParam]
      : ZONES;

    const results = await Promise.all(
      zonesToFetch.map(zone => fetchZonePrices(zone, dateStr))
    );

    const allPrices = results.flat();

    // Calculate summary per zone
    const summary = {};
    for (const zone of zonesToFetch) {
      const zonePrices = allPrices.filter(p => p.zone === zone);
      if (zonePrices.length === 0) continue;

      const prices = zonePrices.map(p => p.SEK_per_kWh);
      const now = new Date();
      const currentHour = zonePrices.find(p => {
        const start = new Date(p.time_start);
        const end = new Date(p.time_end);
        return now >= start && now < end;
      });

      summary[zone] = {
        current: currentHour?.SEK_per_kWh ?? null,
        min: Math.min(...prices),
        max: Math.max(...prices),
        avg: prices.reduce((a, b) => a + b, 0) / prices.length,
        unit: 'SEK/kWh',
      };
    }

    const responseData = {
      date: dateStr,
      zones: summary,
      prices: allPrices,
    };

    return new Response(JSON.stringify(responseData), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...cors,
        'Cache-Control': 'public, max-age=900, s-maxage=900, stale-while-revalidate=300',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch electricity prices', detail: error.message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', ...cors },
    });
  }
}
