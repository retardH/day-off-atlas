import { geoArea, geoCentroid, geoPath } from "d3-geo";
import { geoMiller } from "d3-geo-projection";
import { select } from "d3-selection";
import "d3-transition";
import { type ZoomBehavior, zoom, zoomIdentity, zoomTransform } from "d3-zoom";
import type { Geometry, Polygon } from "geojson";
import { MinusIcon, PlusIcon, RotateCcwIcon } from "lucide-react";
import {
  type Ref,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  PIN_BODY_CLASS,
  PIN_HOLE,
  PIN_HOLE_CLASS,
  PIN_PATH,
} from "./location-pin";
import { type CountryFeature, useWorldFeatures } from "./use-world-features";

const WIDTH = 960;
const MAX_ZOOM = 12;
/** Latitude band shown on the flat map (drops polar extremes and Antarctica). */
const NORTH = 84;
const SOUTH = -58;

export interface WorldMapHandle {
  /** Animate the view to fit the given country. No-op if not on the map. */
  zoomTo: (code: string) => void;
}

interface WorldMapProps {
  selected?: string;
  userCountry?: string | null;
  /** Codes with holiday data. While undefined, every mapped country is clickable. */
  supportedCodes?: Set<string>;
  /** Display names keyed by alpha-2 (falls back to the map's own name). */
  names?: Map<string, string>;
  onSelect: (code: string) => void;
  ref?: Ref<WorldMapHandle>;
}

interface Tooltip {
  name: string;
  x: number;
  y: number;
}

// Flat Miller projection: rectangular like Mercator, with far less polar
// stretching. Fitted edge-to-edge to the visible latitude band.
const projection = geoMiller().fitWidth(WIDTH, {
  type: "MultiPoint",
  coordinates: [
    [-180, NORTH],
    [180, SOUTH],
  ],
});
const HEIGHT = Math.round(projection([180, SOUTH])?.[1] ?? WIDTH / 2);
const ASPECT = `${WIDTH} / ${HEIGHT}`;
const pathGen = geoPath(projection);

/** No holiday data and very large on a flat map, so it's left off. */
const HIDDEN_CODES = new Set(["AQ"]);

/** Keep the location pin the same on-screen size at every zoom level. */
/** On-screen pin size multiplier: 1 = pin drawn at 12×17 CSS px. */
const PIN_SCREEN_SCALE = 1.3;

/**
 * Keep the location pin a constant on-screen size, regardless of the map's
 * zoom level (`k`) or how large the SVG is displayed (window width).
 */
function placeMarker(marker: SVGGElement | null, k: number) {
  if (!marker) return;
  const displayScale = marker.ownerSVGElement?.getScreenCTM()?.a || 1;
  marker.setAttribute(
    "transform",
    `translate(${marker.dataset.x},${marker.dataset.y}) scale(${PIN_SCREEN_SCALE / (k * displayScale)})`,
  );
}

/**
 * Where to pin a country: the centroid of its largest landmass, so e.g. the
 * US pin lands in the contiguous states rather than between them and Alaska.
 */
function anchorPoint(f: CountryFeature | undefined): [number, number] | null {
  const geometry = f?.geo.geometry;
  if (!geometry) return null;
  let target: Geometry = geometry;
  if (geometry.type === "MultiPolygon") {
    let largest = -1;
    for (const coordinates of geometry.coordinates) {
      const polygon: Polygon = { type: "Polygon", coordinates };
      const area = geoArea(polygon);
      if (area > largest) {
        largest = area;
        target = polygon;
      }
    }
  }
  const point = projection(geoCentroid(target));
  return point ? [point[0], point[1]] : null;
}

export function WorldMap(props: WorldMapProps) {
  const { data: features, isPending, isError, refetch } = useWorldFeatures();

  if (isError) {
    return (
      <div
        className="flex w-full flex-col items-center justify-center gap-3 border border-dashed text-sm text-muted-foreground"
        style={{ aspectRatio: ASPECT }}
      >
        <p>Couldn't load the world map.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  if (isPending) {
    return <Skeleton className="w-full" style={{ aspectRatio: ASPECT }} />;
  }

  return <WorldMapCanvas {...props} features={features} />;
}

function WorldMapCanvas({
  features,
  selected,
  userCountry,
  supportedCodes,
  names,
  onSelect,
  ref,
}: WorldMapProps & { features: CountryFeature[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const markerRef = useRef<SVGGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);

  const paths = useMemo(() => {
    return features
      .filter((f) => !f.code || !HIDDEN_CODES.has(f.code))
      .map((f) => ({ ...f, d: pathGen(f.geo) ?? "" }))
      .filter((f) => f.d);
  }, [features]);

  const byCode = useMemo(() => {
    const map = new Map<string, CountryFeature>();
    for (const f of features) if (f.code) map.set(f.code, f);
    return map;
  }, [features]);

  const userAnchor = userCountry ? anchorPoint(byCode.get(userCountry)) : null;
  const userPath = userCountry
    ? paths.find((p) => p.code === userCountry)
    : undefined;

  useEffect(() => {
    if (userAnchor && svgRef.current)
      placeMarker(markerRef.current, zoomTransform(svgRef.current).k);
  });

  // Attach d3-zoom once on mount.
  useEffect(() => {
    const svg = svgRef.current;
    const g = gRef.current;
    if (!svg || !g) return;
    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, MAX_ZOOM])
      .translateExtent([
        [0, 0],
        [WIDTH, HEIGHT],
      ])
      .clickDistance(4) // a drag longer than this won't count as a click
      .on("zoom", (event) => {
        g.setAttribute("transform", event.transform.toString());
        placeMarker(markerRef.current, event.transform.k);
      });
    select(svg).call(behavior);
    zoomRef.current = behavior;
    // Display size changes with the window; re-fit the pin when it does.
    const resize = new ResizeObserver(() =>
      placeMarker(markerRef.current, zoomTransform(svg).k),
    );
    resize.observe(svg);
    return () => {
      select(svg).on(".zoom", null);
      resize.disconnect();
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      zoomTo(code) {
        const f = byCode.get(code);
        const svg = svgRef.current;
        if (!f || !svg || !zoomRef.current) return;
        const [[x0, y0], [x1, y1]] = pathGen.bounds(f.geo);
        const scale = Math.min(
          MAX_ZOOM,
          0.6 / Math.max((x1 - x0) / WIDTH, (y1 - y0) / HEIGHT),
        );
        const transform = zoomIdentity
          .translate(WIDTH / 2, HEIGHT / 2)
          .scale(Math.max(1, scale))
          .translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
        select(svg)
          .transition()
          .duration(750)
          .call(zoomRef.current.transform, transform);
      },
    }),
    [byCode],
  );

  function zoomBy(factor: number) {
    const svg = svgRef.current;
    if (svg && zoomRef.current)
      select(svg)
        .transition()
        .duration(250)
        .call(zoomRef.current.scaleBy, factor);
  }

  function resetZoom() {
    const svg = svgRef.current;
    if (svg && zoomRef.current)
      select(svg)
        .transition()
        .duration(400)
        .call(zoomRef.current.transform, zoomIdentity);
  }

  const isClickable = (code: string | null): code is string =>
    !!code && (!supportedCodes || supportedCodes.has(code));

  function targetOf(e: React.SyntheticEvent) {
    const el = (e.target as Element).closest<SVGElement>("[data-key]");
    return el ? paths.find((p) => p.key === el.dataset.key) : undefined;
  }

  function handlePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (e.pointerType !== "mouse") return;
    const f = targetOf(e);
    const rect = containerRef.current?.getBoundingClientRect();
    if (!f || !rect) {
      setTooltip(null);
      return;
    }
    const name = (f.code && names?.get(f.code)) || f.name;
    const notes = [
      f.code === userCountry && "You're here",
      !isClickable(f.code) && "no data",
    ].filter(Boolean);
    setTooltip({
      name: [name, ...notes].join(" · "),
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  }

  function handleClick(e: React.MouseEvent<SVGSVGElement>) {
    const f = targetOf(e);
    if (f && isClickable(f.code)) onSelect(f.code);
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block h-auto max-h-[calc(100dvh-10rem)] w-full touch-none select-none"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setTooltip(null)}
        onClick={handleClick}
        aria-hidden="true"
      >
        <g ref={gRef}>
          {paths.map((p) => {
            const clickable = isClickable(p.code);
            const isSelected = p.code === selected;
            return (
              <path
                key={p.key}
                d={p.d}
                data-key={p.key}
                vectorEffect="non-scaling-stroke"
                className={cn(
                  "stroke-background stroke-0.5 transition-[fill] duration-150",
                  clickable && "cursor-pointer",
                  isSelected
                    ? "fill-primary"
                    : clickable
                      ? "fill-foreground/20 hover:fill-primary/70"
                      : "fill-foreground/8",
                )}
              />
            );
          })}

          {userAnchor && userPath && (
            <g
              ref={markerRef}
              data-x={userAnchor[0]}
              data-y={userAnchor[1]}
              transform={`translate(${userAnchor[0]},${userAnchor[1]})`}
            >
              {/* The pin stands in for the country: tiny countries (e.g. Singapore)
							    are smaller than the pin, so the shape under it can be a neighbour. */}
              <g
                data-key={userPath.key}
                className={cn(
                  "drop-shadow-sm",
                  isClickable(userPath.code) && "cursor-pointer",
                )}
              >
                <path d={PIN_PATH} className={PIN_BODY_CLASS} />
                <circle {...PIN_HOLE} className={PIN_HOLE_CLASS} />
              </g>
            </g>
          )}
        </g>
      </svg>

      <div className="absolute right-2 bottom-2 flex flex-col divide-y border bg-background/80 backdrop-blur-sm [&_button]:border-0">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => zoomBy(1.6)}
          aria-label="Zoom in"
        >
          <PlusIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => zoomBy(1 / 1.6)}
          aria-label="Zoom out"
        >
          <MinusIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={resetZoom}
          aria-label="Reset zoom"
        >
          <RotateCcwIcon />
        </Button>
      </div>

      {tooltip && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-sm"
          style={{ left: tooltip.x, top: tooltip.y - 10 }}
        >
          {tooltip.name}
        </div>
      )}
    </div>
  );
}
