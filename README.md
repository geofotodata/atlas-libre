# Atlas Libre

[Abre el taller de mapas](https://geofotodata.github.io/atlas-libre/)

Atlas Libre es un editor de láminas cartográficas. Funciona en GitHub Pages, sin cuentas, pagos ni claves de API.

## Cómo hacer un mapa

1. Busca una ciudad, un barrio o una dirección. Puedes pegar latitud y longitud en grados decimales, por ejemplo `-33.4372, -70.6506`. La ubicación del dispositivo se solicita únicamente si pulsas el botón correspondiente.
2. Elige plano, atlas, carta de relieve o tinta negra. Una serie de dos o tres láminas comparte centro y orientación. De una lámina a la siguiente, el ancho del terreno se divide por cinco.
3. Arrastra la lámina, gira o cambia el zoom con los botones, la rueda o dos dedos. Con el foco sobre el mapa también funcionan las flechas y los signos más y menos. En la vista ampliada puedes buscar una dirección para situar una estrella. Las coordenadas de la cartela se refieren a la estrella cuando existe y, en caso contrario, al centro.
4. Escribe el título y la dedicatoria. Elige papel A4, A3 o A2, vertical u horizontal. En la impresión, desactiva encabezados, pies y márgenes y escoge el tamaño acordado. El PDF incluye la serie completa. SVG, PNG y GeoJSON guardan la lámina activa.

## Datos propios y exportación

En **Lugar → Coordenadas e importación de datos** puedes cargar GeoJSON en WGS84, XML de OSM o JSON de Overpass con geometrías. Indica fuente y licencia. Los archivos se leen en el navegador. El límite es 40 MB y hasta 100.000 entidades por colección GeoJSON. El importador de XML usa vías. El soporte de relaciones complejas es parcial. Para las curvas importadas usa líneas con `contour`, `elevation` o `ele`. Los datos propios se dibujan en una sola lámina, sin completar zonas fuera de su cobertura.

El SVG conserva geometrías y texto e incluye las fuentes. Si tu editor no reconoce las fuentes incrustadas, instala los tres TTF del repositorio. El PNG se calcula con las dimensiones en píxeles para imprimir a 300 ppp. A2 puede exceder la memoria de algunos teléfonos. En ese caso usa SVG o PDF.

El GeoJSON en línea procede de las teselas consultadas. Contiene geometría generalizada, bordes repetidos y fragmentos que pueden sobrepasar el marco. Para análisis SIG, usa los datos de origen. La muestra histórica de West Oakland está incluida en `demo.json`.

## Proyecto

Para trabajar localmente descarga el repositorio y ejecuta `python3 -m http.server 8080` en la carpeta del proyecto. Abre [localhost:8080](http://localhost:8080). No hay compilación. GitHub Pages sirve la raíz de `main`.

- `cartografia.js` lee teselas vectoriales y calcula el relieve a partir de un modelo digital de elevación.
- `grabado.js` dibuja el SVG. `importar.js` interpreta geometrías de usuario.
- `lugares.js` gestiona la búsqueda. `taller.js` controla la vista y las descargas.
- `index.html` y `estudio.css` componen el taller.

Las fuentes externas pueden demorar o estar caídas. El alcance y la generalización de las capas dependen de la escala y del lugar. La escala gráfica es aproximada en el centro del mapa. La retícula es una guía visual. Esta herramienta no sirve para navegación ni mediciones de precisión.

Código MIT. Consulta [fuentes, atribución y licencias](DATA-SOURCES.md) antes de reutilizar datos o distribuir las láminas. Proyecto independiente sin afiliación con Machina Mundi Studio.
