# Atlas Libre

Editor cartográfico experimental, independiente, orientado a láminas de estética histórica. Aplicación estática, sin cuentas ni API keys. Todo el diseño y los archivos exportados se procesan en el navegador.

## Uso
1. Abre `index.html` en un navegador de escritorio actualizado. No requiere instalación ni compilación.
2. La muestra incluida de West Oakland es un extracto auténtico de OpenStreetMap, histórico y limitado, para poder probar los controles sin internet.
3. Elige una de las localidades de Chile o escribe coordenadas WGS84. Define el ancho del encuadre y pulsa **Cargar datos OSM del encuadre**. No requiere ubicación del dispositivo.
4. Cambia el estilo, las capas, la orientación, el grosor de líneas, la composición y el título. El mapa se desplaza arrastrando. Si sales de la cobertura, vuelve a solicitar datos.
5. También puedes importar GeoJSON (WGS84, longitud/latitud), XML OSM, o JSON de Overpass. Indica fuente, licencia y fecha. Para curvas importadas, usa líneas con propiedades contour, ele o elevation.
6. Exporta SVG (calles y polígonos como trazados, textos como texto), PNG (dimensiones de píxeles correspondientes a 300 DPI) o PDF / Imprimir (elige Guardar como PDF, sin márgenes ni encabezados del navegador). Para Illustrator o Inkscape instala Cormorant Garamond si el editor no reconoce la fuente incrustada.

## Publicación en GitHub Pages
- Crea un repositorio público independiente llamado `atlas-libre` en tu cuenta.
- Sube `index.html`, `README.md`, `LICENSE`, `FONT-LICENSE.txt`, `DATA-SOURCES.md` y `.nojekyll` a la rama main (los archivos deben quedar en la raíz).
- En Settings → Pages → Build and deployment, elige Deploy from a branch, main / (root), Save.
- GitHub mostrará la dirección efectiva al terminar. En geofotodata debería ser https://geofotodata.github.io/atlas-libre/.
- No se requiere servidor, Actions ni dependencias de terceros para el editor. Las consultas de datos requieren conexión a Overpass.

## Alcance y limitaciones de la versión 0.1
- Cuatro paletas propias (grabado urbano, atlas cromático, carta topográfica y tinta negra). El atlas cromático no clasifica altitudes.
- Una lámina a la vez. No se ha implementado serie de tres láminas coordinadas.
- Sin generación automática de curvas de nivel / grabado topográfico. Pueden importarse curvas reales; no se dibujan altitudes ficticias.
- Búsqueda mediante catálogo inicial o coordenadas, no geocodificador mundial.
- La proyección local equirectangular y escala son aproximadas, adecuadas para una lámina decorativa de ámbito reducido, no para mediciones precisas ni navegación. La retícula es de composición gráfica, no líneas de meridiano o paralelo.
- Las consultas están acotadas a 12 km de ancho y los edificios se solicitan únicamente hasta 3,5 km. No descargues datos en masa ni automatices llamadas contra instancias públicas de Overpass. Pueden sufrir límites, demoras, cortes o cambios. Para uso masivo, preparar teselas o extractos con infraestructura propia.
- Soporte parcial de multipolígonos OSM; importación OSM XML interpreta vías, no relaciones complejas. Los atributos no reconocidos en GeoJSON pueden requerir reclasificación.
- Validación realizada en JavaScript con DOM de prueba y respuesta simulada de Overpass; validación del SVG real mediante Inkscape. No se pudo ejecutar Chromium en el entorno ni confirmar una consulta en vivo a Overpass (red restringida); probar descarga PNG y PDF desde un navegador real antes de usar en producción.
- Dependencias: ninguna para el editor; Cormorant Garamond se incluye bajo SIL OFL 1.1. Datos OSM bajo ODbL, separado de la licencia MIT del código.

No afiliado a Machina Mundi Studio. No incluye su código, identidad, activos ni diseño de interfaz.
