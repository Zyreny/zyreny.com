import topoData from '../data/taiwan-country.topo.json';

type Point = [number, number];

interface TopoPolygonGeometry {
  type: 'Polygon';
  arcs: number[][];
  properties: { id: string; name: string };
}

interface TopoMultiPolygonGeometry {
  type: 'MultiPolygon';
  arcs: number[][][];
  properties: { id: string; name: string };
}

type TopoGeometry = TopoPolygonGeometry | TopoMultiPolygonGeometry;

interface TaiwanTopology {
  arcs: Point[][];
  transform: {
    scale: Point;
    translate: Point;
  };
  objects: {
    map: {
      geometries: TopoGeometry[];
    };
  };
}

export interface TaiwanCountyPath {
  id: string;
  name: string;
  d: string;
  isHighlighted: boolean;
}

export interface TaiwanMapData {
  width: number;
  height: number;
  viewBox: string;
  counties: TaiwanCountyPath[];
  highlightCentroid: { x: number; y: number } | null;
}

// 排除外島縣市：連江縣、金門縣、澎湖縣
const OFFSHORE_COUNTY_IDS = new Set(['09007', '09020', '10016']);

// 視覺重心較偏凹折處的縣市可指定實際市中心座標（如臺中市區）
const COUNTY_VISUAL_ANCHORS: Record<string, Point> = {
  '66000': [120.68, 24.15],
};

const topology = topoData as unknown as TaiwanTopology;

function decodeArcs(): Point[][] {
  const [sx, sy] = topology.transform.scale;
  const [tx, ty] = topology.transform.translate;
  return topology.arcs.map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [x * sx + tx, y * sy + ty];
    });
  });
}

function decodeRing(arcs: Point[][], indices: number[]): Point[] {
  const points: Point[] = [];
  for (const idx of indices) {
    const arc = idx >= 0 ? arcs[idx] : [...arcs[~idx]].reverse();
    const start = points.length > 0 ? 1 : 0;
    for (let i = start; i < arc.length; i++) {
      points.push(arc[i]);
    }
  }
  return points;
}

function polygonRingArea(points: Point[]): number {
  let sum = 0;
  for (let i = 0; i < points.length - 1; i++) {
    sum += points[i][0] * points[i + 1][1] - points[i + 1][0] * points[i][1];
  }
  return Math.abs(sum) / 2;
}

function polygonCentroid(points: Point[]): Point {
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const cross = x0 * y1 - x1 * y0;
    area2 += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  if (Math.abs(area2) < 1e-9) {
    const sum = points.reduce<[number, number]>(
      (acc, [x, y]) => [acc[0] + x, acc[1] + y],
      [0, 0]
    );
    return [sum[0] / points.length, sum[1] / points.length];
  }
  return [cx / (3 * area2), cy / (3 * area2)];
}

interface MainIslandCounty {
  id: string;
  name: string;
  rings: Point[][];
}

// 建置期快取解碼結果，避免重複計算
let cachedBase: {
  counties: MainIslandCounty[];
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
  cosLat: number;
} | null = null;

function getMainIslandBase() {
  if (cachedBase) return cachedBase;

  const decodedArcs = decodeArcs();
  const counties: MainIslandCounty[] = [];

  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const geom of topology.objects.map.geometries) {
    const { id, name } = geom.properties;
    if (OFFSHORE_COUNTY_IDS.has(id)) continue;

    let rings: Point[][];
    if (geom.type === 'Polygon') {
      rings = geom.arcs.map((ring) => decodeRing(decodedArcs, ring));
    } else {
      // MultiPolygon（宜蘭、雲林、屏東、臺東）：僅保留面積最大的臺灣本島主體，剔除龜山島、小琉球、綠島、蘭嶼等外島
      let bestRings: Point[][] = [];
      let bestArea = -1;
      for (const poly of geom.arcs) {
        const polyRings = poly.map((ring) => decodeRing(decodedArcs, ring));
        const area = polygonRingArea(polyRings[0]);
        if (area > bestArea) {
          bestArea = area;
          bestRings = polyRings;
        }
      }
      rings = bestRings;
    }

    for (const ring of rings) {
      for (const [lon, lat] of ring) {
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    }

    counties.push({ id, name, rings });
  }

  const centerLat = (minLat + maxLat) / 2;
  const cosLat = Math.cos((centerLat * Math.PI) / 180);

  cachedBase = { counties, minLon, maxLon, minLat, maxLat, cosLat };
  return cachedBase;
}

function round1(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}

export function getTaiwanMainIslandMap(highlightId = '66000'): TaiwanMapData {
  const { counties: rawCounties, minLon, maxLon, minLat, maxLat, cosLat } = getMainIslandBase();

  const targetHeight = 400;
  const padding = 12;
  const innerHeight = targetHeight - padding * 2;
  const geoHeight = maxLat - minLat;
  const geoWidth = (maxLon - minLon) * cosLat;
  const scale = innerHeight / geoHeight;
  const width = Math.ceil(geoWidth * scale + padding * 2);

  const project = ([lon, lat]: Point): Point => [
    padding + (lon - minLon) * cosLat * scale,
    padding + (maxLat - lat) * scale,
  ];

  let highlightCentroid: { x: number; y: number } | null = null;

  const projected: TaiwanCountyPath[] = rawCounties.map((county) => {
    const d = county.rings
      .map((ring) => {
        const pts = ring.map(project);
        return (
          pts
            .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'}${round1(x)},${round1(y)}`)
            .join('') + 'Z'
        );
      })
      .join(' ');

    const isHighlighted = county.id === highlightId || county.name === highlightId;
    if (isHighlighted && county.rings.length > 0) {
      const anchor = COUNTY_VISUAL_ANCHORS[county.id];
      const [cx, cy] = anchor
        ? project(anchor)
        : polygonCentroid(county.rings[0].map(project));
      highlightCentroid = {
        x: Math.round(cx * 10) / 10,
        y: Math.round(cy * 10) / 10,
      };
    }

    return {
      id: county.id,
      name: county.name,
      d,
      isHighlighted,
    };
  });

  // 讓高亮縣市排在最後繪製，避免邊線被相鄰縣市蓋住
  projected.sort((a, b) => Number(a.isHighlighted) - Number(b.isHighlighted));

  return {
    width,
    height: targetHeight,
    viewBox: `0 0 ${width} ${targetHeight}`,
    counties: projected,
    highlightCentroid,
  };
}
