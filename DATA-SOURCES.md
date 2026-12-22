# Fuentes y licencias de Atlas Libre

## Cartografía

- [OpenFreeMap](https://openfreemap.org/) · [© OpenMapTiles](https://openmaptiles.org/) · Datos de [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. La aplicación consulta [TileJSON](https://tiles.openfreemap.org/planet) y las teselas MVT que cubren el encuadre. La disponibilidad y el nivel de detalle dependen del proveedor.
- [Photon, de komoot](https://github.com/komoot/photon), con datos de OpenStreetMap. Las consultas de texto se envían al servicio público tras una pausa al escribir. El catálogo inicial de localidades chilenas y el reconocimiento de coordenadas funcionan en el navegador.
- Muestra de West Oakland, archivo histórico [West-Oakland.osm.bz2 de OSMnx](https://github.com/gboeing/osmnx/blob/main/tests/input_data/West-Oakland.osm.bz2), blob `8cf84a8abccdf84f110ecf315654c68c77f9b496`. Datos de © OpenStreetMap contributors bajo ODbL, convertidos a GeoJSON y sin metadatos de usuarios. Cobertura declarada 37.80615, -122.30258, 37.80914, -122.29825.
- [Mapzen Terrain Tiles en AWS](https://registry.opendata.aws/terrain-tiles/), formato Terrarium. Proveedores y licencias según la [documentación del proyecto](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). El atlas utiliza bandas locales de elevación y la carta incluye curvas y trazos que siguen la pendiente. La resolución y la precisión vertical varían entre fuentes. Si falta la cobertura se omite el relieve.

### Créditos del modelo de elevación


* ArcticDEM terrain data DEM(s) were created from DigitalGlobe, Inc., imagery and
  funded under National Science Foundation awards 1043681, 1559691, and 1542736;
* Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017;
* Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM)
  Österreich;
* Canada terrain data contains information licensed under the Open Government
  Licence – Canada;
* Europe terrain data produced using Copernicus data and information funded by the
  European Union - EU-DEM layers;
* Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration
* Mexico terrain data source: INEGI, Continental relief, 2016;
* New Zealand terrain data Copyright 2011 Crown copyright (c) Land Information New
  Zealand and the New Zealand Government (All rights reserved);
* Norway terrain data © Kartverket;
* United Kingdom terrain data © Environment Agency copyright and/or database right
  2015. All rights reserved;
* United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data
  courtesy of the U.S. Geological Survey.


## Diseño y privacidad

- IM FELL English Regular e Italic e IM FELL English SC, de Igino Marini. Originales de [Google Fonts](https://github.com/google/fonts/tree/main/ofl/imfellenglish) y [versión SC](https://github.com/google/fonts/tree/main/ofl/imfellenglishsc). Archivos alojados en este repositorio bajo la [SIL Open Font License 1.1](FONT-LICENSE.txt).
- Más fuentes de Google Fonts alojadas localmente en sus variantes normal y cursiva. Cada familia conserva la licencia SIL OFL de su archivo original.
  - [Crimson Text](https://github.com/google/fonts/tree/main/ofl/crimsontext) · [licencia](OFL-CrimsonText.txt)
  - [Spectral](https://github.com/google/fonts/tree/main/ofl/spectral) · [licencia](OFL-Spectral.txt)
  - [Alegreya Sans](https://github.com/google/fonts/tree/main/ofl/alegreyasans) · [licencia](OFL-AlegreyaSans.txt)
  - [Lato](https://github.com/google/fonts/tree/main/ofl/lato) · [licencia](OFL-Lato.txt)
- PDF generado en el navegador con [jsPDF 4.2.1](https://github.com/parallax/jsPDF/tree/v4.2.1) ([MIT](LICENSE-jsPDF.txt)) y [svg2pdf.js 2.10.0](https://github.com/yWorks/svg2pdf.js/tree/v2.10.0) ([MIT](LICENSE-svg2pdf.txt)). Los dos archivos de distribución se sirven desde este repositorio cuando se solicita un PDF.
- Proyección Web Mercator y escala local en el centro. La selección y las dedicatorias se mantienen en memoria. Los proveedores de teselas reciben los índices del área visible. Los archivos importados no se suben a un servidor.
- La licencia [MIT](LICENSE) cubre el código propio. Las fuentes y los datos mantienen sus licencias. Conserva las atribuciones en las salidas y comprueba los permisos de tus capas importadas.
