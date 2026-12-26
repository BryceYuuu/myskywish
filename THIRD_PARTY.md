# Code, art and data

Copyright © 2026 Bryce Yu. Original program code in this distribution is licensed under the [GNU Affero General Public License, version 3 only](LICENSE). This includes the project's original procedural scene and rendering code. Preserve this notice and the license when sharing the code.

## Geography

- **[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)**. The city map databases in [public/assets/city3d](public/assets/city3d/), and derived databases such as their packed versions, are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The JSON extracts and [packing code](scripts/pack-city-maps.ts) are included. The screenshots and film show artistic renderings of map data.
- **Mapzen Terrain Tiles**. Elevation uses a composite of terrain datasets, including SRTM. See [source-specific attribution and licenses](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), [data sources](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md) and [AWS Open Data](https://registry.opendata.aws/terrain-tiles/).
- **Natural Earth**. [Public domain geography](https://www.naturalearthdata.com/about/terms-of-use/) is used for boundaries and place data. See the [source inventory](public/assets/geography-sources.json) and [artistic night lights](public/assets/earth-night-lights-sources.json).
- **Blue Marble**. NASA/Goddard Space Flight Center, Reto Stöckli (land surface and clouds), Robert Simmon (compositing). See [image sources and processing](public/assets/earth-natural-sources.json) and the [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). No endorsement is implied.
- **Online layers**. OpenFreeMap © OpenMapTiles, data from OpenStreetMap. See the [provider list](public/assets/map/network-sources.json). A separate deployment must follow each provider's terms.

## Artwork and sound

The My Sky Wish and 灵感星球 names, marks, generated city illustrations, original artwork, screenshots, short film and project-specific recordings are separate from the code license. Rights in original media are reserved where applicable. The bundled project media may be used to run, study and test this project locally. For a public fork, use your own branding and artwork or obtain permission for project media. Independently licensed material keeps its own terms.

- [Floating city illustrations](public/assets/cities/) include AI-assisted artistic interpretations. They are not geographic surveys. The [generation inventory](public/assets/cities/sources.json) covers an earlier subset.
- [Sound credits](public/audio/credits.txt) contain creators, source URLs, edits and individual license links. These include Blanket ambience under CC BY 4.0 or CC0 and a CC0 arrangement of a public-domain composition. Retain the applicable attribution and modification notices.
- The project instrumentals *Sleigh Bell Swing* and *Lanterns in the Snow* were created with OpenAI Sound. The [short film](docs/media/myskywish.mp4) uses project instrumentals and ambient sound. Map and terrain credits above apply to the film and gallery.

## Type and libraries

SIL Open Font License 1.1 notices are included with [Ma Shan Zheng](src/components/fonts/MaShanZheng-OFL.txt), [Sky Wish Serif](src/components/fonts/SkyWishSerif-OFL.txt) and [Qingjiangpu lettering](public/assets/city3d/qingjiangpu-OFL.txt). Noto Serif SC is installed via Fontsource and retains its own notices.

Dependencies listed in [package-lock.json](package-lock.json) retain their respective licenses. The geometry worker is built locally. Preserve license comments in generated bundles.

### Three.js

```text
The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

```

### fflate 0.8.2 bundled with Three.js

```text
MIT License

Copyright (c) 2023 Arjun Barrett

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
