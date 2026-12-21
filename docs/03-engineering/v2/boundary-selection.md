# Kingdom boundary: source selection (V2-T3)

Status: SUBMITTED by the Developer, 2026-12-21. Proportionate to a trial, as the Business Owner simplified it on 2026-12-16 (project specification section 5).

## Source and why it was chosen
- **geoBoundaries gbOpen ADM0 Saudi Arabia (SAU)**, the first candidate in the specification. One polygon file for the whole country, WGS 84, open licence with attribution, 3.0 MB, so it can be bundled with the application and checked by anyone.
- Natural Earth was not needed: the geoBoundaries file passed every check below. GADM is excluded (its licence restricts commercial use). OpenStreetMap extracts directly were not used because geoBoundaries already packages the same data as one checked polygon.
- URL: https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/SAU/ADM0/geoBoundaries-SAU-ADM0.geojson
- Downloaded 2026-12-21. SHA-256 `ffb1fd510dde8866edfe0a15540c5a07be4acceda9171a792de4a86a605a3703`. File and metadata: `app/data/boundary/`.
- Licence: Open Data Commons Open Database License 1.0; underlying data OpenStreetMap (Wambacher), year 2017. Attribution text and the licence link are in `app/data/boundary/LICENSE.md`.

## Validity check (run on the loaded database row)
| Check | Result |
|---|---|
| Type | FeatureCollection, one feature, MultiPolygon, 62 polygons (mainland and islands) |
| Reference system | WGS 84, SRID 4326 |
| `ST_IsValid` | true as supplied (no repair by `ST_MakeValid` was needed) |
| Vertices | 78,508 |
| Area (geography) | about 1,925,084 km2 |
| Bounding box | longitude 34.4944 to 55.6667, latitude 16.3796 to 32.1543 |
| Coverage | Mainland, Tarout Island, Farasan Islands: inside in the test set |

The loader (`server/src/modules/country/country.ts`) refuses a file that is not a FeatureCollection with one Polygon or MultiPolygon, or whose coordinates fall outside longitude 34 to 56 and latitude 15 to 33 (this also catches swapped axes), and refuses a stored geometry that is not valid. It writes one `boundary` row (`layer = 'country'`, code `SAU`) in one transaction and stores the file hash, so the same file is not loaded twice and a different file replaces the row.

## Test set
`server/test/country-boundary.test.ts`: 50 points, each with its expected result written next to it. 29 inside: 19 cities and inland places (Riyadh, Jeddah, Dammam, Abha, Tabuk, Madinah, Makkah, Al Khobar, Dhahran, Hail, Najran, Jizan, Buraidah, Yanbu, Jubail area, Hofuf, Arar, Sakaka, Empty Quarter), Tarout Island, Ras Tanura, Farasan town, and points on the Saudi side of the land border facing Kuwait, Iraq, Jordan, Oman, Yemen, UAE and Qatar. 21 outside: Manama, Doha, Dukhan, Kuwait City, Aqaba, a Jordan interior point, Amman, Sanaa, a Yemen point, Salalah, an Oman interior point, Abu Dhabi, a UAE point, Baghdad, an Iraq point, open water in the Red Sea (two points) and the Gulf (two points), and Riyadh and Dammam with latitude and longitude swapped. A point on the boundary itself (four vertices of the file) is inside, which shows that `ST_Covers` needs no tolerance margin.
Result: 50 of 50 as expected. One coordinate was corrected while writing the test: a point I had placed "south of the Saudi-Oman border" at 20.0 N, 55.0 E is inside the file's Saudi territory (the border runs further east there). I moved the Oman point to 20.0 N, 56.5 E, which is Omani interior; the expectation was not changed.
Further tests: bad files are refused (`country-validate.test.ts`); the old layer endpoints answer 404 (`boundaries-removed.test.ts`); create and edit return 422 `msg.outside_saudi` (field `location`), also after the nearby confirmation, and 503 `msg.boundaries_unavailable` when the row is missing.

## Known accuracy limits (for the release notes)
- The data is from 2017 (OpenStreetMap) and simplified for web use, so it is not the official survey line. Points within about one kilometre of the land border or the coast may be classified differently from the official boundary.
- Some border segments follow administrative lines that OpenStreetMap contributors draw; disputed or recently agreed borders (for example with Oman and the UAE in the Empty Quarter) may differ from the current official line.
- By decision of the Business Owner there is no tolerance margin and no extra rule for coastal or marine points: a point exactly on the line counts as inside; a point in the sea outside the polygon is outside.
