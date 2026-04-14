/**
 * SMHI Weather Warnings API
 * Proxies requests to SMHI's open API for Swedish weather warnings
 *
 * GET /api/smhi-warnings — returns active weather warnings for Sweden
 *
 * SMHI API docs: https://opendata.smhi.se/apidocs/warnings/index.html
 */

import { getCorsHeaders, isDisallowedOrigin } from './_cors.js';

export const config = { runtime: 'edge' };

// SMHI Warnings API v2 — all active warnings for Sweden
const SMHI_WARNINGS_URL = 'https://opendata-download-warnings.smhi.se/ibww/api/version/1/warning.json';

export default async function handler(request) {
  const cors = getCorsHeaders(request);
  if (isDisallowedOrigin(request)) {
    return new Response(JSON.stringify({ error: 'Origin not allowed' }), { status: 403, headers: cors });
  }

  try {
    const response = await fetch(SMHI_WARNINGS_URL, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'SverigeMonitor/0.1',
      },
    });

    if (!response.ok) {
      throw new Error(`SMHI API returned ${response.status}`);
    }

    const data = await response.text();
    return new Response(data, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...cors,
        'Cache-Control': 'public, max-age=600, s-maxage=600, stale-while-revalidate=120',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch SMHI warnings', detail: error.message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', ...cors },
    });
  }
}
