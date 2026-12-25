import type { GisComplaintItem } from '../../services/gisMapService';
import { isValidCoordPair } from '../../services/gisMapService';

export interface ComplaintClusterNode {
  id: string;
  latitude: number;
  longitude: number;
  items: GisComplaintItem[];
  isCluster: boolean;
}

const TILE_SIZE = 256;

function projectToWorldPixel(lat: number, lng: number, zoom: number): [number, number] {
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const clampedSin = Math.max(-0.9999, Math.min(0.9999, sinLat));
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * scale;
  const y =
    (0.5 - Math.log((1 + clampedSin) / (1 - clampedSin)) / (4 * Math.PI)) * scale;
  return [x, y];
}

/**
 * Deterministic zoom-aware pixel clustering for complaint coordinates.
 * Clusters only reflect geographical concentration of submitted reports.
 */
export function clusterComplaints(
  complaints: GisComplaintItem[],
  zoom: number,
  radiusPx = 56
): ComplaintClusterNode[] {
  const mapped = complaints.filter((c) => isValidCoordPair(c.latitude, c.longitude));

  // Separate immediately when zoomed closely so administrators can inspect exact pins.
  if (zoom >= 17) {
    return mapped.map((item) => ({
      id: item.id,
      latitude: item.latitude as number,
      longitude: item.longitude as number,
      items: [item],
      isCluster: false,
    }));
  }

  const radiusSq = radiusPx * radiusPx;
  const buckets: Array<{
    sumLat: number;
    sumLng: number;
    px: number;
    py: number;
    items: GisComplaintItem[];
  }> = [];

  for (const item of mapped) {
    const lat = item.latitude as number;
    const lng = item.longitude as number;
    const [px, py] = projectToWorldPixel(lat, lng, zoom);

    let matched: (typeof buckets)[number] | null = null;
    let bestDistSq = radiusSq;

    for (const bucket of buckets) {
      const dx = px - bucket.px;
      const dy = py - bucket.py;
      const dSq = dx * dx + dy * dy;
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        matched = bucket;
      }
    }

    if (matched) {
      const nextCount = matched.items.length + 1;
      matched.items.push(item);
      matched.sumLat += lat;
      matched.sumLng += lng;
      matched.px = (matched.px * (nextCount - 1) + px) / nextCount;
      matched.py = (matched.py * (nextCount - 1) + py) / nextCount;
    } else {
      buckets.push({
        sumLat: lat,
        sumLng: lng,
        px,
        py,
        items: [item],
      });
    }
  }

  return buckets.map((bucket) => {
    const count = bucket.items.length;
    if (count === 1) {
      const item = bucket.items[0];
      return {
        id: item.id,
        latitude: item.latitude as number,
        longitude: item.longitude as number,
        items: [item],
        isCluster: false,
      };
    }
    return {
      id: `cluster-${bucket.items.map((i) => i.id).slice(0, 3).join('-')}-${count}`,
      latitude: bucket.sumLat / count,
      longitude: bucket.sumLng / count,
      items: bucket.items,
      isCluster: true,
    };
  });
}
