# Kingdom boundary file: source and licence

File: `saudi-arabia-adm0.geojson` (one MultiPolygon, WGS 84, EPSG:4326, 3.0 MB). Loaded into the database by `loadCountry` (V2-T3).

| Item | Value |
|---|---|
| Source | geoBoundaries gbOpen, ADM0, Saudi Arabia (SAU), build date 06 Nov 2026 (boundaryID `SAU-ADM0-44563762`) |
| Download URL | https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/SAU/ADM0/geoBoundaries-SAU-ADM0.geojson |
| Downloaded | 2026-12-21 |
| SHA-256 | `ffb1fd510dde8866edfe0a15540c5a07be4acceda9171a792de4a86a605a3703` |
| Underlying data | OpenStreetMap, Wambacher boundaries (https://wambachers-osm.website/boundaries/), year 2017 |
| Licence | Open Data Commons Open Database License 1.0 (ODbL). Licence source: https://www.openstreetmap.org/copyright |
| Metadata | `source-metadata.json` in this folder (as returned by the geoBoundaries API) |

## Attribution (required)

Boundary data: geoBoundaries (gbOpen, SAU ADM0), derived from OpenStreetMap data, © OpenStreetMap contributors, available under the Open Database License (ODbL 1.0), https://www.openstreetmap.org/copyright.

## Notes

- Share-alike: a database derived from this file stays under the ODbL. The application uses the file only to test whether a point lies inside the Kingdom; the asset data is not a derivative database of it.
- The file is not edited. A changed file (different SHA-256) is loaded again at the next `npm run db:migrate` or `npm run db:load-country`.
- Accuracy limits are in `docs/03-engineering/v2/boundary-selection.md`.
