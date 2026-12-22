# Atlas Libre

[Abre el taller de mapas](https://geofotodata.github.io/atlas-libre/)

Atlas Libre es un editor de láminas cartográficas. Funciona en GitHub Pages, sin cuentas, pagos ni claves de API.

## Cómo hacer un mapa

1. Busca una ciudad, un barrio o una dirección. Puedes pegar latitud y longitud en grados decimales, por ejemplo `-33.4372, -70.6506`. La ubicación del dispositivo se solicita únicamente si pulsas el botón correspondiente.
2. Elige plano, atlas, carta de relieve o tinta negra. Una serie de dos o tres láminas comparte centro y orientación. De una lámina a la siguiente, el ancho del terreno se divide por cinco.
3. Arrastra la lámina, gira o cambia el zoom con los botones, la rueda o dos dedos. Con el foco sobre el mapa también funcionan las flechas y los signos más y menos. En la vista ampliada puedes buscar una dirección para situar una estrella. Las coordenadas de la cartela se refieren a la estrella cuando existe y, en caso contrario, al centro.
4. En **Lámina** escribe el título y la dedicatoria. Elige una fuente para la cartela y otra para los nombres del mapa o usa la misma en ambos. Puedes escoger IM FELL English, Crimson Text, Spectral, Alegreya Sans o Lato.

## Impresión y descargas

Selecciona el tamaño A0, A1, A2, A3 o A4, en vertical u horizontal. **Una lámina** guarda el mapa completo. **Cuatro hojas** corta esa misma vista en una cuadrícula 2 × 2. El número de láminas del paso Estilo, en cambio, controla cuántas escalas del lugar se dibujan.

- Al elegir **La lámina completa**, el tamaño se aplica al mapa armado. Un A2 de 420 × 594 mm se reparte en cuatro hojas A4 de 210 × 297 mm. Los cortes son mitades exactas, incluso cuando una medida ISO es impar.
- Al elegir **Cada hoja**, el tamaño se aplica a cada cuarto. Cuatro hojas A3 dan un mapa de 594 × 840 mm. El cuadro de descarga indica las dimensiones efectivas.
- En el PDF las páginas van de izquierda a derecha, de arriba abajo. Imprime al 100 %, sin ajustar al papel. Para que calcen los bordes usa impresión sin márgenes o imprime en papel mayor y recorta. Las guías y números de la vista previa no se imprimen.
- El botón **Descargar PDF** genera directamente un documento vectorial. Se usa el color de fondo del papel sin el degradado translúcido. **Imprimir** abre la ventana del navegador como alternativa.
- JPG, PNG y SVG generan un archivo por hoja, en un ZIP si hay varias. Los mapas de dos o tres escalas permiten guardar la vista activa o toda la serie. El GeoJSON guarda los datos de la vista activa.
- La resolución de las imágenes se elige en píxeles por pulgada. Para evitar sobrecargar el dispositivo, los valores que superan el límite de píxeles por hoja se deshabilitan. Usa el PDF vectorial para imprimir a gran tamaño.

## Datos propios y exportación

En **Lugar → Coordenadas e importación de datos** puedes cargar GeoJSON en WGS84, XML de OSM o JSON de Overpass con geometrías. Indica fuente y licencia. Los archivos se leen en el navegador. El límite es 40 MB y hasta 100.000 entidades por colección GeoJSON. El importador de XML usa vías. El soporte de relaciones complejas es parcial. Para las curvas importadas usa líneas con `contour`, `elevation` o `ele`. Los datos propios se dibujan en una sola lámina, sin completar zonas fuera de su cobertura.

El SVG conserva geometrías y texto e incorpora las fuentes elegidas. Si tu editor no reconoce la tipografía incrustada, instala los TTF correspondientes del repositorio.

El GeoJSON en línea procede de las teselas consultadas. Contiene geometría generalizada, bordes repetidos y fragmentos que pueden sobrepasar el marco. Para análisis SIG, usa los datos de origen. La muestra histórica de West Oakland está incluida en `demo.json`.

## Proyecto

Para trabajar localmente descarga el repositorio y ejecuta `python3 -m http.server 8080` en la carpeta del proyecto. Abre [localhost:8080](http://localhost:8080). No hay compilación. GitHub Pages sirve la raíz de `main`.

- `cartografia.js` lee teselas vectoriales y calcula el relieve a partir de un modelo digital de elevación.
- `grabado.js` dibuja el SVG. `importar.js` interpreta geometrías de usuario.
- `lugares.js` gestiona la búsqueda. `taller.js` controla la vista y las descargas.
- `tipos.js` define las fuentes y tamaños. `exportar.js` recorta y exporta las hojas.
- `index.html` y `estudio.css` componen el taller.

Las fuentes externas pueden demorar o estar caídas. El alcance y la generalización de las capas dependen de la escala y del lugar. La escala gráfica es aproximada en el centro del mapa. La retícula es una guía visual. Esta herramienta no sirve para navegación ni mediciones de precisión.

Código MIT. Consulta [fuentes, atribución y licencias](DATA-SOURCES.md) antes de reutilizar datos o distribuir las láminas. Proyecto independiente sin afiliación con Machina Mundi Studio.
