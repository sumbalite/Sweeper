declare module "@maplibre/maplibre-gl-leaflet" {
  import type * as L from "leaflet";
  export function maplibreGL(options: { style: string | object; [key: string]: unknown }): L.Layer;
}
