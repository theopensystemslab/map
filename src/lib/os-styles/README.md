# Ordnance Survey vector tile styles

The OS Vector Tile API only serves its default style, from `/maps/vector/v1/vts/resources/styles`. OS publishes alternative styles on GitHub, and we keep copies of the ones we use here, because fetching them from GitHub at runtime has no uptime guarantee and may be blocked by a host page's content security policy.

| File                    | Source                                                                                                                                                                                        |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OS_VTS_3857_Dark.json` | [OrdnanceSurvey/OS-Vector-Tile-API-Stylesheets@95301d1](https://github.com/OrdnanceSurvey/OS-Vector-Tile-API-Stylesheets/blob/95301d10fa540043c57714cd845fa9438f75ceee/OS_VTS_3857_Dark.json) |

Only the style's `layers` are used. Tiles still come from the source built in `src/components/my-map/layers.ts`, through the API key or proxy, so the URLs inside the file are never requested.

Files are kept byte-for-byte as published (and listed in `.prettierignore`), so to update one, download it again and change the commit link above.

Licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Contains OS data © Crown copyright and database rights.
