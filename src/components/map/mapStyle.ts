import { tokens } from "@/theme/tokens";

/** Free vector basemap (OpenStreetMap data), no API key needed. https://openfreemap.org */
const BASE_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

/** Glyph sets that exist on the OpenFreeMap font server. */
const FONT_REGULAR = ["Noto Sans Regular"];
const FONT_BOLD = ["Noto Sans Bold"];

/** Zoom level at which each kind of place starts to show (keeps the map calm like Google). */
const POI_MIN_ZOOM: Record<string, number> = {
  poi_transit: 16,
  poi_r1: 16.5,
  poi_r7: 17,
  poi_r20: 17.5,
};

/** Label color by place category, like Google (food orange, shops blue, hotels pink, parks green). */
const poiColor = () => {
  const c = tokens.map;
  return [
    "match",
    ["get", "class"],
    ["restaurant", "fast_food", "cafe", "bar", "pub", "bakery", "ice_cream", "food_court", "beer"],
    c.labelPoiFood,
    ["shop", "grocery", "clothing_store", "jewelry", "florist", "furniture", "laundry", "hairdresser", "butcher", "convenience", "department_store", "mall", "optician", "pharmacy"],
    c.labelPoiShop,
    ["lodging", "hotel", "hostel"],
    c.labelPoiLodging,
    ["park", "garden", "playground", "zoo", "stadium", "campsite", "swimming"],
    c.labelPoiPark,
    c.labelPoi,
  ];
};

type Layer = {
  id: string;
  type: string;
  minzoom?: number;
  maxzoom?: number;
  paint?: Record<string, unknown>;
  layout?: Record<string, unknown>;
};

/** Multiplies the numeric stops of a zoom-interpolated line-width. */
function scaleWidth(width: unknown, k: number): unknown {
  if (typeof width === "number") return width * k;
  if (Array.isArray(width) && width[0] === "interpolate") {
    // [interpolate, base, input, zoom1, value1, zoom2, value2, ...]: values sit at even indices >= 4
    return width.map((v, i) => (i >= 4 && i % 2 === 0 && typeof v === "number" ? v * k : v));
  }
  return width;
}

const hide = (l: Layer) => {
  l.layout = { ...l.layout, visibility: "none" };
};

/** Loads the OpenFreeMap "liberty" style and recolors it to look like Google Maps. */
export async function loadMapStyle(): Promise<unknown> {
  const res = await fetch(BASE_STYLE_URL);
  if (!res.ok) throw new Error(`map style ${res.status}`);
  const style = await res.json();
  const c = tokens.map;

  for (const l of style.layers as Layer[]) {
    const id = l.id;
    const paint = (l.paint ??= {});

    switch (l.type) {
      case "background":
        paint["background-color"] = c.land;
        break;

      case "raster":
      case "fill-extrusion":
        hide(l);
        break;

      case "fill":
        if (id === "building") {
          // liberty only draws flat buildings up to z14 (3D above); keep the flat ones at every zoom
          delete l.maxzoom;
          l.minzoom = 15.5; // hide buildings when zoomed out
          paint["fill-color"] = c.building;
          paint["fill-outline-color"] = c.buildingEdge;
          paint["fill-opacity"] = 1;
        } else if (id === "water") {
          paint["fill-color"] = c.water;
        } else if (id === "road_area_pattern") {
          hide(l);
        } else if (/park|wood|grass|wetland|pitch|cemetery/.test(id)) {
          paint["fill-color"] = c.park;
          paint["fill-opacity"] = 1;
        } else if (/hospital|school/.test(id)) {
          paint["fill-color"] = c.landuseInst;
        } else if (/residential|landcover_(sand|ice)/.test(id)) {
          paint["fill-color"] = c.land;
        }
        break;

      case "line":
        if (/^waterway/.test(id)) {
          paint["line-color"] = c.water;
        } else if (id === "park_outline") {
          paint["line-opacity"] = 0;
        } else if (/rail|transit/.test(id)) {
          hide(l);
        } else if (/path|pedestrian/.test(id)) {
          paint["line-color"] = c.path;
          delete paint["line-dasharray"];
        } else if (/casing/.test(id)) {
          paint["line-color"] = /motorway|trunk_primary|secondary_tertiary/.test(id)
            ? c.roadMajorCasing
            : c.roadMinorCasing;
          paint["line-width"] = scaleWidth(paint["line-width"], 1.3);
        } else if (/motorway|trunk_primary|secondary_tertiary/.test(id)) {
          paint["line-color"] = c.roadMajor;
          paint["line-width"] = scaleWidth(paint["line-width"], 1.3);
        } else if (/minor|street|link|service|track/.test(id)) {
          paint["line-color"] = c.roadMinor;
          paint["line-width"] = scaleWidth(paint["line-width"], 1.3);
        }
        break;

      case "symbol": {
        const isRoadName = /^highway-name/.test(id);
        const isWater = /water/.test(id);
        const isPoi = /^poi/.test(id);
        if (l.layout?.["text-field"]) {
          // Avoid locale-dependent uppercase ("Mission" -> "MİSSİON" on Turkish browsers) and match Google's Title Case.
          if (l.layout["text-transform"] === "uppercase") l.layout["text-transform"] = "none";
          l.layout["text-font"] = isRoadName || /^label_/.test(id) ? FONT_BOLD : FONT_REGULAR;
          if (isPoi) {
            l.layout["text-size"] = 12;
            l.layout["text-font"] = FONT_REGULAR;
            l.layout["text-max-width"] = 8;
            l.layout["text-letter-spacing"] = 0;
            // Google style: icon on the left, label to its right, left aligned
            l.layout["text-anchor"] = "left";
            l.layout["text-justify"] = "left";
            l.layout["text-offset"] = [1.05, 0];
            l.layout["icon-size"] = 0.8;
          }
          paint["text-color"] = isWater ? c.labelWater : isPoi ? poiColor() : c.label;
          paint["text-halo-color"] = c.labelHalo;
          paint["text-halo-width"] = 1.8;
          paint["text-halo-blur"] = 0.5;
        }
        // fewer, calmer icons: places appear only when zoomed in
        if (isPoi) l.minzoom = POI_MIN_ZOOM[id] ?? 17;
        break;
      }
    }
  }
  return style;
}
