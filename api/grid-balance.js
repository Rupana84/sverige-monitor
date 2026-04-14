/**
 * Swedish Electricity Grid Balance API
 * Fetches real-time power breakdown and carbon intensity for Sweden
 * from the Electricity Maps API.
 *
 * GET /api/grid-balance
 *
 * Data source: https://app.electricitymaps.com
 */

import { getCorsHeaders, isDisallowedOrigin } from './_cors.js';

export const config = { runtime: 'edge' };

const POWER_URL = 'https://api.electricitymap.org/v3/power-breakdown/latest?zone=SE';
const CARBON_URL = 'https://api.electricitymap.org/v3/carbon-intensity/latest?zone=SE';

export default async function handler(request) {
  const cors = getCorsHeaders(request);
  if (isDisallowedOrigin(request)) {
    return new Response(JSON.stringify({ error: 'Origin not allowed' }), { status: 403, headers: cors });
  }

  try {
    const [powerRes, carbonRes] = await Promise.all([
      fetch(POWER_URL, {
        headers: { 'User-Agent': 'SverigeMonitor/0.1', 'Accept': 'application/json' },
      }),
      fetch(CARBON_URL, {
        headers: { 'User-Agent': 'SverigeMonitor/0.1', 'Accept': 'application/json' },
      }),
    ]);

    if (!powerRes.ok && !carbonRes.ok) {
      throw new Error(`Power API: ${powerRes.status}, Carbon API: ${carbonRes.status}`);
    }

    const powerData = powerRes.ok ? await powerRes.json() : null;
    const carbonData = carbonRes.ok ? await carbonRes.json() : null;

    // Build power breakdown from the response
    const powerBreakdown = {};
    let totalProduction = 0;
    let fossilTotal = 0;
    let renewableTotal = 0;

    if (powerData?.powerProductionBreakdown) {
      const pb = powerData.powerProductionBreakdown;
      const sources = ['nuclear', 'wind', 'hydro', 'solar', 'biomass', 'gas', 'coal', 'oil', 'geothermal', 'unknown'];
      const fossilSources = ['gas', 'coal', 'oil'];
      const renewableSources = ['wind', 'hydro', 'solar', 'biomass', 'geothermal'];

      for (const source of sources) {
        if (pb[source] != null && pb[source] > 0) {
          powerBreakdown[source] = pb[source];
          totalProduction += pb[source];
        }
      }

      for (const source of fossilSources) {
        if (pb[source] != null && pb[source] > 0) fossilTotal += pb[source];
      }
      for (const source of renewableSources) {
        if (pb[source] != null && pb[source] > 0) renewableTotal += pb[source];
      }
    }

    const production = powerData?.powerProductionTotal ?? totalProduction;
    const consumption = powerData?.powerConsumptionTotal ?? null;
    const fossilFuelPercentage = totalProduction > 0 ? (fossilTotal / totalProduction) * 100 : 0;
    const renewablePercentage = totalProduction > 0 ? (renewableTotal / totalProduction) * 100 : 0;

    const responseData = {
      zone: 'SE',
      production,
      consumption,
      carbonIntensity: carbonData?.carbonIntensity ?? null,
      fossilFuelPercentage: Math.round(fossilFuelPercentage * 10) / 10,
      renewablePercentage: Math.round(renewablePercentage * 10) / 10,
      powerBreakdown,
      timestamp: powerData?.datetime ?? carbonData?.datetime ?? new Date().toISOString(),
    };

    return new Response(JSON.stringify(responseData), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...cors,
        'Cache-Control': 'public, max-age=600, s-maxage=600, stale-while-revalidate=120',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch grid balance data', detail: error.message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', ...cors },
    });
  }
}
