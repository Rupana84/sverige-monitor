/**
 * SMHI Weather Forecast API
 * Proxies requests to SMHI's point forecast API for Swedish cities
 *
 * GET /api/smhi-forecast?lon=18.07&lat=59.33  — forecast for Stockholm
 * GET /api/smhi-forecast?city=stockholm        — preset city lookup
 *
 * SMHI PMP3g API: https://opendata.smhi.se/apidocs/metfcst/index.html
 */

import { getCorsHeaders, isDisallowedOrigin } from './_cors.js';

export const config = { runtime: 'edge' };

const CITIES = {
  stockholm:  { lon: 18.07, lat: 59.33 },
  goteborg:   { lon: 11.97, lat: 57.71 },
  malmo:      { lon: 13.00, lat: 55.60 },
  uppsala:    { lon: 17.64, lat: 59.86 },
  linkoping:  { lon: 15.63, lat: 58.41 },
  umea:       { lon: 20.26, lat: 63.83 },
  lulea:      { lon: 22.15, lat: 65.58 },
  sundsvall:  { lon: 17.31, lat: 62.39 },
  orebro:     { lon: 15.21, lat: 59.27 },
  jonkoping:  { lon: 14.16, lat: 57.78 },
  kiruna:     { lon: 20.23, lat: 67.86 },
  visby:      { lon: 18.30, lat: 57.64 },
  karlstad:   { lon: 13.50, lat: 59.38 },
  vaxjo:      { lon: 14.81, lat: 56.88 },
};

// SMHI weather symbol codes to descriptions
const WEATHER_SYMBOLS = {
  1: 'Klart', 2: 'Nästan klart', 3: 'Halvklart', 4: 'Molnigt',
  5: 'Mycket moln', 6: 'Mulet', 7: 'Dimma', 8: 'Lätt regnskur',
  9: 'Regnskur', 10: 'Kraftig regnskur', 11: 'Åskskur',
  12: 'Lätt snöblandad regnskur', 13: 'Snöblandad regnskur',
  14: 'Kraftig snöblandad regnskur', 15: 'Lätt snöbyar',
  16: 'Snöbyar', 17: 'Kraftiga snöbyar', 18: 'Lätt regn',
  19: 'Regn', 20: 'Kraftigt regn', 21: 'Åska',
  22: 'Lätt snöblandat regn', 23: 'Snöblandat regn',
  24: 'Kraftigt snöblandat regn', 25: 'Lätt snöfall',
  26: 'Snöfall', 27: 'Kraftigt snöfall',
};

function extractParams(parameters) {
  const result = {};
  for (const p of parameters) {
    result[p.name] = p.values[0];
  }
  return result;
}

export default async function handler(request) {
  const cors = getCorsHeaders(request);
  if (isDisallowedOrigin(request)) {
    return new Response(JSON.stringify({ error: 'Origin not allowed' }), { status: 403, headers: cors });
  }

  try {
    const url = new URL(request.url);
    const city = url.searchParams.get('city')?.toLowerCase();
    let lon = parseFloat(url.searchParams.get('lon'));
    let lat = parseFloat(url.searchParams.get('lat'));

    // If city name provided, use preset coordinates
    if (city && CITIES[city]) {
      lon = CITIES[city].lon;
      lat = CITIES[city].lat;
    }

    // If requesting all cities at once
    if (url.searchParams.get('all') === 'true') {
      const allForecasts = {};

      const results = await Promise.allSettled(
        Object.entries(CITIES).map(async ([name, coords]) => {
          const apiUrl = `https://opendata-download-metfcst.smhi.se/api/category/pmp3g/version/2/geotype/point/lon/${coords.lon}/lat/${coords.lat}/data.json`;
          const resp = await fetch(apiUrl, {
            headers: { 'User-Agent': 'SverigeMonitor/0.1' },
          });
          if (!resp.ok) return null;
          const data = await resp.json();

          // Get current + next 24h (25 hourly entries)
          const hours = data.timeSeries.slice(0, 25).map(ts => {
            const params = extractParams(ts.parameters);
            return {
              time: ts.validTime,
              temp: params.t,
              wind: params.ws,
              humidity: params.r,
              symbol: params.Wsymb2,
              symbolText: WEATHER_SYMBOLS[params.Wsymb2] || 'Okänt',
              precipitation: params.pmean || 0,
              precipCategory: params.pcat,
            };
          });

          return { name, ...coords, hours };
        })
      );

      results.forEach((r, i) => {
        const name = Object.keys(CITIES)[i];
        if (r.status === 'fulfilled' && r.value) {
          allForecasts[name] = r.value;
        }
      });

      return new Response(JSON.stringify({ cities: allForecasts }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          ...cors,
          'Cache-Control': 'public, max-age=1800, s-maxage=1800, stale-while-revalidate=600',
        },
      });
    }

    // Single city/coordinate forecast
    if (isNaN(lon) || isNaN(lat)) {
      return new Response(JSON.stringify({ error: 'Missing lon/lat or city parameter', cities: Object.keys(CITIES) }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...cors },
      });
    }

    const apiUrl = `https://opendata-download-metfcst.smhi.se/api/category/pmp3g/version/2/geotype/point/lon/${lon}/lat/${lat}/data.json`;
    const response = await fetch(apiUrl, {
      headers: { 'User-Agent': 'SverigeMonitor/0.1' },
    });

    if (!response.ok) throw new Error(`SMHI returned ${response.status}`);

    const data = await response.json();
    const hours = data.timeSeries.slice(0, 48).map(ts => {
      const params = extractParams(ts.parameters);
      return {
        time: ts.validTime,
        temp: params.t,
        wind: params.ws,
        gust: params.gust,
        humidity: params.r,
        pressure: params.msl,
        symbol: params.Wsymb2,
        symbolText: WEATHER_SYMBOLS[params.Wsymb2] || 'Okänt',
        precipitation: params.pmean || 0,
        precipCategory: params.pcat,
        visibility: params.vis,
        cloudCover: params.tcc_mean,
      };
    });

    return new Response(JSON.stringify({
      city: city || null,
      lon, lat,
      referenceTime: data.referenceTime,
      hours,
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...cors,
        'Cache-Control': 'public, max-age=1800, s-maxage=1800, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch SMHI forecast', detail: error.message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', ...cors },
    });
  }
}
