import { useLayoutEffect, useRef, useState } from "react";
import { Map, Overlay, ZoomControl } from "pigeon-maps";
import type { InsightsPlaceT } from "@/graphql/insights";
import { countryName } from "@/lib/dashboard";
import { fitView, mapPoints, minZoomFor, type MapMetricT } from "@/lib/geo";
import { count } from "@/lib/insights";
import { formatPrice } from "@/lib/utils";

const HEIGHT = 360;
// shortcut: only the biggest circles are tab stops, add a table of cities if keyboard users need the rest.
const TAB_STOPS = 20;

const describe = (p: InsightsPlaceT) =>
  `${p.city || "Unknown city"}, ${countryName(p.country)}: ${count(p.views)} views, ${count(p.orders)} orders, ${formatPrice(p.revenue)} sales`;

const PlacesMap = ({ places, metric }: { places: InsightsPlaceT[]; metric: MapMetricT }) => {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<InsightsPlaceT | null>(null);

  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    setWidth(node.clientWidth);
    return () => observer.disconnect();
  }, []);

  const points = mapPoints(places, metric);
  const view = fitView(points.map((p) => p.place), width || HEIGHT, HEIGHT);

  return (
    <div className="min-w-0">
      <div ref={box} role="region" aria-label="World map of customers" className="overflow-hidden rounded-xl" style={{ height: HEIGHT }}>
        {width > 0 && (
          <Map
            // A new fit (other period, measure or width) starts the map over; panning in between is kept.
            key={`${view.center}|${view.zoom}|${width}`}
            defaultCenter={view.center}
            defaultZoom={view.zoom}
            height={HEIGHT}
            minZoom={minZoomFor(width, HEIGHT)}
            limitBounds="edge"
            metaWheelZoom
            metaWheelZoomWarning="Hold Ctrl or Cmd and scroll to zoom the map"
            twoFingerDrag
            twoFingerDragWarning="Use two fingers to move the map"
          >
            {points.map(({ place, radius }, i) => (
              <Overlay key={`${place.country}|${place.city}`} anchor={[place.lat, place.lng]} offset={[radius, radius]}>
                <button
                  type="button"
                  aria-label={describe(place)}
                  tabIndex={i < TAB_STOPS ? 0 : -1}
                  onMouseEnter={() => setActive(place)}
                  onFocus={() => setActive(place)}
                  onClick={() => setActive(place)}
                  className="pigeon-drag-block block cursor-pointer rounded-full border border-white bg-indigo-600/60 outline-none hover:bg-indigo-600/90 focus-visible:ring-2 focus-visible:ring-gray-900"
                  style={{ width: radius * 2, height: radius * 2 }}
                />
              </Overlay>
            ))}
            <ZoomControl />
          </Map>
        )}
      </div>
      <p aria-live="polite" className="mt-2 min-h-10 text-sm text-gray-600">
        {active
          ? describe(active)
          : points.length === 0
            ? "No places to show on the map for this measure."
            : "Point at or tap a circle to see its numbers."}
      </p>
    </div>
  );
};

export default PlacesMap;
