import { stylefunction } from "ol-mapbox-style";
import { MVT } from "ol/format";
import { Tile as TileLayer } from "ol/layer";
import VectorTileLayer from "ol/layer/VectorTile";
import { OSM, XYZ } from "ol/source";
import { ATTRIBUTION } from "ol/source/OSM";
import VectorTileSource from "ol/source/VectorTile";
import { getServiceURL } from "../../lib/ordnanceSurvey";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import { Feature } from "ol";
import { Geometry } from "ol/geom";

export type BasemapEnum =
  "OSM" | "MapboxSatellite" | "OSRaster" | "OSVectorTile";

/**
 * Only the OSVectorTile basemap has a dark style; "auto" follows the user's OS setting
 */
export type BasemapThemeEnum = "light" | "dark" | "auto";

export type BasemapTheme = Exclude<BasemapThemeEnum, "auto">;

export function makeDefaultTileLayer(): TileLayer<OSM> {
  const layer = new TileLayer({
    source: new OSM({
      attributions: [ATTRIBUTION],
      crossOrigin: "anonymous",
    }),
  });
  layer.set("name", "osmBasemap");
  return layer;
}

export function makeMapboxSatelliteBasemap(): VectorLayer<
  VectorSource<Feature<Geometry>>,
  Feature<Geometry>
> {
  // Layer is empty besides attribution, style is "applied" after instantiating map in index.ts
  const layer = new VectorLayer({
    source: new VectorSource({
      attributions:
        '<a href="https://www.mapbox.com/about/maps/" target="_blank" rel="noopener noreferrer">© Mapbox</a> <a href="http://www.openstreetmap.org/about/" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a> <a href="https://labs.mapbox.com/contribute/#/-74@site/src/10" target="_blank" rel="noopener noreferrer"><strong>Improve this map</strong></a>',
    }),
  });
  layer.set("name", "mapboxSatelliteBasemap"); // @todo debug why not actually set??
  return layer;
}

export function makeOSRasterBasemap(
  apiKey: string,
  proxyEndpoint: string,
  copyright: string,
): TileLayer<XYZ> {
  const tileServiceURL = getServiceURL({
    service: "xyz",
    apiKey,
    proxyEndpoint,
  });
  const layer = new TileLayer({
    source: new XYZ({
      url: tileServiceURL,
      attributions: [copyright],
      crossOrigin: "anonymous",
      maxZoom: 20,
    }),
  });
  layer.set("name", "osRasterBasemap");
  return layer;
}

export function makeOsVectorTileBasemap(
  apiKey: string,
  proxyEndpoint: string,
  copyright: string,
): VectorTileLayer {
  const vectorTileServiceUrl = getServiceURL({
    service: "vectorTile",
    apiKey,
    proxyEndpoint,
    params: { srs: "3857" },
  });
  // Style is applied separately via `applyOsVectorTileStyle()`, so it can change with the basemap theme
  const osVectorTileLayer = new VectorTileLayer({
    declutter: true,
    // Render nothing until the OS style loads, rather than OpenLayers' default blue style
    style: null,
    source: new VectorTileSource({
      format: new MVT(),
      url: vectorTileServiceUrl,
      attributions: [copyright],
    }),
  });

  osVectorTileLayer.set("name", "osVectorTileBasemap");
  return osVectorTileLayer;
}

// Cache styles so switching theme back and forth doesn't refetch them
const osVectorTileStyleCache: Record<string, Promise<any>> = {};

function loadOsVectorTileStyle(
  theme: BasemapTheme,
  apiKey: string,
  proxyEndpoint: string,
): Promise<any> {
  if (theme === "dark") {
    // Not served by the OS API, so bundled as a separate chunk that only dark mode users download
    osVectorTileStyleCache.dark ??=
      import("../../lib/os-styles/OS_VTS_3857_Dark.json").then(
        (module) => module.default,
      );
    return osVectorTileStyleCache.dark;
  }

  const vectorTileStyleUrl = getServiceURL({
    service: "vectorTileStyle",
    apiKey,
    proxyEndpoint,
    params: { srs: "3857" },
  });
  osVectorTileStyleCache[vectorTileStyleUrl] ??= fetch(vectorTileStyleUrl)
    .then((response) => response.json())
    .catch((error) => {
      // Allow a later theme change to retry
      delete osVectorTileStyleCache[vectorTileStyleUrl];
      throw error;
    });
  return osVectorTileStyleCache[vectorTileStyleUrl];
}

/**
 * Style an OS vector tile layer in the light (OS default) or dark style.
 * The tiles are the same for both; only the styling changes.
 */
export async function applyOsVectorTileStyle(
  layer: VectorTileLayer,
  theme: BasemapTheme,
  apiKey: string,
  proxyEndpoint: string,
): Promise<void> {
  // Track the most recent request, so a slow earlier load can't overwrite it
  layer.set("basemapTheme", theme);
  try {
    const glStyle = await loadOsVectorTileStyle(theme, apiKey, proxyEndpoint);
    if (layer.get("basemapTheme") !== theme) return;
    // ref https://github.com/openlayers/ol-mapbox-style#usage-example
    stylefunction(layer, glStyle, "esri");
  } catch (error) {
    console.log(error);
  }
}
