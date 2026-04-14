/**
 * Sweden's 21 counties (län) with simplified polygon boundaries,
 * centroids, county codes, and electricity pricing zones (SE1–SE4).
 *
 * Coordinates are [longitude, latitude] (GeoJSON standard).
 * Polygons are heavily simplified (~6-10 vertices) for overlay rendering;
 * they are NOT survey-grade.
 */

export interface SwedenCounty {
  /** County name in Swedish */
  name: string;
  /** Two-letter county code (AB, C, D, …) */
  code: string;
  /** Electricity pricing zone */
  elZone: 'SE1' | 'SE2' | 'SE3' | 'SE4';
  /** Centroid [lon, lat] */
  centroid: [number, number];
  /** Simplified polygon ring [lon, lat][] — first === last */
  polygon: [number, number][];
}

export const SWEDEN_COUNTIES: SwedenCounty[] = [
  // ── SE1 ──────────────────────────────────────────────
  {
    name: 'Norrbottens län',
    code: 'BD',
    elZone: 'SE1',
    centroid: [19.8, 66.8],
    polygon: [
      [15.5, 65.5], [17.0, 65.2], [19.5, 65.7], [22.5, 65.6],
      [24.2, 66.5], [24.0, 67.8], [22.0, 68.5], [20.0, 69.1],
      [18.0, 68.4], [16.0, 67.5], [15.5, 66.5], [15.5, 65.5],
    ],
  },
  // ── SE2 ──────────────────────────────────────────────
  {
    name: 'Västerbottens län',
    code: 'AC',
    elZone: 'SE2',
    centroid: [17.5, 64.7],
    polygon: [
      [14.5, 63.5], [16.5, 63.3], [19.0, 63.7], [21.5, 63.5],
      [22.5, 65.0], [19.5, 65.7], [17.0, 65.2], [15.5, 65.5],
      [14.5, 64.8], [14.5, 63.5],
    ],
  },
  {
    name: 'Jämtlands län',
    code: 'Z',
    elZone: 'SE2',
    centroid: [14.6, 63.2],
    polygon: [
      [12.0, 62.3], [14.5, 62.0], [16.5, 62.5], [16.5, 63.3],
      [14.5, 63.5], [14.5, 64.8], [12.5, 64.5], [12.0, 63.5],
      [12.0, 62.3],
    ],
  },
  {
    name: 'Västernorrlands län',
    code: 'Y',
    elZone: 'SE2',
    centroid: [17.4, 63.0],
    polygon: [
      [14.5, 62.0], [16.0, 62.3], [18.0, 62.5], [19.0, 63.0],
      [19.0, 63.7], [16.5, 63.3], [14.5, 63.5], [14.5, 62.0],
    ],
  },
  {
    name: 'Gävleborgs län',
    code: 'X',
    elZone: 'SE2',
    centroid: [16.2, 61.2],
    polygon: [
      [14.5, 60.5], [16.0, 60.5], [17.5, 61.0], [18.0, 62.5],
      [16.0, 62.3], [14.5, 62.0], [14.0, 61.5], [14.5, 60.5],
    ],
  },
  // ── SE3 ──────────────────────────────────────────────
  {
    name: 'Dalarnas län',
    code: 'W',
    elZone: 'SE3',
    centroid: [14.2, 61.0],
    polygon: [
      [12.5, 60.3], [14.0, 60.0], [15.5, 60.5], [16.0, 61.0],
      [16.0, 62.3], [14.5, 62.0], [12.5, 62.0], [12.0, 61.0],
      [12.5, 60.3],
    ],
  },
  {
    name: 'Värmlands län',
    code: 'S',
    elZone: 'SE3',
    centroid: [13.0, 59.7],
    polygon: [
      [11.8, 59.0], [13.0, 59.0], [14.0, 59.3], [14.5, 60.0],
      [14.0, 60.5], [12.5, 60.3], [11.5, 60.0], [11.8, 59.0],
    ],
  },
  {
    name: 'Örebro län',
    code: 'T',
    elZone: 'SE3',
    centroid: [15.0, 59.3],
    polygon: [
      [14.0, 58.8], [15.5, 58.8], [16.0, 59.3], [15.5, 60.0],
      [14.5, 60.0], [14.0, 59.3], [14.0, 58.8],
    ],
  },
  {
    name: 'Västmanlands län',
    code: 'U',
    elZone: 'SE3',
    centroid: [16.2, 59.6],
    polygon: [
      [15.5, 59.3], [16.5, 59.3], [17.0, 59.6], [16.5, 60.0],
      [15.5, 60.0], [15.5, 59.3],
    ],
  },
  {
    name: 'Uppsala län',
    code: 'C',
    elZone: 'SE3',
    centroid: [17.6, 60.0],
    polygon: [
      [16.5, 59.5], [18.0, 59.5], [18.5, 60.0], [18.5, 60.6],
      [17.5, 61.0], [16.5, 60.5], [16.5, 59.5],
    ],
  },
  {
    name: 'Stockholms län',
    code: 'AB',
    elZone: 'SE3',
    centroid: [18.1, 59.3],
    polygon: [
      [17.5, 58.9], [18.3, 58.9], [19.0, 59.3], [18.8, 59.7],
      [18.0, 59.5], [17.5, 59.5], [17.5, 58.9],
    ],
  },
  {
    name: 'Södermanlands län',
    code: 'D',
    elZone: 'SE3',
    centroid: [16.6, 59.0],
    polygon: [
      [15.5, 58.7], [17.0, 58.5], [17.5, 58.9], [17.5, 59.3],
      [16.5, 59.3], [15.5, 59.3], [15.5, 58.7],
    ],
  },
  {
    name: 'Östergötlands län',
    code: 'E',
    elZone: 'SE3',
    centroid: [15.8, 58.4],
    polygon: [
      [14.5, 58.0], [16.0, 57.8], [17.0, 58.3], [17.0, 58.7],
      [15.5, 58.8], [14.5, 58.5], [14.5, 58.0],
    ],
  },
  {
    name: 'Jönköpings län',
    code: 'F',
    elZone: 'SE3',
    centroid: [14.2, 57.5],
    polygon: [
      [13.2, 57.0], [14.5, 57.0], [15.2, 57.5], [15.0, 58.0],
      [14.0, 58.0], [13.2, 57.5], [13.2, 57.0],
    ],
  },
  {
    name: 'Västra Götalands län',
    code: 'O',
    elZone: 'SE3',
    centroid: [12.5, 58.3],
    polygon: [
      [11.0, 57.5], [12.5, 57.3], [13.5, 57.5], [14.0, 58.0],
      [14.5, 58.5], [14.0, 59.0], [12.0, 59.0], [11.0, 58.5],
      [11.0, 57.5],
    ],
  },
  {
    name: 'Gotlands län',
    code: 'I',
    elZone: 'SE3',
    centroid: [18.5, 57.6],
    polygon: [
      [18.1, 57.1], [18.9, 57.1], [19.0, 57.5], [19.1, 57.9],
      [18.5, 58.0], [18.1, 57.7], [18.1, 57.1],
    ],
  },
  {
    name: 'Kalmar län',
    code: 'H',
    elZone: 'SE3',
    centroid: [16.2, 57.2],
    polygon: [
      [15.2, 56.5], [16.5, 56.3], [17.0, 57.0], [17.0, 57.8],
      [16.0, 57.8], [15.2, 57.5], [15.2, 56.5],
    ],
  },
  // ── SE4 ──────────────────────────────────────────────
  {
    name: 'Hallands län',
    code: 'N',
    elZone: 'SE4',
    centroid: [12.5, 56.9],
    polygon: [
      [12.0, 56.4], [13.0, 56.4], [13.2, 57.0], [13.0, 57.5],
      [12.0, 57.5], [11.8, 57.0], [12.0, 56.4],
    ],
  },
  {
    name: 'Kronobergs län',
    code: 'G',
    elZone: 'SE4',
    centroid: [14.5, 56.8],
    polygon: [
      [13.5, 56.4], [15.0, 56.3], [15.2, 56.8], [15.2, 57.2],
      [14.5, 57.3], [13.5, 57.0], [13.5, 56.4],
    ],
  },
  {
    name: 'Blekinge län',
    code: 'K',
    elZone: 'SE4',
    centroid: [15.4, 56.2],
    polygon: [
      [14.5, 56.0], [15.8, 55.9], [16.0, 56.2], [15.8, 56.4],
      [14.8, 56.4], [14.5, 56.0],
    ],
  },
  {
    name: 'Skåne län',
    code: 'M',
    elZone: 'SE4',
    centroid: [13.5, 55.9],
    polygon: [
      [12.5, 55.4], [14.0, 55.3], [14.5, 55.7], [14.5, 56.2],
      [13.5, 56.4], [12.5, 56.4], [12.0, 56.0], [12.5, 55.4],
    ],
  },
];

/**
 * Build a GeoJSON FeatureCollection from the county data.
 */
export function buildCountiesGeoJson() {
  return {
    type: 'FeatureCollection' as const,
    features: SWEDEN_COUNTIES.map((county) => ({
      type: 'Feature' as const,
      properties: {
        name: county.name,
        code: county.code,
        elZone: county.elZone,
        centroid: county.centroid,
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [county.polygon],
      },
    })),
  };
}
