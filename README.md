# Atlas Libre

[Abre el taller de mapas](https://geofotodata.github.io/atlas-libre/)

Atlas Libre es un editor de láminas cartográficas. Funciona en GitHub Pages, sin cuentas, pagos ni claves de API.

## Cómo hacer un mapa

1. Busca una ciudad, un barrio o una dirección. Puedes pegar latitud y longitud en grados decimales, por ejemplo `-33.4372, -70.6506`. La ubicación del dispositivo se solicita únicamente si pulsas el botón correspondiente.
2. Elige Plano 1890, Atlas, Carta de relieve, Tinta negra o Nocturno. Una serie de dos o tres láminas comparte centro y orientación. De una lámina a la siguiente, el ancho del terreno se divide por cinco.
3. Arrastra la lámina, gira o cambia el zoom con los botones, la rueda o dos dedos. Con el foco sobre el mapa también funcionan las flechas y los signos más y menos. En la vista ampliada puedes buscar una dirección para situar una estrella. Las coordenadas de la cartela se refieren a la estrella cuando existe y, en caso contrario, al centro.
4. En **Lámina** escribe el título y la dedicatoria. Elige una fuente para la cartela y otra para los nombres del mapa o usa la misma en ambos. Puedes escoger IM FELL English, Crimson Text, Spectral, Alegreya Sans o Lato.

### Editar el título en el mapa

Toca el título en la esquina inferior izquierda del mapa o el lápiz de la barra superior. Escribe tu título o elige una de las sugerencias, **Atlas Libre** o el nombre del lugar. También puedes cambiar o borrar el texto pequeño de arriba. La vista previa muestra el resultado antes de pulsar **Guardar título**. Si ambos textos coinciden, solo se imprime el título grande.

También puedes editar estos campos en **IV Lámina**. Cuando cambias de lugar se conserva tu título personalizado. Elige el nombre del lugar en las sugerencias para volver al título automático.

## Modo oscuro y mapas nocturnos

Para trabajar con la pantalla oscura, pulsa la **luna** junto a **Descargar**. El **sol** vuelve al modo claro. Al inicio el editor sigue el tema del dispositivo. Guarda tu elección en este navegador hasta que pulses **Usar tema del sistema** al pie de la página.

El cambio de pantalla conserva los colores de la lámina. Si quieres que el mapa también tenga fondo azul noche y calles doradas, elige **II Estilo → Nocturno**. Esa paleta se conserva en el PDF, las imágenes, el SVG y la impresión.

## Impresión y descargas

Selecciona el tamaño A0, A1, A2, A3 o A4, en vertical u horizontal. **Una lámina** guarda el mapa completo. **Cuatro hojas** corta esa misma vista en una cuadrícula 2 × 2. El número de láminas del paso Estilo, en cambio, controla cuántas escalas del lugar se dibujan.

### Cómo imprimir un A2 en cuatro hojas A4

En **Descargar**, elige **PDF vectorial** y **Cuatro hojas · 2 × 2**. Puedes indicar el tamaño del mapa armado o el del papel que tienes en la impresora. Las dos configuraciones de la tabla dan el mismo resultado.

| Tamaño | El tamaño corresponde a | Páginas del PDF | Mapa armado |
| --- | --- | --- | --- |
| A2 | La lámina completa | 4 hojas A4 | 420 × 594 mm |
| A4 | Cada hoja | 4 hojas A4 | 420 × 594 mm |

Imprime al **100 %**, sin ajustar al papel. Pon las páginas 1 y 2 arriba y las páginas 3 y 4 debajo, de izquierda a derecha. Para que calcen los bordes, usa impresión sin márgenes o imprime en papel más grande y recorta. Los números de la vista previa no se imprimen.

En otros tamaños, revisa las medidas que muestra el editor. Los cortes son mitades exactas, incluso cuando una medida es impar. Por ejemplo, cuatro hojas A3 forman un mapa de 594 × 840 mm.

### Formatos de salida

- El botón **Descargar PDF** genera directamente un documento vectorial. Se usa el color de fondo del papel sin el degradado translúcido. **Imprimir** abre la ventana del navegador como alternativa.
- JPG, PNG y SVG generan un archivo por hoja, en un ZIP si hay varias. Los mapas de dos o tres escalas permiten guardar la vista activa o toda la serie. El GeoJSON guarda los datos de la vista activa.
- En JPG y PNG se puede elegir entre 96, 150, 200 y 300 píxeles por pulgada (ppp). El editor deshabilita las resoluciones que superan el límite de píxeles por hoja del dispositivo. Para imprimir a gran tamaño, usa el PDF vectorial.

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
- `apariencia.js` controla el modo claro y oscuro del editor.

Las fuentes externas pueden demorar o estar caídas. El alcance y la generalización de las capas dependen de la escala y del lugar. La escala gráfica es aproximada en el centro del mapa. La retícula es una guía visual. Esta herramienta no sirve para navegación ni mediciones de precisión.

### Pruebas de exportación

Con Node.js 20 o posterior, ejecuta `node --test exportacion.test.mjs` en la carpeta del proyecto. Las pruebas usan los datos de ejemplo y las fuentes locales. No requieren conexión ni instalar paquetes.

Se verifican 200 combinaciones de diseño y corte, 640 ajustes de resolución, la incorporación de las fuentes y el contenido de los cuatro SVG A4 dentro del ZIP. Para revisar la impresión, descarga el PDF del ejemplo anterior y comprueba que cada página mida 210 × 297 mm.

## Licencias

Código MIT. Consulta [fuentes, atribución y licencias](DATA-SOURCES.md) antes de reutilizar datos o distribuir las láminas. Proyecto independiente sin afiliación con Machina Mundi Studio.
