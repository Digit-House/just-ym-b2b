export type MapMetricT = "views" | "orders" | "revenue";

type Place = { lat: number | null; lng: number | null; views: number; orders: number; revenue: number };

const MIN_RADIUS = 6;
const MAX_RADIUS = 24;
const MAX_ZOOM = 8;
const TILE = 256;

/** Places to draw, biggest first (so small circles stay on top). The area of a circle follows the value. */
export const mapPoints = <T extends Place>(places: T[], metric: MapMetricT) => {
  const located = places.filter(
    (p): p is T & { lat: number; lng: number } =>
      Number.isFinite(p.lat) && Number.isFinite(p.lng) && p[metric] > 0
  );
  const max = Math.max(...located.map((p) => p[metric]), 0);
  return located
    .sort((a, b) => b[metric] - a[metric])
    .map((place) => ({ place, radius: MIN_RADIUS + Math.sqrt(place[metric] / max) * (MAX_RADIUS - MIN_RADIUS) }));
};

// Web Mercator, both axes 0..1.
const toX = (lng: number) => (lng + 180) / 360;
const toY = (lat: number) => {
  const rad = (Math.max(-85, Math.min(85, lat)) * Math.PI) / 180;
  return (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2;
};
const toLat = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

/** Below this zoom one world is smaller than the box and would repeat. */
export const minZoomFor = (width: number, height: number) => Math.log2(Math.max(width, height) / TILE);

// shortcut: no wrap across the date line, fit that way if customers ever sit on both sides of it.
export const fitView = (
  points: { lat: number; lng: number }[],
  width: number,
  height: number
): { center: [number, number]; zoom: number } => {
  const minZoom = minZoomFor(width, height);
  if (points.length === 0) return { center: [20, 0], zoom: minZoom };
  const xs = points.map((p) => toX(p.lng));
  const ys = points.map((p) => toY(p.lat));
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const room = (size: number, span: number) => Math.log2(Math.max(size - 4 * MAX_RADIUS, 1) / (TILE * span));
  const zoom = Math.min(room(width, right - left), room(height, bottom - top), MAX_ZOOM);
  return {
    center: [toLat((top + bottom) / 2), ((left + right) / 2) * 360 - 180],
    zoom: Math.max(zoom, minZoom),
  };
};
