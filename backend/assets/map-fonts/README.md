# Map label fonts

Glyph files (MapLibre "PBF" format) for the Vet Locator map labels, served by
`GET /api/map/fonts/:fontstack/:range.pbf` so labels never wait for the internet.

- Font: **Noto Sans** (Regular and Bold), © Google / The Noto Project Authors,
  licensed under the [SIL Open Font License 1.1](https://openfontlicense.org/).
- Converted to glyph ranges by [OpenFreeMap](https://openfreemap.org/), downloaded from
  `https://tiles.openfreemap.org/fonts/`.
- Ranges included: 0-255 (Basic Latin), 256-511 and 512-767 (Latin Extended),
  7680-7935 (Latin Extended Additional, e.g. "ā"), 8192-8447 (punctuation such as "–").
  Any other range is downloaded on first use and kept in `backend/map-cache/fonts/`.
