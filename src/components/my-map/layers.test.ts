import { getShadowRootEl, setupMap } from "../../test-utils";
import "./index";

import { OSM, XYZ } from "ol/source";
import VectorTileSource from "ol/source/VectorTile";
import VectorTileLayer from "ol/layer/VectorTile";
import type { MyMap } from "./index";

describe("Basemap layer loading", () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it("loads OSVectorTile basemap by default and requests layers directly from OS when an API key is provided", async () => {
    const apiKey = process.env.VITE_APP_OS_API_KEY;
    await setupMap(`
      <my-map 
        id="map-vitest" 
        osApiKey=${apiKey}
      />`);
    const vectorBasemap = window.olMap
      ?.getAllLayers()
      .find((layer) => layer.get("name") === "osVectorTileBasemap");
    expect(vectorBasemap).toBeDefined();
    const source = vectorBasemap?.getSource() as VectorTileSource;
    expect(source.getUrls()).toHaveLength(1);
    expect(source.getUrls()?.[0]).toEqual(
      expect.stringMatching(/^https:\/\/api.os.uk/),
    );
    expect(source.getUrls()?.[0]).toEqual(
      expect.stringContaining(`key=${apiKey}`),
    );
  });

  it("loads OSVectorTile basemap by default and requests layers via proxy when an API key is not provided", async () => {
    const fetchSpy = vi.spyOn(window, "fetch");

    const osProxyEndpoint = "https://www.my-site.com/api/v1/os";
    await setupMap(`
      <my-map 
        id="map-vitest" 
        osProxyEndpoint=${osProxyEndpoint}
      />`);
    const vectorBasemap = window.olMap
      ?.getAllLayers()
      .find((layer) => layer.get("name") === "osVectorTileBasemap");
    expect(vectorBasemap).toBeDefined();
    const source = vectorBasemap?.getSource() as VectorTileSource;

    // Tiles are being requested via proxy
    expect(source.getUrls()).toHaveLength(1);
    expect(source.getUrls()?.[0]).toEqual(
      expect.stringContaining(osProxyEndpoint),
    );
    // Style is being fetched via proxy
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://www.my-site.com/api/v1/os/maps/vector/v1/vts/resources/styles?srs=3857",
    );
  });

  it(
    "loads OSRaster basemap when an OS API key is provided",
    { timeout: 10_000 },
    async () => {
      const apiKey = process.env.VITE_APP_OS_API_KEY;
      await setupMap(`
      <my-map 
        id="map-vitest" 
        basemap="OSRaster"
        osApiKey=${apiKey}
      />`);
      const rasterBasemap = window.olMap
        ?.getAllLayers()
        .find((layer) => layer.get("name") === "osRasterBasemap");
      expect(rasterBasemap).toBeDefined();
      const source = rasterBasemap?.getSource() as XYZ;
      expect(source.getUrls()?.length).toBeGreaterThan(0);
      source.getUrls()?.forEach((url) => expect(url).toMatch(/api.os.uk/));
    },
  );

  it.skip("loads MapboxSatellite basemap when a Mapbox access token is provided", async () => {
    const accessToken = process.env.VITE_APP_MAPBOX_ACCESS_TOKEN;
    await setupMap(
      `<my-map id="map-vitest" basemap="MapboxSatellite" mapboxAccessToken=${accessToken}`,
    );
    const satelliteBasemap = window.olMap
      ?.getAllLayers()
      .find((layer) => layer.get("name") === "mapboxSatelliteBasemap"); // 'name' not getting set?
    expect(satelliteBasemap).toBeDefined();
  });

  it("loads OSM basemap when specified", async () => {
    await setupMap(`<my-map id="map-vitest" basemap="OSM" />`);
    const osmBasemap = window.olMap
      ?.getAllLayers()
      .find((layer) => layer.get("name") === "osmBasemap");
    expect(osmBasemap).toBeDefined();
    const source = osmBasemap?.getSource() as OSM;
    expect(source.getUrls()?.length).toBeGreaterThan(0);
    source
      .getUrls()
      ?.forEach((url) => expect(url).toMatch(/openstreetmap\.org/));
  });

  it("fallsback to an OSM basemap when an OS basemap is specified without an OS API key or proxy endpoint", async () => {
    await setupMap(`
      <my-map id="map-vitest" basemap="OSVectorTile" osApiKey="" />`);
    const osmBasemap = window.olMap
      ?.getAllLayers()
      .find((layer) => layer.get("name") === "osmBasemap");
    expect(osmBasemap).toBeDefined();
    const source = osmBasemap?.getSource() as OSM;
    expect(source.getUrls()?.length).toBeGreaterThan(0);
    source
      .getUrls()
      ?.forEach((url) => expect(url).toMatch(/openstreetmap\.org/));
  });
});

describe("Basemap theme", () => {
  const lightStyleUrl = (proxy: string) =>
    `${proxy}/maps/vector/v1/vts/resources/styles?srs=3857`;

  const getVectorBasemap = () =>
    window.olMap
      ?.getAllLayers()
      .find(
        (layer) => layer.get("name") === "osVectorTileBasemap",
      ) as VectorTileLayer;

  const isMapDark = () =>
    getShadowRootEl("my-map", ".map")?.classList.contains("map--dark");

  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Minimal stand-in for the OS default (light) style
    fetchSpy = vi
      .spyOn(window, "fetch")
      .mockImplementation(async () =>
        Response.json({ version: 8, sources: { esri: {} }, layers: [] }),
      );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses the light OS style by default", async () => {
    const proxy = "https://www.theme-default.com/os";
    await setupMap(`<my-map id="map-vitest" osProxyEndpoint=${proxy} />`);

    expect(fetchSpy).toHaveBeenCalledWith(lightStyleUrl(proxy));
    await vi.waitFor(() => expect(getVectorBasemap().getStyle()).toBeTruthy());
    expect(getVectorBasemap().get("basemapTheme")).toBe("light");
    expect(isMapDark()).toBe(false);
  });

  it("uses the bundled dark OS style when basemapTheme is dark", async () => {
    const proxy = "https://www.theme-dark.com/os";
    await setupMap(
      `<my-map id="map-vitest" osProxyEndpoint=${proxy} basemapTheme="dark" />`,
    );

    // The dark style isn't served by the OS API, so nothing is fetched for it
    expect(fetchSpy).not.toHaveBeenCalledWith(lightStyleUrl(proxy));
    await vi.waitFor(() => expect(getVectorBasemap().getStyle()).toBeTruthy());
    expect(getVectorBasemap().get("basemapTheme")).toBe("dark");
    expect(isMapDark()).toBe(true);
  });

  it("switches style when basemapTheme changes after the map has loaded", async () => {
    const proxy = "https://www.theme-switch.com/os";
    await setupMap(
      `<my-map id="map-vitest" osProxyEndpoint=${proxy} basemapTheme="dark" />`,
    );
    const map = document.querySelector("my-map") as MyMap;
    const layer = getVectorBasemap();
    await vi.waitFor(() => expect(layer.getStyle()).toBeTruthy());
    const darkStyle = layer.getStyle();

    map.basemapTheme = "light";
    await map.updateComplete;

    expect(fetchSpy).toHaveBeenCalledWith(lightStyleUrl(proxy));
    await vi.waitFor(() => expect(layer.getStyle()).not.toBe(darkStyle));
    expect(layer.get("basemapTheme")).toBe("light");
    expect(isMapDark()).toBe(false);
    // Same layer restyled, not rebuilt
    expect(getVectorBasemap()).toBe(layer);
  });

  it("follows the OS colour scheme when basemapTheme is auto", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({
          matches: query === "(prefers-color-scheme: dark)",
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    await setupMap(
      `<my-map id="map-vitest" osProxyEndpoint="https://www.theme-auto.com/os" basemapTheme="auto" />`,
    );

    expect(getVectorBasemap().get("basemapTheme")).toBe("dark");
    expect(isMapDark()).toBe(true);
  });

  it("leaves basemaps without a dark style unchanged", async () => {
    await setupMap(
      `<my-map id="map-vitest" basemap="OSM" basemapTheme="dark" />`,
    );
    expect(isMapDark()).toBe(false);
  });
});
