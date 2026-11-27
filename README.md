# Juego de Navidad · Prototipo 0.1

Prototipo inicial de juego 2D para navegador. Incluye menú, crear/unirse a sala con código, movimiento y presencia de jugadores por WebSocket, habitación, catálogo básico y colocación/eliminación sencilla de muebles. Guarda muebles en archivos JSON del servidor.

## Requisitos
- Node.js instalado
- Navegador actualizado
- Para probar multiplayer, ambos dispositivos deben conectarse a un servidor accesible por red (esta demo local usa `localhost`).

## Iniciar
1. Descomprime el proyecto.
2. Dentro de la carpeta, abre terminal.
3. Ejecuta `npm install`.
4. Ejecuta `npm start`.
5. Abre `http://localhost:8080` para ver el mensaje del servidor; sirve como endpoint WebSocket. Para el juego, abre `index.html` desde navegador o usa una extensión de servidor local (por ejemplo Live Server) para servir los archivos estáticos.
6. Para probar dos jugadores en el mismo computador, abre el cliente en dos pestañas. Usa “Crear sala” en una y el código generado en la otra.

## Controles
- WASD / flechas: movimiento
- Construir: catálogo
- Seleccionar objeto y clic en el suelo: colocarlo
- ↻ Rotar: rota el objeto seleccionado antes de colocarlo
- Eliminar: botón y luego clic en el objeto (modo básico)
- Esc: cancela selección/cierra catálogo
- Móvil: botones direccionales en pantalla

## Catálogo
Edita `js/catalog.js` para cambiar nombre, tamaño aproximado y color de muebles. Los sprites pixel-art definitivos aún no están integrados.

## Datos persistidos
Las salas guardan objetos en `data/rooms/<CODIGO>.json`. El movimiento de jugadores es temporal y no se persiste. Las salas se guardan al colocar/eliminar muebles y cuando el último jugador sale.

## Estado y limitaciones
- Prototipo técnico, no una versión final.
- Salas limitadas a 2 jugadores.
- No hay validación robusta de colisiones ni límites de mapa al colocar objetos todavía.
- No incluye interacción sentarse/acostarse, mascotas ni efectos de iluminación dinámica aún.
- El cliente tiene arte provisional con Canvas.
- El servidor WebSocket de esta versión es para pruebas; no debe exponerse públicamente sin controles de seguridad y validaciones adicionales.


## Correcciones 0.1.1
- Colisiones y validación de superposición entre muebles (cliente y servidor).
- Área válida de construcción delimitada.
- Selección y traslado de muebles existentes mediante mouse o toque.
- Controles táctiles se ocultan mientras el catálogo está abierto.
- Controles táctiles visibles también en orientación horizontal.
